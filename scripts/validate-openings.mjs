import { Chess } from 'chess.js'
import { readFileSync } from 'node:fs'

// Crude TS→data extraction: eval the OPENINGS literal from the source file.
const src = readFileSync('src/book/openings.ts', 'utf8')
const start = src.indexOf('export const OPENINGS')
const literal = src.slice(src.indexOf('[', start), src.lastIndexOf(']') + 1)
const openings = eval(literal)

let failures = 0
for (const opening of openings) {
  for (const line of opening.lines) {
    const chess = new Chess()
    const stripped = line.moves.replace(/\{[^}]*\}/g, ' ').trim()
    for (const san of stripped.split(/\s+/)) {
      try {
        chess.move(san)
      } catch (e) {
        console.error(`FAIL: ${opening.name} — ${line.name}: illegal "${san}" after ${chess.history().join(' ')}`)
        failures++
        break
      }
    }
  }
}
console.log(failures === 0 ? 'All lines legal.' : `${failures} bad line(s).`)
process.exit(failures ? 1 : 0)
