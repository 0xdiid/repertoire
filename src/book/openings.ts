/**
 * Built-in repertoire data. Each line is a space-separated SAN sequence from
 * move 1 (no move numbers). Lines include the opponent's replies we cover —
 * if the opponent leaves these lines, the app falls back to "opening
 * principles" (engine-checked play).
 *
 * All lines are validated legal by scripts/validate-openings.mjs.
 */

export interface RepertoireLine {
  name: string;
  moves: string;
}

export interface Opening {
  id: string;
  name: string;
  /** The color this repertoire is played as. */
  color: "w" | "b";
  description: string;
  /** Why this opening: the plan and what you get out of it. */
  ideas: string;
  lines: RepertoireLine[];
}

export const OPENINGS: Opening[] = [
  // ── White ────────────────────────────────────────────────────────────
  {
    id: "scotch",
    name: "Scotch Game",
    color: "w",
    description: "1.e4 e5 2.Nf3 Nc6 3.d4 — open the center immediately.",
    ideas:
      "Open the center on move 3 so you always know your structure. Pieces get natural squares, you develop fast, and Black needs precise theory to equalize.",
    lines: [
      {
        name: "Classical (4...Bc5)",
        moves:
          "e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Bc5 Be3 Qf6 c3 Nge7 Bc4 Ne5 Be2 Qg6 O-O d6 f4 Nc4 Bxc4 Qxe4",
      },
      {
        name: "Schmidt / Mieses (4...Nf6)",
        moves:
          "e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Nf6 Nxc6 bxc6 e5 Qe7 Qe2 Nd5 c4 Ba6 b3 g6 f4 Bg7 Ba3",
      },
      {
        name: "Steinitz (4...Qh4)",
        moves:
          "e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Qh4 Nc3 Bb4 Be2 Qxe4 Ndb5 Bxc3+ bxc3 Kd8 O-O",
      },
      {
        name: "4...Qf6 sideline",
        moves:
          "e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Qf6 Be3 Bc5 c3 Nge7 Bc4 Ne5 Be2 Qg6 O-O",
      },
      {
        name: "Declined with 3...d6",
        moves: "e4 e5 Nf3 Nc6 d4 d6 Bb5 exd4 Nxd4 Bd7 Nc3 Nf6 O-O Be7 Re1",
      },
    ],
  },
  {
    id: "smith-morra",
    name: "Smith-Morra Gambit (vs Sicilian)",
    color: "w",
    description: "1.e4 c5 2.d4 cxd4 3.c3 — gambit a pawn for fast development.",
    ideas:
      "A pawn for a big lead in development and open c- and d-files. Your rooks and bishops hit Black's position before it exists — one slow move and the attack crashes through.",
    lines: [
      {
        name: "Main line (accepted)",
        moves:
          "e4 c5 d4 cxd4 c3 dxc3 Nxc3 Nc6 Nf3 d6 Bc4 e6 O-O Nf6 Qe2 Be7 Rd1 e5 h3 O-O Be3",
      },
      {
        name: "Accepted, early ...a6",
        moves:
          "e4 c5 d4 cxd4 c3 dxc3 Nxc3 a6 Nf3 Nc6 Bc4 d6 O-O Nf6 Qe2 Bg4 Rd1 e6 Be3",
      },
      {
        name: "Declined with 3...Nf6",
        moves:
          "e4 c5 d4 cxd4 c3 Nf6 e5 Nd5 Nf3 Nc6 cxd4 d6 Bc4 Nb6 Bb5 dxe5 Nxe5 Bd7 Nxd7 Qxd7 Nc3",
      },
      {
        name: "Declined with 3...d3",
        moves: "e4 c5 d4 cxd4 c3 d3 Bxd3 Nc6 Nf3 d6 O-O Nf6 h3 e6 Bf4 Be7 Nbd2",
      },
      {
        name: "Declined with 3...d5",
        moves:
          "e4 c5 d4 cxd4 c3 d5 exd5 Qxd5 cxd4 Nc6 Nf3 Bg4 Be2 e6 Nc3 Qa5 O-O Nf6 Be3",
      },
    ],
  },
  {
    id: "italian",
    name: "Italian Game",
    color: "w",
    description: "1.e4 e5 2.Nf3 Nc6 3.Bc4 — quiet buildup or sharp gambits.",
    ideas:
      "Develop naturally toward f7 and castle early. The quiet c3-d3 buildup squeezes slowly; the gambit lines open the center while Black's king is still home.",
    lines: [
      {
        name: "Giuoco Pianissimo",
        moves:
          "e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d6 O-O O-O Re1 a6 a4 Ba7 h3 h6 Nbd2",
      },
      {
        name: "Two Knights: 4.Ng5",
        moves:
          "e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Na5 Bb5+ c6 dxc6 bxc6 Be2 h6 Nf3 e4 Ne5 Bd6 d4 exd3 Nxd3",
      },
      {
        name: "Evans Gambit",
        moves:
          "e4 e5 Nf3 Nc6 Bc4 Bc5 b4 Bxb4 c3 Ba5 d4 exd4 O-O d6 cxd4 Bb6 Nc3",
      },
      {
        name: "Hungarian (3...Be7)",
        moves: "e4 e5 Nf3 Nc6 Bc4 Be7 d4 exd4 Nxd4 d6 O-O Nf6 Nc3 O-O",
      },
    ],
  },
  {
    id: "ruy-lopez",
    name: "Ruy Lopez",
    color: "w",
    description: "1.e4 e5 2.Nf3 Nc6 3.Bb5 — the classical main event.",
    ideas:
      "Pressure e5 through the c6 knight and improve your pieces patiently. Black defends slightly passively for a long time while you choose between kingside attack and queenside space.",
    lines: [
      {
        name: "Closed main line",
        moves:
          "e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3 O-O h3 Na5 Bc2 c5 d4 Qc7",
      },
      {
        name: "Berlin with 4.d3",
        moves: "e4 e5 Nf3 Nc6 Bb5 Nf6 d3 Bc5 c3 O-O O-O d6 Nbd2 a6 Ba4 Ba7 h3",
      },
      {
        name: "Exchange Variation",
        moves:
          "e4 e5 Nf3 Nc6 Bb5 a6 Bxc6 dxc6 O-O f6 d4 exd4 Nxd4 c5 Nb3 Qxd1 Rxd1 Bg4 f3 Be6",
      },
    ],
  },
  {
    id: "vienna",
    name: "Vienna Game",
    color: "w",
    description: "1.e4 e5 2.Nc3 — flexible, with a gambit punch vs 2...Nf6.",
    ideas:
      "A King's Gambit with insurance: delay Nf3 so f4 comes with support. Against natural play you seize the full center and open the f-file for your rook.",
    lines: [
      {
        name: "Vienna Gambit (2...Nf6 3.f4 d5)",
        moves:
          "e4 e5 Nc3 Nf6 f4 d5 fxe5 Nxe4 Nf3 Be7 d4 O-O Bd3 f5 exf6 Bxf6 O-O Nc6",
      },
      {
        name: "2...Nc6 3.g3",
        moves: "e4 e5 Nc3 Nc6 g3 Bc5 Bg2 d6 Nge2 Nf6 O-O O-O d3 a6 h3",
      },
      {
        name: "Gambit accepted (3...exf4)",
        moves: "e4 e5 Nc3 Nf6 f4 exf4 e5 Ng8 Nf3 d6 d4",
      },
    ],
  },
  {
    id: "kings-gambit",
    name: "King's Gambit",
    color: "w",
    description: "1.e4 e5 2.f4 — the romantic attack.",
    ideas:
      "Give a pawn to rip open the f-file and take the whole center. Development and initiative outweigh material — and most opponents defend it badly.",
    lines: [
      {
        name: "Kieseritzky (3...g5)",
        moves: "e4 e5 f4 exf4 Nf3 g5 h4 g4 Ne5 Nf6 d4 d6 Nd3 Nxe4 Bxf4",
      },
      {
        name: "Modern (3...d5)",
        moves: "e4 e5 f4 exf4 Nf3 d5 exd5 Nf6 Bb5+ c6 dxc6 Nxc6 d4 Bd6 O-O O-O",
      },
      {
        name: "Declined (2...Bc5)",
        moves: "e4 e5 f4 Bc5 Nf3 d6 c3 Nf6 fxe5 dxe5 d4 exd4 cxd4 Bb4+ Bd2",
      },
      {
        name: "Falkbeer (2...d5)",
        moves: "e4 e5 f4 d5 exd5 e4 d3 Nf6 dxe4 Nxe4 Nf3 Bc5 Qe2",
      },
    ],
  },
  {
    id: "alapin",
    name: "Alapin (vs Sicilian)",
    color: "w",
    description: "1.e4 c5 2.c3 — sidestep Sicilian theory, build a big center.",
    ideas:
      "Skip mainline Sicilian theory: c3 prepares d4 and a full center. Positions stay structured and easy to play while Black's usual counterplay never starts.",
    lines: [
      {
        name: "2...Nf6 main line",
        moves:
          "e4 c5 c3 Nf6 e5 Nd5 d4 cxd4 Nf3 Nc6 cxd4 d6 Bc4 Nb6 Bb5 dxe5 Nxe5 Bd7 Nxd7 Qxd7 Nc3 e6 O-O",
      },
      {
        name: "2...d5 main line",
        moves:
          "e4 c5 c3 d5 exd5 Qxd5 d4 Nf6 Nf3 Bg4 Be2 e6 h3 Bh5 O-O Nc6 Be3 cxd4 cxd4",
      },
      {
        name: "2...e6",
        moves: "e4 c5 c3 e6 d4 d5 e5 Nc6 Nf3 Bd7 Be2 Nge7 O-O",
      },
    ],
  },
  {
    id: "london",
    name: "London System",
    color: "w",
    description: "1.d4 and 2.Bf4 — one solid setup against nearly everything.",
    ideas:
      "One setup against everything: Bf4, e3, c3, Bd3. Low theory, hard to attack, and the dark-square grip (Ne5, h4) gives real winning chances.",
    lines: [
      {
        name: "vs ...d5",
        moves: "d4 d5 Bf4 Nf6 e3 c5 c3 Nc6 Nd2 e6 Ngf3 Bd6 Bg3 O-O Bd3 b6 Ne5",
      },
      {
        name: "vs King's Indian setup",
        moves: "d4 Nf6 Bf4 g6 e3 Bg7 h3 O-O Nf3 d6 Be2 c5 c3 Nc6 O-O",
      },
      {
        name: "vs ...e6",
        moves: "d4 Nf6 Bf4 e6 e3 b6 Nf3 Bb7 Bd3 Be7 O-O O-O h3 c5 c3",
      },
    ],
  },
  {
    id: "queens-gambit",
    name: "Queen's Gambit",
    color: "w",
    description: "1.d4 d5 2.c4 — the classical fight for the center.",
    ideas:
      "Offer the c-pawn to deflect Black from the center — you nearly always get it back with the better structure, more space, and pressure down the d-file.",
    lines: [
      {
        name: "QGD main line",
        moves:
          "d4 d5 c4 e6 Nc3 Nf6 Bg5 Be7 e3 O-O Nf3 h6 Bh4 b6 cxd5 Nxd5 Bxe7 Qxe7 Nxd5 exd5 Rc1",
      },
      {
        name: "QGA main line",
        moves:
          "d4 d5 c4 dxc4 Nf3 Nf6 e3 e6 Bxc4 c5 O-O a6 Qe2 b5 Bb3 Bb7 Rd1 Nbd7 Nc3",
      },
      {
        name: "Slav main line",
        moves: "d4 d5 c4 c6 Nf3 Nf6 Nc3 dxc4 a4 Bf5 e3 e6 Bxc4 Bb4 O-O O-O Qe2",
      },
      {
        name: "Albin Countergambit",
        moves:
          "d4 d5 c4 e5 dxe5 d4 Nf3 Nc6 g3 Nge7 Bg2 Ng6 O-O Ngxe5 Nxe5 Nxe5",
      },
    ],
  },
  {
    id: "english",
    name: "English Opening",
    color: "w",
    description: "1.c4 — flank control, flexible structures.",
    ideas:
      "Control d5 from the flank without committing your center pawns. Flexible move orders steer the game into your structures and around your opponent's prep.",
    lines: [
      {
        name: "Reversed Sicilian (1...e5)",
        moves:
          "c4 e5 Nc3 Nf6 g3 d5 cxd5 Nxd5 Bg2 Nb6 Nf3 Nc6 O-O Be7 d3 O-O a3",
      },
      {
        name: "Symmetric (1...c5)",
        moves: "c4 c5 Nc3 Nc6 g3 g6 Bg2 Bg7 Nf3 Nf6 O-O O-O d4 cxd4 Nxd4",
      },
      {
        name: "1...Nf6 with ...e6",
        moves: "c4 Nf6 Nc3 e6 Nf3 d5 d4 Be7 Bg5 O-O e3",
      },
    ],
  },
  // ── Black ────────────────────────────────────────────────────────────
  {
    id: "caro-black",
    name: "Caro-Kann (as Black)",
    color: "b",
    description: "1...c6 vs 1.e4 — solid structure, easy plans.",
    ideas:
      "The c6+d5 pawn chain challenges e4 without locking in your light-squared bishop. Easy development, few weaknesses, and clear plans in every structure.",
    lines: [
      {
        name: "Advance: 3...Bf5",
        moves: "e4 c6 d4 d5 e5 Bf5 Nf3 e6 Be2 Nd7 O-O Ne7 Nbd2 h6 Nb3 g5",
      },
      {
        name: "Exchange",
        moves: "e4 c6 d4 d5 exd5 cxd5 Bd3 Nc6 c3 Qc7 Ne2 Bg4 f3 Bd7 Bf4 Qd8",
      },
      {
        name: "Classical: 3.Nc3 dxe4",
        moves:
          "e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng3 Bg6 h4 h6 Nf3 Nd7 h5 Bh7 Bd3 Bxd3 Qxd3 e6 Bd2 Ngf6 O-O-O Be7",
      },
      {
        name: "Panov: 4.c4",
        moves:
          "e4 c6 d4 d5 exd5 cxd5 c4 Nf6 Nc3 e6 Nf3 Be7 cxd5 Nxd5 Bd3 Nc6 O-O O-O",
      },
      {
        name: "Two Knights: 3.Nf3",
        moves:
          "e4 c6 Nc3 d5 Nf3 Bg4 h3 Bxf3 Qxf3 e6 d4 Nf6 Bd3 dxe4 Nxe4 Qxd4 Bd2 Qd5",
      },
    ],
  },
  {
    id: "slav-black",
    name: "Slav Defense (as Black)",
    color: "b",
    description:
      "1...d5 and 2...c6 vs 1.d4 — solid, keeps the light bishop active.",
    ideas:
      "Defend d5 with c6 so the light-squared bishop stays free. Sound structure, and ...dxc4 with ...Bf5 gives active piece play instead of passive defense.",
    lines: [
      {
        name: "Main line 4.Nc3 dxc4",
        moves:
          "d4 d5 c4 c6 Nf3 Nf6 Nc3 dxc4 a4 Bf5 e3 e6 Bxc4 Bb4 O-O O-O Qe2 Bg6",
      },
      {
        name: "Exchange Slav",
        moves:
          "d4 d5 c4 c6 cxd5 cxd5 Nc3 Nf6 Nf3 Nc6 Bf4 Bf5 e3 e6 Bd3 Bxd3 Qxd3 Bd6",
      },
      {
        name: "3.Nc3 Nf6 4.e3",
        moves: "d4 d5 c4 c6 Nc3 Nf6 e3 a6 Nf3 b5 b3 Bg4 Be2 e6 O-O Nbd7",
      },
    ],
  },
  {
    id: "french-black",
    name: "French Defense (as Black)",
    color: "b",
    description:
      "1...e6 vs 1.e4 — counterattack the center with ...c5 and ...f6.",
    ideas:
      "Concede space, then hit back with ...c5 and ...f6. White's proud e5 chain becomes the target — your counterplay always aims at d4.",
    lines: [
      {
        name: "Advance: pressure d4",
        moves:
          "e4 e6 d4 d5 e5 c5 c3 Nc6 Nf3 Qb6 Be2 cxd4 cxd4 Nh6 Nc3 Nf5 Na4 Qa5+ Bd2 Bb4",
      },
      {
        name: "Exchange",
        moves:
          "e4 e6 d4 d5 exd5 exd5 Nf3 Nf6 Bd3 Bd6 O-O O-O Bg5 Bg4 Nbd2 Nbd7 c3 c6",
      },
      {
        name: "Tarrasch: 3.Nd2 c5",
        moves:
          "e4 e6 d4 d5 Nd2 c5 exd5 exd5 Ngf3 Nc6 Bb5 Bd6 O-O Nge7 dxc5 Bxc5 Nb3 Bd6",
      },
      {
        name: "Winawer: 3.Nc3 Bb4",
        moves:
          "e4 e6 d4 d5 Nc3 Bb4 e5 c5 a3 Bxc3+ bxc3 Ne7 Qg4 O-O Bd3 Nbc6 Qh5 Ng6",
      },
    ],
  },
  {
    id: "accel-dragon",
    name: "Accelerated Dragon (as Black)",
    color: "b",
    description:
      "1...c5 with quick ...g6 vs 1.e4 — Sicilian without heavy theory.",
    ideas:
      "Fianchetto on g7 and aim for ...d5 in one move where possible. Dragon pressure on the long diagonal without the sharpest Yugoslav-attack theory.",
    lines: [
      {
        name: "Open main line",
        moves:
          "e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 g6 Nc3 Bg7 Be3 Nf6 Bc4 O-O Bb3 d6 f3 Bd7 Qd2 Rc8",
      },
      {
        name: "Maroczy Bind",
        moves:
          "e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 g6 c4 Nf6 Nc3 d6 Be2 Nxd4 Qxd4 Bg7 Be3 O-O Qd2 Be6",
      },
      {
        name: "Closed Sicilian (2.Nc3)",
        moves: "e4 c5 Nc3 Nc6 g3 g6 Bg2 Bg7 d3 d6 f4 e6 Nf3 Nge7 O-O O-O",
      },
      {
        name: "vs Alapin (2.c3)",
        moves:
          "e4 c5 c3 Nf6 e5 Nd5 d4 cxd4 Nf3 Nc6 cxd4 d6 Bc4 Nb6 Bb5 dxe5 Nxe5 Bd7",
      },
    ],
  },
  {
    id: "kid-black",
    name: "King's Indian Defense (as Black)",
    color: "b",
    description:
      "...Nf6, ...g6, ...d6 vs 1.d4 — concede the center, then attack it.",
    ideas:
      "Invite the big center, then attack it with ...e5 and ...f5. Double-edged play where your kingside pawn storm hits the White king.",
    lines: [
      {
        name: "Classical main line",
        moves:
          "d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5 O-O Nc6 d5 Ne7 Ne1 Nd7 Be3 f5",
      },
      {
        name: "Sämisch",
        moves: "d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 f3 O-O Be3 e5 d5 Nh5 Qd2 f5",
      },
      {
        name: "Fianchetto Variation",
        moves:
          "d4 Nf6 c4 g6 Nf3 Bg7 g3 O-O Bg2 d6 O-O Nbd7 Nc3 e5 e4 c6 h3 Qb6",
      },
    ],
  },
  {
    id: "qgd-black",
    name: "Queen's Gambit Declined (as Black)",
    color: "b",
    description: "1...d5 and 2...e6 vs 1.d4 — the classical fortress.",
    ideas:
      "The classical fortress: solid center, fast development, early castling. Hard to crack, and ...c5 or ...dxc4 with ...b5 frees your game at the right moment.",
    lines: [
      {
        name: "Tartakower main line",
        moves:
          "d4 d5 c4 e6 Nc3 Nf6 Bg5 Be7 e3 O-O Nf3 h6 Bh4 b6 cxd5 Nxd5 Bxe7 Qxe7 Nxd5 exd5 Rc1 Be6",
      },
      {
        name: "Exchange (Carlsbad)",
        moves:
          "d4 d5 c4 e6 Nc3 Nf6 cxd5 exd5 Bg5 c6 e3 Be7 Bd3 Nbd7 Qc2 O-O Nf3 Re8 O-O Nf8",
      },
      {
        name: "vs Catalan",
        moves:
          "d4 d5 c4 e6 Nf3 Nf6 g3 Be7 Bg2 O-O O-O dxc4 Qc2 a6 Qxc4 b5 Qc2 Bb7",
      },
    ],
  },
];
