import { useState } from 'react'
import { Setup, type GameConfig } from './components/Setup'
import { Game } from './components/Game'
import './App.css'

export default function App() {
  const [config, setConfig] = useState<GameConfig | null>(null)

  return config ? (
    <Game key={JSON.stringify({ ...config, openings: config.openings.map((o) => o.id) })} config={config} onExit={() => setConfig(null)} />
  ) : (
    <Setup onStart={setConfig} />
  )
}
