import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { Chess, type Move, type Square } from 'chess.js'
import { Chessboard } from 'react-chessboard'
import { UciEngine, type Analysis } from '../engine/uci'
import { buildPositionBook, computeBookState, findTranspositions } from '../book/positions'
import type { GameConfig } from './Setup'
import {
  ANALYSIS_DEPTH,
  ENGINE_LEVELS,
  INACCURACY_THRESHOLD_CP,
  OPENING_PLY_LIMIT,
  QUIET_MIN_PLIES,
  QUIET_SPREAD_CP,
} from '../config'
import { fireConfetti } from '../confetti'

type Banner =
  | { kind: 'deviation'; played: string; expected: { san: string; label: string | null }[] }
  | { kind: 'inaccuracy'; played: string; best: string; lossCp: number }

const SELECTED_STYLE: CSSProperties = { background: 'rgba(201, 143, 61, 0.55)' }
const DOT_STYLE: CSSProperties = {
  background: 'radial-gradient(circle, rgba(20, 15, 10, 0.28) 25%, transparent 27%)',
}
const CAPTURE_STYLE: CSSProperties = {
  background: 'radial-gradient(circle, transparent 58%, rgba(20, 15, 10, 0.28) 60%)',
}

export function Game({ config, onExit }: { config: GameConfig; onExit: () => void }) {
  const level = ENGINE_LEVELS[config.levelIdx]
  const chessRef = useRef(new Chess())
  const opponentRef = useRef<UciEngine | null>(null)
  const analystRef = useRef<UciEngine | null>(null)
  const gameIdRef = useRef(0)
  const enginePendingRef = useRef<string | null>(null)
  const analysisCacheRef = useRef<{ fen: string; promise: Promise<Analysis> } | null>(null)
  // Rolled once per game: does the bot stick to prepared lines this game?
  const botInBookRef = useRef(Math.random() * 100 < config.bookAdherencePct)

  const [fen, setFen] = useState(chessRef.current.fen())
  const [history, setHistory] = useState<string[]>([])
  const [banner, setBanner] = useState<Banner | null>(null)
  const [checking, setChecking] = useState(false)
  const [hint, setHint] = useState<string | null>(null)
  const [selectedSquare, setSelectedSquare] = useState<string | null>(null)
  const [moveDots, setMoveDots] = useState<Record<string, CSSProperties>>({})
  const [openingDone, setOpeningDone] = useState(false)
  const [celebration, setCelebration] = useState<string | null>(null)
  const celebratedRef = useRef(false)
  const celebrationTimerRef = useRef<number | null>(null)

  const book = useMemo(() => buildPositionBook(config.openings), [config.openings])
  const bookState = useMemo(() => computeBookState(book, history), [book, history])

  const chess = chessRef.current
  const gameOver = chess.isGameOver()
  const userTurn = chess.turn() === config.color && !gameOver
  const inOpening = history.length < OPENING_PLY_LIMIT

  // Moves that would steer an out-of-book game into a prepared position.
  const transpositions = useMemo(() => {
    if (bookState.inBook || gameOver || !userTurn) return []
    return findTranspositions(book, fen)
  }, [book, bookState.inBook, gameOver, userTurn, fen])

  const sync = useCallback(() => {
    setFen(chessRef.current.fen())
    setHistory([...chessRef.current.history()])
    setHint(null)
    setSelectedSquare(null)
    setMoveDots({})
  }, [])

  // Create engines once per mounted game.
  useEffect(() => {
    const opponent = new UciEngine()
    const analyst = new UciEngine()
    void opponent.setOptions({ 'Skill Level': level.skill })
    void analyst.setOptions({ MultiPV: 3 })
    opponentRef.current = opponent
    analystRef.current = analyst
    return () => {
      gameIdRef.current++
      enginePendingRef.current = null
      analysisCacheRef.current = null
      opponent.terminate()
      analyst.terminate()
    }
  }, [level.skill])

  const celebrate = useCallback((message: string) => {
    if (celebratedRef.current) return
    celebratedRef.current = true
    setOpeningDone(true)
    setCelebration(message)
    fireConfetti()
    if (celebrationTimerRef.current) window.clearTimeout(celebrationTimerRef.current)
    celebrationTimerRef.current = window.setTimeout(() => setCelebration(null), 8000)
  }, [])

  // Completed an entire prepared line (by any move order).
  useEffect(() => {
    if (bookState.completedLabel && !gameOver) {
      celebrate(`Line complete — you reached the end of ${bookState.completedLabel}!`)
    }
  }, [bookState.completedLabel, gameOver, celebrate])

  // Survived the whole opening phase out of book without the position settling.
  useEffect(() => {
    if (history.length >= OPENING_PLY_LIMIT && !gameOver && !bookState.inBook) {
      celebrate('You made it through the opening — free play from here!')
    }
  }, [history.length, gameOver, bookState.inBook, celebrate])

  const getAnalysis = useCallback((positionFen: string): Promise<Analysis> => {
    const cached = analysisCacheRef.current
    if (cached && cached.fen === positionFen) return cached.promise
    const promise = analystRef.current!.analyze(positionFen, ANALYSIS_DEPTH, 3)
    analysisCacheRef.current = { fen: positionFen, promise }
    return promise
  }, [])

  // Opponent's move: follow the book (if this game's roll says so), steer
  // back into it via a transposition when possible, otherwise ask the engine.
  useEffect(() => {
    if (userTurn || gameOver || banner || checking) return
    const key = `${gameIdRef.current}:${history.length}`
    if (enginePendingRef.current === key) return
    enginePendingRef.current = key
    const id = gameIdRef.current
    let candidates: string[] = []
    if (botInBookRef.current) {
      if (bookState.entry && bookState.entry.moves.size > 0) {
        candidates = [...bookState.entry.moves.keys()]
      } else if (!bookState.inBook) {
        candidates = findTranspositions(book, chessRef.current.fen()).map((t) => t.san)
      }
    }
    void (async () => {
      let san: string | null = null
      if (candidates.length > 0) {
        // Book keys ignore en passant, so verify legality before trusting one.
        const legal = new Set(chessRef.current.moves())
        const playable = candidates.filter((c) => legal.has(c))
        if (playable.length > 0) {
          san = playable[Math.floor(Math.random() * playable.length)]
          await new Promise((r) => setTimeout(r, 400 + Math.random() * 500))
        }
      }
      if (!san) {
        san = (await opponentRef.current!.play(chessRef.current.fen(), level.movetimeMs)).san
      }
      if (id !== gameIdRef.current) return
      chessRef.current.move(san)
      sync()
    })()
  }, [userTurn, gameOver, banner, checking, history.length, bookState, book, level.movetimeMs, sync])

  // Pre-analyze out-of-book positions so the check after the user's move is instant.
  useEffect(() => {
    if (userTurn && !bookState.inBook && inOpening && !openingDone && !banner) void getAnalysis(fen)
  }, [userTurn, bookState.inBook, inOpening, openingDone, banner, fen, getAnalysis])

  const runPrinciplesCheck = useCallback(
    async (prevFen: string, move: Move) => {
      setChecking(true)
      const id = gameIdRef.current
      try {
        const analysis = await getAnalysis(prevFen)
        const uci = move.from + move.to + (move.promotion ?? '')
        const listed = analysis.lines.find((l) => l.uci === uci)
        let lossCp: number
        if (listed) {
          lossCp = analysis.best.scoreCp - listed.scoreCp
        } else {
          const after = await analystRef.current!.analyze(chessRef.current.fen(), ANALYSIS_DEPTH - 2, 1)
          lossCp = analysis.best.scoreCp + after.best.scoreCp
        }
        if (id !== gameIdRef.current) return
        if (lossCp >= INACCURACY_THRESHOLD_CP && analysis.best.san !== move.san) {
          setBanner({ kind: 'inaccuracy', played: move.san, best: analysis.best.san, lossCp })
        } else {
          // Move passed. If the engine's top moves are all roughly equal, the
          // position has settled and the opening is behind us.
          const lines = analysis.lines
          const spread = lines.length >= 3 ? lines[0].scoreCp - lines[lines.length - 1].scoreCp : Infinity
          if (chessRef.current.history().length >= QUIET_MIN_PLIES && spread <= QUIET_SPREAD_CP) {
            celebrate('The position has settled — every reasonable move is fine now. Opening survived!')
          }
        }
      } finally {
        if (id === gameIdRef.current) setChecking(false)
      }
    },
    [getAnalysis, celebrate],
  )

  const tryUserMove = useCallback(
    (from: string, to: string): boolean => {
      if (!userTurn || banner || checking) return false
      const prevFen = chessRef.current.fen()
      const prevBook = bookState
      let move: Move
      try {
        move = chessRef.current.move({ from, to, promotion: 'q' })
      } catch {
        return false
      }
      sync()
      const nowInBook = computeBookState(book, chessRef.current.history()).entry !== null
      if (prevBook.inBook && prevBook.entry) {
        // A move that lands in a book position (even of a different line) is
        // never a deviation — that's a transposition, the whole point.
        if (!prevBook.entry.moves.has(move.san) && !nowInBook) {
          setBanner({
            kind: 'deviation',
            played: move.san,
            expected: [...prevBook.entry.moves.entries()].map(([san, label]) => ({ san, label })),
          })
        }
      } else if (!nowInBook && !openingDone && chessRef.current.history().length <= OPENING_PLY_LIMIT) {
        void runPrinciplesCheck(prevFen, move)
      }
      return true
    },
    [userTurn, banner, checking, bookState, book, openingDone, sync, runPrinciplesCheck],
  )

  const showDotsFor = useCallback(
    (square: string) => {
      const moves = chessRef.current.moves({ square: square as Square, verbose: true })
      const dots: Record<string, CSSProperties> = {}
      for (const m of moves) dots[m.to] = m.captured ? CAPTURE_STYLE : DOT_STYLE
      setMoveDots(dots)
    },
    [],
  )

  const onSquareClick = useCallback(
    (square: string) => {
      if (!userTurn || banner || checking) return
      if (selectedSquare && tryUserMove(selectedSquare, square)) return
      const piece = chessRef.current.get(square as Square)
      if (piece && piece.color === config.color && square !== selectedSquare) {
        setSelectedSquare(square)
        showDotsFor(square)
      } else {
        setSelectedSquare(null)
        setMoveDots({})
      }
    },
    [userTurn, banner, checking, selectedSquare, tryUserMove, config.color, showDotsFor],
  )

  const onPieceDragBegin = useCallback(
    (_piece: string, square: string) => {
      if (userTurn && !banner && !checking) showDotsFor(square)
    },
    [userTurn, banner, checking, showDotsFor],
  )

  // Dev-only hook so the game can be driven from the console / e2e scripts.
  useEffect(() => {
    if (!import.meta.env.DEV) return
    const w = window as unknown as Record<string, unknown>
    w.__game = {
      san: (san: string) => {
        const m = chessRef.current.moves({ verbose: true }).find((x) => x.san === san)
        return m ? tryUserMove(m.from, m.to) : false
      },
      fen: () => chessRef.current.fen(),
      history: () => chessRef.current.history(),
    }
    return () => {
      delete w.__game
    }
  }, [tryUserMove])

  function undoBannerMove() {
    chessRef.current.undo()
    sync()
    setBanner(null)
  }

  function keepBannerMove() {
    setBanner(null)
  }

  function undoLastMoves() {
    chessRef.current.undo()
    chessRef.current.undo()
    sync()
  }

  function newGame() {
    gameIdRef.current++
    enginePendingRef.current = null
    analysisCacheRef.current = null
    chessRef.current = new Chess()
    setBanner(null)
    setChecking(false)
    setOpeningDone(false)
    setCelebration(null)
    celebratedRef.current = false
    botInBookRef.current = Math.random() * 100 < config.bookAdherencePct
    sync()
  }

  async function showHint() {
    if (bookState.inBook && bookState.entry) {
      const options = [...bookState.entry.moves.keys()]
      setHint(`Repertoire: ${options.join(' or ')}`)
    } else if (transpositions.length > 0) {
      setHint(`Transpose with ${transpositions.map((t) => `${t.san} (${t.label})`).join(' or ')}`)
    } else {
      setHint('Thinking…')
      const id = gameIdRef.current
      const analysis = await getAnalysis(chessRef.current.fen())
      if (id === gameIdRef.current) setHint(`Engine suggests: ${analysis.best.san}`)
    }
  }

  const mode = bookState.inBook ? 'book' : openingDone ? 'done' : inOpening ? 'principles' : 'free'
  const modeText =
    mode === 'book'
      ? `In book${bookState.transposed ? ' (transposed)' : ''}${bookState.lastLabel ? ` — ${bookState.lastLabel}` : ''}`
      : mode === 'done'
        ? 'Opening complete — free play'
        : mode === 'principles'
          ? `Out of book — opening principles${bookState.lastLabel ? ` (was: ${bookState.lastLabel})` : ''}`
          : 'Middlegame — free play'

  const resultText = gameOver
    ? chess.isCheckmate()
      ? chess.turn() === config.color
        ? `Checkmate — you lose.`
        : `Checkmate — you win!`
      : chess.isStalemate()
        ? 'Draw by stalemate.'
        : chess.isThreefoldRepetition()
          ? 'Draw by repetition.'
          : chess.isInsufficientMaterial()
            ? 'Draw — insufficient material.'
            : 'Draw.'
    : null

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
        <div className={`mode-chip mode-${mode}`}>{modeText}</div>
        <div className="board-wrap">
          <Chessboard
            position={fen}
            onPieceDrop={tryUserMove}
            boardOrientation={config.color === 'w' ? 'white' : 'black'}
            autoPromoteToQueen
            arePiecesDraggable={userTurn && !banner && !checking}
            onSquareClick={onSquareClick}
            onPieceDragBegin={onPieceDragBegin}
            customSquareStyles={squareStyles}
          />
        </div>

        {transpositions.length > 0 && !banner && !gameOver && (
          <div className="banner transpose">
            ↪ Steer into your book:{' '}
            {transpositions.slice(0, 3).map((t, i) => (
              <span key={t.san}>
                {i > 0 && ' / '}
                <strong>{t.san}</strong> ({t.label})
              </span>
            ))}
          </div>
        )}

        {banner?.kind === 'deviation' && (
          <div className="banner warn">
            <p>
              <strong>{banner.played}</strong> leaves your repertoire. Book here:{' '}
              {banner.expected.map((e, i) => (
                <span key={e.san}>
                  {i > 0 && ' / '}
                  <strong>{e.san}</strong>
                  {e.label ? ` (${e.label})` : ''}
                </span>
              ))}
            </p>
            <div className="row">
              <button className="primary" onClick={undoBannerMove}>
                Undo — try again
              </button>
              <button onClick={keepBannerMove}>Keep my move</button>
            </div>
          </div>
        )}

        {banner?.kind === 'inaccuracy' && (
          <div className="banner warn">
            <p>
              <strong>{banner.played}</strong> loses ground ({(banner.lossCp / 100).toFixed(1)} pawns). Engine prefers{' '}
              <strong>{banner.best}</strong>.
            </p>
            <div className="row">
              <button className="primary" onClick={undoBannerMove}>
                Undo — try again
              </button>
              <button onClick={keepBannerMove}>Keep my move</button>
            </div>
          </div>
        )}

        {celebration && <div className="banner success">🎉 {celebration}</div>}
        {checking && <div className="banner info">Checking your move against opening principles…</div>}
        {resultText && (
          <div className="banner info">
            <p>{resultText}</p>
            <div className="row">
              <button className="primary" onClick={newGame}>
                Play again
              </button>
            </div>
          </div>
        )}
        {hint && !banner && <div className="banner info">{hint}</div>}
      </div>

      <div className="side-col">
        <div className="panel">
          <div className="panel-row">
            <span className="label">Opponent</span>
            <span>{level.label}</span>
          </div>
          <div className="panel-row">
            <span className="label">Repertoire</span>
            <span>{config.openings.length > 0 ? config.openings.map((o) => o.name).join(', ') : 'None (principles only)'}</span>
          </div>
        </div>

        <div className="panel moves">
          {movePairs.length === 0 && <span className="muted">{userTurn ? 'Your move.' : 'Engine is thinking…'}</span>}
          <table>
            <tbody>
              {movePairs.map((p) => (
                <tr key={p.num}>
                  <td className="muted">{p.num}.</td>
                  <td>{p.white}</td>
                  <td>{p.black ?? ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="panel row">
          <button onClick={showHint} disabled={!userTurn || !!banner}>
            Hint
          </button>
          <button onClick={undoLastMoves} disabled={!userTurn || !!banner || checking || history.length < 2}>
            Undo
          </button>
          <button onClick={newGame}>New game</button>
          <button onClick={onExit}>Settings</button>
        </div>
      </div>
    </div>
  )
}
