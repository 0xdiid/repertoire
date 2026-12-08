import { ENGINE_LEVELS } from '../config'
import { loadBestStreak } from '../endgames/streak'
import { loadCountingStats } from '../counting/stats'
import { PROVISIONAL_GAMES, grindRecord, loadGrind } from '../grind/rating'
import { CATEGORY_LABEL, GRIND_CATEGORIES } from '../grind/time'
import { loadSetup } from './setupStorage'

export function Profile({ onBack }: { onBack: () => void }) {
  const grind = loadGrind()
  const endgameBest = loadBestStreak()
  const counting = loadCountingStats()
  const setup = loadSetup()
  const openingsCount = setup.selectedByColor[setup.color].length
  const level = ENGINE_LEVELS[setup.levelIdx]

  const totalGrindGames = GRIND_CATEGORIES.reduce((n, c) => n + grind.categories[c].games.length, 0)

  return (
    <div className="setup profile">
      <div className="screen-head">
        <button className="back" onClick={onBack} aria-label="Back to home">
          ←
        </button>
        <h1 className="screen-title">Profile</h1>
      </div>

      <h2>The Grind</h2>
      <div className="profile-card">
        {totalGrindGames === 0 && <span className="profile-empty">No rated games yet.</span>}
        {totalGrindGames > 0 && (
          <table className="profile-table">
            <thead>
              <tr>
                <th />
                <th>Rating</th>
                <th>Peak</th>
                <th>Record</th>
              </tr>
            </thead>
            <tbody>
              {GRIND_CATEGORIES.map((c) => {
                const cat = grind.categories[c]
                const r = grindRecord(cat)
                const played = cat.games.length > 0
                return (
                  <tr key={c}>
                    <td className="profile-label">{CATEGORY_LABEL[c]}</td>
                    <td className="profile-num">
                      {played ? `${cat.rating}${cat.games.length < PROVISIONAL_GAMES ? '?' : ''}` : '—'}
                    </td>
                    <td className="profile-num muted-ink">{played ? cat.peak : '—'}</td>
                    <td className="profile-num muted-ink">
                      {played ? `${r.wins}W · ${r.draws}D · ${r.losses}L` : '—'}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </div>

      <h2>Endgame rush</h2>
      <div className="profile-card">
        {endgameBest === 0 && <span className="profile-empty">No runs yet.</span>}
        {endgameBest > 0 && (
          <div className="profile-stat-row">
            <span className="profile-stat">
              <span className="profile-num-big">{endgameBest}</span>
              <span className="profile-stat-label">best run (mates)</span>
            </span>
          </div>
        )}
      </div>

      <h2>Counting problems</h2>
      <div className="profile-card">
        {counting.boards === 0 && <span className="profile-empty">No boards finished yet.</span>}
        {counting.boards > 0 && (
          <div className="profile-stat-row">
            <span className="profile-stat">
              <span className="profile-num-big">{counting.bestStreak}</span>
              <span className="profile-stat-label">best perfect streak</span>
            </span>
            <span className="profile-stat">
              <span className="profile-num-big">{counting.perfect}</span>
              <span className="profile-stat-label">perfect boards</span>
            </span>
            <span className="profile-stat">
              <span className="profile-num-big">{counting.boards}</span>
              <span className="profile-stat-label">boards finished</span>
            </span>
          </div>
        )}
      </div>

      <h2>Openings</h2>
      <div className="profile-card">
        <div className="profile-stat-row">
          <span className="profile-stat">
            <span className="profile-num-big">{openingsCount}</span>
            <span className="profile-stat-label">
              opening{openingsCount === 1 ? '' : 's'} as {setup.color === 'w' ? 'White' : 'Black'}
            </span>
          </span>
          <span className="profile-stat">
            <span className="profile-num-big">{level.avatar}</span>
            <span className="profile-stat-label">
              training vs {level.name} ({level.rating})
            </span>
          </span>
        </div>
      </div>
    </div>
  )
}
