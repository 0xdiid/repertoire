// Stockfish audit of every repertoire line: walks each ply, evals the
// position, and reports final evals plus any of our own book moves that
// lose ground. Requires a native `stockfish` binary on PATH.
//
//   node scripts/audit-lines.mjs [depth] [id,id,...]   (default depth 20, all openings)
import { Chess } from 'chess.js'
import { readFileSync } from 'node:fs'
import { spawn } from 'node:child_process'

const DEPTH = Number(process.argv[2] ?? 20)
const DROP_CP = 40

// Crude TS→data extraction: eval the OPENINGS literal from the source file.
const src = readFileSync('src/book/openings.ts', 'utf8')
const start = src.indexOf('export const OPENINGS')
const literal = src.slice(src.indexOf('[', start), src.lastIndexOf(']') + 1)
const idFilter = process.argv[3] ? new Set(process.argv[3].split(',')) : null
const openings = eval(literal).filter((o) => !idFilter || idFilter.has(o.id))

const proc = spawn('stockfish')
let buf = ''
let waiter = null
proc.stdout.on('data', (d) => {
  buf += d.toString()
  waiter?.()
})
const send = (cmd) => proc.stdin.write(cmd + '\n')
const waitFor = (regex) =>
  new Promise((resolve) => {
    const check = () => {
      const m = buf.match(regex)
      if (m) {
        waiter = null
        resolve(m)
      }
    }
    waiter = check
    check()
  })

send('uci')
await waitFor(/uciok/)
send('setoption name Threads value 6')
send('setoption name Hash value 512')

const cache = new Map()
/** Eval from White's perspective in centipawns, plus the engine's best move. */
async function evalFen(fen) {
  const cached = cache.get(fen)
  if (cached) return cached
  buf = ''
  send('position fen ' + fen)
  send('go depth ' + DEPTH)
  await waitFor(/bestmove/)
  const infos = [...buf.matchAll(/info depth (\d+) .*?score (cp|mate) (-?\d+).*? pv (\S+)/g)]
  const last = infos[infos.length - 1]
  let cp = last[2] === 'cp' ? Number(last[3]) : Math.sign(Number(last[3])) * (10000 - Math.abs(Number(last[3])))
  if (fen.split(' ')[1] === 'b') cp = -cp
  const bestUci = buf.match(/bestmove (\S+)/)[1]
  const c = new Chess(fen)
  let bestSan = bestUci
  try {
    bestSan = c.move({ from: bestUci.slice(0, 2), to: bestUci.slice(2, 4), promotion: bestUci[4] }).san
  } catch {}
  const result = { cp, bestSan }
  cache.set(fen, result)
  return result
}

const pawns = (cp) => (cp / 100).toFixed(2)
const finals = []
const drops = []
let done = 0
const totalLines = openings.reduce((n, o) => n + o.lines.length, 0)
for (const opening of openings) {
  const sign = opening.color === 'w' ? 1 : -1 // trainee perspective
  for (const line of opening.lines) {
    const name = `${opening.name} — ${line.name}`
    const chess = new Chess()
    const sans = line.moves.replace(/\{[^}]*\}/g, ' ').trim().split(/\s+/)
    let prev = await evalFen(chess.fen())
    for (const san of sans) {
      const ours = chess.turn() === opening.color
      const before = prev
      chess.move(san)
      prev = await evalFen(chess.fen())
      if (ours && sign * (before.cp - prev.cp) >= DROP_CP) {
        drops.push(
          `${name}: ply ${chess.history().length} ${san} (${pawns(sign * before.cp)} -> ${pawns(sign * prev.cp)}), engine prefers ${before.bestSan}`,
        )
      }
    }
    finals.push({ name, color: opening.color, eval: sign * prev.cp })
    done++
    console.error(`[${done}/${totalLines}] ${name}: final ${pawns(sign * prev.cp)}`)
  }
}

console.log('\n=== FINAL EVALS (our perspective, pawns) ===')
for (const f of finals.sort((a, b) => a.eval - b.eval)) {
  console.log(`${pawns(f.eval).padStart(6)}  ${f.color}  ${f.name}`)
}
console.log(`\n=== OUR BOOK MOVES LOSING >= ${pawns(DROP_CP)} ===`)
for (const d of drops) console.log(d)
if (drops.length === 0) console.log('(none)')
send('quit')
