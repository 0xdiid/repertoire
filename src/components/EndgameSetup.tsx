import { DEFENDED_START, stageLabel, STAGES } from '../endgames/positions'
import { loadBestStreak } from '../endgames/streak'

export function EndgameSetup({ onStart, onBack }: { onStart: () => void; onBack: () => void }) {
  const best = loadBestStreak()

  return (
    <div className="setup">
      <div className="screen-head">
        <button className="back" onClick={onBack} aria-label="Back to home">
          ←
        </button>
        <h1 className="screen-title">Endgame rush</h1>
      </div>

      <p className="tagline">
        Mate from easy winning positions against Stockfish's best defense. Checkmate advances you; stalemate, any
        draw, or letting the win slip ends the run. No timer.
      </p>

      <section>
        <h2>Stages</h2>
        <p className="hint-text">
          Bare king first: {STAGES.slice(0, DEFENDED_START).map((s) => s.name).join(' → ')}.
        </p>
        <p className="hint-text">
          Then defended: {STAGES.slice(DEFENDED_START).map(stageLabel).join(' → ')}, on repeat.
        </p>
        {best > 0 && (
          <p className="hint-text">
            Best run: <strong>{best}</strong> mate{best === 1 ? '' : 's'}
          </p>
        )}
      </section>

      <button className="primary" onClick={onStart}>
        Start endgame rush
      </button>
    </div>
  )
}
