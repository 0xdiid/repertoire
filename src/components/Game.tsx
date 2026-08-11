import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { Chess, type Move, type Square } from 'chess.js'
import { Chessboard } from 'react-chessboard'
import { UciEngine, type Analysis } from '../engine/uci'
import { buildPositionBook, computeBookState, findTranspositions } from '../book/positions'
import type { GameConfig } from './Setup'
import {
  ANALYSIS_DEPTH,
  BOOK_DEVIATION_PCT,
  ENGINE_LEVELS,
  INACCURACY_THRESHOLD_CP,
  OPENING_PLY_LIMIT,
  QUIET_MIN_PLIES,
  QUIET_SPREAD_CP,
} from '../config'
import { fireConfetti } from '../confetti'
import { figurine } from './notation'

type Banner =
  | { kind: 'deviation'; played: string; expected: { san: string; label: string | null; note: string | null }[] }
  | { kind: 'inaccuracy'; played: string; best: string; lossCp: number }

const SELECTED_STYLE: CSSProperties = { background: 'rgba(235, 205, 99, 0.55)' }
const LIGHT_SQUARE: Record<string, string> = { backgroundColor: '#e3d3ae' }
const DARK_SQUARE: Record<string, string> = { backgroundColor: '#5f7d54' }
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
  const analysisCacheRef = useRef<Map<string, Promise<Analysis>>>(new Map())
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
      analysisCacheRef.current.clear()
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
    const cache = analysisCacheRef.current
    const cached = cache.get(positionFen)
    if (cached) return cached
    const promise = analystRef.current!.analyze(positionFen, ANALYSIS_DEPTH, 3)
    cache.set(positionFen, promise)
    if (cache.size > 16) cache.delete(cache.keys().next().value!)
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
    // Even a book-following bot occasionally leaves the line mid-way, so
    // prepared lines don't always run cleanly to the end.
    if (botInBookRef.current && Math.random() * 100 >= BOOK_DEVIATION_PCT) {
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

  // Evaluation bar: analyze every position; score stored white-perspective.
  const [evalScore, setEvalScore] = useState<{ cp: number; mate?: number } | null>(null)
  useEffect(() => {
    const c = chessRef.current
    if (c.isGameOver()) {
      if (c.isCheckmate()) setEvalScore({ cp: c.turn() === 'w' ? -10000 : 10000, mate: 0 })
      else setEvalScore({ cp: 0 })
      return
    }
    const id = gameIdRef.current
    let stale = false
    void getAnalysis(fen).then((a) => {
      if (stale || id !== gameIdRef.current) return
      const whiteToMove = fen.split(' ')[1] === 'w'
      setEvalScore({
        cp: whiteToMove ? a.best.scoreCp : -a.best.scoreCp,
        mate: a.best.mate === undefined ? undefined : whiteToMove ? a.best.mate : -a.best.mate,
      })
    })
    return () => {
      stale = true
    }
  }, [fen, getAnalysis])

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
      if (banner || checking) return false
      const c = chessRef.current
      if (c.isGameOver() || c.turn() !== config.color) return false
      const prevFen = c.fen()
      // Derive book state from the live game, not render state: a stale
      // closure would otherwise diagnose the move against an old position.
      const prevBook = computeBookState(book, c.history())
      let move: Move
      try {
        move = c.move({ from, to, promotion: 'q' })
      } catch {
        return false
      }
      sync()
      const nowInBook = computeBookState(book, c.history()).entry !== null
      if (prevBook.inBook && prevBook.entry) {
        // A move that lands in a book position (even of a different line) is
        // never a deviation — that's a transposition, the whole point.
        if (!prevBook.entry.moves.has(move.san) && !nowInBook) {
          setBanner({
            kind: 'deviation',
            played: move.san,
            expected: [...prevBook.entry.moves.entries()].map(([san, info]) => ({
              san,
              label: info.label,
              note: info.note ?? null,
            })),
          })
        }
      } else if (!nowInBook && !openingDone && chessRef.current.history().length <= OPENING_PLY_LIMIT) {
        void runPrinciplesCheck(prevFen, move)
      }
      return true
    },
    [banner, checking, book, config.color, openingDone, sync, runPrinciplesCheck],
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
  // Registered once and routed through a ref so a held reference never goes stale.
  const tryUserMoveRef = useRef(tryUserMove)
  useEffect(() => {
    tryUserMoveRef.current = tryUserMove
  })
  useEffect(() => {
    if (!import.meta.env.DEV) return
    const w = window as unknown as Record<string, unknown>
    w.__game = {
      san: (san: string) => {
        const m = chessRef.current.moves({ verbose: true }).find((x) => x.san === san)
        return m ? tryUserMoveRef.current(m.from, m.to) : false
      },
      fen: () => chessRef.current.fen(),
      history: () => chessRef.current.history(),
    }
    return () => {
      delete w.__game
    }
  }, [])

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
    analysisCacheRef.current.clear()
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
      const entries = [...bookState.entry.moves.entries()]
      const firstNote = entries[0][1].note
      setHint(`Repertoire: ${entries.map(([san]) => figurine(san)).join(' or ')}${firstNote ? ` — ${firstNote}` : ''}`)
    } else if (transpositions.length > 0) {
      setHint(`Transpose with ${transpositions.map((t) => `${figurine(t.san)} (${t.label})`).join(' or ')}`)
    } else {
      setHint('Thinking…')
      const id = gameIdRef.current
      const analysis = await getAnalysis(chessRef.current.fen())
      if (id === gameIdRef.current) setHint(`Engine suggests: ${figurine(analysis.best.san)}`)
    }
  }

  const mode = bookState.inBook ? 'book' : openingDone ? 'done' : inOpening ? 'principles' : 'free'
  const modeText =
    mode === 'book'
      ? `In book${bookState.transposed ? ' (transposed)' : ''}`
      : mode === 'done'
        ? 'Opening complete'
        : mode === 'principles'
          ? 'Opening principles'
          : 'Free play'

  // Opening info card: what you're playing and why.
  const openingName = bookState.lastLabel?.split(' — ')[0] ?? null
  const lineName = bookState.lastLabel?.split(' — ')[1] ?? null
  const currentOpening = openingName ? config.openings.find((o) => o.name === openingName) : undefined
  const infoCard =
    mode === 'book' && currentOpening
      ? {
          title: currentOpening.name,
          subtitle: lineName,
          text: currentOpening.ideas,
        }
      : mode === 'book'
        ? { title: 'In book', subtitle: null, text: 'Several of your openings are still possible from here.' }
        : mode === 'principles'
          ? {
              title: 'Opening principles',
              subtitle: openingName ? `out of ${openingName} theory` : null,
              text: 'Fight for the center, develop knights and bishops, castle early, and don’t move the same piece twice. Your moves are checked against the engine until the position settles.',
            }
          : {
              title: mode === 'done' ? 'Opening complete' : 'Free play',
              subtitle: openingName,
              text: 'The opening is behind you — the trainer stays quiet from here.',
            }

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

  // Lichess-style win% curve; 50% while the first analysis is pending.
  const whitePct =
    evalScore === null ? 50 : 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * Math.max(-3000, Math.min(3000, evalScore.cp)))) - 1)
  const evalLabel =
    evalScore === null
      ? '…'
      : evalScore.mate !== undefined
        ? evalScore.mate === 0
          ? '#'
          : `M${Math.abs(evalScore.mate)}`
        : (evalScore.cp >= 0 ? '+' : '') + (evalScore.cp / 100).toFixed(1)

  return (
    <div className="game">
      <div className="board-col">
        <div className="player-bar">
          <span className="avatar">{level.avatar}</span>
          <span className="player-name">
            {level.name} <span className="muted">({level.rating})</span>
          </span>
          <div className={`mode-chip mode-${mode}`}>{modeText}</div>
        </div>
        <div className="board-row">
          <div
            className="eval-bar"
            style={{ flexDirection: config.color === 'w' ? 'column' : 'column-reverse' }}
            title={`Eval: ${evalLabel}`}
          >
            <div className="eval-black" style={{ height: `${100 - whitePct}%` }} />
            <span className={`eval-label ${whitePct >= 50 ? 'on-white' : 'on-black'}`}>{evalLabel}</span>
          </div>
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
              customLightSquareStyle={LIGHT_SQUARE}
              customDarkSquareStyle={DARK_SQUARE}
            />
          </div>
        </div>
        <div className="player-bar">
          <span className="avatar">🧑‍🚀</span>
          <span className="player-name">You</span>
        </div>

        {transpositions.length > 0 && !banner && !gameOver && (
          <div className="banner transpose">
            ↪{' '}
            {transpositions.slice(0, 3).map((t, i) => (
              <span key={t.san}>
                {i > 0 && ' / '}
                <strong className="san">{figurine(t.san)}</strong> → {t.label.split(' — ')[0]}
              </span>
            ))}
          </div>
        )}

        {banner?.kind === 'deviation' && (
          <div className="banner warn">
            <p>
              Your repertoire:{' '}
              {banner.expected.slice(0, 3).map((e, i) => (
                <span key={e.san}>
                  {i > 0 && ' or '}
                  <strong className="san">{figurine(e.san)}</strong>
                </span>
              ))}
              {banner.expected[0]?.note && <span className="muted"> — {banner.expected[0].note}</span>}
            </p>
            <div className="row">
              <button className="primary" onClick={undoBannerMove}>
                Undo
              </button>
              <button onClick={keepBannerMove}>Keep</button>
            </div>
          </div>
        )}

        {banner?.kind === 'inaccuracy' && (
          <div className="banner warn">
            <p>
              Better here: <strong className="san">{figurine(banner.best)}</strong>{' '}
              <span className="muted">(−{(banner.lossCp / 100).toFixed(1)})</span>
            </p>
            <div className="row">
              <button className="primary" onClick={undoBannerMove}>
                Undo
              </button>
              <button onClick={keepBannerMove}>Keep</button>
            </div>
          </div>
        )}

        {celebration && <div className="banner success">🎉 {celebration}</div>}
        {checking && <div className="banner info">Checking…</div>}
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
        <div className="panel opening-info">
          <div className="opening-info-head">
            <span className="opening-info-title">{infoCard.title}</span>
            {infoCard.subtitle && <span className="muted">{infoCard.subtitle}</span>}
          </div>
          <p className="opening-ideas">{infoCard.text}</p>
          {bookState.noteMove && (
            <p className="move-note">
              <strong className="san">
                {Math.floor(bookState.noteMove.ply / 2) + 1}
                {bookState.noteMove.ply % 2 === 0 ? '.' : '…'} {figurine(bookState.noteMove.san)}
              </strong>{' '}
              — {bookState.noteMove.note}
            </p>
          )}
        </div>

        <div className="score-sheet">
          {movePairs.length === 0 && <span className="empty">{userTurn ? 'Your move.' : 'Engine is thinking…'}</span>}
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
          <button onClick={showHint} disabled={!userTurn || !!banner}>
            Hint
          </button>
          <button onClick={undoLastMoves} disabled={!userTurn || !!banner || checking || history.length < 2}>
            Undo
          </button>
          <button onClick={newGame}>New game</button>
          <button onClick={onExit}>Setup</button>
        </div>
      </div>
    </div>
  )
}
