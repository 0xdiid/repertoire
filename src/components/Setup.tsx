import { useMemo, useState } from 'react'
import { OPENINGS, type Opening } from '../book/openings'
import { ENGINE_LEVELS } from '../config'

export interface GameConfig {
  color: 'w' | 'b'
  openings: Opening[]
  levelIdx: number
}

export function Setup({ onStart }: { onStart: (config: GameConfig) => void }) {
  const [color, setColor] = useState<'w' | 'b'>('w')
  const [levelIdx, setLevelIdx] = useState(2)
  const [selected, setSelected] = useState<Set<string>>(
    () => new Set(OPENINGS.filter((o) => o.color === 'w').map((o) => o.id)),
  )

  const available = useMemo(() => OPENINGS.filter((o) => o.color === color), [color])
  const chosen = available.filter((o) => selected.has(o.id))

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
        <p className="hint-text">
          Anything your opponent plays outside these lines falls back to <strong>opening principles</strong> — the
          engine's best moves.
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

      <button className="primary" onClick={() => onStart({ color, openings: chosen, levelIdx })}>
        Start training {chosen.length === 0 ? '(opening principles only)' : `(${chosen.length} openings)`}
      </button>
    </div>
  )
}
