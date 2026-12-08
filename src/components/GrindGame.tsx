import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { Chess, type Square } from 'chess.js'
import { Chessboard } from 'react-chessboard'
import { UciEngine } from '../engine/uci'
import type { GrindBot } from '../grind/bots'
import { loadGrind, recordGame, type GrindResult } from '../grind/rating'
import { botMovetimeCap, formatClock, type TimeControl } from '../grind/time'
import { fireConfetti } from '../confetti'
import { figurine } from './notation'

const SELECTED_STYLE: CSSProperties = { background: 'rgba(235, 205, 99, 0.55)' }
const LIGHT_SQUARE: Record<string, string> = { backgroundColor: '#e3d3ae' }
const DARK_SQUARE: Record<string, string> = { backgroundColor: '#5f7d54' }
const DOT_STYLE: CSSProperties = {
  background: 'radial-gradient(circle, rgba(20, 15, 10, 0.28) 25%, transparent 27%)',
}
const CAPTURE_STYLE: CSSProperties = {
  background: 'radial-gradient(circle, transparent 58%, rgba(20, 15, 10, 0.28) 60%)',
}

/** Below this many ms the clock turns urgent. */
const LOW_CLOCK_MS = 10_000

interface Finished {
  result: GrindResult
  text: string
  delta: number
  rating: number
}

const PIECE_VALUE: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 }

/** How much material `color` is down (positive = losing material). */
function materialDeficit(chess: Chess, color: 'w' | 'b'): number {
  let diff = 0
  for (const p of chess.board().flat()) {
    if (p) diff += (p.color === color ? -1 : 1) * PIECE_VALUE[p.type]
  }
  return diff
}

/**
 * Next move from the bot's opening repertoire, if the game so far is still
 * a prefix of one of its lines.
 */
function bookMove(chess: Chess, lines: string[][] | undefined): string | null {
  if (!lines) return null
  const h = chess.history()
  const candidates = lines
    .filter((l) => l.length > h.length && h.every((m, i) => l[i] === m))
    .map((l) => l[h.length])
  if (candidates.length === 0) return null
  const legal = new Set(chess.moves())
  const playable = [...new Set(candidates)].filter((m) => legal.has(m))
  return playable.length > 0 ? playable[Math.floor(Math.random() * playable.length)] : null
}

/** Can this side still deliver mate, for flag adjudication? Lone king or king + one minor cannot. */
function hasMatingMaterial(chess: Chess, color: 'w' | 'b'): boolean {
  const pieces = chess
    .board()
    .flat()
    .filter((p) => p !== null && p.color === color)
  if (pieces.length === 1) return false
  if (pieces.length === 2 && pieces.some((p) => p!.type === 'n' || p!.type === 'b')) return false
  return true
}

function Clock({ ms, running }: { ms: number; running: boolean }) {
  return (
    <span className={`clock${running ? ' active' : ''}${ms <= LOW_CLOCK_MS ? ' low' : ''}`}>{formatClock(ms)}</span>
  )
}

/**
 * A rated game on the grind ladder. No eval bar, no hints, no takebacks —
 * the only way up is to play. Each side's first move is untimed; after
 * that the clock runs, increment applies, and flags are adjudicated
 * (a flag against a bare king is a draw).
 */
