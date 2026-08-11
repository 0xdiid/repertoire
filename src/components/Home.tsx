import { ENGINE_LEVELS } from '../config'
import { loadBestStreak } from '../endgames/streak'
import { loadSetup } from './setupStorage'

export function Home({ onOpenings, onEndgames }: { onOpenings: () => void; onEndgames: () => void }) {
  const saved = loadSetup()
  const count = saved.selectedByColor[saved.color].length
  const level = ENGINE_LEVELS[saved.levelIdx]
  const best = loadBestStreak()

  return (
    <div className="home">
      <h1>
        <span className="knight">♞</span>Repertoire
      </h1>
      <p className="tagline">Opening and endgame training against Stockfish.</p>

      <button className="mode-card" onClick={onOpenings}>
        <span className="mode-card-title">Openings</span>
        <span className="mode-card-desc">
          Full games against your prepared lines. Deviations are flagged while you're in book; opening principles
          take over when you leave it.
        </span>
        <span className="mode-card-meta">
          {saved.color === 'w' ? 'White' : 'Black'} · {count} opening{count === 1 ? '' : 's'} · vs {level.name} (
          {level.rating})
        </span>
      </button>

      <button className="mode-card" onClick={onEndgames}>
        <span className="mode-card-title">Endgame rush</span>
        <span className="mode-card-desc">
          Winning positions against best defense, easiest first. Only checkmate advances you.
        </span>
        <span className="mode-card-meta">{best > 0 ? `best run ${best} mate${best === 1 ? '' : 's'}` : 'no runs yet'}</span>
      </button>
    </div>
  )
}
