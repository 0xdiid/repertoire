import { useMemo, useState } from 'react'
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

export function Setup({ onStart }: { onStart: (config: GameConfig) => void }) {
  const [color, setColor] = useState<'w' | 'b'>('w')
  const [levelIdx, setLevelIdx] = useState(2)
  const [adherence, setAdherence] = useState(75)
  const [selected, setSelected] = useState<Set<string>>(
    () => new Set(OPENINGS.filter((o) => o.color === 'w').map((o) => o.id)),
  )

  const available = useMemo(() => OPENINGS.filter((o) => o.color === color), [color])
  const chosen = available.filter((o) => selected.has(o.id))
  const coverage = useMemo(() => computeCoverage(chosen, color), [chosen, color])

  function pickColor(c: 'w' | 'b') {
    setColor(c)
    setSelected(new Set(OPENINGS.filter((o) => o.color === c).map((o) => o.id)))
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
        <h2>Repertoire</h2>
        <div className="opening-grid">
          {available.map((o) => (
            <label key={o.id} className={selected.has(o.id) ? 'opening-card active' : 'opening-card'}>
              <input type="checkbox" checked={selected.has(o.id)} onChange={() => toggle(o.id)} />
              <span className="opening-name">{o.name}</span>
              <span className="opening-desc">{o.description}</span>
              <span className="opening-lines">{o.lines.length} lines</span>
            </label>
          ))}
        </div>
      </section>

      <section>
        <h2>Coverage</h2>
        <div className="coverage-bar">
          <div className="coverage-fill" style={{ width: `${coverage.coveredPct}%` }} />
        </div>
        <p className="hint-text">
          Your book covers roughly <strong>{coverage.coveredPct}%</strong> of what opponents open with.
          {coverage.uncovered.length > 0 && (
            <>
              {' '}
              The rest falls back to <strong>opening principles</strong>:{' '}
              {coverage.uncovered.map((g, i) => (
                <span key={g.san}>
                  {i > 0 && ', '}
                  {g.name} ({g.pct}%)
                </span>
              ))}
              .
            </>
          )}
        </p>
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
          <span className="level-label">{ENGINE_LEVELS[levelIdx].label}</span>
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