export function GrindGame({
  bot,
  color,
  tc,
  onNext,
  onExit,
}: {
  bot: GrindBot
  color: 'w' | 'b'
  tc: TimeControl
  /** Back to the lobby, searching for the next match immediately. */
  onNext: () => void
  onExit: () => void
}) {
  const chessRef = useRef(new Chess())
  const engineRef = useRef<UciEngine | null>(null)
  const gameIdRef = useRef(0)
  const enginePendingRef = useRef<string | null>(null)
  const finishedRef = useRef(false)
  const myRatingRef = useRef(loadGrind().categories[tc.category].rating)

  // Clock state lives in refs (ticks shouldn't re-run effects); a 100ms
  // interval mirrors it into render state.
  const clocksRef = useRef<{ w: number; b: number }>({ w: tc.initialMs, b: tc.initialMs })
  // Timestamp when the side to move went on the clock; null = their move is untimed.
  const turnStartRef = useRef<number | null>(null)
  const [clocks, setClocks] = useState(clocksRef.current)

  const [fen, setFen] = useState(chessRef.current.fen())
  const [history, setHistory] = useState<string[]>([])
  const [finished, setFinished] = useState<Finished | null>(null)
  const [confirmExit, setConfirmExit] = useState(false)
  const [selectedSquare, setSelectedSquare] = useState<string | null>(null)
  const [moveDots, setMoveDots] = useState<Record<string, CSSProperties>>({})

  const chess = chessRef.current
  const userTurn = !finished && chess.turn() === color && !chess.isGameOver()

  const sync = useCallback(() => {
    setFen(chessRef.current.fen())
    setHistory([...chessRef.current.history()])
    setSelectedSquare(null)
    setMoveDots({})
  }, [])

  useEffect(() => {
    const engine = new UciEngine()
    void engine.setOptions(bot.options)
    engineRef.current = engine
    return () => {
      gameIdRef.current++
      engine.terminate()
    }
  }, [bot])

  const finish = useCallback(
    (result: GrindResult, text: string) => {
      if (finishedRef.current) return
      finishedRef.current = true
      gameIdRef.current++
      enginePendingRef.current = null
      turnStartRef.current = null
      const { state, delta } = recordGame(tc.category, {
        botId: bot.id,
        botRating: bot.rating,
        color,
        result,
        plies: chessRef.current.history().length,
        tc: tc.id,
      })
      setFinished({ result, text, delta, rating: state.categories[tc.category].rating })
      setConfirmExit(false)
      if (result === 'win') fireConfetti()
    },
    [bot, color, tc],
  )

  /**
   * Charge the mover for time spent (unless their move was untimed), pay
   * increment, and put the next side on the clock. Call right after a move
   * is applied to the game.
   */
  const punchClock = useCallback(() => {
    const now = performance.now()
    const c = chessRef.current
    const mover = c.turn() === 'w' ? 'b' : 'w'
    if (turnStartRef.current !== null) {
      clocksRef.current[mover] = Math.max(0, clocksRef.current[mover] - (now - turnStartRef.current)) + tc.incrementMs
    }
    // Each side's first move is untimed; from their second on, the clock runs.
    const plies = c.history().length
    const nextMovesMade = c.turn() === 'w' ? Math.floor(plies / 2) : Math.floor((plies - 1) / 2)
    turnStartRef.current = nextMovesMade >= 1 ? now : null
    setClocks({ ...clocksRef.current })
  }, [tc.incrementMs])

  // Detect natural game-over after either side moves.
  const checkGameOver = useCallback(() => {
    const c = chessRef.current
    if (!c.isGameOver()) return false
    if (c.isCheckmate()) {
      if (c.turn() === color) finish('loss', `Checkmate — ${bot.name} wins.`)
      else finish('win', 'Checkmate — you win!')
    } else if (c.isStalemate()) finish('draw', 'Draw — stalemate.')
    else if (c.isThreefoldRepetition()) finish('draw', 'Draw — repetition.')
    else if (c.isInsufficientMaterial()) finish('draw', 'Draw — insufficient material.')
    else finish('draw', 'Draw.')
    return true
  }, [bot.name, color, finish])

  // Tick: mirror live clocks into render state and adjudicate flags.
  useEffect(() => {
    if (finished) return
    const interval = window.setInterval(() => {
      if (finishedRef.current || turnStartRef.current === null) return
      const c = chessRef.current
      const active = c.turn()
      const remaining = clocksRef.current[active] - (performance.now() - turnStartRef.current)
      if (remaining <= 0) {
        clocksRef.current[active] = 0
        setClocks({ ...clocksRef.current })
        const winner = active === 'w' ? 'b' : 'w'
        if (active === color) {
          if (hasMatingMaterial(c, winner)) finish('loss', 'You ran out of time.')
          else finish('draw', 'Draw — you flagged, but the bot can’t mate.')
        } else {
          if (hasMatingMaterial(c, winner)) finish('win', `${bot.name} ran out of time!`)
          else finish('draw', `Draw — ${bot.name} flagged against your bare king.`)
        }
        return
      }
      setClocks({ ...clocksRef.current, [active]: remaining })
    }, 100)
    return () => window.clearInterval(interval)
  }, [finished, color, bot.name, finish])

  // Opponent's move: maybe resign, else book line, else wild move, else engine.
  useEffect(() => {
    if (userTurn || finished || chess.isGameOver()) return
    const key = `${gameIdRef.current}:${history.length}`
    if (enginePendingRef.current === key) return
    enginePendingRef.current = key
    const id = gameIdRef.current

    // Bots that resign do so probabilistically once the game is clearly gone,
    // so it doesn't feel scripted.
    const botColor = color === 'w' ? 'b' : 'w'
    const deficit = materialDeficit(chessRef.current, botColor)
    const plies = chessRef.current.history().length
    const gone =
      (bot.resigns === 'early' && deficit >= 7 && plies >= 20) ||
      (bot.resigns === 'hopeless' && deficit >= 12 && plies >= 24)
    if (gone && Math.random() < 0.25) {
      finish('win', `${bot.name} resigns.`)
      return
    }

    void (async () => {
      // A pause on top of engine time so replies don't feel instant. It
      // scales with the bot's temperament and the pace, and all of it comes
      // off the bot's clock — slow bots really do flag at bullet.
      const speed = bot.speed ?? 'steady'
      const base = tc.category === 'rapid' ? 300 : 120
      const mult = speed === 'fast' ? 0.45 : speed === 'slow' ? 2.2 : 1
      const pauseMs = mult * (base + Math.random() * base * 1.6)
      const movetime = Math.min(bot.movetimeMs, botMovetimeCap(tc.category))
      const pause = new Promise((r) => setTimeout(r, pauseMs))
      let san = bookMove(chessRef.current, bot.lines)
      if (!san && bot.wildPct && Math.random() * 100 < bot.wildPct) {
        // Bottom-ladder bots sometimes just play something: even Skill
        // Level 0 is too strong down there without the occasional wild move.
        const legal = chessRef.current.moves()
        san = legal[Math.floor(Math.random() * legal.length)]
      }
      if (!san) {
        san = (await engineRef.current!.play(chessRef.current.fen(), movetime)).san
      }
      await pause
      if (id !== gameIdRef.current) return
      chessRef.current.move(san)
      punchClock()
      sync()
      checkGameOver()
    })()
  }, [userTurn, finished, history.length, chess, bot, color, tc.category, finish, punchClock, sync, checkGameOver])

  const tryUserMove = useCallback(
    (from: string, to: string): boolean => {
      const c = chessRef.current
      if (finishedRef.current || c.isGameOver() || c.turn() !== color) return false
      try {
        c.move({ from, to, promotion: 'q' })
      } catch {
        return false
      }
      punchClock()
      sync()
      checkGameOver()
      return true
    },
    [color, punchClock, sync, checkGameOver],
  )

  const showDotsFor = useCallback((square: string) => {
    const moves = chessRef.current.moves({ square: square as Square, verbose: true })
    const dots: Record<string, CSSProperties> = {}
    for (const m of moves) dots[m.to] = m.captured ? CAPTURE_STYLE : DOT_STYLE
    setMoveDots(dots)
  }, [])

  const onSquareClick = useCallback(
    (square: string) => {
      if (!userTurn) return
      if (selectedSquare && tryUserMove(selectedSquare, square)) return
      const piece = chessRef.current.get(square as Square)
      if (piece && piece.color === color && square !== selectedSquare) {
        setSelectedSquare(square)
        showDotsFor(square)
      } else {
        setSelectedSquare(null)
        setMoveDots({})
      }
    },
    [userTurn, selectedSquare, tryUserMove, color, showDotsFor],
  )

  const onPieceDragBegin = useCallback(
    (_piece: string, square: string) => {
      if (userTurn) showDotsFor(square)
    },
    [userTurn, showDotsFor],
  )

  function resign() {
    finish('loss', 'You resigned.')
  }

  function requestExit() {
    // Leaving a live game counts as a resignation, like online play.
    // Before anything has really happened, just leave.
    if (finishedRef.current || chessRef.current.history().length < 2) onExit()
    else setConfirmExit(true)
  }

  // Dev-only hook so the game can be driven from the console / e2e scripts.
  const tryUserMoveRef = useRef(tryUserMove)
  useEffect(() => {
    tryUserMoveRef.current = tryUserMove
  })
  useEffect(() => {
    if (!import.meta.env.DEV) return
    const w = window as unknown as Record<string, unknown>
    w.__grind = {
      san: (san: string) => {
        const m = chessRef.current.moves({ verbose: true }).find((x) => x.san === san)
        return m ? tryUserMoveRef.current(m.from, m.to) : false
      },
      fen: () => chessRef.current.fen(),
      history: () => chessRef.current.history(),
      clocks: () => ({ ...clocksRef.current }),
      setClocks: (w2: number, b: number) => {
        clocksRef.current = { w: w2, b }
        setClocks({ ...clocksRef.current })
      },
      resign: () => finish('loss', 'You resigned.'),
    }
    return () => {
      delete w.__grind
    }
  }, [finish])

  const movePairs = useMemo(() => {
    const pairs: { num: number; white: string; black: string | null }[] = []
    for (let i = 0; i < history.length; i += 2) {
      pairs.push({ num: i / 2 + 1, white: history[i], black: history[i + 1] ?? null })
    }
    return pairs
  }, [history])

  const squareStyles: Record<string, CSSProperties> = {
    ...moveDots,
    ...(selectedSquare ? { [selectedSquare]: SELECTED_STYLE } : {}),
  }

  const botColor = color === 'w' ? 'b' : 'w'
  const clockRunning = (side: 'w' | 'b') =>
    !finished && !chess.isGameOver() && chess.turn() === side && turnStartRef.current !== null

  return (
    <div className="game">
      <div className="board-col">
        <div className="player-bar">
          <span className="avatar">{bot.avatar}</span>
          <span className="player-name">
            {bot.name} <span className="muted">({bot.rating})</span>
          </span>
          <div className="mode-chip mode-free">
            {tc.label} · {tc.category}
          </div>
          <Clock ms={clocks[botColor]} running={clockRunning(botColor)} />
        </div>
        <div className="board-row">
          <div className="board-wrap">
            <Chessboard
              position={fen}
              onPieceDrop={tryUserMove}
              boardOrientation={color === 'w' ? 'white' : 'black'}
              autoPromoteToQueen
              arePiecesDraggable={userTurn}
              onSquareClick={onSquareClick}
              onPieceDragBegin={onPieceDragBegin}
              customSquareStyles={squareStyles}
              customLightSquareStyle={LIGHT_SQUARE}
              customDarkSquareStyle={DARK_SQUARE}
            />
          </div>
        </div>
        <div className="player-bar">
          <span className="avatar">🧑‍🚀</span>
          <span className="player-name">
            You <span className="muted">({myRatingRef.current})</span>
          </span>
          <Clock ms={clocks[color]} running={clockRunning(color)} />
        </div>

        {confirmExit && !finished && (
          <div className="banner warn">
            <p>Leaving counts as a resignation.</p>
            <div className="row">
              <button className="primary" onClick={() => setConfirmExit(false)}>
                Keep playing
              </button>
              <button
                onClick={() => {
                  finish('loss', 'You resigned.')
                }}
              >
                Resign
              </button>
            </div>
          </div>
        )}

        {finished && (
          <div className={`banner ${finished.result === 'win' ? 'success' : finished.result === 'draw' ? 'info' : 'warn'}`}>
            <p>
              <strong>{finished.text}</strong>{' '}
              <span className={`grind-delta ${finished.delta >= 0 ? 'up' : 'down'}`}>
                {finished.delta >= 0 ? '+' : ''}
                {finished.delta}
              </span>{' '}
              <span className="muted">→ {finished.rating}</span>
            </p>
            <div className="row">
              <button className="primary" onClick={onNext}>
                Next match
              </button>
              <button onClick={onExit}>Lobby</button>
            </div>
          </div>
        )}
      </div>

      <div className="side-col">
        <div className="panel opening-info">
          <div className="opening-info-head">
            <span className="opening-info-title">
              {bot.avatar} {bot.name} ({bot.rating})
            </span>
            <span className="muted">
              {tc.label} · {tc.category}
            </span>
          </div>
          <p className="move-note">
            No hints, no takebacks, no eval bar. First move is free; after that the clock runs.
          </p>
        </div>

        <div className="score-sheet">
          {movePairs.length === 0 && (
            <span className="empty">{userTurn ? 'Your move.' : `${bot.name} is thinking…`}</span>
          )}
          {movePairs.length > 0 && (
            <table>
              <thead>
                <tr>
                  <th className="mv-num" aria-label="Move number" />
                  <th>White</th>
                  <th>Black</th>
                </tr>
              </thead>
              <tbody>
                {movePairs.map((p) => (
                  <tr key={p.num}>
                    <td className="mv-num">{p.num}</td>
                    <td>{figurine(p.white)}</td>
                    <td>{p.black ? figurine(p.black) : ''}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="panel row">
          <button onClick={resign} disabled={!!finished || history.length < 2}>
            Resign
          </button>
          <button onClick={requestExit}>Exit</button>
        </div>
      </div>
    </div>
  )
}
