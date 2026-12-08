import { useEffect, useRef, useState } from 'react'
import { findOpponent, botById, type GrindBot } from '../grind/bots'
import {
  GRIND_START_RATING,
  PROVISIONAL_GAMES,
  grindRecord,
  loadGrind,
} from '../grind/rating'
import {
  CATEGORY_LABEL,
  GRIND_CATEGORIES,
  TIME_CONTROLS,
  timeControlById,
  type TimeControl,
} from '../grind/time'

export interface GrindMatch {
  bot: GrindBot
  color: 'w' | 'b'
  tc: TimeControl
}

const TC_KEY = 'repertoire-grind-tc'

function loadPreferredTc(): TimeControl {
  try {
    return timeControlById(localStorage.getItem(TC_KEY))
  } catch {
    return timeControlById(null)
  }
}

function savePreferredTc(id: string) {
  try {
    localStorage.setItem(TC_KEY, id)
  } catch {
    // Storage unavailable — the preference just won't stick.
  }
}

/** Sparkline of the rating after each recent game. */
function RatingSpark({ ratings }: { ratings: number[] }) {
  if (ratings.length < 2) return null
  const w = 240
  const h = 48
  const pad = 3
  const min = Math.min(...ratings)
  const max = Math.max(...ratings)
  const span = Math.max(max - min, 40)
  const points = ratings
    .map((r, i) => {
      const x = pad + (i / (ratings.length - 1)) * (w - 2 * pad)
      const y = h - pad - ((r - min) / span) * (h - 2 * pad)
      return `${x.toFixed(1)},${y.toFixed(1)}`
    })
    .join(' ')
  return (
    <svg className="grind-spark" viewBox={`0 0 ${w} ${h}`} role="img" aria-label="Rating history">
      <polyline points={points} fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
    </svg>
  )
}

export function GrindLobby({
  autoSearch,
  onBack,
  onMatch,
}: {
  /** Start searching immediately (coming off a finished game). */
  autoSearch: boolean
  onBack: () => void
  onMatch: (match: GrindMatch) => void
}) {
  const [state] = useState(loadGrind)
  const [tc, setTc] = useState(loadPreferredTc)
  const [searching, setSearching] = useState(false)
  const [found, setFound] = useState<GrindMatch | null>(null)
  const timerRef = useRef<number | null>(null)

  const cat = state.categories[tc.category]
  const { wins, draws, losses } = grindRecord(cat)
  const provisional = cat.games.length < PROVISIONAL_GAMES
  const lastBotId = cat.games[cat.games.length - 1]?.botId
  const ratings = [GRIND_START_RATING, ...cat.games.map((g) => g.rating)].slice(-40)

  const pickTc = (next: TimeControl) => {
    if (searching) return
    setTc(next)
    savePreferredTc(next.id)
  }

  const search = () => {
    if (searching) return
    setSearching(true)
    setFound(null)
    const bot = findOpponent(cat.rating, lastBotId)
    const color: 'w' | 'b' = Math.random() < 0.5 ? 'w' : 'b'
    const match: GrindMatch = { bot, color, tc }
    // A short "pairing" beat so it reads like matchmaking, not a menu.
    timerRef.current = window.setTimeout(() => {
      setFound(match)
      timerRef.current = window.setTimeout(() => onMatch(match), 1100)
    }, 700)
  }

  const searchRef = useRef(search)
  searchRef.current = search
  useEffect(() => {
    if (autoSearch) searchRef.current()
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current)
    }
  }, [autoSearch])

  const recent = [...cat.games].slice(-8).reverse()

  return (
    <div className="setup grind-lobby">
      <div className="screen-head">
        <button className="back" onClick={onBack} aria-label="Back to home">
          ←
        </button>
        <h1 className="screen-title">The Grind</h1>
      </div>

      <div className="grind-tabs" role="tablist" aria-label="Rating category">
        {GRIND_CATEGORIES.map((c) => {
          const cs = state.categories[c]
          return (
            <button
              key={c}
              role="tab"
              aria-selected={tc.category === c}
              className={`grind-tab${tc.category === c ? ' selected' : ''}`}
              onClick={() => pickTc(TIME_CONTROLS.find((t) => t.category === c)!)}
              disabled={searching}
            >
              <span className="grind-tab-name">{CATEGORY_LABEL[c]}</span>
              <span className="grind-tab-rating">
                {cs.games.length === 0 ? '—' : `${cs.rating}${cs.games.length < PROVISIONAL_GAMES ? '?' : ''}`}
              </span>
            </button>
          )
        })}
      </div>

      <div className="grind-rating-card">
        <div className="grind-rating-main">
          <span className="grind-rating-big">
            {cat.rating}
            {provisional && <span className="grind-provisional">?</span>}
          </span>
          <span className="grind-rating-sub">
            {CATEGORY_LABEL[tc.category].toLowerCase()} ·{' '}
            {provisional ? `provisional · ${cat.games.length}/${PROVISIONAL_GAMES} rated games` : `peak ${cat.peak}`}
          </span>
        </div>
        <div className="grind-rating-side">
          <span className="grind-record">
            {wins}W · {draws}D · {losses}L
          </span>
          <RatingSpark ratings={ratings} />
        </div>
      </div>

      <div className="grind-tc-row" role="radiogroup" aria-label="Time control">
        {TIME_CONTROLS.filter((t) => t.category === tc.category).map((t) => (
          <button
            key={t.id}
            role="radio"
            aria-checked={t.id === tc.id}
            className={`grind-tc${t.id === tc.id ? ' selected' : ''}`}
            onClick={() => pickTc(t)}
            disabled={searching}
          >
            {t.label}
          </button>
        ))}
      </div>

      {!searching && (
        <button className="primary grind-find" onClick={search}>
          Find match
        </button>
      )}
      {searching && !found && <div className="grind-search">Pairing you with an opponent…</div>}
      {found && (
        <div className="grind-found">
          <span className="avatar">{found.bot.avatar}</span>
          <div className="grind-found-who">
            <strong>
              {found.bot.name} ({found.bot.rating})
            </strong>
          </div>
          <span className="grind-found-color">
            {found.tc.label} · you play {found.color === 'w' ? 'White' : 'Black'}
          </span>
        </div>
      )}

      {recent.length > 0 && (
        <div className="grind-recent">
          <h2>Recent games</h2>
          <table>
            <tbody>
              {recent.map((g, i) => {
                const bot = botById(g.botId)
                return (
                  <tr key={cat.games.length - i}>
                    <td className="grind-recent-result">
                      <span className={`grind-badge grind-${g.result}`}>
                        {g.result === 'win' ? 'W' : g.result === 'loss' ? 'L' : 'D'}
                      </span>
                    </td>
                    <td>
                      {bot?.avatar} {bot?.name ?? g.botId} ({g.botRating})
                    </td>
                    <td className="muted">{timeControlById(g.tc).label}</td>
                    <td className="muted">{g.color === 'w' ? 'White' : 'Black'}</td>
                    <td className={`grind-delta ${g.delta >= 0 ? 'up' : 'down'}`}>
                      {g.delta >= 0 ? '+' : ''}
                      {g.delta}
                    </td>
                    <td className="muted grind-recent-rating">{g.rating}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
