import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { Chess, type Square } from 'chess.js'
import { Chessboard } from 'react-chessboard'
import { analyzeCounting, type SquareCount } from '../counting/analysis'
import { generateCountingPosition, type CountingPosition } from '../counting/positions'
import { fireConfetti } from '../confetti'

const LIGHT_SQUARE: Record<string, string> = { backgroundColor: '#e3d3ae' }
const DARK_SQUARE: Record<string, string> = { backgroundColor: '#5f7d54' }
const SELECTED_STYLE: CSSProperties = { boxShadow: 'inset 0 0 0 4px rgba(235, 205, 99, 0.95)' }
const DOT_STYLE: CSSProperties = {
  background: 'radial-gradient(circle, rgba(20, 15, 10, 0.28) 25%, transparent 27%)',
}
const CAPTURE_STYLE: CSSProperties = {
  background: 'radial-gradient(circle, transparent 58%, rgba(20, 15, 10, 0.28) 60%)',
}

/* Quiz marks and grading. */
const MARK_STYLE: CSSProperties = { boxShadow: 'inset 0 0 0 4px #2ec9f2' }
const CORRECT_STYLE: CSSProperties = { backgroundColor: 'rgba(66, 219, 99, 0.6)' }
const MISSED_STYLE: CSSProperties = { backgroundColor: 'rgba(255, 69, 58, 0.62)' }
const WRONG_STYLE: CSSProperties = { backgroundColor: 'rgba(255, 159, 10, 0.65)' }

/* Explore color coding — bright spectrum. */
const HANGING_STYLE: CSSProperties = { backgroundColor: 'rgba(255, 45, 85, 0.62)' }
const OUTNUMBERED_STYLE: CSSProperties = { backgroundColor: 'rgba(255, 149, 0, 0.62)' }
const LOOSE_STYLE: CSSProperties = { backgroundColor: 'rgba(255, 214, 10, 0.55)' }
const PIN_RING = 'inset 0 0 0 4px #c65df5'

const GLYPH: Record<string, string> = { p: '♟', n: '♞', b: '♝', r: '♜', q: '♛', k: '♚' }

type QuizPhase = 'weak' | 'strongW' | 'strongB'

const PHASES: { key: QuizPhase; title: string; prompt: string }[] = [
  {
    key: 'weak',
    title: 'Weak squares',
    prompt: 'Mark every piece with no defenders — both sides. Kings never count.',
  },
  {
    key: 'strongW',
    title: 'Strong for White',
    prompt: 'Mark every black piece with more white attackers than black defenders.',
  },
  {
    key: 'strongB',
    title: 'Strong for Black',
    prompt: 'Mark every white piece with more black attackers than white defenders.',
  },
]

interface Graded {
  correct: string[]
  missed: string[]
  wrong: string[]
}

interface PhaseResult {
  title: string
  found: number
  total: number
  wrong: number
}

function pieceLabel(c: SquareCount): string {
  return `${GLYPH[c.piece]}${c.square}`
}

