import { ADVENTURE_LEVELS, getAdventureLevel } from './levels';
import { BLOCK_COLORS, PIECE_DEFINITIONS } from './pieces';
import type {
  BlockColor,
  Board,
  ClearedCellInfo,
  ClearResult,
  GameState,
  GridCoord,
  PieceDefinition,
  PieceMatrix,
  PlacementPreview,
  TrayPiece,
} from './types';

export const BOARD_SIZE = 8;
export const COMBO_GRACE_MOVES = 3;
export const ALL_CLEAR_BONUS = 300;

let uidCounter = 0;
function nextUid(prefix: string): string {
  uidCounter += 1;
  return `${prefix}-${Date.now().toString(36)}-${uidCounter}`;
}

export function createEmptyBoard(): Board {
  return Array.from({ length: BOARD_SIZE }, () =>
    Array.from({ length: BOARD_SIZE }, () => null),
  );
}

export function cloneBoard(board: Board): Board {
  return board.map((row) => row.map((cell) => (cell ? { ...cell } : null)));
}

export function countGemsOnBoard(board: Board): number {
  let gems = 0;
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (board[r][c]?.gem) {
        gems++;
      }
    }
  }
  return gems;
}

export function isBoardEmpty(board: Board): boolean {
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (board[r][c] !== null) {
        return false;
      }
    }
  }
  return true;
}

export function canPlacePiece(
  board: Board,
  matrix: PieceMatrix,
  startRow: number,
  startCol: number,
): boolean {
  for (let r = 0; r < matrix.length; r++) {
    for (let c = 0; c < matrix[r].length; c++) {
      if (matrix[r][c] !== 1) continue;
      const targetRow = startRow + r;
      const targetCol = startCol + c;
      if (
        targetRow < 0 ||
        targetRow >= BOARD_SIZE ||
        targetCol < 0 ||
        targetCol >= BOARD_SIZE
      ) {
        return false;
      }
      if (board[targetRow][targetCol] !== null) {
        return false;
      }
    }
  }
  return true;
}

export function findFullLines(board: Board): { rows: number[]; cols: number[] } {
  const rows: number[] = [];
  const cols: number[] = [];

  for (let r = 0; r < BOARD_SIZE; r++) {
    let full = true;
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (board[r][c] === null) {
        full = false;
        break;
      }
    }
    if (full) rows.push(r);
  }

  for (let c = 0; c < BOARD_SIZE; c++) {
    let full = true;
    for (let r = 0; r < BOARD_SIZE; r++) {
      if (board[r][c] === null) {
        full = false;
        break;
      }
    }
    if (full) cols.push(c);
  }

  return { rows, cols };
}

export function getPlacementPreview(
  board: Board,
  matrix: PieceMatrix,
  startRow: number,
  startCol: number,
): PlacementPreview {
  const cells: GridCoord[] = [];
  for (let r = 0; r < matrix.length; r++) {
    for (let c = 0; c < matrix[r].length; c++) {
      if (matrix[r][c] === 1) {
        cells.push({ r: startRow + r, c: startCol + c });
      }
    }
  }

  const valid = canPlacePiece(board, matrix, startRow, startCol);
  if (!valid) {
    return {
      valid: false,
      cells,
      clearingRows: [],
      clearingCols: [],
    };
  }

  const simulated = cloneBoard(board);
  for (const pos of cells) {
    simulated[pos.r][pos.c] = { color: 'cyan', id: 'preview' };
  }
  const { rows, cols } = findFullLines(simulated);

  return {
    valid: true,
    cells,
    clearingRows: rows,
    clearingCols: cols,
  };
}

export function applyPlacement(
  board: Board,
  piece: Pick<TrayPiece, 'matrix' | 'color'>,
  startRow: number,
  startCol: number,
  currentCombo: number,
  movesSinceClear: number,
): ClearResult | null {
  if (!canPlacePiece(board, piece.matrix, startRow, startCol)) {
    return null;
  }

  const newBoard = cloneBoard(board);
  const placedCells: GridCoord[] = [];

  for (let r = 0; r < piece.matrix.length; r++) {
    for (let c = 0; c < piece.matrix[r].length; c++) {
      if (piece.matrix[r][c] !== 1) continue;
      const targetRow = startRow + r;
      const targetCol = startCol + c;
      newBoard[targetRow][targetCol] = {
        color: piece.color,
        id: nextUid('cell'),
      };
      placedCells.push({ r: targetRow, c: targetCol });
    }
  }

  const { rows: clearedRows, cols: clearedCols } = findFullLines(newBoard);
  const linesCleared = clearedRows.length + clearedCols.length;
  const clearedCells: ClearedCellInfo[] = [];
  let gemsCleared = 0;

  if (linesCleared > 0) {
    const rowSet = new Set(clearedRows);
    const colSet = new Set(clearedCols);

    for (let r = 0; r < BOARD_SIZE; r++) {
      for (let c = 0; c < BOARD_SIZE; c++) {
        if (rowSet.has(r) || colSet.has(c)) {
          const existing = newBoard[r][c];
          if (existing) {
            clearedCells.push({ r, c, color: existing.color });
            if (existing.gem) gemsCleared++;
            newBoard[r][c] = null;
          }
        }
      }
    }
  }

  let nextCombo = currentCombo;
  let nextMovesSinceClear = movesSinceClear;

  if (linesCleared > 0) {
    nextCombo = currentCombo + 1;
    nextMovesSinceClear = 0;
  } else {
    nextMovesSinceClear = movesSinceClear + 1;
    if (nextMovesSinceClear >= COMBO_GRACE_MOVES) {
      nextCombo = 0;
    }
  }

  const placementPoints = placedCells.length;
  const lineBase =
    linesCleared > 0 ? (10 * linesCleared * (linesCleared + 1)) / 2 : 0;
  const comboBonus =
    linesCleared > 0 && nextCombo > 1 ? (nextCombo - 1) * 15 * linesCleared : 0;
  const isAllClear = linesCleared > 0 && isBoardEmpty(newBoard);
  const allClearBonus = isAllClear ? ALL_CLEAR_BONUS : 0;

  const pointsAwarded =
    placementPoints + lineBase + comboBonus + allClearBonus;

  return {
    newBoard,
    placedCells,
    clearedRows,
    clearedCols,
    clearedCells,
    gemsCleared,
    linesCleared,
    pointsAwarded,
    combo: nextCombo,
    movesSinceClear: nextMovesSinceClear,
    isAllClear,
  };
}

