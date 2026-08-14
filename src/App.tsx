import { useState } from 'react'
import { Home } from './components/Home'
import { Setup, type GameConfig } from './components/Setup'
import { EndgameSetup } from './components/EndgameSetup'
import { Game } from './components/Game'
import { EndgameGame } from './components/EndgameGame'
import { CountingGame } from './components/CountingGame'
import { AnalysisBoard } from './components/AnalysisBoard'
import './App.css'

type Screen =
  | { kind: 'home' }
  | { kind: 'openings-setup' }
  | { kind: 'endgames-setup' }
  | { kind: 'openings-game'; config: GameConfig }
  | { kind: 'endgames-game' }
  | { kind: 'counting-game' }
  | { kind: 'analysis' }

export default function App() {
  const [screen, setScreen] = useState<Screen>({ kind: 'home' })

  switch (screen.kind) {
    case 'home':
      return (
        <Home
          onOpenings={() => setScreen({ kind: 'openings-setup' })}
          onEndgames={() => setScreen({ kind: 'endgames-setup' })}
          onCounting={() => setScreen({ kind: 'counting-game' })}
          onAnalysis={() => setScreen({ kind: 'analysis' })}
        />
      )
    case 'openings-setup':
      return (
        <Setup
          onBack={() => setScreen({ kind: 'home' })}
          onStart={(config) => setScreen({ kind: 'openings-game', config })}
        />
      )
    case 'endgames-setup':
      return (
        <EndgameSetup
          onBack={() => setScreen({ kind: 'home' })}
          onStart={() => setScreen({ kind: 'endgames-game' })}
        />
      )
    case 'endgames-game':
      return <EndgameGame onExit={() => setScreen({ kind: 'endgames-setup' })} />
    case 'counting-game':
      return <CountingGame onExit={() => setScreen({ kind: 'home' })} />
    case 'analysis':
      return <AnalysisBoard onExit={() => setScreen({ kind: 'home' })} />
    case 'openings-game': {
      const { config } = screen
      return (
        <Game
          key={JSON.stringify({ ...config, openings: config.openings.map((o) => o.id) })}
          config={config}
          onExit={() => setScreen({ kind: 'openings-setup' })}
        />
      )
    }
  }
}
