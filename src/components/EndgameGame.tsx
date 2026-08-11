import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { Chess, type Square } from 'chess.js'
import { Chessboard } from 'react-chessboard'
import { UciEngine } from '../engine/uci'
import { generatePosition, stageForStreak, stageLabel, STAGES, type EndgameStage } from '../endgames/positions'
import { loadBestStreak, saveBestStreak } from '../endgames/streak'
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

/** Analysis depth for the blunder check — positions have ≤4 pieces, so this is fast. */
const ENDGAME_DEPTH = 14
/** Below this (white-perspective cp) after your move, the win is gone — run over. */
const WIN_THRESHOLD_CP = 100
/** A generated position must evaluate at least this well to be served. */
const VERIFY_MIN_CP = 300
/** The defender plays full strength; it only needs a short think with this little material. */
const DEFENDER_MOVETIME_MS = 250

type Phase = 'loading' | 'playing' | 'checking' | 'solved' | 'failed'

export function EndgameGame({ onExit }: { onExit: () => void }) {
  const chessRef = useRef(new Chess())
  const defenderRef = useRef<UciEngine | null>(null)
  const analystRef = useRef<UciEngine | null>(null)
  const gameIdRef = useRef(0)
  const streakRef = useRef(0)

  const [fen, setFen] = useState(chessRef.current.fen())
  const [history, setHistory] = useState<string[]>([])
  const [phase, setPhase] = useState<Phase>('loading')
  const [stage, setStage] = useState<EndgameStage>(STAGES[0])
  const [streak, setStreak] = useState(0)
  const [best, setBest] = useState(loadBestStreak)
  const [failText, setFailText] = useState<string | null>(null)
  const [hint, setHint] = useState<string | null>(null)
  const [selectedSquare, setSelectedSquare] = useState<string | null>(null)
  const [moveDots, setMoveDots] = useState<Record<string, CSSProperties>>({})

  const userTurn = phase === 'playing' && chessRef.current.turn() === 'w'

  const sync = useCallback(() => {
    setFen(chessRef.current.fen())
    setHistory([...chessRef.current.history()])
    setHint(null)
    setSelectedSquare(null)
    setMoveDots({})
  }, [])

  const loadNext = useCallback(
    async (forStreak: number) => {
      const id = ++gameIdRef.current
      setPhase('loading')
      setFailText(null)
      const nextStage = stageForStreak(forStreak)
      // Generation is cheap; the engine confirms the position is winning
      // (all-piece stages always are — this mostly filters drawn pawn endings).
      let chosen: string | null = null
      for (let i = 0; i < 40 && !chosen; i++) {
        const candidate = generatePosition(nextStage)
        const a = await analystRef.current!.analyze(candidate, ENDGAME_DEPTH, 1)
        if (id !== gameIdRef.current) return
        if (a.best.scoreCp >= VERIFY_MIN_CP) chosen = candidate
      }
      chessRef.current = new Chess(chosen ?? generatePosition(nextStage))
      setStage(nextStage)
      sync()
      setPhase('playing')
    },
    [sync],
  )

  useEffect(() => {
    const defender = new UciEngine()
    const analyst = new UciEngine()
    defenderRef.current = defender
    analystRef.current = analyst
    void loadNext(streakRef.current)
    return () => {
      gameIdRef.current++
      defender.terminate()
      analyst.terminate()
    }
  }, [loadNext])

  const endRun = useCallback((text: string) => {
    setFailText(text)
    setPhase('failed')
  }, [])

  const solved = useCallback(() => {
    const next = ++streakRef.current
    setStreak(next)
    setPhase('solved')
    fireConfetti()
    if (next > loadBestStreak()) {
      saveBestStreak(next)
      setBest(next)
    }
    const id = gameIdRef.current
    window.setTimeout(() => {
      if (id === gameIdRef.current) void loadNext(next)
    }, 1400)
  }, [loadNext])

  const checkThenReply = useCallback(
    async (prevFen: string) => {
      const id = gameIdRef.current
      setPhase('checking')
      const afterFen = chessRef.current.fen()
      const after = await analystRef.current!.analyze(afterFen, ENDGAME_DEPTH, 1)
      if (id !== gameIdRef.current) return
      // Black to move after your move, so flip to White's perspective.
      const whiteCp = -after.best.scoreCp
      if (whiteCp < WIN_THRESHOLD_CP) {
        const before = await analystRef.current!.analyze(prevFen, ENDGAME_DEPTH, 1).catch(() => null)
        if (id !== gameIdRef.current) return
        endRun(before ? `The win slipped away — ${before.best.san} kept it.` : 'The win slipped away.')
        return
      }
      const reply = await defenderRef.current!.play(afterFen, DEFENDER_MOVETIME_MS)
      if (id !== gameIdRef.current) return
      chessRef.current.move(reply.san)
      sync()
      const c = chessRef.current
      if (c.isCheckmate()) endRun('Checkmated.')
      else if (c.isStalemate()) endRun('Stalemate.')
      else if (c.isDraw()) endRun('Draw.')
      else setPhase('playing')
    },
    [endRun, sync],
  )

  const tryUserMove = useCallback(
    (from: string, to: string): boolean => {
      if (phase !== 'playing' || chessRef.current.turn() !== 'w') return false
      const prevFen = chessRef.current.fen()
      try {
        chessRef.current.move({ from, to, promotion: 'q' })
      } catch {
        return false
      }
      sync()
      const c = chessRef.current
      if (c.isCheckmate()) solved()
      else if (c.isStalemate()) endRun('Stalemate.')
      else if (c.isDraw()) endRun('Draw.')
      else void checkThenReply(prevFen)
      return true
    },
    [phase, sync, solved, endRun, checkThenReply],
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
      if (piece && piece.color === 'w' && square !== selectedSquare) {
        setSelectedSquare(square)
        showDotsFor(square)
      } else {
        setSelectedSquare(null)
        setMoveDots({})
      }
    },
    [userTurn, selectedSquare, tryUserMove, showDotsFor],
  )

  const onPieceDragBegin = useCallback(
    (_piece: string, square: string) => {
      if (userTurn) showDotsFor(square)
    },
    [userTurn, showDotsFor],
  )

  function newRun() {
    streakRef.current = 0
    setStreak(0)
    void loadNext(0)
  }

  async function showHint() {
    setHint('Thinking…')
    const id = gameIdRef.current
    const analysis = await analystRef.current!.analyze(chessRef.current.fen(), ENDGAME_DEPTH, 1)
    if (id === gameIdRef.current) setHint(`Engine suggests: ${figurine(analysis.best.san)}`)
  }

  // Dev-only hook so the trainer can be driven from the console / e2e scripts.
  // Registered once and routed through refs so a held reference never goes stale.
  const tryUserMoveRef = useRef(tryUserMove)
  const phaseRef = useRef(phase)
  useEffect(() => {
    tryUserMoveRef.current = tryUserMove
    phaseRef.current = phase
  })
  useEffect(() => {
    if (!import.meta.env.DEV) return
    const w = window as unknown as Record<string, unknown>
    w.__endgame = {
      san: (san: string) => {
        const m = chessRef.current.moves({ verbose: true }).find((x) => x.san === san)
        return m ? tryUserMoveRef.current(m.from, m.to) : false
      },
      fen: () => chessRef.current.fen(),
      moves: () => chessRef.current.moves(),
      load: (f: string) => {
        chessRef.current = new Chess(f)
        sync()
        setPhase('playing')
      },
      phase: () => phaseRef.current,
      streak: () => streakRef.current,
      next: (n: number) => {
        streakRef.current = n
        setStreak(n)
        void loadNext(n)
      },
    }
    return () => {
      delete w.__endgame
    }
  }, [sync, loadNext])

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

  return (
    <div className="game">
      <div className="board-col">
        <div className="player-bar">
          <span className="avatar">🐟</span>
          <span className="player-name">
            Stockfish <span className="muted">(defending)</span>
          </span>
          <div className="mode-chip mode-free">{stageLabel(stage)}</div>
        </div>
        <div className="board-row">
          <div className="board-wrap">
            <Chessboard
              position={phase === 'loading' ? {} : fen}
              onPieceDrop={tryUserMove}
              boardOrientation="white"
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
          <span className="player-name">You</span>
          <div className="mode-chip mode-book">
            {streak} mate{streak === 1 ? '' : 's'} · best {best}
          </div>
        </div>

        {phase === 'loading' && <div className="banner info">Setting up the next position…</div>}
        {phase === 'solved' && <div className="banner success">🎉 Checkmate! Next position…</div>}
        {phase === 'failed' && (
          <div className="banner warn">
            <p>
              <strong>
                Run over — {streak} mate{streak === 1 ? '' : 's'}.
              </strong>{' '}
              {failText}
            </p>
            <div className="row">
              <button className="primary" onClick={newRun}>
                New run
              </button>
              <button onClick={onExit}>Exit</button>
            </div>
          </div>
        )}
        {hint && phase === 'playing' && <div className="banner info">{hint}</div>}
      </div>

      <div className="side-col">
        <div className="panel opening-info">
          <div className="opening-info-head">
            <span className="opening-info-title">{stageLabel(stage)}</span>
            <span className="muted">mate to advance</span>
          </div>
          <p className="opening-ideas">{stage.tip}</p>
          <p className="move-note">
            Checkmate moves you on. Stalemate, any draw, or letting the win slip ends the run. No timer.
          </p>
        </div>

        <div className="score-sheet">
          {movePairs.length === 0 && <span className="empty">{userTurn ? 'Your move.' : 'Setting up…'}</span>}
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
          <button onClick={showHint} disabled={!userTurn}>
            Hint
          </button>
          <button onClick={newRun} disabled={phase === 'loading'}>
            New run
          </button>
          <button onClick={onExit}>Exit</button>
        </div>
      </div>
    </div>
  )
}
