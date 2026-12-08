import type { CountingAnalysis, SquareCount } from '../counting/analysis'

const GLYPH: Record<string, string> = { p: '♟', n: '♞', b: '♝', r: '♜', q: '♛', k: '♚' }

function pieceLabel(c: SquareCount): string {
  return `${GLYPH[c.piece]}${c.square}`
}

export function OverlayLegend() {
  return (
    <div className="legend">
      <div className="legend-row">
        <span className="swatch swatch-hanging" /> hanging — attacked, no defenders
      </div>
      <div className="legend-row">
        <span className="swatch swatch-outnumbered" /> winnable — trades win material for the attacker
      </div>
      <div className="legend-row">
        <span className="swatch swatch-loose" /> loose — no defenders, not attacked
      </div>
      <div className="legend-row">
        <span className="swatch swatch-pinned" /> pinned
      </div>
      <div className="legend-row">
        <span className="swatch swatch-tactic" /> tactic available
      </div>
    </div>
  )
}

export function SquareDetail({ detail, analysis }: { detail: SquareCount; analysis: CountingAnalysis }) {
  return (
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
      {detail.see !== undefined && (
        <div className="panel-row">
          <span className="label">Exchange</span>
          <span className="san">
            {detail.color === 'w' ? 'black' : 'white'} takes: {detail.see > 0 ? '+' : ''}
            {detail.see}
          </span>
        </div>
      )}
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
  )
}