export function canPieceFitAnywhere(
  board: Board,
  matrix: PieceMatrix,
): boolean {
  const maxR = BOARD_SIZE - matrix.length;
  const maxC = BOARD_SIZE - (matrix[0]?.length ?? 0);
  for (let r = 0; r <= maxR; r++) {
    for (let c = 0; c <= maxC; c++) {
      if (canPlacePiece(board, matrix, r, c)) {
        return true;
      }
    }
  }
  return false;
}

export function canAnyPieceFit(board: Board, tray: TrayPiece[]): boolean {
  for (const piece of tray) {
    if (!piece.placed && canPieceFitAnywhere(board, piece.matrix)) {
      return true;
    }
  }
  return false;
}

function findFirstPlacementAndClear(
  board: Board,
  matrix: PieceMatrix,
): Board | null {
  const maxR = BOARD_SIZE - matrix.length;
  const maxC = BOARD_SIZE - (matrix[0]?.length ?? 0);

  for (let r = 0; r <= maxR; r++) {
    for (let c = 0; c <= maxC; c++) {
      if (canPlacePiece(board, matrix, r, c)) {
        const sim = applyPlacement(
          board,
          { matrix, color: 'cyan' },
          r,
          c,
          0,
          0,
        );
        return sim ? sim.newBoard : null;
      }
    }
  }
  return null;
}

export function isTraySolvable(
  board: Board,
  matrices: PieceMatrix[],
): boolean {
  if (matrices.length === 0) return true;

  for (let i = 0; i < matrices.length; i++) {
    const nextBoard = findFirstPlacementAndClear(board, matrices[i]);
    if (nextBoard) {
      const remaining = matrices.filter((_, idx) => idx !== i);
      if (isTraySolvable(nextBoard, remaining)) {
        return true;
      }
    }
  }

  return false;
}

function pickWeightedDefinition(
  definitions: readonly PieceDefinition[],
  rng: () => number,
): PieceDefinition {
  let totalWeight = 0;
  for (const d of definitions) totalWeight += d.weight;
  let roll = rng() * totalWeight;
  for (const d of definitions) {
    roll -= d.weight;
    if (roll <= 0) return d;
  }
  return definitions[definitions.length - 1];
}

function pickDistinctColors(count: number, rng: () => number): BlockColor[] {
  const pool = [...BLOCK_COLORS];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, count);
}

function toTrayPieces(
  defs: PieceDefinition[],
  rng: () => number,
): TrayPiece[] {
  const colors = pickDistinctColors(defs.length, rng);
  return defs.map((def, idx) => ({
    uid: nextUid('piece'),
    defId: def.id,
    name: def.name,
    matrix: def.matrix,
    color: colors[idx],
    placed: false,
  }));
}

export function generateSmartTray(
  board: Board,
  rng: () => number = Math.random,
): TrayPiece[] {
  const MAX_ATTEMPTS = 40;

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const d1 = pickWeightedDefinition(PIECE_DEFINITIONS, rng);
    const d2 = pickWeightedDefinition(PIECE_DEFINITIONS, rng);
    const d3 = pickWeightedDefinition(PIECE_DEFINITIONS, rng);

    if (d1.id === d2.id && d2.id === d3.id) continue;

    if (isTraySolvable(board, [d1.matrix, d2.matrix, d3.matrix])) {
      return toTrayPieces([d1, d2, d3], rng);
    }
  }

  // Tight board fallback: guarantee at least one fitting piece when any exists
  const fitting = PIECE_DEFINITIONS.filter((d) =>
    canPieceFitAnywhere(board, d.matrix),
  );
  if (fitting.length > 0) {
    const first = fitting[Math.floor(rng() * fitting.length)];
    const second = pickWeightedDefinition(PIECE_DEFINITIONS, rng);
    const third = pickWeightedDefinition(PIECE_DEFINITIONS, rng);
    return toTrayPieces([first, second, third], rng);
  }

  return toTrayPieces(
    [
      pickWeightedDefinition(PIECE_DEFINITIONS, rng),
      pickWeightedDefinition(PIECE_DEFINITIONS, rng),
      pickWeightedDefinition(PIECE_DEFINITIONS, rng),
    ],
    rng,
  );
}

