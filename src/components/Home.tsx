import { ENGINE_LEVELS } from '../config'
import { loadBestStreak } from '../endgames/streak'
import { GRIND_START_RATING, PROVISIONAL_GAMES, loadGrind } from '../grind/rating'
import { CATEGORY_LABEL, GRIND_CATEGORIES } from '../grind/time'
import { loadSetup } from './setupStorage'

export function Home({
  onOpenings,
  onEndgames,
  onCounting,
  onAnalysis,
  onGrind,
  onProfile,
}: {
  onOpenings: () => void
  onEndgames: () => void
  onCounting: () => void
  onAnalysis: () => void
  onGrind: () => void
  onProfile: () => void
}) {
  const saved = loadSetup()
  const count = saved.selectedByColor[saved.color].length
  const level = ENGINE_LEVELS[saved.levelIdx]
  const best = loadBestStreak()
  const grind = loadGrind()
  const grindMeta = GRIND_CATEGORIES.map((c) => {
    const cat = grind.categories[c]
    if (cat.games.length === 0) return `${CATEGORY_LABEL[c].toLowerCase()} —`
    return `${CATEGORY_LABEL[c].toLowerCase()} ${cat.rating}${cat.games.length < PROVISIONAL_GAMES ? '?' : ''}`
  }).join(' · ')
  const grindPlayed = GRIND_CATEGORIES.some((c) => grind.categories[c].games.length > 0)

  return (
    <div className="home">
      <h1>
        <span className="knight">♞</span>Repertoire
      </h1>
      <p className="tagline">Opening and endgame training against Stockfish.</p>
      <div className="home-links">
        <button onClick={onProfile}>Profile</button>
      </div>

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

      <button className="mode-card" onClick={onGrind}>
        <span className="mode-card-title">The Grind</span>
        <span className="mode-card-desc">
          Rated games with a clock against a ladder of bots. Get matched a little above or below your rating and
          climb toward a real estimated elo — separately for rapid, blitz, and bullet.
        </span>
        <span className="mode-card-meta">
          {grindPlayed ? grindMeta : `unrated · everyone starts at ${GRIND_START_RATING}`}
        </span>
      </button>

      <button className="mode-card" onClick={onCounting}>
        <span className="mode-card-title">Counting problems</span>
        <span className="mode-card-desc">
          Middlegame positions: find every undefended piece, then everything each side wins by trading. Pins
          are counted — a knight shielding its queen defends nothing.
        </span>
        <span className="mode-card-meta">3 rounds per position · explore mode</span>
      </button>

      <button className="mode-card" onClick={onAnalysis}>
        <span className="mode-card-title">Analysis board</span>
        <span className="mode-card-desc">
          Free board with eval bar, top three engine moves, and the counting overlay. Set up any position;
          optionally let a bot play one side.
        </span>
        <span className="mode-card-meta">eval · top 3 lines · overlay · board editor</span>
      </button>
    </div>
  )
}