export function CountingGame({ onExit }: { onExit: () => void }) {
  const chessRef = useRef<Chess | null>(null)
  const [position, setPosition] = useState<CountingPosition>(generateCountingPosition)
  if (chessRef.current === null) chessRef.current = new Chess(position.fen)

  const [fen, setFen] = useState(position.fen)
  const [mode, setMode] = useState<'quiz' | 'explore'>('quiz')
  const [phaseIdx, setPhaseIdx] = useState(0)
  const [marks, setMarks] = useState<Set<string>>(() => new Set())
  const [graded, setGraded] = useState<Graded | null>(null)
  const [results, setResults] = useState<PhaseResult[]>([])
  const [selectedSquare, setSelectedSquare] = useState<Square | null>(null)
  const [moveDots, setMoveDots] = useState<Record<string, CSSProperties>>({})

  const analysis = useMemo(() => analyzeCounting(new Chess(fen)), [fen])
  const phase = PHASES[phaseIdx]
  const quizDone = mode === 'quiz' && results.length === PHASES.length && graded !== null

  const answer = useMemo(() => {
    const squares =
      phase.key === 'weak' ? analysis.weak : phase.key === 'strongW' ? analysis.strong.w : analysis.strong.b
    return new Set<string>(squares)
  }, [analysis, phase])

  const newPosition = useCallback(() => {
    const next = generateCountingPosition()
    chessRef.current = new Chess(next.fen)
    setPosition(next)
    setFen(next.fen)
    setMode('quiz')
    setPhaseIdx(0)
    setMarks(new Set())
    setGraded(null)
    setResults([])
    setSelectedSquare(null)
    setMoveDots({})
  }, [])

  /* ---------------- Quiz ---------------- */

  const markable = useCallback(
    (sq: Square): boolean => {
      const c = analysis.counts.get(sq)
      if (!c || c.piece === 'k') return false
      if (phase.key === 'strongW') return c.color === 'b'
      if (phase.key === 'strongB') return c.color === 'w'
      return true
    },
    [analysis, phase],
  )

  const quizClick = useCallback(
    (sq: Square) => {
      if (graded || !markable(sq)) return
      setMarks((prev) => {
        const next = new Set(prev)
        if (next.has(sq)) next.delete(sq)
        else next.add(sq)
        return next
      })
    },
    [graded, markable],
  )

  function check() {
    const correct = [...marks].filter((sq) => answer.has(sq))
    const wrong = [...marks].filter((sq) => !answer.has(sq))
    const missed = [...answer].filter((sq) => !marks.has(sq))
    setGraded({ correct, missed, wrong })
    setResults((prev) => [
      ...prev,
      { title: phase.title, found: correct.length, total: answer.size, wrong: wrong.length },
    ])
    if (missed.length === 0 && wrong.length === 0) fireConfetti()
  }

  function nextPhase() {
    setPhaseIdx((i) => i + 1)
    setMarks(new Set())
    setGraded(null)
  }

  /* ---------------- Explore ---------------- */

  const sync = useCallback(() => {
    setFen(chessRef.current!.fen())
    setSelectedSquare(null)
    setMoveDots({})
  }, [])

  const tryMove = useCallback(
    (from: string, to: string): boolean => {
      if (mode !== 'explore') return false
      try {
        chessRef.current!.move({ from, to, promotion: 'q' })
      } catch {
        return false
      }
      sync()
      return true
    },
    [mode, sync],
  )

  const showDotsFor = useCallback((sq: Square) => {
    const moves = chessRef.current!.moves({ square: sq, verbose: true })
    const dots: Record<string, CSSProperties> = {}
    for (const m of moves) dots[m.to] = m.captured ? CAPTURE_STYLE : DOT_STYLE
    setMoveDots(dots)
  }, [])

  const exploreClick = useCallback(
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

  function undo() {
    if (chessRef.current!.undo()) sync()
  }

  function explore() {
    setMarks(new Set())
    setGraded(null)
    setSelectedSquare(null)
    setMoveDots({})
    setMode('explore')
  }

  /* ---------------- Square styles ---------------- */

  const squareStyles = useMemo(() => {
    const styles: Record<string, CSSProperties> = {}
    if (mode === 'quiz') {
      if (graded) {
        for (const sq of graded.correct) styles[sq] = CORRECT_STYLE
        for (const sq of graded.missed) styles[sq] = MISSED_STYLE
        for (const sq of graded.wrong) styles[sq] = WRONG_STYLE
      } else {
        for (const sq of marks) styles[sq] = MARK_STYLE
      }
      return styles
    }
    for (const c of analysis.counts.values()) {
      const s: CSSProperties = {}
      if (c.piece !== 'k') {
        const a = c.attackers.length
        const d = c.defenders.length
        if (d === 0 && a > 0) Object.assign(s, HANGING_STYLE)
        else if (a > d) Object.assign(s, OUTNUMBERED_STYLE)
        else if (d === 0) Object.assign(s, LOOSE_STYLE)
      }
      if (c.pin) s.boxShadow = PIN_RING
      if (Object.keys(s).length > 0) styles[c.square] = s
    }
    Object.assign(styles, moveDots)
    if (selectedSquare) styles[selectedSquare] = { ...styles[selectedSquare], ...SELECTED_STYLE }
    return styles
  }, [mode, graded, marks, analysis, moveDots, selectedSquare])

  const detail = mode === 'explore' && selectedSquare ? analysis.counts.get(selectedSquare) : null

  // Dev-only hook for console driving / e2e scripts.
  useEffect(() => {
    if (!import.meta.env.DEV) return
    const w = window as unknown as Record<string, unknown>
    w.__counting = {
      fen: () => chessRef.current!.fen(),
      analysis: () => analyzeCounting(new Chess(chessRef.current!.fen())),
      load: (f: string) => {
        chessRef.current = new Chess(f)
        setPosition({ fen: f, opening: 'Custom' })
        setFen(f)
        setPhaseIdx(0)
        setMarks(new Set())
        setGraded(null)
        setResults([])
      },
      explore,
    }
    return () => {
      delete w.__counting
    }
  }, [])

  return (
    <div className="game">
      <div className="board-col">
        <div className="player-bar">
          <span className="avatar">🧮</span>
          <span className="player-name">Counting</span>
          <div className="mode-chip mode-free">{position.opening}</div>
        </div>
        <div className="board-row">
          <div className="board-wrap">
            <Chessboard
              position={fen}
              onPieceDrop={tryMove}
              boardOrientation="white"
              autoPromoteToQueen
              arePiecesDraggable={mode === 'explore'}
              onSquareClick={mode === 'quiz' ? quizClick : exploreClick}
              onPieceDragBegin={(_p: string, sq: string) => {
                if (mode === 'explore') showDotsFor(sq as Square)
              }}
              customSquareStyles={squareStyles}
              customLightSquareStyle={LIGHT_SQUARE}
              customDarkSquareStyle={DARK_SQUARE}
            />
          </div>
        </div>

        {mode === 'quiz' && !graded && (
          <div className="banner info">
            <strong>
              {phaseIdx + 1}/{PHASES.length} · {phase.title}.
            </strong>{' '}
            {phase.prompt}
          </div>
        )}
        {mode === 'quiz' && graded && (
          <div className={`banner ${graded.missed.length === 0 && graded.wrong.length === 0 ? 'success' : 'warn'}`}>
            {graded.missed.length === 0 && graded.wrong.length === 0
              ? answer.size === 0
                ? '✓ Correct — there were none.'
                : `✓ All ${answer.size} found.`
              : `${graded.correct.length}/${answer.size} found · ${graded.missed.length} missed · ${graded.wrong.length} wrong.`}
          </div>
        )}
      </div>

      <div className="side-col">
        {mode === 'quiz' && (
          <div className="panel opening-info">
            <div className="opening-info-head">
              <span className="opening-info-title">{phase.title}</span>
              <span className="muted">
                step {phaseIdx + 1} of {PHASES.length}
              </span>
            </div>
            <p className="opening-ideas">{phase.prompt}</p>
            <p className="move-note">
              Pinned pieces only attack and defend along the pin line — a knight shielding its queen defends
              nothing.
            </p>
          </div>
        )}

        {mode === 'explore' && (
          <div className="panel">
            <div className="legend">
              <div className="legend-row">
                <span className="swatch swatch-hanging" /> hanging — attacked, no defenders
              </div>
              <div className="legend-row">
                <span className="swatch swatch-outnumbered" /> outnumbered — more attackers than defenders
              </div>
              <div className="legend-row">
                <span className="swatch swatch-loose" /> loose — no defenders, not attacked
              </div>
              <div className="legend-row">
                <span className="swatch swatch-pinned" /> pinned
              </div>
            </div>
          </div>
        )}

        {detail && (
          <div className="panel">
            <div className="panel-row">
              <span className="label">Piece</span>
              <span className="san">
                {pieceLabel(detail)} ({detail.color === 'w' ? 'white' : 'black'})
              </span>
            </div>
            <div className="panel-row">
              <span className="label">Attackers</span>
              <span className="san">
                {detail.attackers.length > 0
                  ? detail.attackers.map((sq) => pieceLabel(analysis.counts.get(sq)!)).join(' ')
                  : '—'}
              </span>
            </div>
            <div className="panel-row">
              <span className="label">Defenders</span>
              <span className="san">
                {detail.defenders.length > 0
                  ? detail.defenders.map((sq) => pieceLabel(analysis.counts.get(sq)!)).join(' ')
                  : '—'}
              </span>
            </div>
            {detail.pin && (
              <div className="panel-row">
                <span className="label">Pin</span>
                <span className="san">
                  by {pieceLabel(analysis.counts.get(detail.pin.by)!)} · shields{' '}
                  {pieceLabel(analysis.counts.get(detail.pin.shields)!)}
                </span>
              </div>
            )}
          </div>
        )}

        {results.length > 0 && (
          <div className="score-sheet">
            <table>
              <thead>
                <tr>
                  <th>Round</th>
                  <th>Found</th>
                  <th>Wrong</th>
                </tr>
              </thead>
              <tbody>
                {results.map((r) => (
                  <tr key={r.title}>
                    <td>{r.title}</td>
                    <td>
                      {r.found}/{r.total}
                    </td>
                    <td>{r.wrong > 0 ? r.wrong : ''}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="panel row">
          {mode === 'quiz' && !graded && (
            <>
              <button className="primary" onClick={check}>
                Check
              </button>
              <button onClick={() => setMarks(new Set())} disabled={marks.size === 0}>
                Clear
              </button>
            </>
          )}
          {mode === 'quiz' && graded && !quizDone && (
            <button className="primary" onClick={nextPhase}>
              Next: {PHASES[phaseIdx + 1].title}
            </button>
          )}
          {quizDone && (
            <button className="primary" onClick={newPosition}>
              New position
            </button>
          )}
          <button onClick={explore} disabled={mode === 'explore'}>
            Explore
          </button>
          {mode === 'explore' && (
            <>
              <button onClick={undo}>Undo</button>
              <button onClick={newPosition}>New position</button>
            </>
          )}
          <button onClick={onExit}>Exit</button>
        </div>
      </div>
    </div>
  )
}
