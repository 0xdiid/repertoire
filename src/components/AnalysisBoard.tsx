import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { Chess, validateFen, type Color, type PieceSymbol, type Square } from 'chess.js'
import { Chessboard } from 'react-chessboard'
import { UciEngine, type Analysis, type EvalLine } from '../engine/uci'
import { analyzeCounting } from '../counting/analysis'
import { findTactics, type Tactic } from '../counting/tactics'
import { overlayStyles } from '../counting/overlay'
import { ENGINE_LEVELS } from '../config'
import { figurine } from './notation'
import { OverlayLegend, SquareDetail } from './CountingPanels'

const LIGHT_SQUARE: Record<string, string> = { backgroundColor: '#e3d3ae' }
const DARK_SQUARE: Record<string, string> = { backgroundColor: '#5f7d54' }
const SELECTED_STYLE: CSSProperties = { boxShadow: 'inset 0 0 0 4px rgba(235, 205, 99, 0.95)' }
const DOT_STYLE: CSSProperties = {
  background: 'radial-gradient(circle, rgba(20, 15, 10, 0.28) 25%, transparent 27%)',
}
const CAPTURE_STYLE: CSSProperties = {
  background: 'radial-gradient(circle, transparent 58%, rgba(20, 15, 10, 0.28) 60%)',
}
const TACTIC_RING = 'inset 0 0 0 3px rgba(64, 182, 216, 0.85)'
const PREVIEW_RING: CSSProperties = { boxShadow: 'inset 0 0 0 4px #40b6d8' }
const TARGET_RING: CSSProperties = { boxShadow: 'inset 0 0 0 4px rgba(255, 45, 85, 0.95)' }
const TACTIC_ARROW = '#40b6d8'
const TARGET_ARROW = '#ff2d55'

/** MultiPV depth for the lines panel — the lite WASM build stays responsive here. */
const EVAL_DEPTH = 14
const ARROW_COLORS = ['#9fbe77', '#d9a441', '#7f9fc0']

const START_FEN = new Chess().fen()

type EditorPiece = { type: PieceSymbol; color: Color }
type PaletteChoice = EditorPiece | 'erase'

const PALETTE: EditorPiece[] = (['k', 'q', 'r', 'b', 'n', 'p'] as PieceSymbol[]).flatMap((type) => [
  { type, color: 'w' as Color },
  { type, color: 'b' as Color },
])

