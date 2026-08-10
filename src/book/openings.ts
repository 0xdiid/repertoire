/**
 * Built-in repertoire data. Each line is a space-separated SAN sequence from
 * move 1 (no move numbers). Lines include the opponent's replies we cover —
 * if the opponent leaves these lines, the app falls back to "opening
 * principles" (engine-checked play).
 *
 * All lines are validated legal by scripts/validate-openings.ts.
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
  lines: RepertoireLine[];
}

export const OPENINGS: Opening[] = [
  {
    id: "scotch",
    name: "Scotch Game",
    color: "w",
    description: "1.e4 e5 2.Nf3 Nc6 3.d4 — open the center immediately.",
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
    id: "french-advance",
    name: "Advance French",
    color: "w",
    description: "1.e4 e6 2.d4 d5 3.e5 — grab space, defend the d4 chain.",
    lines: [
      {
        name: "Main line with 5...Qb6 6.a3",
        moves:
          "e4 e6 d4 d5 e5 c5 c3 Nc6 Nf3 Qb6 a3 c4 Nbd2 Na5 Be2 Bd7 O-O Ne7 Rb1",
      },
      {
        name: "5...Bd7 6.Be2",
        moves:
          "e4 e6 d4 d5 e5 c5 c3 Nc6 Nf3 Bd7 Be2 Nge7 Na3 cxd4 cxd4 Nf5 Nc2",
      },
      {
        name: "3...b6 sideline",
        moves: "e4 e6 d4 d5 e5 b6 c3 Qd7 Nf3 Ba6 Bxa6 Nxa6 O-O Ne7 Nbd2",
      },
    ],
  },
  {
    id: "caro-advance",
    name: "Advance Caro-Kann",
    color: "w",
    description: "1.e4 c6 2.d4 d5 3.e5 — space advantage, hunt the f5 bishop.",
    lines: [
      {
        name: "Main line 3...Bf5",
        moves: "e4 c6 d4 d5 e5 Bf5 Nf3 e6 Be2 c5 Be3 Nd7 O-O Ne7 c4 dxc4 Na3",
      },
      {
        name: "3...c5 break",
        moves:
          "e4 c6 d4 d5 e5 c5 dxc5 Nc6 Nf3 Bg4 c3 e6 b4 Nxe5 Nxe5 Bxd1 Bb5+ Ke7 Kxd1",
      },
    ],
  },
  {
    id: "scandinavian",
    name: "vs Scandinavian",
    color: "w",
    description: "1.e4 d5 2.exd5 — develop with tempo on the queen.",
    lines: [
      {
        name: "Main 2...Qxd5 3.Nc3 Qa5",
        moves:
          "e4 d5 exd5 Qxd5 Nc3 Qa5 d4 Nf6 Nf3 c6 Bc4 Bf5 Bd2 e6 Qe2 Bb4 O-O-O Nbd7 a3",
      },
      {
        name: "3...Qd6 modern",
        moves: "e4 d5 exd5 Qxd5 Nc3 Qd6 d4 Nf6 Nf3 a6 g3 Bg4 Bg2 Nc6 O-O",
      },
      {
        name: "2...Nf6 gambit line",
        moves: "e4 d5 exd5 Nf6 d4 Nxd5 Nf3 Bg4 Be2 e6 O-O Be7 c4 Nb6 Nc3",
      },
    ],
  },
  {
    id: "petroff",
    name: "vs Petroff",
    color: "w",
    description: "1.e4 e5 2.Nf3 Nf6 3.Nxe5 — the classical main line.",
    lines: [
      {
        name: "Classical 3...d6",
        moves:
          "e4 e5 Nf3 Nf6 Nxe5 d6 Nf3 Nxe4 d4 d5 Bd3 Nc6 O-O Be7 c4 Nb4 Be2 O-O Nc3",
      },
      {
        name: "Trap check: 3...Nxe4?!",
        moves: "e4 e5 Nf3 Nf6 Nxe5 Nxe4 Qe2 Nf6 Nc6+ Qe7 Nxe7 Bxe7",
      },
    ],
  },
  {
    id: "caro-black",
    name: "Caro-Kann (as Black)",
    color: "b",
    description: "1...c6 vs 1.e4 — solid structure, easy plans.",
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
];
