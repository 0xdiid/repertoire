/**
 * Built-in repertoire data. Each line is a space-separated SAN sequence from
 * move 1 (no move numbers). A PGN-style {comment} after a move is a teaching
 * note shown when that move is played. Lines include the opponent's replies
 * we cover — if the opponent leaves these lines, the app falls back to
 * "opening principles" (engine-checked play).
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
          "e4 {stake the center} e5 Nf3 {develop and attack e5} Nc6 d4 {the Scotch: open the center before Black is ready} exd4 Nxd4 Bc5 Be3 {develop while defending the attacked knight} Qf6 c3 {shore up d4 and take b4 from Black’s pieces} Nge7 Bc4 {develop with an eye on f7} Ne5 Be2 {keep the bishop — the e5 knight will be kicked soon} Qg6 O-O {castle — g2 is poisoned: ...Qxe4?? loses to Bd3 tricks} d6 f4 {kick the knight and grab space} Nc4 Bxc4 {remove the attacker of e3 and b2} Qxe4 Re1 {the trap springs: queen and king share the e-file — the pawn grab loses a piece}",
      },
      {
        name: "Schmidt / Mieses (4...Nf6)",
        moves:
          "e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Nf6 Nxc6 {trade before ...Bc5/...Bb4 gets annoying — and damage the pawns} bxc6 e5 {kick the knight with tempo} Qe7 Qe2 {defend e5 calmly — the pin has no teeth} Nd5 c4 {kick again — the knight must pick a bad square} Ba6 b3 {blunt the a6 bishop for good} g6 f4 {space — the pawn chain rolls} Bg7 Qf2 {step off the e-file so ...Nxf4 has no tempo — Ba3 comes next}",
      },
      {
        name: "Steinitz (4...Qh4)",
        moves:
          "e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Qh4 Nc3 {develop — e4 is poisoned} Bb4 Be2 {quiet development; the queen grab is about to backfire} Qxe4 Ndb5 {hit c7 — the fork is coming and the queen is loose} Bxc3+ bxc3 Kd8 O-O {your king is safe, theirs is stuck in the center forever}",
      },
      {
        name: "4...Qf6 sideline",
        moves:
          "e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Qf6 Be3 {develop and defend the knight} Bc5 c3 {solid — the d4 knight is untouchable now} Nge7 Bc4 {eye f7} Ne5 Be2 {keep the bishop; f4 will kick the knight} Qg6 O-O",
      },
      {
        name: "Declined with 3...d6",
        moves:
          "e4 e5 Nf3 Nc6 d4 d6 Bb5 {pin the c6 knight — e5 creaks} exd4 Nxd4 Bd7 Nc3 Nf6 O-O Be7 Re1 {rook to the file where the action is}",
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
          "e4 c5 d4 {offer the gambit} cxd4 c3 {the Morra: a pawn for time and open files} dxc3 Nxc3 {a full tempo ahead — and the c- and d-files are yours} Nc6 Nf3 d6 Bc4 {the gambit bishop: f7 and the a2–g8 diagonal} e6 O-O Nf6 Qe2 {off the d-file, supporting e5 ideas — Rd1 comes next} Be7 Rd1 {x-ray the queen — d6 is already sore} e5 h3 {take g4 away before ...Bg4} O-O Be3 {done developing — every piece works}",
      },
      {
        name: "Accepted, early ...a6",
        moves:
          "e4 c5 d4 cxd4 c3 dxc3 Nxc3 a6 {slow — exactly what the gambit punishes} Nf3 Nc6 Bc4 d6 O-O Nf6 h3 {take g4 away before ...Bg4 — same recipe as the main line} e6 Qe2 Be7 Rd1 {x-ray the queen — d6 is already sore}",
      },
      {
        name: "Declined with 3...Nf6",
        moves:
          "e4 c5 d4 cxd4 c3 Nf6 e5 {chase it — gain space with tempo} Nd5 Nf3 {develop first, recapture later} Nc6 cxd4 {a big healthy center — the gambit became an Alapin} d6 Bc4 {hit the d5 knight} Nb6 Bb5 {pin — keep every piece active} dxe5 Nxe5 Bd7 Nxd7 {trade into a risk-free edge} Qxd7 Nc3",
      },
      {
        name: "Declined with 3...d3",
        moves:
          "e4 c5 d4 cxd4 c3 d3 Bxd3 {take with the bishop — free development, no weaknesses} Nc6 Nf3 d6 O-O Nf6 h3 {no pins allowed} e6 Bf4 {eye d6 — the backward pawn is the target} Be7 Nbd2",
      },
      {
        name: "Declined with 3...d5",
        moves:
          "e4 c5 d4 cxd4 c3 d5 exd5 {open it — Black’s queen must come out early} Qxd5 cxd4 {center restored; tempo on the queen is coming} Nc6 Nf3 Bg4 Be2 {break the pin without weakening} e6 Nc3 {there’s the tempo — develop while she runs} Qa5 O-O Nf6 Be3",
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
          "e4 e5 Nf3 Nc6 Bc4 {the Italian bishop: aimed at f7 for the whole game} Bc5 c3 {prepare d4 — slowly} Nf6 d3 {hold the center; there’s no rush} d6 O-O O-O Re1 a6 a4 {match Black’s space; stop ...b5 hitting the bishop} Ba7 h3 {no ...Bg4 or ...Ng4 — ever} h6 Nbd2 {the Italian tour: this knight is headed f1–g3–f5}",
      },
      {
        name: "Two Knights: 4.Ng5",
        moves:
          "e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 {hit f7 twice — Black must give something} d5 exd5 Na5 Bb5+ {check first, keep the extra pawn} c6 dxc6 bxc6 Be2 {retreat and consolidate — the pawn stays yours} h6 Nf3 e4 Ne5 {a monster square — and g4 ideas evaporate} Bd6 d4 {support the knight, open your game} exd3 Nxd3",
      },
      {
        name: "Evans Gambit",
        moves:
          "e4 e5 Nf3 Nc6 Bc4 Bc5 b4 {the Evans: a wing pawn buys the center and two tempi} Bxb4 c3 Ba5 d4 {the point — a full center by force} exd4 Qb3 {hit f7 before recapturing — Black must stop and defend} Qf6 O-O Bb6 e5 {space with tempo on the queen} Qg6 cxd4 {the full center, as promised}",
      },
      {
        name: "Two Knights: 5...Nxd5 (Lolli)",
        moves:
          "e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Nxd5 {the natural recapture — and a known mistake} d4 {open every line first — stronger than taking f7 at once} exd4 O-O Be7 Nxf7 {now — with the center open and the rook ready} Kxf7 Qf3+ Ke6 Nc3 {everyone joins the hunt — ...dxc3 loses to Re1+}",
      },
      {
        name: "Hungarian (3...Be7)",
        moves:
          "e4 e5 Nf3 Nc6 Bc4 Be7 d4 {punish the passive bishop — take the whole center} exd4 Nxd4 d6 O-O Nf6 Nc3 O-O",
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
          "e4 e5 Nf3 Nc6 Bb5 {attack the defender of e5} a6 Ba4 {keep the pressure — Bxc6 is always in reserve} Nf6 O-O {e4 is tactically safe: ...Nxe4 runs into Re1} Be7 Re1 {now e4 is really defended} b5 Bb3 d6 c3 {prepare d4 — and a c2 retreat for the bishop} O-O h3 {stop ...Bg4 before playing d4} Na5 Bc2 c5 d4 {the classical break — the center opens on your terms} Qc7",
      },
      {
        name: "Berlin with 4.d3",
        moves:
          "e4 e5 Nf3 Nc6 Bb5 Nf6 d3 {skip the Berlin endgame — just play chess} Bc5 c3 {gain the center slowly; b4/d4 are coming} O-O O-O d6 Nbd2 {the Spanish knight tour: d2–f1–g3} a6 Ba4 Ba7 h3",
      },
      {
        name: "Exchange Variation",
        moves:
          "e4 e5 Nf3 Nc6 Bb5 a6 Bxc6 {structure over bishops: doubled pawns forever} dxc6 O-O {develop — e5 is already tender} f6 d4 {open it — any endgame favors your healthy majority} exd4 Nxd4 c5 Nb3 {keep pieces on and hit c5} Qxd1 Rxd1 {your rook already works; the endgame is the plan} Bg4 f3 Be6",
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
          "e4 e5 Nc3 {guard e4 first — f4 will come with real force} Nf6 f4 {the gambit: open the f-file while e4 is covered} d5 fxe5 Nxe4 Nf3 {develop — the e4 knight will be asked questions} Be7 d4 {a protected center pawn on e5 and open lines} O-O Bd3 {question the knight} f5 exf6 {en passant — open the e-file before Black consolidates} Bxf6 O-O Nc6",
      },
      {
        name: "2...Nc6 3.g3",
        moves:
          "e4 e5 Nc3 Nc6 g3 {fianchetto — the g2 bishop pressures d5 forever} Bc5 Bg2 d6 Nge2 {develop without blocking the bishop} Nf6 O-O O-O d3 a6 h3",
      },
      {
        name: "Gambit accepted (3...exf4)",
        moves:
          "e4 e5 Nc3 Nf6 f4 exf4 e5 {the point — the knight goes all the way home} Ng8 Nf3 d6 d4 {a huge center; f4 falls back into your lap soon}",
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
        moves:
          "e4 e5 f4 {the King’s Gambit: a pawn for the center and the f-file} exf4 Nf3 {stop ...Qh4+ before anything else} g5 h4 {break the chain holding f4} g4 Ne5 {the knight thrives here — and g4 is falling} Nf6 d4 {the full center, as promised} d6 Nd3 {keep the strong knight and prepare Bxf4} Nxe4 Bxf4 {pawn regained — center and f-file are yours}",
      },
      {
        name: "Modern (3...d5)",
        moves:
          "e4 e5 f4 exf4 Nf3 d5 exd5 {take — and develop with the initiative} Nf6 Bb5+ {develop with check; c6 weakens Black’s center} c6 dxc6 Nxc6 Nc3 {develop — the center break can wait} Bd6 Qe2+ {force a block — the e-file is yours} Be6 Nd4 {hit e6 and c6 at once} Qd7 Nxe6 fxe6 d4 {now the center — f4 falls next}",
      },
      {
        name: "Declined (2...Bc5)",
        moves:
          "e4 e5 f4 Bc5 Nf3 {develop — fxe5 is now a real threat} d6 c3 {prepare d4 and evict that bishop by force} Nf6 fxe5 dxe5 d4 {win the center — the point of everything} exd4 cxd4 Bb4+ Bd2",
      },
      {
        name: "Falkbeer (2...d5)",
        moves:
          "e4 e5 f4 d5 exd5 e4 d3 {undermine the pawn immediately} Nf6 dxe4 Nxe4 Nf3 Bc5 Qe2 {pile on the pinned knight — it’s going nowhere}",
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
          "e4 c5 c3 {prepare d4 — the anti-Sicilian center} Nf6 e5 {advance with tempo} Nd5 d4 cxd4 Nf3 {develop before recapturing — d4 isn’t running away} Nc6 cxd4 {the full center, no gambit required} d6 Bc4 {hit the centralized knight} Nb6 Bb5 {pin and stay active} dxe5 Nxe5 Bd7 Nxd7 {trade into a comfortable, risk-free edge} Qxd7 Nc3 e6 O-O",
      },
      {
        name: "2...d5 main line",
        moves:
          "e4 c5 c3 d5 exd5 Qxd5 d4 {center first — the queen will be hit soon enough} Nf6 Nf3 Bg4 Be2 {break the pin quietly} e6 h3 Bh5 O-O Nc6 Be3 cxd4 cxd4 {hanging center, active pieces — easy to play}",
      },
      {
        name: "2...e6",
        moves:
          "e4 c5 c3 e6 d4 d5 e5 {an Advance French where c3 is already useful} Nc6 Nf3 Bd7 Be2 Nge7 O-O",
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
        moves:
          "d4 d5 Bf4 {the London bishop: outside the pawn chain before e3} Nf6 e3 c5 c3 {the triangle — nothing hangs, ever} Nc6 Nd2 {support e5 and c4 jumps} e6 Ngf3 Bd6 Bg3 {keep the good bishop — trades only help Black} O-O Bd3 {the battery: queen and bishop look at h7} b6 Ne5 {the London knight — f7 and c6 both feel it}",
      },
      {
        name: "vs King's Indian setup",
        moves:
          "d4 Nf6 Bf4 g6 e3 Bg7 h3 {a bolt-hole for the bishop before ...Nh5} O-O Nf3 d6 Be2 c5 c3 Nc6 O-O",
      },
      {
        name: "vs ...e6",
        moves:
          "d4 Nf6 Bf4 e6 e3 b6 Nf3 Bb7 Bd3 Be7 h3 {luft and a retreat square before castling} O-O O-O c5 c3",
      },
      {
        name: "vs 1...e6",
        moves: "d4 e6 Bf4 Nf6 e3 b6 Nf3 Bb7 Bd3 Be7 h3 O-O O-O c5 c3",
      },
      {
        name: "vs Modern (1...g6)",
        moves: "d4 g6 Bf4 Bg7 e3 d6 h3 Nf6 Nf3 O-O Be2 c5 c3 Nc6 O-O",
      },
      {
        name: "vs Dutch",
        moves:
          "d4 f5 Bf4 {same setup — ...f5 weakens more than it wins} Nf6 e3 e6 Nf3 Be7 Be2 O-O O-O b6 c4 {take the center — the Dutch setup ignores it} Bb7 Nc3",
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
          "d4 d5 c4 {the gambit: pull d5 off the center} e6 Nc3 Nf6 Bg5 {pressure the defender of d5} Be7 e3 O-O Nf3 h6 Bh4 {keep the pin — the bishop is worth more than the knight here} b6 cxd5 {release the tension now that ...b6 loosened c6} Nxd5 Bxe7 Qxe7 Nxd5 exd5 Rc1 {the c-file is yours for the rest of the game}",
      },
      {
        name: "QGA main line",
        moves:
          "d4 d5 c4 dxc4 Nf3 {stop ...e5 — then collect the pawn at leisure} Nf6 e3 e6 Bxc4 {pawn back, as always in the QGA} c5 O-O a6 Qe2 {prepare e4 and connect with Rd1} b5 Bb3 Bb7 Rd1 {oppose the queen down the d-file} Nbd7 Nc3",
      },
      {
        name: "Slav main line",
        moves:
          "d4 d5 c4 c6 Nf3 Nf6 Nc3 dxc4 a4 {stop ...b5 — the pawn comes back} Bf5 e3 e6 Bxc4 Bb4 O-O O-O Qe2 {prepare e4 — the center break is the whole plan} Bg6",
      },
      {
        name: "Albin Countergambit",
        moves:
          "d4 d5 c4 e5 dxe5 {accept — the d4 pawn looks scary and isn’t} d4 Nf3 Nc6 g3 {fianchetto: the g2 bishop eats the queenside} Nge7 Bg2 Ng6 O-O Ngxe5 Nxe5 Nxe5",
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
          "c4 {control d5 without committing the center} e5 Nc3 Nf6 g3 {the English bishop: g2 owns the long diagonal} d5 cxd5 Nxd5 Bg2 Nb6 Nf3 Nc6 O-O Be7 d3 O-O a3 {prepare b4 — the queenside is where you win}",
      },
      {
        name: "Symmetric (1...c5)",
        moves:
          "c4 c5 Nc3 Nc6 g3 g6 Bg2 Bg7 Nf3 Nf6 O-O O-O d4 {break first — in symmetry the extra tempo decides} cxd4 Nxd4",
      },
      {
        name: "1...Nf6 with ...e6",
        moves:
          "c4 Nf6 Nc3 e6 Nf3 d5 d4 {transpose into a comfortable Queen’s Gambit} Be7 Bg5 O-O e3",
      },
    ],
  },
  {
    id: "advance-french",
    name: "Advance (vs French)",
    color: "w",
    description: "1.e4 e6 2.d4 d5 3.e5 — grab space, defend d4, squeeze.",
    ideas:
      "Take the space Black offers and keep it. The pawn chain points at the kingside, d4 gets overprotected, and Black spends the whole opening proving ...c5 was worth it.",
    lines: [
      {
        name: "Main line (...Qb6)",
        moves:
          "e4 e6 d4 d5 e5 {take the space — the chain points at their king} c5 c3 {defend the base} Nc6 Nf3 Qb6 a3 {prepare b4 — push the c5 pawn around} Nh6 b4 {expand with tempo} cxd4 cxd4 Nf5 Bb2 {d4 is safe — now develop around it}",
      },
      {
        name: "5...Bd7 6.Be2",
        moves:
          "e4 e6 d4 d5 e5 c5 c3 Nc6 Nf3 Bd7 Be2 {develop simply — d4 will be held by pieces} Nge7 Na3 {headed to c2: a permanent extra guard for d4} cxd4 cxd4 Nf5 Nc2 {done — the center holds itself now}",
      },
      {
        name: "Early ...cxd4 with ...Bb4+",
        moves:
          "e4 e6 d4 d5 e5 c5 c3 cxd4 cxd4 Bb4+ Nc3 {block — the check helps development} Ne7 Nf3 Nbc6 Bd3 {the good bishop aims at the kingside — O-O next}",
      },
    ],
  },
  {
    id: "advance-caro",
    name: "Advance (vs Caro-Kann)",
    color: "w",
    description: "1.e4 c6 2.d4 d5 3.e5 — space now, the squeeze later.",
    ideas:
      "Grab the center and develop quietly behind it — the Short System. Black's bishop got out, but the space is yours for the whole game and every endgame is comfortable.",
    lines: [
      {
        name: "Short System (3...Bf5)",
        moves:
          "e4 c6 d4 d5 e5 {space — and Black's bishop must choose a diagonal now} Bf5 Nf3 e6 Be2 {the Short System: quiet moves, lasting space} Nd7 O-O Ne7 Nbd2 h6 Nb3 g5 a4 {hit the queenside — their g5 storm is slower than it looks}",
      },
      {
        name: "Short System (5...c5)",
        moves:
          "e4 c6 d4 d5 e5 Bf5 Nf3 e6 Be2 c5 O-O Nc6 c3 {keep the chain — d4 stays a pawn} cxd4 Nxd4 {recapture with the knight, eyeing the f5 bishop} Nge7 Nxf5 {win the bishop pair} Nxf5 Bd3 {hit the knight — every retreat concedes something}",
      },
      {
        name: "3...c5 gambit try",
        moves:
          "e4 c6 d4 d5 e5 c5 dxc5 {take — Black spent two tempi on one pawn} Nc6 Nf3 Bg4 c3 {solid — the extra pawn is real} e6 b4 {hold it — and gain queenside space doing so}",
      },
    ],
  },
  {
    id: "scandi",
    name: "vs Scandinavian",
    color: "w",
    description: "1.e4 d5 2.exd5 — make the early queen pay rent.",
    ideas:
      "Take the pawn and develop with tempo on the queen. You get the center, faster pieces, and a ready-made plan: Bd2, Qe2, O-O-O, pressure down the d-file.",
    lines: [
      {
        name: "Main line (3...Qa5)",
        moves:
          "e4 d5 exd5 {take — the queen must come fetch it} Qxd5 Nc3 {develop with tempo} Qa5 d4 Nf6 Nf3 c6 Bd2 {covers the a5–e1 line — Nd5 tricks appear} Bf5 Bc4 e6 Qe2 {eye e6 and prepare O-O-O} Bb4 O-O-O {castle onto the d-file — that's the whole game}",
      },
      {
        name: "3...Qd6",
        moves:
          "e4 d5 exd5 Qxd5 Nc3 Qd6 d4 Nf6 Nf3 a6 g3 {fianchetto — the g2 bishop owns the squares the queen left} b5 Bg2 Bb7 O-O e6 Bf4 {tempo on the queen — again} Qb6 a4 {pry open the queenside — ...b5 overreached}",
      },
      {
        name: "2...Nf6",
        moves:
          "e4 d5 exd5 Nf6 d4 {hold the pawn for now — develop while Black regains it} Nxd5 Nf3 g6 Be2 Bg7 O-O O-O c4 {gain time on the knight} Nb6 Nc3 {a big center and extra space — the point of it all}",
      },
    ],
  },
  {
    id: "pirc",
    name: "vs Pirc & Modern",
    color: "w",
    description: "1.e4 d6/g6 — classical setup: take the center they gave you.",
    ideas:
      "Black hands over the center hoping to bite it back — don't let it start. The classical setup plus a4 and h3 shuts down both of Black's standard plans before move 10.",
    lines: [
      {
        name: "Pirc Classical",
        moves:
          "e4 d6 d4 Nf6 Nc3 g6 Nf3 Bg7 Be2 O-O O-O c6 a4 {stop ...b5 before it starts} Nbd7 h3 {and no ...Bg4 either} e5 dxe5 {trade while d6 hangs} dxe5 Bc4 {switch diagonals — f7 and d5 both ache}",
      },
      {
        name: "Modern move order",
        moves:
          "e4 g6 d4 Bg7 {the Modern — Black hands over the center on purpose} Nc3 d6 Nf3 Nf6 Be2 O-O O-O c6 a4 Nbd7 h3 e5 dxe5 dxe5 Bc4",
      },
      {
        name: "Philidor structure (...e5)",
        moves:
          "e4 d6 d4 Nf6 Nc3 e5 dxe5 dxe5 Qxd8+ {trade into a forever-edge} Kxd8 Bc4 {develop with threats — f7 hangs over the endgame} Be6 Bxe6 fxe6 Nf3 {e5 needs babysitting for the rest of the game}",
      },
    ],
  },
  {
    id: "alekhine",
    name: "vs Alekhine",
    color: "w",
    description: "1.e4 Nf6 2.e5 — take the space, decline the overextension.",
    ideas:
      "The knight begs you to overextend — don't. The Modern setup takes a healthy center, asks the pieces polite questions, and leaves Black's knight wandering for nothing.",
    lines: [
      {
        name: "Modern main line (4...Bg4)",
        moves:
          "e4 Nf6 e5 {accept the invitation — with measure} Nd5 d4 d6 Nf3 {the Modern: solid center, nothing loose} Bg4 Be2 e6 O-O Be7 c4 {put the question} Nb6 Nc3 O-O h3 {ask the bishop too} Bh5 Be3 {develop — exd6 stays in hand}",
      },
      {
        name: "Exchange",
        moves:
          "e4 Nf6 e5 Nd5 d4 d6 c4 Nb6 exd6 {simplify — the space stays, the counterplay doesn't} cxd6 Nc3 g6 Be3 Bg7 Rc1 {off the long diagonal before it opens} O-O b3 {solid — the extra space plays itself}",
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
        moves:
          "e4 c6 {prepare ...d5 without burying the c8 bishop} d4 d5 e5 Bf5 {the point: the bishop gets out BEFORE ...e6} Nf3 e6 Be2 Nd7 O-O Ne7 {flexible — the knight can go g6 or f5} Nbd2 h6 {luft, and ...g5 space is an option} Nb3 g5 {grab kingside space — White can’t open anything}",
      },
      {
        name: "Exchange",
        moves:
          "e4 c6 d4 d5 exd5 cxd5 Bd3 Nc6 c3 Qc7 {control e5 — take away White’s only active plan} Ne2 Bg4 {develop with a question: f3 weakens, trades help you} f3 Bd7 Bf4 e5 {strike back — the queen is covered after dxe5 Nxe5, and f3 is a hole} dxe5 Nxe5",
      },
      {
        name: "Classical: 3.Nc3 dxe4",
        moves:
          "e4 c6 d4 d5 Nc3 dxe4 {trade — then develop the problem bishop first} Nxe4 Bf5 {there it is: the bishop is out before ...e6} Ng3 Bg6 h4 h6 {give the bishop air — h5 gets contained} Nf3 Nd7 {cover e5 before ...Ngf6} h5 Bh7 Bd3 Bxd3 Qxd3 e6 Bd2 Ngf6 O-O-O Be7",
      },
      {
        name: "Panov: 4.c4",
        moves:
          "e4 c6 d4 d5 exd5 cxd5 c4 Nf6 Nc3 e6 {solid — the plan is to blockade the isolated pawn} Nf3 Be7 cxd5 Nxd5 {trade toward the blockade — d5 will be yours} Bd3 Nc6 O-O O-O",
      },
      {
        name: "Fantasy (3.f3)",
        moves:
          "e4 c6 d4 d5 f3 {the Fantasy — a big-center dream} e6 {decline calmly — now f3 only blocks White's own knight} Nc3 Bb4 {pin — e4 needs defending again} e5 c5 {the French recipe — with f3 thrown in for free} a3 Bxc3+ bxc3 Nc6 f4 Qa5 {hit c3 — the pawns can't all be held}",
      },
      {
        name: "Two Knights: 3.Nf3",
        moves:
          "e4 c6 Nc3 d5 Nf3 Bg4 {pin — fight for the central dark squares} h3 Bxf3 {give the bishop before it gets shut out} Qxf3 e6 d4 Nf6 Bd3 dxe4 Nxe4 Qxd4 {take it — the pawn is genuinely free} Bd2 Nbd7 {develop and cover f6 — the extra pawn stays}",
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
          "d4 d5 c4 c6 {defend d5 and keep the c8 bishop’s diagonal open} Nf3 Nf6 Nc3 dxc4 {take now — a4 costs White a tempo and weakens b4} a4 Bf5 {the Slav bishop: active before ...e6 closes the door} e3 e6 Bxc4 Bb4 {pin, develop, castle — in that order} O-O O-O Qe2 Bg6 {tuck it away — e4 is coming and the bishop stays}",
      },
      {
        name: "Exchange Slav",
        moves:
          "d4 d5 c4 c6 cxd5 cxd5 Nc3 Nf6 Nf3 Nc6 Bf4 Bf5 {mirror the good bishop — dead level, easy to play} e3 e6 Bd3 Bxd3 Qxd3 Bd6 {offer the other trade too — simplify toward equality}",
      },
      {
        name: "3.Nc3 Nf6 4.e3",
        moves:
          "d4 d5 c4 c6 Nc3 Nf6 e3 a6 {useful everywhere: prepares ...b5 for real} Nf3 b5 {grab the space — this is the point of ...a6} b3 Bg4 {develop with a pin while the queenside stays closed} Be2 e6 O-O Nbd7",
      },
      {
        name: "vs London System",
        moves:
          "d4 d5 Bf4 c5 {hit d4 — the London bishop left the queenside home alone} e3 Nc6 c3 Qb6 {the sore point: b2} Qb3 c4 {kick — trade queens on your terms} Qxb6 axb6 {the a-file opens — ...b5 and ...b4 roll next}",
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
          "e4 e6 d4 d5 e5 c5 {hit the base of the chain immediately} c3 Nc6 {pile on d4} Nf3 Qb6 {more pressure — and b2 is sore too} Be2 cxd4 cxd4 Nh6 {headed to f5 — Bxh6 just helps your rook} Nc3 Nf5 {maximum pressure on d4 — White is tied down} Na4 Qa5+ Bd2 Bb4",
      },
      {
        name: "Exchange",
        moves:
          "e4 e6 d4 d5 exd5 exd5 {symmetry — but you develop with more purpose} Nf3 Nf6 Bd3 Bd6 {mirror and fight for e5} O-O O-O Bg5 Bg4 {counter-pin — don’t defend, ask questions back} Nbd2 Nbd7 c3 c6",
      },
      {
        name: "Tarrasch: 3.Nd2 c5",
        moves:
          "e4 e6 d4 d5 Nd2 c5 {strike before the knight settles — 3.Nd2 blocks the bishop} exd5 exd5 {take the isolated pawn — free pieces are the payment} Ngf3 Nc6 Bb5 Bd6 O-O Nge7 dxc5 Bxc5 Nb3 Bd6 {keep this bishop — it points at h2}",
      },
      {
        name: "Winawer: 3.Nc3 Bb4",
        moves:
          "e4 e6 d4 d5 Nc3 Bb4 {pin — trade the bishop to wreck White’s pawns} e5 c5 a3 Bxc3+ bxc3 Ne7 Qg4 O-O {calm — g7 holds and the queen is loose over there} Bd3 Nbc6 Qh5 Ng6 {everything defends everything — now hit c3 and d4}",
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
          "e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 g6 {the accelerated point: ...Bg7 without ...d6 first} Nc3 Bg7 Be3 Nf6 Bc4 O-O Bb3 d6 f3 Bd7 Qd2 Rc8 {the Dragon rook — ...Ne5–c4 is the standard hit}",
      },
      {
        name: "Maroczy Bind",
        moves:
          "e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 g6 c4 Nf6 Nc3 d6 Be2 Nxd4 {trade a pair — every trade loosens the bind} Qxd4 Bg7 {tempo on the queen} Be3 O-O Qd2 Be6 {eye c4 — undermining the bind is the whole game}",
      },
      {
        name: "Closed Sicilian (2.Nc3)",
        moves:
          "e4 c5 Nc3 Nc6 g3 g6 Bg2 Bg7 d3 d6 f4 e6 {blunt the g2 bishop and prepare ...Nge7–d4} Nf3 Nge7 O-O O-O",
      },
      {
        name: "vs Rossolimo (3.Bb5)",
        moves:
          "e4 c5 Nf3 Nc6 Bb5 g6 {stay the course — the fianchetto answers everything} Bxc6 dxc6 {toward the bishop pair — and the c8 bishop breathes} d3 Bg7 h3 Nf6 Nc3 O-O Be3 b6 {cover c5 — ...e5 comes next} Qd2 e5 {the clamp — d4 is never happening}",
      },
      {
        name: "vs Alapin (2.c3)",
        moves:
          "e4 c5 c3 Nf6 {hit e4 before c3 pays off} e5 Nd5 d4 cxd4 Nf3 Nc6 cxd4 d6 {chip at the spearhead — e5 can’t hold forever} Bc4 Nb6 Bb5 dxe5 Nxe5 Bd7",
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
          "d4 Nf6 c4 g6 {the fianchetto — the g7 bishop waits for the center to crack} Nc3 Bg7 e4 d6 Nf3 O-O {castle first — the counterattack needs a safe king} Be2 e5 {the break — now the center must declare itself} O-O Nc6 d5 Ne7 Ne1 Nd7 {clear the f-pawn’s path — ...f5 is everything} Be3 f5 {the storm begins — every kingside pawn marches}",
      },
      {
        name: "Sämisch",
        moves:
          "d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 f3 O-O Be3 e5 {strike anyway — f3 cost White a developing move} d5 Nh5 {eye f4 and free the f-pawn} Qd2 f5",
      },
      {
        name: "Fianchetto Variation",
        moves:
          "d4 Nf6 c4 g6 Nf3 Bg7 g3 O-O Bg2 d6 O-O Nbd7 Nc3 e5 e4 c6 {hold d5 — queenside play comes with ...a6/...b5} h3 Qb6 {hit d4 and b2 at once — the fianchetto’s sore points}",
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
          "d4 d5 c4 e6 {decline — keep the center intact} Nc3 Nf6 Bg5 Be7 {break the pin before it exists} e3 O-O Nf3 h6 {ask the bishop — h4 or the trade} Bh4 b6 {the Tartakower: ...Bb7 fixes the bad bishop} cxd5 Nxd5 Bxe7 Qxe7 Nxd5 exd5 Rc1 Be6 {solid — the c-file is contested and ...c5 comes}",
      },
      {
        name: "Exchange (Carlsbad)",
        moves:
          "d4 d5 c4 e6 Nc3 Nf6 cxd5 exd5 Bg5 c6 {the Carlsbad wall — nothing gets through d5} e3 Be7 Bd3 Nbd7 Qc2 O-O Nf3 Re8 {the standard regroup starts — ...Nf8 next} O-O Nf8 {the Carlsbad knight: defender on f8, jumper to e6 or g6}",
      },
      {
        name: "vs Catalan",
        moves:
          "d4 d5 c4 e6 Nf3 Nf6 g3 Be7 Bg2 O-O O-O dxc4 {grab it — make the g2 bishop prove itself} Qc2 a6 {hold the pawn one more move — ...b5 with tempo} Qxc4 b5 Qc2 Bb7 {mission complete: your bishop matches theirs}",
      },
    ],
  },
  {
    id: "english-black",
    name: "vs English (as Black)",
    color: "b",
    description: "1...e5 vs 1.c4 — take the center White declined.",
    ideas:
      "White skipped the center fight, so have it yourself: ...e5, ...d5, and a reversed Dragon where you own the space. Clamp b4 with ...a5 and White runs out of plans.",
    lines: [
      {
        name: "Reversed Dragon",
        moves:
          "c4 e5 {take the center White declined} Nc3 Nf6 Nf3 Nc6 g3 d5 {the reversed Dragon — space and easy play} cxd5 Nxd5 Bg2 Nb6 {step out of the bishop's stare} O-O Be7 d3 O-O a3 a5 {clamp b4 — White's queenside plan stalls}",
      },
      {
        name: "2.g3 move order",
        moves:
          "c4 e5 g3 Nf6 Bg2 d5 {same recipe — strike while the knight is home} cxd5 Nxd5 Nc3 Nb6 Nf3 Nc6 O-O Be7 d3 O-O a3 a5",
      },
    ],
  },
  {
    id: "reti-black",
    name: "vs Réti (as Black)",
    color: "b",
    description: "1...d5 vs 1.Nf3 — the Slav wall against flank play.",
    ideas:
      "Same house, different door: the c6+d5 wall with the bishop out on f5 handles both the KIA and the real Réti. Solid, familiar, and nothing for White to attack.",
    lines: [
      {
        name: "vs KIA setup (2.g3)",
        moves:
          "Nf3 d5 g3 Nf6 Bg2 c6 {the Slav shape — you already know the furniture} O-O Bf5 {the good bishop gets out first, as always} d3 e6 Nbd2 h6 {a flight square before White asks with Nh4} e4 Bh7 {tucked away — and ...dxe4 stays an option every move}",
      },
      {
        name: "Réti proper (2.c4)",
        moves:
          "Nf3 d5 c4 c6 {decline — the wall stands} g3 Nf6 Bg2 Bf5 O-O e6 b3 Be7 Bb2 O-O d3 h6 {luft — and g4 never bites}",
      },
    ],
  },
];
