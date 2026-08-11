import { useEffect, useMemo, useState } from 'react'
import { OPENINGS, type Opening } from '../book/openings'
import { computeCoverage } from '../book/coverage'
import { ENGINE_LEVELS } from '../config'
import { loadSetup, saveSetup, type SavedSetup } from './setupStorage'

export interface GameConfig {
  color: 'w' | 'b'
  openings: Opening[]
  levelIdx: number
  /** 0–100: % of games where the bot sticks to your prepared lines. */
  bookAdherencePct: number
}

const STEPS = ['Color', 'Repertoire', 'Coverage', 'Opponent'] as const

export function Setup({ onStart, onBack }: { onStart: (config: GameConfig) => void; onBack: () => void }) {
  const [initial] = useState(loadSetup)
  const [step, setStep] = useState(0)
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
    saveSetup(saved)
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

  const lastStep = step === STEPS.length - 1

  return (
    <div className="setup">
      <div className="screen-head">
        <button className="back" onClick={onBack} aria-label="Back to home">
          ←
        </button>
        <h1 className="screen-title">Openings</h1>
      </div>

      <nav className="wizard-steps" aria-label="Setup steps">
        {STEPS.map((name, i) => (
          <button
            key={name}
            className={i === step ? 'wizard-step current' : i < step ? 'wizard-step done' : 'wizard-step'}
            onClick={() => i < step && setStep(i)}
            disabled={i > step}
            aria-current={i === step ? 'step' : undefined}
          >
            <span className="wizard-step-num">{i + 1}</span> {name}
          </button>
        ))}
      </nav>

      {step === 0 && (
        <section>
          <p className="hint-text">Which side are you training?</p>
          <div className="color-cards">
            <button className={color === 'w' ? 'color-card active' : 'color-card'} onClick={() => pickColor('w')}>
              <span className="glyph">♔</span>
              White
            </button>
            <button className={color === 'b' ? 'color-card active' : 'color-card'} onClick={() => pickColor('b')}>
              <span className="glyph">♚</span>
              Black
            </button>
          </div>
        </section>
      )}

      {step === 1 && (
        <section>
          <p className="hint-text">
            Pick the openings to train — {chosen.length} of {available.length} selected. Anything uncovered falls back
            to opening principles.
          </p>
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
      )}

      {step === 2 && (
        <section>
          {coverage.length === 0 ? (
            <p className="hint-text">
              No book selected — every game is pure <strong>opening principles</strong>.
            </p>
          ) : (
            <>
              <p className="hint-text">How much of what opponents actually play your selection answers.</p>
              {coverage.map((g) => (
                <div key={g.key} className="coverage-group">
                  <div className="coverage-head">
                    <span>{g.label}</span>
                    <span className="pct">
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
              ))}
            </>
          )}
        </section>
      )}

      {step === 3 && (
        <>
          <section>
            <h2>Variety</h2>
            <div className="row">
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={adherence}
                onChange={(e) => setAdherence(Number(e.target.value))}
              />
              <span className="level-label">
                {adherence === 100
                  ? 'Always in your book'
                  : adherence === 0
                    ? 'Plays anything'
                    : `${adherence}% of games in book`}
              </span>
            </div>
            <p className="hint-text">
              How often the bot sticks to lines you've prepared (decided once per game). Even then it sometimes leaves
              the line mid-way. Lower this to practice the <strong>opening principles</strong> fallback more.
            </p>
          </section>

          <section>
            <h2>Strength</h2>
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
        </>
      )}

      <div className="wizard-nav">
        {step > 0 ? (
          <button onClick={() => setStep(step - 1)}>Back</button>
        ) : (
          <span />
        )}
        {lastStep ? (
          <button
            className="primary"
            onClick={() => onStart({ color, openings: chosen, levelIdx, bookAdherencePct: adherence })}
          >
            Start training {chosen.length === 0 ? '(principles only)' : `(${chosen.length} openings)`}
          </button>
        ) : (
          <button className="primary" onClick={() => setStep(step + 1)}>
            Next
          </button>
        )}
      </div>
    </div>
  )
}
