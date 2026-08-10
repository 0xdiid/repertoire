import { useEffect, useMemo, useState } from 'react'
import { OPENINGS, type Opening } from '../book/openings'
import { computeCoverage } from '../book/coverage'
import { ENGINE_LEVELS } from '../config'

export interface GameConfig {
  color: 'w' | 'b'
  openings: Opening[]
  levelIdx: number
  /** 0–100: % of games where the bot sticks to your prepared lines. */
  bookAdherencePct: number
}

const STORAGE_KEY = 'repertoire-setup-v1'

interface SavedSetup {
  color: 'w' | 'b'
  levelIdx: number
  adherence: number
  selectedByColor: { w: string[]; b: string[] }
}

function allIds(color: 'w' | 'b'): string[] {
  return OPENINGS.filter((o) => o.color === color).map((o) => o.id)
}

function loadSetup(): SavedSetup {
  const fallback: SavedSetup = {
    color: 'w',
    levelIdx: 2,
    adherence: 75,
    selectedByColor: { w: allIds('w'), b: allIds('b') },
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return fallback
    const saved = JSON.parse(raw) as Partial<SavedSetup>
    const valid = new Set(OPENINGS.map((o) => o.id))
    return {
      color: saved.color === 'b' ? 'b' : 'w',
      levelIdx: Math.min(Math.max(saved.levelIdx ?? 2, 0), ENGINE_LEVELS.length - 1),
      adherence: Math.min(Math.max(saved.adherence ?? 75, 0), 100),
      selectedByColor: {
        w: (saved.selectedByColor?.w ?? allIds('w')).filter((id) => valid.has(id)),
        b: (saved.selectedByColor?.b ?? allIds('b')).filter((id) => valid.has(id)),
      },
    }
  } catch {
    return fallback
  }
}

export function Setup({ onStart }: { onStart: (config: GameConfig) => void }) {
  const [initial] = useState(loadSetup)
  const [color, setColor] = useState<'w' | 'b'>(initial.color)
  const [levelIdx, setLevelIdx] = useState(initial.levelIdx)
  const [adherence, setAdherence] = useState(initial.adherence)
  const [query, setQuery] = useState('')
  const [selectedByColor, setSelectedByColor] = useState<{ w: Set<string>; b: Set<string> }>(() => ({
    w: new Set(initial.selectedByColor.w),
    b: new Set(initial.selectedByColor.b),
  }))
  const selected = selectedByColor[color]

  useEffect(() => {
    const saved: SavedSetup = {
      color,
      levelIdx,
      adherence,
      selectedByColor: { w: [...selectedByColor.w], b: [...selectedByColor.b] },
    }
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(saved))
    } catch {
      // Storage unavailable (private mode etc.) — selections just won't stick.
    }
  }, [color, levelIdx, adherence, selectedByColor])

  const available = useMemo(() => OPENINGS.filter((o) => o.color === color), [color])
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return available
    return available.filter(
      (o) =>
        o.name.toLowerCase().includes(q) ||
        o.description.toLowerCase().includes(q) ||
        o.lines.some((l) => l.name.toLowerCase().includes(q)),
    )
  }, [available, query])
  const chosen = available.filter((o) => selected.has(o.id))
  const coverage = useMemo(() => computeCoverage(chosen, color), [chosen, color])

  function pickColor(c: 'w' | 'b') {
    setColor(c)
    setQuery('')
  }

  function setSelected(update: (prev: Set<string>) => Set<string>) {
    setSelectedByColor((prev) => ({ ...prev, [color]: update(prev[color]) }))
  }

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  return (
    <div className="setup">
      <h1>Repertoire</h1>
      <p className="tagline">
        Pick the openings you're training. In known lines you'll be corrected against your repertoire; anywhere else,
        Stockfish checks you against opening principles.
      </p>

      <section>
        <h2>Play as</h2>
        <div className="row">
          <button className={color === 'w' ? 'choice active' : 'choice'} onClick={() => pickColor('w')}>
            White
          </button>
          <button className={color === 'b' ? 'choice active' : 'choice'} onClick={() => pickColor('b')}>
            Black
          </button>
        </div>
      </section>

      <section>
        <h2>
          Repertoire <span className="count">({chosen.length} of {available.length} selected)</span>
        </h2>
        <div className="row search-row">
          <input
            type="search"
            className="search"
            placeholder="Search openings… (e.g. gambit, sicilian, london)"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <button onClick={() => setSelected(() => new Set(available.map((o) => o.id)))}>All</button>
          <button onClick={() => setSelected(() => new Set<string>())}>None</button>
        </div>
        <div className="opening-grid">
          {visible.map((o) => (
            <label key={o.id} className={selected.has(o.id) ? 'opening-card active' : 'opening-card'}>
              <input type="checkbox" checked={selected.has(o.id)} onChange={() => toggle(o.id)} />
              <span className="opening-name">{o.name}</span>
              <span className="opening-desc">{o.description}</span>
              <span className="opening-lines">{o.lines.length} lines</span>
            </label>
          ))}
          {visible.length === 0 && <p className="muted">No openings match "{query}".</p>}
        </div>
      </section>

      <section>
        <h2>Coverage</h2>
        {coverage.length === 0 ? (
          <p className="hint-text">
            No book selected — every game is pure <strong>opening principles</strong>.
          </p>
        ) : (
          coverage.map((g) => (
            <div key={g.key} className="coverage-group">
              <div className="coverage-head">
                <span>{g.label}</span>
                <span>
                  ~<strong>{g.coveredPct}%</strong> covered
                </span>
              </div>
              <div className="coverage-bar">
                <div className="coverage-fill" style={{ width: `${g.coveredPct}%` }} />
              </div>
              {g.uncovered.length > 0 && (
                <p className="hint-text">
                  Falls back to principles:{' '}
                  {g.uncovered.map((e, i) => (
                    <span key={e.san}>
                      {i > 0 && ', '}
                      {e.name} ({e.pct}%)
                    </span>
                  ))}
                  .
                </p>
              )}
            </div>
          ))
        )}
      </section>

      <section>
        <h2>Opponent variety</h2>
        <div className="row">
          <input type="range" min={0} max={100} step={5} value={adherence} onChange={(e) => setAdherence(Number(e.target.value))} />
          <span className="level-label">
            {adherence === 100
              ? 'Always in your book'
              : adherence === 0
                ? 'Plays anything'
                : `${adherence}% of games in book`}
          </span>
        </div>
        <p className="hint-text">
          How often the bot sticks to lines you've prepared (decided once per game). Lower this to practice the{' '}
          <strong>opening principles</strong> fallback more.
        </p>
      </section>

      <section>
        <h2>Opponent strength</h2>
        <div className="row">
          <input
            type="range"
            min={0}
            max={ENGINE_LEVELS.length - 1}
            value={levelIdx}
            onChange={(e) => setLevelIdx(Number(e.target.value))}
          />
          <span className="level-label">
            {ENGINE_LEVELS[levelIdx].avatar} {ENGINE_LEVELS[levelIdx].name} ({ENGINE_LEVELS[levelIdx].rating})
          </span>
        </div>
      </section>

      <button
        className="primary"
        onClick={() => onStart({ color, openings: chosen, levelIdx, bookAdherencePct: adherence })}
      >
        Start training {chosen.length === 0 ? '(opening principles only)' : `(${chosen.length} openings)`}
      </button>
    </div>
  )
}
