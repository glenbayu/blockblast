import { describe, expect, it } from 'vitest';
import {
  ALL_CLEAR_BONUS,
  applyPlacement,
  BOARD_SIZE,
  canPlacePiece,
  createAdventureGame,
  createClassicGame,
  createEmptyBoard,
  evaluateTrayClearPotential,
  generateSmartTray,
  getDifficultyProfile,
  getPlacementPreview,
  isTraySolvable,
  playMove,
} from '../gameEngine';
import { getPieceDefinitionById } from '../pieces';
import type { Board, TrayPiece } from '../types';

function createSeededRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function fillCell(board: Board, r: number, c: number, gem = false): void {
  board[r][c] = { color: 'royal', gem, id: `cell-${r}-${c}` };
}

describe('Block Blast Game Engine', () => {
  it('validates bounds and collisions in canPlacePiece', () => {
    const board = createEmptyBoard();
    fillCell(board, 2, 2);

    const square2x2 = [
      [1, 1],
      [1, 1],
    ];

    expect(canPlacePiece(board, square2x2, 0, 0)).toBe(true);
    expect(canPlacePiece(board, square2x2, 6, 6)).toBe(true);
    expect(canPlacePiece(board, square2x2, 7, 6)).toBe(false);
    expect(canPlacePiece(board, square2x2, 6, 7)).toBe(false);
    expect(canPlacePiece(board, square2x2, -1, 0)).toBe(false);
    expect(canPlacePiece(board, square2x2, 1, 1)).toBe(false);
  });

  it('clears simultaneous row and column intersections once while counting both lines', () => {
    const board = createEmptyBoard();
    // Fill row 3 except col 3
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (c !== 3) fillCell(board, 3, c, c === 0);
    }
    // Fill col 3 except row 3
    for (let r = 0; r < BOARD_SIZE; r++) {
      if (r !== 3) fillCell(board, r, 3, r === 0);
    }

    const preview = getPlacementPreview(board, [[1]], 3, 3);
    expect(preview.valid).toBe(true);
    expect(preview.clearingRows).toEqual([3]);
    expect(preview.clearingCols).toEqual([3]);

    const result = applyPlacement(
      board,
      { matrix: [[1]], color: 'coral' },
      3,
      3,
      0,
      0,
    );
    expect(result).not.toBeNull();
    expect(result!.linesCleared).toBe(2);
    expect(result!.clearedRows).toEqual([3]);
    expect(result!.clearedCols).toEqual([3]);
    // 8 cells in row + 8 cells in col - 1 intersection = 15 unique cells
    expect(result!.clearedCells.length).toBe(15);
    expect(result!.gemsCleared).toBe(2);
    // Single cell (1) + 2-line base (10*2*3/2 = 30) + all-clear (300) = 331
    expect(result!.isAllClear).toBe(true);
    expect(result!.pointsAwarded).toBe(1 + 30 + ALL_CLEAR_BONUS);
  });

  it('calculates combo escalation and 3-move grace window properly', () => {
    const board = createEmptyBoard();
    // Row 0 missing (0,0)
    for (let c = 1; c < BOARD_SIZE; c++) fillCell(board, 0, c);
    // Keep one extra block at (7,7) so All Clear does not trigger
    fillCell(board, 7, 7);

    // Clear 1 -> combo becomes 1
    const first = applyPlacement(
      board,
      { matrix: [[1]], color: 'amber' },
      0,
      0,
      0,
      0,
    )!;
    expect(first.combo).toBe(1);
    expect(first.movesSinceClear).toBe(0);
    expect(first.pointsAwarded).toBe(1 + 10);

    // Non-clearing move 1: combo preserved
    const miss1 = applyPlacement(
      first.newBoard,
      { matrix: [[1]], color: 'cyan' },
      5,
      5,
      first.combo,
      first.movesSinceClear,
    )!;
    expect(miss1.combo).toBe(1);
    expect(miss1.movesSinceClear).toBe(1);

    // Non-clearing move 2: combo still preserved
    const miss2 = applyPlacement(
      miss1.newBoard,
      { matrix: [[1]], color: 'cyan' },
      5,
      6,
      miss1.combo,
      miss1.movesSinceClear,
    )!;
    expect(miss2.combo).toBe(1);
    expect(miss2.movesSinceClear).toBe(2);

    // Clear on next move -> combo escalates to 2 with combo bonus
    for (let c = 1; c < BOARD_SIZE; c++) fillCell(miss2.newBoard, 1, c);
    const second = applyPlacement(
      miss2.newBoard,
      { matrix: [[1]], color: 'emerald' },
      1,
      0,
      miss2.combo,
      miss2.movesSinceClear,
    )!;
    expect(second.combo).toBe(2);
    expect(second.movesSinceClear).toBe(0);
    // 1 placement + 10 base + (2-1)*15*1 combo bonus = 26
    expect(second.pointsAwarded).toBe(26);

    // 3rd consecutive non-clearing move resets combo to 0
    const m1 = applyPlacement(second.newBoard, { matrix: [[1]], color: 'royal' }, 2, 0, 2, 0)!;
    const m2 = applyPlacement(m1.newBoard, { matrix: [[1]], color: 'royal' }, 2, 1, m1.combo, m1.movesSinceClear)!;
    const m3 = applyPlacement(m2.newBoard, { matrix: [[1]], color: 'royal' }, 2, 2, m2.combo, m2.movesSinceClear)!;
    expect(m2.combo).toBe(2);
    expect(m3.combo).toBe(0);
    expect(m3.movesSinceClear).toBe(3);
  });

  it('generates solvable trays on empty and partially filled boards', () => {
    const empty = createEmptyBoard();
    const tray = generateSmartTray(empty);
    expect(tray).toHaveLength(3);
    expect(
      isTraySolvable(
        empty,
        tray.map((p) => p.matrix),
      ),
    ).toBe(true);

    // Crowded checkerboard-like board with only a 2x2 pocket open
    const crowded = createEmptyBoard();
    for (let r = 0; r < BOARD_SIZE; r++) {
      for (let c = 0; c < BOARD_SIZE; c++) {
        if (!(r < 2 && c < 2)) {
          fillCell(crowded, r, c);
        }
      }
    }
    const tightTray = generateSmartTray(crowded);
    expect(tightTray).toHaveLength(3);
    // At least one generated piece fits into the open 2x2 pocket
    expect(
      tightTray.some((p) => canPlacePiece(crowded, p.matrix, 0, 0)),
    ).toBe(true);
  });

  it('transitions to gameover when remaining tray pieces cannot fit', () => {
    const base = createClassicGame(100);
    const crowded = createEmptyBoard();
    for (let r = 0; r < BOARD_SIZE; r++) {
      for (let c = 0; c < BOARD_SIZE; c++) {
        fillCell(crowded, r, c);
      }
    }
    // Leave isolated 1x1 holes in every row and column so no pre-existing line is full
    for (let r = 0; r < BOARD_SIZE; r++) {
      crowded[r][(r + 2) % BOARD_SIZE] = null;
    }
    // Extra isolated holes in row 0 and col 2 so placing at (0, 2) clears neither line
    crowded[0][4] = null;
    crowded[3][2] = null;

    const customTray: TrayPiece[] = [
      {
        uid: 'p1',
        defId: 'dot-1x1',
        name: 'Single',
        matrix: [[1]],
        color: 'coral',
        placed: false,
      },
      {
        uid: 'p2',
        defId: 'square-3x3',
        name: 'Square 3x3',
        matrix: [
          [1, 1, 1],
          [1, 1, 1],
          [1, 1, 1],
        ],
        color: 'amber',
        placed: false,
      },
      {
        uid: 'p3',
        defId: 'bar-5h',
        name: 'Bar 5H',
        matrix: [[1, 1, 1, 1, 1]],
        color: 'cyan',
        placed: false,
      },
    ];

    const state = {
      ...base,
      board: crowded,
      tray: customTray,
    };

    const move = playMove(state, 'p1', 0, 2);
    expect(move).not.toBeNull();
    expect(move!.nextState.status).toBe('gameover');
    expect(move!.nextState.bestScore).toBe(100);
  });

  it('transitions to levelclear in Adventure mode when all gems are cleared', () => {
    const adv = createAdventureGame(1, 50);
    const board = createEmptyBoard();
    // Single gem left at (0,7) with rest of row 0 filled except (0,0)
    for (let c = 1; c < BOARD_SIZE; c++) {
      fillCell(board, 0, c, c === 7);
    }

    const state = {
      ...adv,
      board,
      gemsRemaining: 1,
      tray: [
        {
          uid: 'g1',
          defId: 'dot-1x1',
          name: 'Single',
          matrix: [[1]],
          color: 'emerald' as const,
          placed: false,
        },
        {
          uid: 'g2',
          defId: 'domino-h',
          name: 'Domino H',
          matrix: [[1, 1]],
          color: 'royal' as const,
          placed: false,
        },
        {
          uid: 'g3',
          defId: 'domino-v',
          name: 'Domino V',
          matrix: [[1], [1]],
          color: 'violet' as const,
          placed: false,
        },
      ],
    };

    const move = playMove(state, 'g1', 0, 0);
    expect(move).not.toBeNull();
    expect(move!.nextState.gemsRemaining).toBe(0);
    expect(move!.nextState.status).toBe('levelclear');
    expect(move!.nextState.completedLevels).toContain(1);
  });

  it('maps score boundaries cleanly in getDifficultyProfile', () => {
    expect(getDifficultyProfile(0).tier).toBe('starter');
    expect(getDifficultyProfile(399).tier).toBe('starter');
    expect(getDifficultyProfile(400).tier).toBe('rising');
    expect(getDifficultyProfile(1199).tier).toBe('rising');
    expect(getDifficultyProfile(1200).tier).toBe('challenging');
    expect(getDifficultyProfile(2499).tier).toBe('challenging');
    expect(getDifficultyProfile(2500).tier).toBe('master');
  });

  it('spawns easy all-clear opening waves on game start', () => {
    const rng = createSeededRng(1337);
    for (let i = 0; i < 15; i++) {
      const game = createClassicGame(0, [], rng);
      for (const piece of game.tray) {
        const def = getPieceDefinitionById(piece.defId);
        expect(def?.tier).toBe('easy');
      }
      const potential = evaluateTrayClearPotential(
        game.board,
        game.tray.map((p) => p.matrix),
      );
      expect(potential.solvable).toBe(true);
      expect(potential.canAllClear).toBe(true);
      expect(potential.finalAllClear).toBe(true);
    }
  });

  it('assists early non-empty boards with easy clear-friendly waves', () => {
    const rng = createSeededRng(42);
    const board = createEmptyBoard();
    // 5 cells in row 0; placing a 3-bar clears the entire table
    for (let c = 0; c < 5; c++) {
      fillCell(board, 0, c);
    }

    const tray = generateSmartTray(board, { score: 100, mode: 'classic' }, rng);
    expect(tray).toHaveLength(3);
    for (const piece of tray) {
      expect(getPieceDefinitionById(piece.defId)?.tier).toBe('easy');
    }
    const potential = evaluateTrayClearPotential(
      board,
      tray.map((p) => p.matrix),
    );
    expect(potential.solvable).toBe(true);
    expect(potential.canAllClear || potential.maxLinesCleared >= 1).toBe(true);
  });

  it('excludes hard pieces in rising tier and unlocks them in master tier', () => {
    const rng = createSeededRng(999);
    const board = createEmptyBoard();

    for (let i = 0; i < 15; i++) {
      const risingTray = generateSmartTray(
        board,
        { score: 600, mode: 'classic' },
        rng,
      );
      for (const piece of risingTray) {
        expect(getPieceDefinitionById(piece.defId)?.tier).not.toBe('hard');
      }
    }

    let sawHard = false;
    for (let i = 0; i < 40; i++) {
      const masterTray = generateSmartTray(
        board,
        { score: 3000, mode: 'classic' },
        rng,
      );
      if (
        masterTray.some(
          (p) => getPieceDefinitionById(p.defId)?.tier === 'hard',
        )
      ) {
        sawHard = true;
        break;
      }
    }
    expect(sawHard).toBe(true);
  });
});
