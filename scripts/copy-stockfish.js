// Copies the single-threaded Stockfish WASM build into public/ so it can be
// loaded as a classic web worker without COOP/COEP headers.
import { mkdirSync, copyFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const src = join(root, 'node_modules', 'stockfish', 'bin')
const dest = join(root, 'public', 'stockfish')

mkdirSync(dest, { recursive: true })
for (const file of ['stockfish-18-lite-single.js', 'stockfish-18-lite-single.wasm']) {
  copyFileSync(join(src, file), join(dest, file))
}
console.log('Copied Stockfish WASM build to public/stockfish/')
