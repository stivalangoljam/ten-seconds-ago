// src/levels.js
import { DEFAULT_MAX_GHOSTS } from './config.js';

export const LEVELS = [
  {
    name: '1. The Warm-Up',
    runSeconds: 12,
    maxGhosts: DEFAULT_MAX_GHOSTS,
    map: [
      '#########',
      '#P......#',
      '#..###..#',
      '#..#..T.#',
      '#.......#',
      '#.....E.#',
      '#########'
    ],
    lasers: [],
    guards: [],
    hint: 'Grab the treasure and reach the green exit.'
  },
  {
    name: '2. Hold the Door',
    runSeconds: 10,
    maxGhosts: 1,
    map: [
      '##########',
      '#P..#....#',
      '#...#....#',
      '#...A..T.#',
      '#...#....#',
      '#a..#..E.#',
      '##########'
    ],
    lasers: [],
    guards: [],
    hint: 'Stand on button "a" and press R. Your ghost will hold door "A" open!'
  },
  {
    name: '3. Red Line',
    runSeconds: 9,
    maxGhosts: 1,
    map: [
      '##########',
      '#P..#....#',
      '#........#',
      '#........#',
      '#a..#..T.#',
      '#...#..E.#',
      '##########'
    ],
    lasers: [
      { from: [4.5, 2.0], to: [4.5, 4.0], disabledBy: 'a' }
    ],
    guards: [],
    hint: 'Stand on button "a" and press R. Cross once your ghost disables the red laser.'
  },
  {
    name: '4. Night Shift',
    runSeconds: 11,
    maxGhosts: 2,
    map: [
      '###########',
      '#P........#',
      '#..#...#..#',
      '#..#...#T.#',
      '#..#...#..#',
      '#.......E.#',
      '###########'
    ],
    lasers: [],
    guards: [
      {
        path: [[5.5, 1.5], [5.5, 5.5]],
        speed: 2.2,
        fovDeg: 72,
        range: 4.5
      }
    ],
    hint: 'Stay out of the guard\'s red vision cone — walls block their sight.'
  },
  {
    name: '5. The Grand Vault',
    runSeconds: 12,
    maxGhosts: 2,
    map: [
      '############',
      '#P..#..#...#',
      '#a..#..#...#',
      '#...A......#',
      '#...#..#...#',
      '#b..#..#.T.#',
      '#...#..#.E.#',
      '############'
    ],
    lasers: [
      { from: [7.5, 3.0], to: [7.5, 4.0], disabledBy: 'b' }
    ],
    guards: [
      {
        path: [[5.5, 1.5], [5.5, 6.5]],
        speed: 2.25,
        fovDeg: 68,
        range: 4.2
      }
    ],
    hint: 'Use 2 ghosts: hold "a" for the door and "b" for the laser, then slip past the guard!'
  }
];