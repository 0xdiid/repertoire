export type BotSpeed = "fast" | "steady" | "slow";
export type BotResigns = "never" | "hopeless" | "early";

export interface GrindBot {
  id: string;
  name: string;
  avatar: string;
  rating: number;
  /**
   * UCI options for this strength. Stockfish's UCI_Elo floor is 1320, so
   * weaker bots fall back to low Skill Level with short move times.
   */
  options: Record<string, string | number>;
  movetimeMs: number;
  /**
   * % chance per move to play a uniformly random legal move instead of
   * asking the engine. Even Skill Level 0 is far too strong for the bottom
   * of the ladder; this is what makes the weakest bots actually beatable.
   */
  wildPct?: number;
  /**
   * Opening lines (SAN from the start position, both sides' moves
   * interleaved) this bot steers toward while the game still matches one.
   * The moment the opponent deviates, the engine takes over. Works for
   * either color: the bot simply plays a line's next move when the game so
   * far is a prefix of it.
   */
  lines?: string[][];
  /** Thinking-pause temperament. Slow bots burn real clock time. */
  speed?: BotSpeed;
  /**
   * Whether the bot concedes lost positions: "early" throws in the towel
   * a piece or two down, "hopeless" only when the game is truly gone,
   * "never" plays to the bitter end (beginners never resign).
   */
  resigns?: BotResigns;
}

/**
 * UCI_Elo bot for a given *displayed* rating. Benchmarking against the
 * sub-1320 ladder showed the limiter plays well below its label at our
 * move times (UCI_Elo 1350 measured ~200 low; the 1650→1950 spread
 * measured ~160), so the internal elo is stretched to compensate and
 * stronger bots get progressively more thinking time. Capped at
 * Stockfish's UCI_Elo maximum of 3190, so the very top rungs compress —
 * acceptable at 2800+.
 */
function limited(
  label: number,
  movetimeMs = 400,
): Pick<GrindBot, "options" | "movetimeMs"> {
  // Measured compression is ~0.5 at these move times, hence the 0.55 slope.
  const internal = Math.min(
    3190,
    Math.round(label + 100 + (label - 1350) * 0.55),
  );
  return {
    options: { UCI_LimitStrength: "true", UCI_Elo: internal },
    movetimeMs,
  };
}

/* ---------------- Opening repertoires ----------------
   Shared line-sets, assigned per bot. A line is one SAN sequence from the
   start; a set usually covers both a white plan and a black defense so the
   same bot has a personality with either color. */

const LONDON = [
  ["d4", "d5", "Bf4", "Nf6", "e3", "e6", "Nf3"],
  ["d4", "Nf6", "Bf4", "e6", "e3", "d5", "Nf3"],
];

const QUEENS_GAMBIT = [
  ["d4", "d5", "c4", "e6", "Nc3", "Nf6", "Bg5"],
  ["d4", "Nf6", "c4", "e6", "Nf3", "d5", "Nc3"],
];

const ITALIAN = [
  ["e4", "e5", "Nf3", "Nc6", "Bc4", "Bc5", "c3", "Nf6", "d3"],
  ["e4", "e5", "Nf3", "Nc6", "Bc4", "Nf6", "d3", "Bc5", "c3"],
];

const RUY_LOPEZ = [
  ["e4", "e5", "Nf3", "Nc6", "Bb5", "a6", "Ba4", "Nf6", "O-O"],
];

const KINGS_GAMBIT = [["e4", "e5", "f4", "exf4", "Nf3", "g5", "Bc4"]];

const WING_GAMBIT = [["e4", "c5", "b4", "cxb4", "a3"]];

const SCOTCH = [["e4", "e5", "Nf3", "Nc6", "d4", "exd4", "Nxd4"]];

const OPEN_SICILIAN = [
  ["e4", "c5", "Nf3", "d6", "d4", "cxd4", "Nxd4", "Nf6", "Nc3"],
];

const NAJDORF = [
  ["e4", "c5", "Nf3", "d6", "d4", "cxd4", "Nxd4", "Nf6", "Nc3", "a6"],
];

