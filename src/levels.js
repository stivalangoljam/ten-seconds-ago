// src/levels.js
import { DEFAULT_MAX_GHOSTS } from './config.js';

export const LEVELS = [
  {
    name: '1. The Warm-Up',
    runSeconds: 14,
    maxGhosts: DEFAULT_MAX_GHOSTS,
    map: [
      '###############',
      '#P....#.......#',
      '#..#..#..###..#',
      '#..#.....#T...#',
      '#..####..#.#..#',
      '#.............#',
      '#......#....E.#',
      '#......#......#',
      '###############'
    ],
    lasers: [],
    guards: [],
    cameras: [],
    teleporters: [],
    hint: 'Grab the treasure and reach the green exit.'
  },
  {
    name: '2. Hold the Door',
    runSeconds: 13,
    maxGhosts: 1,
    map: [
      '################',
      '#P.....#.......#',
      '#..##..#..###..#',
      '#......A.......#',
      '#..##..#..#T#..#',
      '#......#..#.#..#',
      '#a.....#....#..#',
      '#......#.....E.#',
      '################'
    ],
    lasers: [],
    guards: [],
    cameras: [],
    teleporters: [],
    hint: 'Stand on button "a" and press R. Your ghost will hold door "A" open!'
  },
  {
    name: '3. Red Line',
    runSeconds: 12,
    maxGhosts: 1,
    map: [
      '################',
      '#P.....#.......#',
      '#..##..#..###..#',
      '#..............#',
      '#..............#',
      '#..##..#..#T#..#',
      '#a.....#..#.#..#',
      '#......#.....E.#',
      '################'
    ],
    lasers: [
      { from: [7.5, 3.0], to: [7.5, 5.0], disabledBy: 'a' }
    ],
    guards: [],
    cameras: [],
    teleporters: [],
    hint: 'Stand on button "a" and press R. Cross once your ghost disables the red laser.'
  },
  {
    name: '4. Night Shift',
    runSeconds: 14,
    maxGhosts: 2,
    map: [
      '#################',
      '#P..............#',
      '#..###.....###..#',
      '#..#.........#..#',
      '#..#...###...#T.#',
      '#..#...###...#..#',
      '#..#.........#..#',
      '#..###.....###..#',
      '#.............E.#',
      '#################'
    ],
    lasers: [],
    guards: [
      {
        path: [
          [5.5, 3.5],
          [11.5, 3.5],
          [11.5, 6.5],
          [5.5, 6.5]
        ],
        speed: 2.4,
        fovDeg: 70,
        range: 5.0
      }
    ],
    cameras: [],
    teleporters: [],
    hint: 'Stay out of the guard\'s red vision cone — or send a ghost to distract them!'
  },
  {
    name: '5. The Grand Vault',
    runSeconds: 15,
    maxGhosts: 2,
    map: [
      '##################',
      '#P....#.....#....#',
      '#..#..#.....#....#',
      '#a.#..#.....#....#',
      '#.....A..........#',
      '#..#..#.....#....#',
      '#b.#..#.....#.T..#',
      '#.....#.....#....#',
      '#.....#.....#..E.#',
      '##################'
    ],
    lasers: [
      { from: [12.5, 4.0], to: [12.5, 5.0], disabledBy: 'b' }
    ],
    guards: [
      {
        path: [
          [9.5, 1.5],
          [9.5, 8.5]
        ],
        speed: 2.3,
        fovDeg: 70,
        range: 4.8
      }
    ],
    cameras: [],
    teleporters: [],
    hint: 'Use 2 ghosts: hold "a" for door "A" and "b" for the laser, then slip past the guard!'
  },
  {
    name: '6. Crossfire',
    runSeconds: 16,
    maxGhosts: 2,
    map: [
      '##################',
      '#P......#.....#..#',
      '#..###..#..####..#',
      '#a......#.....#..#',
      '#..###........#..#',
      '#b......#.....#T.#',
      '#..###..#.....#..#',
      '#.......#........#',
      '#..###..#..####..#',
      '#.......#.....#E.#',
      '##################'
    ],
    lasers: [
      { from: [8.5, 4.0], to: [8.5, 5.0], disabledBy: 'a' },
      { from: [14.5, 7.0], to: [14.5, 8.0], disabledBy: 'b' }
    ],
    guards: [
      {
        path: [
          [10.5, 3.5],
          [10.5, 7.5]
        ],
        speed: 2.2,
        fovDeg: 68,
        range: 4.5
      }
    ],
    cameras: [],
    teleporters: [],
    hint: 'Disable both laser gates with "a" and "b", then cross behind the center guard.'
  },
  {
    name: '7. Decoy Protocol',
    runSeconds: 16,
    maxGhosts: 3,
    map: [
      '##################',
      '#P.....#......#..#',
      '#..##..#..#...#..#',
      '#a.....A......#..#',
      '#..##..#..#...#..#',
      '#......#......B..#',
      '#..##..#..#...#..#',
      '#......#..#...#T.#',
      '#..##..#..#...#..#',
      '#b.....#......#E.#',
      '##################'
    ],
    lasers: [],
    guards: [
      {
        path: [
          [9.5, 1.5],
          [9.5, 9.5]
        ],
        speed: 2.2,
        fovDeg: 70,
        range: 4.5
      },
      {
        path: [
          [12.5, 9.5],
          [12.5, 1.5]
        ],
        speed: 2.2,
        fovDeg: 70,
        range: 4.5
      }
    ],
    cameras: [],
    teleporters: [],
    hint: 'Hold "a" and "b" for both doors, and optionally send Ghost #3 as a decoy!'
  },
  {
    name: '8. Mastermind',
    runSeconds: 20,
    maxGhosts: 3,
    map: [
      '####################',
      '#P.....#.....#..#..#',
      '#..##..#..#..#..#..#',
      '#a.....A.....#..#..#',
      '#..##..#..#..#..#..#',
      '#b.....#.....B..#T.#',
      '#..##..#..#..#..#..#',
      '#......#.....#..#..#',
      '#c.....#..#..#.....#',
      '#..##..#.....#..#..#',
      '#......#.....#..#E.#',
      '####################'
    ],
    lasers: [
      { from: [16.5, 8.0], to: [16.5, 9.0], disabledBy: 'c' }
    ],
    guards: [
      {
        path: [
          [11.5, 1.5],
          [11.5, 10.5]
        ],
        speed: 2.3,
        fovDeg: 70,
        range: 4.5
      },
      {
        path: [
          [14.5, 10.5],
          [14.5, 2.5]
        ],
        speed: 2.2,
        fovDeg: 65,
        range: 4.2
      }
    ],
    cameras: [],
    teleporters: [],
    hint: 'Use 3 ghosts on "a", "b", and "c" — then thread past both guards to the final vault!'
  },
  {
    name: '9. Blink & Warp',
    runSeconds: 16,
    maxGhosts: 2,
    map: [
      '##################',
      '#P.....#.....#...#',
      '#..##..#..#..#...#',
      '#a.....#..#..#...#',
      '#..##..A..#..#...#',
      '#......#.....#.T.#',
      '#..##..#..#..#...#',
      '#......#..#..#...#',
      '#..##..#..#..#...#',
      '#......#...E.#...#',
      '##################'
    ],
    lasers: [],
    guards: [],
    cameras: [
      {
        pos: [12.5, 1.5],
        baseAngleDeg: 0,
        sweepDeg: 70,
        speedDeg: 55,
        fovDeg: 45,
        range: 5.5
      },
      {
        pos: [16.5, 9.5],
        baseAngleDeg: 180,
        sweepDeg: 55,
        speedDeg: 60,
        fovDeg: 45,
        range: 5.0
      }
    ],
    teleporters: [
      { a: [11.5, 5.5], b: [15.5, 2.5] }
    ],
    hint: 'Step on the purple Warp Pad to enter the sealed vault — avoid the amber cameras!'
  },
  {
    name: '10. Chrono Heist',
    runSeconds: 22,
    maxGhosts: 3,
    map: [
      '####################',
      '#P.....#.....#.....#',
      '#..##..#..#..#..#..#',
      '#a.....A..#..#..#T.#',
      '#..##..#..#..#..#..#',
      '#b.....#.....#..#..#',
      '#..##..#..#..#..#..#',
      '#......#.....#..#..#',
      '#c.....#..#..#.....#',
      '#..##..#..#..#..#..#',
      '#......#.....#..#E.#',
      '####################'
    ],
    lasers: [
      { from: [16.5, 8.0], to: [16.5, 9.0], disabledBy: 'c' }
    ],
    guards: [
      {
        path: [
          [11.5, 1.5],
          [11.5, 10.5]
        ],
        speed: 2.3,
        fovDeg: 68,
        range: 4.5
      },
      {
        path: [
          [14.5, 5.5],
          [14.5, 10.5]
        ],
        speed: 2.1,
        fovDeg: 65,
        range: 4.2
      }
    ],
    cameras: [
      {
        pos: [8.5, 10.5],
        baseAngleDeg: 180,
        sweepDeg: 70,
        speedDeg: 55,
        fovDeg: 45,
        range: 5.0,
        disabledBy: 'b'
      },
      {
        pos: [18.5, 1.5],
        baseAngleDeg: 0,
        sweepDeg: 50,
        speedDeg: 60,
        fovDeg: 45,
        range: 5.5
      }
    ],
    teleporters: [
      { a: [11.5, 7.5], b: [14.5, 2.5] }
    ],
    hint: 'Hold a (door), b (camera), c (laser), then use the Warp Pad to breach the final vault!'
  },
  {
    name: '11. Courtyard',
    runSeconds: 20,
    maxGhosts: 3,
    map: [
      '####################',
      '#a......#..#......b#',
      '#..###..#..#..###..#',
      '#..#............#..#',
      '#..#...###A##...#..#',
      '#......#T...#......#',
      '#..#...######...#..#',
      '#..#............#..#',
      '#######.......###..#',
      '#.....#.#..#.......#',
      '#E....B.#P.#......c#',
      '####################'
    ],
    lasers: [
      { from: [4.5, 9.0], to: [4.5, 11.0], disabledBy: 'c' },
      {
        from: [9.5, 5.0],
        to: [9.5, 6.0],
        cycleTicks: 130,
        onTicks: 70,
        phaseTicks: 0
      }
    ],
    guards: [
      {
        path: [
          [4.5, 3.5],
          [15.5, 3.5]
        ],
        speed: 2.35,
        fovDeg: 68,
        range: 4.5
      },
      {
        path: [
          [15.5, 7.5],
          [4.5, 7.5]
        ],
        speed: 2.25,
        fovDeg: 66,
        range: 4.4
      }
    ],
    cameras: [
      {
        pos: [1.5, 7.5],
        baseAngleDeg: 90,
        sweepDeg: 60,
        speedDeg: 55,
        fovDeg: 45,
        range: 5.0
      },
      {
        pos: [18.5, 5.5],
        baseAngleDeg: -90,
        sweepDeg: 60,
        speedDeg: 58,
        fovDeg: 45,
        range: 5.0
      }
    ],
    teleporters: [
      { a: [1.5, 5.5], b: [18.5, 5.5] }
    ],
    hint: 'Send ghosts to 3 corners (a, b, c), breach the central island vault for T, then escape via B!'
  },
  {
    name: '12. Switchback',
    runSeconds: 20,
    maxGhosts: 3,
    map: [
      '#####################',
      '#P...#.....#.....#T.#',
      '#..#.#..#..#..#..#..#',
      '#a.#....#..#..#.....#',
      '#..####A####..####..#',
      '#b...#.....#.....####',
      '#..#.#..#..#..#..#..#',
      '#c.#.#..#..B..#.....#',
      '#..#.#..#..#..#..#..#',
      '#....#.....#..#..#E.#',
      '#####################'
    ],
    lasers: [
      { from: [5.5, 3.0], to: [5.5, 4.0], disabledBy: 'c' },
      {
        from: [17.5, 3.0],
        to: [17.5, 4.0],
        cycleTicks: 120,
        onTicks: 66,
        phaseTicks: 0
      },
      {
        from: [17.5, 7.0],
        to: [17.5, 8.0],
        cycleTicks: 120,
        onTicks: 66,
        phaseTicks: 60
      }
    ],
    guards: [
      {
        path: [
          [6.5, 1.5],
          [9.5, 1.5],
          [9.5, 3.5]
        ],
        speed: 2.35,
        fovDeg: 68,
        range: 4.5
      },
      {
        path: [
          [12.5, 9.5],
          [12.5, 2.5]
        ],
        speed: 2.3,
        fovDeg: 66,
        range: 4.5
      }
    ],
    cameras: [
      {
        pos: [10.5, 9.5],
        baseAngleDeg: 180,
        sweepDeg: 70,
        speedDeg: 60,
        fovDeg: 45,
        range: 5.0
      },
      {
        pos: [15.5, 9.5],
        baseAngleDeg: 180,
        sweepDeg: 65,
        speedDeg: 62,
        fovDeg: 45,
        range: 5.0
      }
    ],
    teleporters: [],
    hint: 'Serpentine security bays: hold a, b, c, wind through A & B, and time both vault lasers!'
  },
  {
    name: '13. Twin Towers',
    runSeconds: 20,
    maxGhosts: 3,
    map: [
      '#####################',
      '#T..#...#.......#...#',
      '#.#.#.#.#..###..#...#',
      '#...A.#....#....#...#',
      '#.#.#.#....#..###...#',
      '#...#...#..#........#',
      '#####################',
      '#..#..#..a...P......#',
      '#..####..###..##....#',
      '#.....#..........#..#',
      '#E....B..c.......#..#',
      '#####################'
    ],
    lasers: [
      { from: [18.0, 9.5], to: [20.0, 9.5], disabledBy: 'c' },
      {
        from: [2.0, 1.0],
        to: [2.0, 2.0],
        cycleTicks: 116,
        onTicks: 64,
        phaseTicks: 0
      },
      {
        from: [3.5, 9.0],
        to: [3.5, 11.0],
        cycleTicks: 116,
        onTicks: 64,
        phaseTicks: 58
      }
    ],
    guards: [
      {
        path: [
          [11.5, 9.5],
          [16.5, 9.5]
        ],
        speed: 2.35,
        fovDeg: 68,
        range: 4.5
      },
      {
        path: [
          [12.5, 1.5],
          [12.5, 5.5],
          [16.5, 5.5]
        ],
        speed: 2.3,
        fovDeg: 66,
        range: 4.5
      },
      {
        path: [
          [6.5, 1.5],
          [6.5, 5.5]
        ],
        speed: 2.15,
        fovDeg: 64,
        range: 4.2
      }
    ],
    cameras: [
      {
        pos: [7.5, 7.5],
        baseAngleDeg: 90,
        sweepDeg: 65,
        speedDeg: 62,
        fovDeg: 45,
        range: 5.0
      },
      {
        pos: [19.5, 1.5],
        baseAngleDeg: -135,
        sweepDeg: 60,
        speedDeg: 64,
        fovDeg: 45,
        range: 5.2
      }
    ],
    teleporters: [
      { a: [19.5, 10.5], b: [15.5, 1.5] }
    ],
    hint: 'Warp from South to North Tower (a, c) for T, then warp back and escape through B!'
  },
  {
    name: '14. Crosshatch',
    runSeconds: 19,
    maxGhosts: 3,
    map: [
      '######################',
      '#T..#..........#.....#',
      '#.#.#..##..##..#..#..#',
      '#...A..........#..#..#',
      '#.#.#..##..##..#.....#',
      '#...#..........B.....#',
      '#####..######..#######',
      '#c..#..........#.....#',
      '#.#.#..##..##..#..#..#',
      '#........P.....#..#..#',
      '#.#.#..##..##..#..#..#',
      '#a..#.........b#...E.#',
      '######################'
    ],
    lasers: [
      { from: [5.0, 6.5], to: [7.0, 6.5], disabledBy: 'c' },
      {
        from: [13.0, 6.5],
        to: [15.0, 6.5],
        cycleTicks: 110,
        onTicks: 62,
        phaseTicks: 0
      },
      {
        from: [19.0, 9.5],
        to: [21.0, 9.5],
        cycleTicks: 110,
        onTicks: 62,
        phaseTicks: 55
      }
    ],
    guards: [
      {
        path: [
          [6.5, 3.5],
          [13.5, 3.5],
          [13.5, 1.5],
          [6.5, 1.5]
        ],
        speed: 2.45,
        fovDeg: 70,
        range: 4.8
      },
      {
        path: [
          [13.5, 7.5],
          [6.5, 7.5],
          [6.5, 11.5],
          [13.5, 11.5]
        ],
        speed: 2.4,
        fovDeg: 68,
        range: 4.6
      },
      {
        path: [
          [16.5, 1.5],
          [16.5, 5.5]
        ],
        speed: 2.25,
        fovDeg: 65,
        range: 4.4
      }
    ],
    cameras: [
      {
        pos: [14.5, 1.5],
        baseAngleDeg: -90,
        sweepDeg: 65,
        speedDeg: 62,
        fovDeg: 45,
        range: 5.0
      },
      {
        pos: [5.5, 11.5],
        baseAngleDeg: 90,
        sweepDeg: 65,
        speedDeg: 62,
        fovDeg: 45,
        range: 5.0
      },
      {
        pos: [20.5, 7.5],
        baseAngleDeg: -20,
        sweepDeg: 60,
        speedDeg: 65,
        fovDeg: 45,
        range: 5.0
      }
    ],
    teleporters: [
      { a: [20.5, 1.5], b: [17.5, 7.5] }
    ],
    hint: '4-quadrant cross-complex: grab T in the North-West, then breach B & warp to the South-East!'
  },
  {
    name: '15. Ten Seconds Ago',
    runSeconds: 18,
    maxGhosts: 3,
    map: [
      '######################',
      '#P.....#......#E.#...#',
      '#..##..#..##..#..##..#',
      '#a.....#......#..##..#',
      '#..#####..##..#......#',
      '#b.....A..##..B......#',
      '#..#####..##..#####..#',
      '#c.....#..T...#......#',
      '#..##..#..##..#..##..#',
      '#......#......#..##..#',
      '#..##..#..##..#......#',
      '#......#......#......#',
      '######################'
    ],
    lasers: [
      { from: [19.0, 6.5], to: [21.0, 6.5], disabledBy: 'c' },
      {
        from: [8.0, 6.5],
        to: [10.0, 6.5],
        cycleTicks: 104,
        onTicks: 58,
        phaseTicks: 0
      },
      {
        from: [12.0, 6.5],
        to: [14.0, 6.5],
        cycleTicks: 104,
        onTicks: 58,
        phaseTicks: 52
      },
      {
        from: [15.0, 2.5],
        to: [17.0, 2.5],
        cycleTicks: 104,
        onTicks: 58,
        phaseTicks: 26
      }
    ],
    guards: [
      {
        path: [
          [8.5, 1.5],
          [13.5, 1.5],
          [13.5, 5.5],
          [8.5, 5.5]
        ],
        speed: 2.55,
        fovDeg: 72,
        range: 4.8
      },
      {
        path: [
          [8.5, 11.5],
          [13.5, 11.5],
          [13.5, 7.5],
          [8.5, 7.5]
        ],
        speed: 2.5,
        fovDeg: 70,
        range: 4.6
      },
      {
        path: [
          [15.5, 9.5],
          [20.5, 9.5],
          [20.5, 4.5],
          [15.5, 4.5]
        ],
        speed: 2.45,
        fovDeg: 68,
        range: 4.6
      }
    ],
    cameras: [
      {
        pos: [11.5, 3.5],
        baseAngleDeg: 0,
        sweepDeg: 70,
        speedDeg: 70,
        fovDeg: 48,
        range: 5.2
      },
      {
        pos: [10.5, 11.5],
        baseAngleDeg: 180,
        sweepDeg: 70,
        speedDeg: 70,
        fovDeg: 48,
        range: 5.2
      },
      {
        pos: [20.5, 1.5],
        baseAngleDeg: -15,
        sweepDeg: 65,
        speedDeg: 72,
        fovDeg: 48,
        range: 5.4
      }
    ],
    teleporters: [
      { a: [12.5, 11.5], b: [19.5, 11.5] }
    ],
    hint: 'Inward spiral finale: claim T from the core, warp/cross the East Wing, and escape at E!'
  }
];