const PIECE_CHAR: Record<Color, Record<PieceSymbol, string>> = {
  w: { k: '♔', q: '♕', r: '♖', b: '♗', n: '♘', p: '♙' },
  b: { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' },
}

function fmtScore(line: EvalLine, whiteToMove: boolean): string {
  const sign = whiteToMove ? 1 : -1
  if (line.mate !== undefined) {
    const m = line.mate * sign
    return m > 0 ? `+M${m}` : `-M${-m}`
  }
  const cp = line.scoreCp * sign
  return (cp >= 0 ? '+' : '') + (cp / 100).toFixed(1)
}

/** Build the FEN placement field from an editor board map. */
function placementFrom(board: Map<Square, EditorPiece>): string {
  const rows: string[] = []
  for (let r = 8; r >= 1; r--) {
    let row = ''
    let empty = 0
    for (const f of 'abcdefgh') {
      const p = board.get(`${f}${r}` as Square)
      if (!p) {
        empty++
        continue
      }
      if (empty > 0) {
        row += empty
        empty = 0
      }
      row += p.color === 'w' ? p.type.toUpperCase() : p.type
    }
    if (empty > 0) row += empty
    rows.push(row)
  }
  return rows.join('/')
}

function castlingFrom(board: Map<Square, EditorPiece>): string {
  const has = (sq: string, type: PieceSymbol, color: Color) => {
    const p = board.get(sq as Square)
    return p !== undefined && p.type === type && p.color === color
  }
  let rights = ''
  if (has('e1', 'k', 'w')) {
    if (has('h1', 'r', 'w')) rights += 'K'
    if (has('a1', 'r', 'w')) rights += 'Q'
  }
  if (has('e8', 'k', 'b')) {
    if (has('h8', 'r', 'b')) rights += 'k'
    if (has('a8', 'r', 'b')) rights += 'q'
  }
  return rights || '-'
}

/** null on success, otherwise the reason the editor position is unusable. */
function editorError(board: Map<Square, EditorPiece>, turn: Color): string | null {
  const kings = { w: 0, b: 0 }
  for (const [sq, p] of board) {
    if (p.type === 'k') kings[p.color]++
    if (p.type === 'p' && (sq[1] === '1' || sq[1] === '8')) return 'No pawns on the back ranks.'
  }
  if (kings.w !== 1 || kings.b !== 1) return 'Each side needs exactly one king.'
  const fen = `${placementFrom(board)} ${turn} ${castlingFrom(board)} - 0 1`
  const check = validateFen(fen)
  if (!check.ok) return check.error ?? 'Invalid position.'
  const flipped = `${placementFrom(board)} ${turn === 'w' ? 'b' : 'w'} - - 0 1`
  if (new Chess(flipped).isCheck()) return `The side not to move is in check.`
  return null
}

function boardMapFrom(chess: Chess): Map<Square, EditorPiece> {
  const map = new Map<Square, EditorPiece>()
  for (const row of chess.board()) {
    for (const cell of row) {
      if (cell) map.set(cell.square, { type: cell.type, color: cell.color })
    }
  }
  return map
}

export function AnalysisBoard({ onExit }: { onExit: () => void }) {
  const chessRef = useRef<Chess | null>(null)
  if (chessRef.current === null) chessRef.current = new Chess()
  const analystRef = useRef<UciEngine | null>(null)
  const botRef = useRef<UciEngine | null>(null)
  const cacheRef = useRef(new Map<string, Promise<Analysis>>())

  const [fen, setFen] = useState(START_FEN)
  const [rootFen, setRootFen] = useState(START_FEN)
  const [history, setHistory] = useState<string[]>([])
  const [orientation, setOrientation] = useState<'white' | 'black'>('white')
  const [overlay, setOverlay] = useState(true)
  const [botSide, setBotSide] = useState<'off' | Color>('off')
  const [levelIdx, setLevelIdx] = useState(2)
  const [selectedSquare, setSelectedSquare] = useState<Square | null>(null)
  const [moveDots, setMoveDots] = useState<Record<string, CSSProperties>>({})
  const [engine, setEngine] = useState<{ forFen: string; lines: EvalLine[] } | null>(null)
  const [thinking, setThinking] = useState(false)

  // Editor
  const [editing, setEditing] = useState(false)
  const [editBoard, setEditBoard] = useState<Map<Square, EditorPiece>>(() => new Map())
  const [editTurn, setEditTurn] = useState<Color>('w')
  const [palette, setPalette] = useState<PaletteChoice | null>(null)
  const [editError, setEditError] = useState<string | null>(null)
  const [fenInput, setFenInput] = useState('')

  useEffect(() => {
    const analyst = new UciEngine()
    const bot = new UciEngine()
    analystRef.current = analyst
    botRef.current = bot
    return () => {
      analyst.terminate()
      bot.terminate()
      // Cached promises belong to the terminated worker and would never settle.
      cacheRef.current.clear()
    }
  }, [])

  const counting = useMemo(() => analyzeCounting(new Chess(fen)), [fen])
  const tactics = useMemo(() => findTactics(new Chess(fen), counting), [fen, counting])
  const [preview, setPreview] = useState<Tactic | null>(null)
  useEffect(() => setPreview(null), [fen])
  const whiteToMove = fen.split(' ')[1] === 'w'
  const level = ENGINE_LEVELS[levelIdx]

  const sync = useCallback(() => {
    setFen(chessRef.current!.fen())
    setHistory([...chessRef.current!.history()])
    setSelectedSquare(null)
    setMoveDots({})
  }, [])

  const getAnalysis = useCallback((forFen: string): Promise<Analysis> => {
    const cache = cacheRef.current
    const cached = cache.get(forFen)
    if (cached) return cached
    const promise = analystRef.current!.analyze(forFen, EVAL_DEPTH, 3)
    cache.set(forFen, promise)
    promise.catch(() => cache.delete(forFen))
    if (cache.size > 64) cache.delete(cache.keys().next().value!)
    return promise
  }, [])

  // Engine lines for the current position.
  useEffect(() => {
    if (editing) return
    if (new Chess(fen).isGameOver()) {
      setEngine({ forFen: fen, lines: [] })
      setThinking(false)
      return
    }
    let stale = false
    setThinking(true)
    getAnalysis(fen)
      .then((a) => {
        if (stale) return
        setEngine({ forFen: fen, lines: a.lines })
        setThinking(false)
      })
      .catch(() => {
        if (!stale) setThinking(false)
      })
    return () => {
      stale = true
    }
  }, [fen, editing, getAnalysis])

  // Bot reply: when the bot owns the side to move, let it play.
  useEffect(() => {
    if (editing || botSide === 'off') return
    const c = new Chess(fen)
    if (c.isGameOver() || c.turn() !== botSide) return
    let stale = false
    void (async () => {
      await botRef.current!.setOptions({ 'Skill Level': level.skill })
      const { san } = await botRef.current!.play(fen, level.movetimeMs)
      // The user may have moved or edited in the meantime — only apply to the same position.
      if (stale || chessRef.current!.fen() !== fen) return
      chessRef.current!.move(san)
      sync()
    })()
    return () => {
      stale = true
    }
  }, [fen, botSide, editing, level, sync])

  /* ---------------- Play interactions ---------------- */

  const tryMove = useCallback(
    (from: string, to: string): boolean => {
      if (editing) return false
      if (botSide !== 'off' && chessRef.current!.turn() === botSide) return false
      try {
        chessRef.current!.move({ from, to, promotion: 'q' })
      } catch {
        return false
      }
      sync()
      return true
    },
    [editing, botSide, sync],
  )

  const showDotsFor = useCallback((sq: Square) => {
    const moves = chessRef.current!.moves({ square: sq, verbose: true })
    const dots: Record<string, CSSProperties> = {}
    for (const m of moves) dots[m.to] = m.captured ? CAPTURE_STYLE : DOT_STYLE
    setMoveDots(dots)
  }, [])

  const playClick = useCallback(
    (sq: Square) => {
      if (selectedSquare && sq !== selectedSquare && tryMove(selectedSquare, sq)) return
      const piece = chessRef.current!.get(sq)
      if (piece && sq !== selectedSquare) {
        setSelectedSquare(sq)
        setMoveDots({})
        if (piece.color === chessRef.current!.turn()) showDotsFor(sq)
      } else {
        setSelectedSquare(null)
        setMoveDots({})
      }
    },
    [selectedSquare, tryMove, showDotsFor],
  )

  function playLine(line: EvalLine) {
    if (engine?.forFen !== fen) return
    tryMove(line.uci.slice(0, 2), line.uci.slice(2, 4))
  }

  function undo() {
    if (chessRef.current!.undo()) sync()
  }

  const loadFen = useCallback(
    (nextFen: string) => {
      chessRef.current = new Chess(nextFen)
      setRootFen(nextFen)
      sync()
    },
    [sync],
  )

  /* ---------------- Editor ---------------- */

  function startEditing() {
    setEditBoard(boardMapFrom(chessRef.current!))
    setEditTurn(chessRef.current!.turn())
    setPalette(null)
    setEditError(null)
    setFenInput('')
    setEditing(true)
  }

  const editClick = useCallback(
    (sq: Square) => {
      if (!palette) return
      setEditBoard((prev) => {
        const next = new Map(prev)
        const existing = next.get(sq)
        if (palette === 'erase' || (existing && existing.type === palette.type && existing.color === palette.color)) {
          next.delete(sq)
        } else {
          next.set(sq, palette)
        }
        return next
      })
      setEditError(null)
    },
    [palette],
  )

  const editDrop = useCallback((from: string, to: string): boolean => {
    let moved = false
    setEditBoard((prev) => {
      const piece = prev.get(from as Square)
      if (!piece) return prev
      const next = new Map(prev)
      next.delete(from as Square)
      next.set(to as Square, piece)
      moved = true
      return next
    })
    setEditError(null)
    return moved
  }, [])

  function applyFenInput() {
    const trimmed = fenInput.trim()
    if (!trimmed) return
    // Accept a bare placement field or a full FEN.
    const full = trimmed.includes(' ') ? trimmed : `${trimmed} w - - 0 1`
    const check = validateFen(full)
    if (!check.ok) {
      setEditError(check.error ?? 'Invalid FEN.')
      return
    }
    const chess = new Chess(full)
    setEditBoard(boardMapFrom(chess))
    setEditTurn(chess.turn())
    setEditError(null)
  }

  function finishEditing() {
    const error = editorError(editBoard, editTurn)
    if (error) {
      setEditError(error)
      return
    }
    loadFen(`${placementFrom(editBoard)} ${editTurn} ${castlingFrom(editBoard)} - 0 1`)
    setEditing(false)
  }

  /* ---------------- Rendering ---------------- */

  const boardPosition = useMemo(() => {
    if (!editing) return fen
    const pos: Record<string, string> = {}
    for (const [sq, p] of editBoard) pos[sq] = `${p.color}${p.type.toUpperCase()}`
    return pos
  }, [editing, fen, editBoard])

  const squareStyles = useMemo(() => {
    if (editing) return {}
    const styles: Record<string, CSSProperties> = overlay ? overlayStyles(counting) : {}
    if (overlay) {
      const turn = whiteToMove ? 'w' : 'b'
      for (const t of tactics) {
        if (t.color !== turn) continue
        const prior = styles[t.from]?.boxShadow
        styles[t.from] = { ...styles[t.from], boxShadow: prior ? `${prior}, ${TACTIC_RING}` : TACTIC_RING }
      }
    }
    Object.assign(styles, moveDots)
    if (selectedSquare) styles[selectedSquare] = { ...styles[selectedSquare], ...SELECTED_STYLE }
    if (preview) {
      styles[preview.from] = { ...styles[preview.from], ...PREVIEW_RING }
      styles[preview.to] = { ...styles[preview.to], ...PREVIEW_RING }
      for (const t of preview.targets) styles[t.square] = { ...styles[t.square], ...TARGET_RING }
    }
    return styles
  }, [editing, overlay, counting, tactics, whiteToMove, moveDots, selectedSquare, preview])

  const arrows = useMemo(() => {
    if (editing) return []
    if (preview) {
      const a: [Square, Square, string][] = [[preview.from, preview.to, TACTIC_ARROW]]
      for (const t of preview.targets) a.push([t.via, t.square, TARGET_ARROW])
      return a
    }
    if (engine?.forFen !== fen) return []
    return engine.lines.map(
      (l, i) => [l.uci.slice(0, 2) as Square, l.uci.slice(2, 4) as Square, ARROW_COLORS[i]] as [Square, Square, string],
    )
  }, [editing, engine, fen, preview])

  const evalDisplay = useMemo(() => {
    const c = new Chess(fen)
    if (c.isCheckmate()) return { pct: whiteToMove ? 0 : 100, label: '#' }
    if (c.isGameOver()) return { pct: 50, label: '=' }
    if (engine?.forFen !== fen || engine.lines.length === 0) return null
    const best = engine.lines[0]
    const cp = whiteToMove ? best.scoreCp : -best.scoreCp
    const pct = 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * Math.max(-3000, Math.min(3000, cp)))) - 1)
    return { pct, label: fmtScore(best, whiteToMove) }
  }, [fen, engine, whiteToMove])

  const detail = !editing && selectedSquare ? counting.counts.get(selectedSquare) : null

  const movePairs = useMemo(() => {
    const blackStarts = rootFen.split(' ')[1] === 'b'
    const startNum = Number(rootFen.split(' ')[5]) || 1
    const padded = blackStarts ? ['…', ...history] : history
    const pairs: { num: number; white: string; black: string | null }[] = []
    for (let i = 0; i < padded.length; i += 2) {
      pairs.push({ num: startNum + i / 2, white: padded[i], black: padded[i + 1] ?? null })
    }
    return pairs
  }, [history, rootFen])

  // Dev-only hook for console driving / e2e scripts.
  useEffect(() => {
    if (!import.meta.env.DEV) return
    const w = window as unknown as Record<string, unknown>
    w.__analysis = {
      fen: () => chessRef.current!.fen(),
      load: (f: string) => loadFen(f),
      san: (san: string) => {
        const m = chessRef.current!.moves({ verbose: true }).find((x) => x.san === san)
        return m ? tryMove(m.from, m.to) : false
      },
      lines: () => engine,
    }
    return () => {
      delete w.__analysis
    }
  }, [loadFen, tryMove, engine])

  const gameOverText = useMemo(() => {
    const c = new Chess(fen)
    if (c.isCheckmate()) return `Checkmate — ${whiteToMove ? 'Black' : 'White'} wins.`
    if (c.isStalemate()) return 'Stalemate.'
    if (c.isDraw()) return 'Draw.'
    return null
  }, [fen, whiteToMove])

  return (
    <div className="game">
      <div className="board-col">
        <div className="player-bar">
          <span className="avatar">🔬</span>
          <span className="player-name">Analysis</span>
          <div className="mode-chip mode-free">
            {editing ? 'setting up' : whiteToMove ? 'White to move' : 'Black to move'}
          </div>
        </div>
        <div className="board-row">
          {!editing && (
            <div className="eval-bar" title={evalDisplay ? `Eval: ${evalDisplay.label}` : 'Evaluating…'}>
              <div className="eval-black" style={{ height: `${100 - (evalDisplay?.pct ?? 50)}%` }} />
              <span className="eval-label">{evalDisplay?.label ?? '…'}</span>
            </div>
          )}
          <div className="board-wrap">
            <Chessboard
              position={boardPosition}
              onPieceDrop={editing ? editDrop : tryMove}
              boardOrientation={orientation}
              autoPromoteToQueen
              arePiecesDraggable
              onSquareClick={editing ? editClick : playClick}
              onPieceDragBegin={(_p: string, sq: string) => {
                if (!editing) showDotsFor(sq as Square)
              }}
              customSquareStyles={squareStyles}
              customArrows={arrows}
              customLightSquareStyle={LIGHT_SQUARE}
              customDarkSquareStyle={DARK_SQUARE}
            />
          </div>
        </div>

        {editing && (
          <div className="palette-bar">
            <div className="palette">
              {PALETTE.map((p) => (
                <button
                  key={p.color + p.type}
                  className={`piece-btn ${palette !== 'erase' && palette?.type === p.type && palette?.color === p.color ? 'active' : ''}`}
                  onClick={() => setPalette(p)}
                  title={`${p.color === 'w' ? 'White' : 'Black'} ${p.type}`}
                >
                  {PIECE_CHAR[p.color][p.type]}
                </button>
              ))}
              <button
                className={`piece-btn ${palette === 'erase' ? 'active' : ''}`}
                onClick={() => setPalette('erase')}
                title="Erase"
              >
                ✕
              </button>
            </div>
            <p className="hint-text">Pick a piece, then click squares. Drag to move. Same piece again removes it.</p>
          </div>
        )}

        {editing && editError && <div className="banner warn">{editError}</div>}
        {!editing && gameOverText && <div className="banner info">{gameOverText}</div>}
      </div>

      <div className="side-col">
        {!editing && (
          <div className="panel">
            <div className="opening-info-head">
              <span className="opening-info-title">Engine</span>
              <span className="muted">depth {EVAL_DEPTH}{thinking ? ' · thinking…' : ''}</span>
            </div>
            {engine?.forFen === fen && engine.lines.length === 0 && <p className="opening-ideas">Game over.</p>}
            <div className="engine-lines">
              {(engine?.forFen === fen ? engine.lines : []).map((l, i) => (
                <button key={l.uci} className="engine-line" onClick={() => playLine(l)}>
                  <span className="engine-line-rank" style={{ color: ARROW_COLORS[i] }}>
                    {i + 1}
                  </span>
                  <span className="san">{figurine(l.san)}</span>
                  <span className="engine-line-score">{fmtScore(l, whiteToMove)}</span>
                </button>
              ))}
              {engine?.forFen !== fen && !gameOverText && <p className="opening-ideas">Evaluating…</p>}
            </div>
          </div>
        )}

        {!editing && tactics.length > 0 && (
          <div className="panel">
            <div className="opening-info-head">
              <span className="opening-info-title">Tactics</span>
              {tactics.length > 6 && <span className="muted">top 6 of {tactics.length}</span>}
            </div>
            <div className="engine-lines">
              {tactics.slice(0, 6).map((t) => (
                <button
                  key={`${t.color}-${t.san}`}
                  className="engine-line"
                  onMouseEnter={() => setPreview(t)}
                  onMouseLeave={() => setPreview((p) => (p === t ? null : p))}
                  onFocus={() => setPreview(t)}
                  onBlur={() => setPreview((p) => (p === t ? null : p))}
                  onClick={() => tryMove(t.from, t.to)}
                >
                  <span className={`side-dot side-${t.color}`} />
                  <span className="tactic-kind">{t.kind}</span>
                  <span className="san">{figurine(t.san)}</span>
                  <span className="tactic-targets">
                    {t.targets.map((x) => `${PIECE_CHAR.b[x.piece]}${x.square}`).join(' ')}
                  </span>
                  {t.gain > 0 && <span className="engine-line-score">+{t.gain}</span>}
                </button>
              ))}
            </div>
          </div>
        )}

        {!editing && (
          <div className="panel">
            <div className="panel-row">
              <span className="label">Counting overlay</span>
              <button className={`chip-btn ${overlay ? 'active' : ''}`} onClick={() => setOverlay(!overlay)}>
                {overlay ? 'On' : 'Off'}
              </button>
            </div>
            <div className="panel-row">
              <span className="label">Bot plays</span>
              <span className="row">
                {(['off', 'w', 'b'] as const).map((s) => (
                  <button key={s} className={`chip-btn ${botSide === s ? 'active' : ''}`} onClick={() => setBotSide(s)}>
                    {s === 'off' ? 'Off' : s === 'w' ? 'White' : 'Black'}
                  </button>
                ))}
              </span>
            </div>
            {botSide !== 'off' && (
              <div className="panel-row">
                <span className="label">
                  {level.avatar} {level.name}
                </span>
                <input
                  type="range"
                  min={0}
                  max={ENGINE_LEVELS.length - 1}
                  value={levelIdx}
                  onChange={(e) => setLevelIdx(Number(e.target.value))}
                  aria-label="Bot strength"
                />
              </div>
            )}
          </div>
        )}

        {!editing && overlay && (
          <div className="panel">
            <OverlayLegend />
          </div>
        )}

        {detail && <SquareDetail detail={detail} analysis={counting} />}

        {editing && (
          <div className="panel">
            <div className="panel-row">
              <span className="label">To move</span>
              <span className="row">
                {(['w', 'b'] as const).map((t) => (
                  <button key={t} className={`chip-btn ${editTurn === t ? 'active' : ''}`} onClick={() => setEditTurn(t)}>
                    {t === 'w' ? 'White' : 'Black'}
                  </button>
                ))}
              </span>
            </div>
            <div className="row fen-row">
              <input
                className="search"
                placeholder="Paste FEN…"
                value={fenInput}
                onChange={(e) => setFenInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') applyFenInput()
                }}
              />
              <button onClick={applyFenInput}>Load</button>
            </div>
            <div className="row" style={{ marginTop: '0.5rem' }}>
              <button onClick={() => setEditBoard(boardMapFrom(new Chess()))}>Start position</button>
              <button onClick={() => setEditBoard(new Map())}>Empty</button>
            </div>
          </div>
        )}

        {!editing && history.length > 0 && (
          <div className="score-sheet">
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
          </div>
        )}

        <div className="panel row">
          {editing ? (
            <>
              <button className="primary" onClick={finishEditing}>
                Done
              </button>
              <button onClick={() => setEditing(false)}>Cancel</button>
            </>
          ) : (
            <>
              <button onClick={undo} disabled={history.length === 0}>
                Undo
              </button>
              <button onClick={startEditing}>Edit board</button>
              <button onClick={() => setOrientation(orientation === 'white' ? 'black' : 'white')}>Flip</button>
              <button onClick={() => loadFen(START_FEN)}>Reset</button>
            </>
          )}
          <button onClick={onExit}>Exit</button>
        </div>
      </div>
    </div>
  )
}