const CARO_KANN = [
  ["e4", "c6", "d4", "d5", "e5", "Bf5"],
  ["e4", "c6", "d4", "d5", "Nc3", "dxe4", "Nxe4"],
];

const FRENCH = [
  ["e4", "e6", "d4", "d5", "e5", "c5"],
  ["e4", "e6", "d4", "d5", "Nc3", "Nf6"],
];

const SCANDINAVIAN = [["e4", "d5", "exd5", "Qxd5", "Nc3", "Qa5"]];

const KINGS_INDIAN = [["d4", "Nf6", "c4", "g6", "Nc3", "Bg7", "e4", "d6"]];

const SLAV = [["d4", "d5", "c4", "c6", "Nf3", "Nf6"]];

const DUTCH = [["d4", "f5", "g3", "Nf6", "Bg2", "e6"]];

const FLANK = [
  ["b3", "e5", "Bb2", "Nc6", "e3"],
  ["g3", "d5", "Bg2", "Nf6", "Nf3"],
  ["Nf3", "d5", "g3", "Nf6", "Bg2"],
];

const HYPERMODERN = [
  ["e4", "g6", "d4", "Bg7", "Nc3", "d6"],
  ["d4", "b6", "e4", "Bb7", "Nc3", "e6"],
];

/* ---------------- The ladder ---------------- */

