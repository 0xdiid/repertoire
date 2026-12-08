import { useState } from 'react'
import { Home } from './components/Home'
import { Setup, type GameConfig } from './components/Setup'
import { EndgameSetup } from './components/EndgameSetup'
import { Game } from './components/Game'
import { EndgameGame } from './components/EndgameGame'
import { CountingGame } from './components/CountingGame'
import { AnalysisBoard } from './components/AnalysisBoard'
import { GrindLobby, type GrindMatch } from './components/GrindLobby'
import { GrindGame } from './components/GrindGame'
import { Profile } from './components/Profile'
import './App.css'

type Screen =
  | { kind: 'home' }
  | { kind: 'openings-setup' }
  | { kind: 'endgames-setup' }
  | { kind: 'openings-game'; config: GameConfig }
  | { kind: 'endgames-game' }
  | { kind: 'counting-game' }
  | { kind: 'analysis' }
  | { kind: 'grind-lobby'; autoSearch: boolean }
  | { kind: 'grind-game'; match: GrindMatch }
  | { kind: 'profile' }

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
          onGrind={() => setScreen({ kind: 'grind-lobby', autoSearch: false })}
          onProfile={() => setScreen({ kind: 'profile' })}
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
    case 'profile':
      return <Profile onBack={() => setScreen({ kind: 'home' })} />
    case 'grind-lobby':
      return (
        <GrindLobby
          autoSearch={screen.autoSearch}
          onBack={() => setScreen({ kind: 'home' })}
          onMatch={(match) => setScreen({ kind: 'grind-game', match })}
        />
      )
    case 'grind-game':
      return (
        <GrindGame
          key={`${screen.match.bot.id}-${screen.match.color}-${screen.match.tc.id}`}
          bot={screen.match.bot}
          color={screen.match.color}
          tc={screen.match.tc}
          onNext={() => setScreen({ kind: 'grind-lobby', autoSearch: true })}
          onExit={() => setScreen({ kind: 'grind-lobby', autoSearch: false })}
        />
      )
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