export function createClassicGame(
  bestScore = 0,
  completedLevels: number[] = [],
  rng: () => number = Math.random,
): GameState {
  const board = createEmptyBoard();
  const tray = generateSmartTray(board, rng);
  return {
    mode: 'classic',
    levelId: 1,
    board,
    tray,
    score: 0,
    bestScore,
    combo: 0,
    movesSinceClear: 0,
    linesClearedTotal: 0,
    maxCombo: 0,
    gemsRemaining: 0,
    gemsTarget: 0,
    status: 'playing',
    completedLevels: [...completedLevels],
  };
}

export function createAdventureGame(
  levelId: number,
  bestScore = 0,
  completedLevels: number[] = [],
  rng: () => number = Math.random,
): GameState {
  const level = getAdventureLevel(levelId);
  const board = createEmptyBoard();

  for (const preset of level.presetCells) {
    if (
      preset.r >= 0 &&
      preset.r < BOARD_SIZE &&
      preset.c >= 0 &&
      preset.c < BOARD_SIZE
    ) {
      board[preset.r][preset.c] = {
        color: preset.color,
        gem: Boolean(preset.gem),
        id: nextUid('preset'),
      };
    }
  }

  const gemsTarget = countGemsOnBoard(board);
  const tray = generateSmartTray(board, rng);
  const status = canAnyPieceFit(board, tray) ? 'playing' : 'gameover';

  return {
    mode: 'adventure',
    levelId: level.id,
    board,
    tray,
    score: 0,
    bestScore,
    combo: 0,
    movesSinceClear: 0,
    linesClearedTotal: 0,
    maxCombo: 0,
    gemsRemaining: gemsTarget,
    gemsTarget,
    status,
    completedLevels: [...completedLevels],
  };
}

export function getNextAdventureLevelId(currentLevelId: number): number | null {
  const idx = ADVENTURE_LEVELS.findIndex((l) => l.id === currentLevelId);
  if (idx === -1 || idx + 1 >= ADVENTURE_LEVELS.length) return null;
  return ADVENTURE_LEVELS[idx + 1].id;
}

export function playMove(
  state: GameState,
  pieceUid: string,
  row: number,
  col: number,
  rng: () => number = Math.random,
): { nextState: GameState; result: ClearResult } | null {
  if (state.status !== 'playing') return null;

  const pieceIdx = state.tray.findIndex((p) => p.uid === pieceUid && !p.placed);
  if (pieceIdx === -1) return null;

  const piece = state.tray[pieceIdx];
  const result = applyPlacement(
    state.board,
    piece,
    row,
    col,
    state.combo,
    state.movesSinceClear,
  );
  if (!result) return null;

  let nextTray = state.tray.map((p, idx) =>
    idx === pieceIdx ? { ...p, placed: true } : p,
  );

  const nextScore = state.score + result.pointsAwarded;
  const nextBestScore =
    state.mode === 'classic'
      ? Math.max(state.bestScore, nextScore)
      : state.bestScore;
  const nextLinesTotal = state.linesClearedTotal + result.linesCleared;
  const nextMaxCombo = Math.max(state.maxCombo, result.combo);
  const nextGemsRemaining = countGemsOnBoard(result.newBoard);

  if (state.mode === 'adventure' && nextGemsRemaining === 0) {
    const completed = state.completedLevels.includes(state.levelId)
      ? state.completedLevels
      : [...state.completedLevels, state.levelId];

    return {
      nextState: {
        ...state,
        board: result.newBoard,
        tray: nextTray,
        score: nextScore,
        bestScore: nextBestScore,
        combo: result.combo,
        movesSinceClear: result.movesSinceClear,
        linesClearedTotal: nextLinesTotal,
        maxCombo: nextMaxCombo,
        gemsRemaining: 0,
        status: 'levelclear',
        completedLevels: completed,
      },
      result,
    };
  }

  if (nextTray.every((p) => p.placed)) {
    nextTray = generateSmartTray(result.newBoard, rng);
  }

  const stillPlayable = canAnyPieceFit(result.newBoard, nextTray);

  return {
    nextState: {
      ...state,
      board: result.newBoard,
      tray: nextTray,
      score: nextScore,
      bestScore: nextBestScore,
      combo: result.combo,
      movesSinceClear: result.movesSinceClear,
      linesClearedTotal: nextLinesTotal,
      maxCombo: nextMaxCombo,
      gemsRemaining: nextGemsRemaining,
      status: stillPlayable ? 'playing' : 'gameover',
    },
    result,
  };
}