export const GRIND_BOTS: GrindBot[] = [
  // -- The basement: mostly random, never resign. --
  {
    id: "beans",
    name: "Beans",
    avatar: "🐌",
    rating: 150,
    options: { "Skill Level": 0 },
    movetimeMs: 30,
    wildPct: 45,
    speed: "slow",
    resigns: "never",
  },
  {
    id: "doug",
    name: "Doug",
    avatar: "🐢",
    rating: 225,
    options: { "Skill Level": 0 },
    movetimeMs: 30,
    wildPct: 41,
    speed: "slow",
    resigns: "never",
  },
  {
    id: "mochi",
    name: "Mochi",
    avatar: "🐁",
    rating: 300,
    options: { "Skill Level": 0 },
    movetimeMs: 30,
    wildPct: 37,
    speed: "fast",
    resigns: "never",
  },
  {
    id: "nib",
    name: "Nib",
    avatar: "🐜",
    rating: 375,
    options: { "Skill Level": 0 },
    movetimeMs: 35,
    wildPct: 33,
    resigns: "never",
  },
  {
    id: "tato",
    name: "Tato",
    avatar: "🦔",
    rating: 450,
    options: { "Skill Level": 0 },
    movetimeMs: 35,
    wildPct: 28,
    speed: "slow",
    resigns: "never",
    lines: [["e4"], ["h4", "e5", "h5"]],
  },
  {
    id: "pip",
    name: "Pip",
    avatar: "🐛",
    rating: 525,
    options: { "Skill Level": 0 },
    movetimeMs: 40,
    wildPct: 24,
    speed: "fast",
    resigns: "never",
    lines: SCANDINAVIAN,
  },
  {
    id: "wren",
    name: "Wren",
    avatar: "🐦",
    rating: 600,
    options: { "Skill Level": 0 },
    movetimeMs: 60,
    wildPct: 22,
    resigns: "never",
    lines: ITALIAN,
  },
  {
    id: "momo",
    name: "Momo",
    avatar: "🐹",
    rating: 675,
    options: { "Skill Level": 0 },
    movetimeMs: 75,
    wildPct: 18,
    speed: "fast",
    resigns: "never",
    lines: WING_GAMBIT,
  },
  {
    id: "fig",
    name: "Fig",
    avatar: "🐸",
    rating: 750,
    options: { "Skill Level": 0 },
    movetimeMs: 60,
    wildPct: 14,
    resigns: "never",
    lines: LONDON,
  },
  // -- Improving amateurs: real openings appear, still blunder-prone. --
  {
    id: "penny",
    name: "Penny",
    avatar: "🐣",
    rating: 825,
    options: { "Skill Level": 0 },
    movetimeMs: 70,
    wildPct: 12,
    speed: "fast",
    resigns: "never",
    lines: ITALIAN,
  },
  {
    id: "ollie",
    name: "Ollie",
    avatar: "🦦",
    rating: 900,
    options: { "Skill Level": 1 },
    movetimeMs: 100,
    wildPct: 10,
    speed: "slow",
    lines: [...LONDON, ...CARO_KANN],
  },
  {
    id: "ziggy",
    name: "Ziggy",
    avatar: "🦜",
    rating: 975,
    options: { "Skill Level": 1 },
    movetimeMs: 100,
    wildPct: 8,
    speed: "fast",
    lines: [...KINGS_GAMBIT, ...WING_GAMBIT, ...SCANDINAVIAN],
  },
  {
    id: "juju",
    name: "Juju",
    avatar: "🐒",
    rating: 1050,
    options: { "Skill Level": 1 },
    movetimeMs: 110,
    wildPct: 6,
    lines: HYPERMODERN,
  },
  {
    id: "casey",
    name: "Casey",
    avatar: "🐶",
    rating: 1125,
    options: { "Skill Level": 2 },
    movetimeMs: 120,
    wildPct: 7,
    lines: [...ITALIAN, ...FRENCH],
  },
  {
    id: "bram",
    name: "Bram",
    avatar: "🦫",
    rating: 1200,
    options: { "Skill Level": 2 },
    movetimeMs: 130,
    wildPct: 5,
    speed: "slow",
    lines: [...LONDON, ...SLAV],
  },
  {
    id: "juno",
    name: "Juno",
    avatar: "🐰",
    rating: 1275,
    options: { "Skill Level": 2 },
    movetimeMs: 140,
    wildPct: 4,
    speed: "fast",
    lines: [...SCOTCH, ...CARO_KANN],
  },
  // -- Club players (UCI_Elo from here up). --
  {
    id: "cleo",
    name: "Cleo",
    avatar: "🦊",
    rating: 1350,
    ...limited(1350),
    lines: [...ITALIAN, ...FRENCH],
    resigns: "hopeless",
  },
  {
    id: "hugo",
    name: "Hugo",
    avatar: "🦭",
    rating: 1425,
    ...limited(1425),
    speed: "slow",
    lines: [...QUEENS_GAMBIT, ...SLAV],
    resigns: "hopeless",
  },
  {
    id: "basil",
    name: "Basil",
    avatar: "🦡",
    rating: 1500,
    ...limited(1500, 450),
    lines: [...LONDON, ...CARO_KANN],
    resigns: "hopeless",
  },
  {
    id: "wanda",
    name: "Wanda",
    avatar: "🦢",
    rating: 1575,
    ...limited(1575, 500),
    speed: "fast",
    lines: [...KINGS_GAMBIT, ...DUTCH],
    resigns: "hopeless",
  },
  {
    id: "sasha",
    name: "Sasha",
    avatar: "🦉",
    rating: 1650,
    ...limited(1650, 500),
    lines: [...RUY_LOPEZ, ...FRENCH],
    resigns: "hopeless",
  },
  {
    id: "piotr",
    name: "Piotr",
    avatar: "🐗",
    rating: 1725,
    ...limited(1725, 550),
    speed: "slow",
    lines: [...QUEENS_GAMBIT, ...KINGS_INDIAN],
    resigns: "hopeless",
  },
  {
    id: "rook",
    name: "Rook",
    avatar: "🐦‍⬛",
    rating: 1800,
    ...limited(1800, 550),
    lines: [...SCOTCH, ...OPEN_SICILIAN],
    resigns: "hopeless",
  },
  {
    id: "ida",
    name: "Ida",
    avatar: "🐝",
    rating: 1875,
    ...limited(1875, 650),
    speed: "fast",
    lines: [...ITALIAN, ...NAJDORF],
    resigns: "hopeless",
  },
  {
    id: "ezra",
    name: "Ezra",
    avatar: "🦈",
    rating: 1950,
    ...limited(1950, 650),
    lines: [...RUY_LOPEZ, ...OPEN_SICILIAN],
    resigns: "hopeless",
  },
  {
    id: "lev",
    name: "Lev",
    avatar: "🦬",
    rating: 2025,
    ...limited(2025, 700),
    speed: "slow",
    lines: [...QUEENS_GAMBIT, ...SLAV],
    resigns: "hopeless",
  },
  // -- Experts and up: sharper books, quicker to concede. --
  {
    id: "vera",
    name: "Vera",
    avatar: "🐍",
    rating: 2100,
    ...limited(2100, 700),
    lines: [...FLANK, ...NAJDORF],
    resigns: "early",
  },
  {
    id: "nadia",
    name: "Nadia",
    avatar: "🕷️",
    rating: 2175,
    ...limited(2175, 800),
    speed: "fast",
    lines: [...OPEN_SICILIAN, ...KINGS_INDIAN],
    resigns: "early",
  },
  {
    id: "mira",
    name: "Mira",
    avatar: "🐆",
    rating: 2250,
    ...limited(2250, 800),
    lines: [...RUY_LOPEZ, ...NAJDORF],
    resigns: "early",
  },
  {
    id: "bo",
    name: "Bo",
    avatar: "🐃",
    rating: 2325,
    ...limited(2325, 900),
    speed: "slow",
    lines: [...QUEENS_GAMBIT, ...CARO_KANN],
    resigns: "early",
  },
  {
    id: "odin",
    name: "Odin",
    avatar: "🐺",
    rating: 2400,
    ...limited(2400, 900),
    lines: [...KINGS_GAMBIT, ...KINGS_INDIAN],
    resigns: "early",
  },
  {
    id: "petra",
    name: "Petra",
    avatar: "🦅",
    rating: 2500,
    ...limited(2500, 1000),
    speed: "fast",
    lines: [...RUY_LOPEZ, ...NAJDORF],
    resigns: "early",
  },
  {
    id: "leon",
    name: "Leon",
    avatar: "🦁",
    rating: 2600,
    ...limited(2600, 1000),
    lines: [...ITALIAN, ...OPEN_SICILIAN],
    resigns: "early",
  },
  {
    id: "kass",
    name: "Kass",
    avatar: "🐉",
    rating: 2700,
    ...limited(2700, 1100),
    lines: [...FLANK, ...KINGS_INDIAN],
    resigns: "early",
  },
  {
    id: "yara",
    name: "Yara",
    avatar: "🐋",
    rating: 2825,
    ...limited(2825, 1200),
    speed: "slow",
    lines: [...QUEENS_GAMBIT, ...NAJDORF],
    resigns: "early",
  },
  {
    id: "fisher",
    name: "Fisher",
    avatar: "🐟",
    rating: 2950,
    ...limited(2950, 1200),
    lines: [...RUY_LOPEZ, ...NAJDORF],
    resigns: "early",
  },
];

export function botById(id: string): GrindBot | undefined {
  return GRIND_BOTS.find((b) => b.id === id);
}

/** How far from your rating matchmaking will look for an opponent. */
const MATCH_WINDOW = 200;

/**
 * Pick an opponent near the given rating — a little better or a little worse.
 * Avoids an immediate rematch when any other candidate exists.
 */
export function findOpponent(rating: number, excludeId?: string): GrindBot {
  let candidates = GRIND_BOTS.filter(
    (b) => Math.abs(b.rating - rating) <= MATCH_WINDOW,
  );
  if (candidates.length === 0) {
    // Off the ends of the ladder — take the two nearest rungs.
    candidates = [...GRIND_BOTS]
      .sort((a, b) => Math.abs(a.rating - rating) - Math.abs(b.rating - rating))
      .slice(0, 2);
  }
  const fresh = candidates.filter((b) => b.id !== excludeId);
  if (fresh.length > 0) candidates = fresh;
  return candidates[Math.floor(Math.random() * candidates.length)];
}
