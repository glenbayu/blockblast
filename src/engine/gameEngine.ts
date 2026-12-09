import { ADVENTURE_LEVELS, getAdventureLevel } from './levels';
import {
  BLOCK_COLORS,
  getPieceDefinitionById,
  OPENING_ALL_CLEAR_SETS,
  PIECE_DEFINITIONS,
} from './pieces';
import type {
  BlockColor,
  Board,
  ClearedCellInfo,
  ClearResult,
  DifficultyProfile,
  GameMode,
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

export const DIFFICULTY_THRESHOLDS = {
  rising: 400,
  challenging: 1200,
  master: 2500,
} as const;

export interface GenerateTrayOptions {
  score?: number;
  mode?: GameMode;
  levelId?: number;
}

export interface TrayClearPotential {
  solvable: boolean;
  canAllClear: boolean;
  finalAllClear: boolean;
  maxLinesCleared: number;
  minRemainingCells: number;
}

export function getDifficultyProfile(
  score: number,
  mode: GameMode = 'classic',
  levelId = 1,
): DifficultyProfile {
  if (mode === 'adventure') {
    if (levelId <= 2) {
      return score < 250
        ? {
            tier: 'starter',
            label: 'Starter',
            nextThreshold: null,
            allowedTiers: ['easy'],
            assistStrength: 'high',
          }
        : {
            tier: 'rising',
            label: 'Rising',
            nextThreshold: null,
            allowedTiers: ['easy', 'medium'],
            assistStrength: 'medium',
          };
    }
    if (levelId <= 5) {
      return score < 500
        ? {
            tier: 'rising',
            label: 'Rising',
            nextThreshold: null,
            allowedTiers: ['easy', 'medium'],
            assistStrength: 'medium',
          }
        : {
            tier: 'challenging',
            label: 'Challenging',
            nextThreshold: null,
            allowedTiers: ['easy', 'medium', 'hard'],
            assistStrength: 'low',
          };
    }
    return score < 600
      ? {
          tier: 'challenging',
          label: 'Challenging',
          nextThreshold: null,
          allowedTiers: ['easy', 'medium', 'hard'],
          assistStrength: 'low',
        }
      : {
          tier: 'master',
          label: 'Master',
          nextThreshold: null,
          allowedTiers: ['easy', 'medium', 'hard'],
          assistStrength: 'none',
        };
  }

  if (score < DIFFICULTY_THRESHOLDS.rising) {
    return {
      tier: 'starter',
      label: 'Starter',
      nextThreshold: DIFFICULTY_THRESHOLDS.rising,
      allowedTiers: ['easy'],
      assistStrength: 'high',
    };
  }
  if (score < DIFFICULTY_THRESHOLDS.challenging) {
    return {
      tier: 'rising',
      label: 'Rising',
      nextThreshold: DIFFICULTY_THRESHOLDS.challenging,
      allowedTiers: ['easy', 'medium'],
      assistStrength: 'medium',
    };
  }
  if (score < DIFFICULTY_THRESHOLDS.master) {
    return {
      tier: 'challenging',
      label: 'Challenging',
      nextThreshold: DIFFICULTY_THRESHOLDS.master,
      allowedTiers: ['easy', 'medium', 'hard'],
      assistStrength: 'low',
    };
  }
  return {
    tier: 'master',
    label: 'Master',
    nextThreshold: null,
    allowedTiers: ['easy', 'medium', 'hard'],
    assistStrength: 'none',
  };
}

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

function countOccupiedCells(board: Board): number {
  let count = 0;
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (board[r][c] !== null) count++;
    }
  }
  return count;
}

function getMaxLineFillCount(board: Board): number {
  let maxFill = 0;
  for (let r = 0; r < BOARD_SIZE; r++) {
    let rowCount = 0;
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (board[r][c] !== null) rowCount++;
    }
    if (rowCount > maxFill) maxFill = rowCount;
  }
  for (let c = 0; c < BOARD_SIZE; c++) {
    let colCount = 0;
    for (let r = 0; r < BOARD_SIZE; r++) {
      if (board[r][c] !== null) colCount++;
    }
    if (colCount > maxFill) maxFill = colCount;
  }
  return maxFill;
}

function findBestSinglePlacement(
  board: Board,
  matrix: PieceMatrix,
): {
  nextBoard: Board;
  linesCleared: number;
  isAllClear: boolean;
  remainingCells: number;
} | null {
  const maxR = BOARD_SIZE - matrix.length;
  const maxC = BOARD_SIZE - (matrix[0]?.length ?? 0);

  let best: {
    nextBoard: Board;
    linesCleared: number;
    isAllClear: boolean;
    remainingCells: number;
    heuristic: number;
  } | null = null;

  for (let r = 0; r <= maxR; r++) {
    for (let c = 0; c <= maxC; c++) {
      if (!canPlacePiece(board, matrix, r, c)) continue;
      const sim = applyPlacement(
        board,
        { matrix, color: 'cyan' },
        r,
        c,
        0,
        0,
      );
      if (!sim) continue;

      const remainingCells = countOccupiedCells(sim.newBoard);
      const maxLineFill = getMaxLineFillCount(sim.newBoard);
      const heuristic =
        (sim.isAllClear ? 10000 : 0) +
        sim.linesCleared * 500 +
        maxLineFill * 8 -
        remainingCells;

      if (!best || heuristic > best.heuristic) {
        best = {
          nextBoard: sim.newBoard,
          linesCleared: sim.linesCleared,
          isAllClear: sim.isAllClear,
          remainingCells,
          heuristic,
        };
      }
    }
  }

  return best
    ? {
        nextBoard: best.nextBoard,
        linesCleared: best.linesCleared,
        isAllClear: best.isAllClear,
        remainingCells: best.remainingCells,
      }
    : null;
}

export function evaluateTrayClearPotential(
  board: Board,
  matrices: PieceMatrix[],
): TrayClearPotential {
  if (matrices.length === 0) {
    const remaining = countOccupiedCells(board);
    return {
      solvable: true,
      canAllClear: remaining === 0,
      finalAllClear: remaining === 0,
      maxLinesCleared: 0,
      minRemainingCells: remaining,
    };
  }

  let bestResult: TrayClearPotential = {
    solvable: false,
    canAllClear: false,
    finalAllClear: false,
    maxLinesCleared: 0,
    minRemainingCells: BOARD_SIZE * BOARD_SIZE,
  };

  for (let i = 0; i < matrices.length; i++) {
    const placement = findBestSinglePlacement(board, matrices[i]);
    if (!placement) continue;

    const remaining = matrices.filter((_, idx) => idx !== i);
    const sub = evaluateTrayClearPotential(placement.nextBoard, remaining);
    if (!sub.solvable) continue;

    const totalLines = placement.linesCleared + sub.maxLinesCleared;
    const anyAllClear = placement.isAllClear || sub.canAllClear;
    const finalAllClear = sub.finalAllClear;

    const candidateScore =
      (finalAllClear ? 200000 : 0) +
      (anyAllClear ? 100000 : 0) +
      totalLines * 1000 -
      sub.minRemainingCells * 10;

    const currentBestScore = !bestResult.solvable
      ? -Infinity
      : (bestResult.finalAllClear ? 200000 : 0) +
        (bestResult.canAllClear ? 100000 : 0) +
        bestResult.maxLinesCleared * 1000 -
        bestResult.minRemainingCells * 10;

    if (candidateScore > currentBestScore) {
      bestResult = {
        solvable: true,
        canAllClear: anyAllClear,
        finalAllClear,
        maxLinesCleared: totalLines,
        minRemainingCells: sub.minRemainingCells,
      };
    }
  }

  return bestResult;
}

function findInstantClearDefinitions(
  board: Board,
  pool: readonly PieceDefinition[],
): PieceDefinition[] {
  const result: PieceDefinition[] = [];
  for (const def of pool) {
    const maxR = BOARD_SIZE - def.matrix.length;
    const maxC = BOARD_SIZE - (def.matrix[0]?.length ?? 0);
    let clearsLine = false;

    for (let r = 0; r <= maxR && !clearsLine; r++) {
      for (let c = 0; c <= maxC && !clearsLine; c++) {
        if (!canPlacePiece(board, def.matrix, r, c)) continue;
        const preview = getPlacementPreview(board, def.matrix, r, c);
        if (preview.clearingRows.length > 0 || preview.clearingCols.length > 0) {
          clearsLine = true;
        }
      }
    }

    if (clearsLine) {
      result.push(def);
    }
  }
  return result;
}

function getTierPool(profile: DifficultyProfile): PieceDefinition[] {
  const allowed = new Set(profile.allowedTiers);
  return PIECE_DEFINITIONS.filter((d) => allowed.has(d.tier)).map((d) => {
    if (profile.tier !== 'master') return d;
    const adjustedWeight =
      d.tier === 'hard'
        ? d.weight * 1.6
        : d.id === 'dot-1x1' || d.id.startsWith('domino-')
          ? Math.max(1, d.weight * 0.6)
          : d.weight;
    return { ...d, weight: adjustedWeight };
  });
}

function shuffleArray<T>(items: T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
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
  optionsOrRng: GenerateTrayOptions | (() => number) = {},
  maybeRng?: () => number,
): TrayPiece[] {
  const rng = typeof optionsOrRng === 'function' ? optionsOrRng : (maybeRng ?? Math.random);
  const options: GenerateTrayOptions =
    typeof optionsOrRng === 'function' ? {} : optionsOrRng;

  const score = options.score ?? 0;
  const mode = options.mode ?? 'classic';
  const levelId = options.levelId ?? 1;
  const profile = getDifficultyProfile(score, mode, levelId);
  const pool = getTierPool(profile);

  // Opening / Empty-board All-Clear assist for early players
  if (isBoardEmpty(board) && profile.assistStrength === 'high') {
    const setIds =
      OPENING_ALL_CLEAR_SETS[Math.floor(rng() * OPENING_ALL_CLEAR_SETS.length)];
    const defs = setIds
      .map((id) => getPieceDefinitionById(id))
      .filter((d): d is PieceDefinition => Boolean(d));
    if (defs.length === 3) {
      return toTrayPieces(shuffleArray(defs, rng), rng);
    }
  }

  // High / Medium clear-table assist on non-empty boards
  if (
    profile.assistStrength === 'high' ||
    profile.assistStrength === 'medium'
  ) {
    const candidateTarget = profile.assistStrength === 'high' ? 36 : 24;
    const instantClearDefs = findInstantClearDefinitions(board, pool);
    const candidates: Array<{
      defs: PieceDefinition[];
      rankScore: number;
    }> = [];

    for (let attempt = 0; attempt < candidateTarget * 2 && candidates.length < candidateTarget; attempt++) {
      const useInstant =
        instantClearDefs.length > 0 &&
        (profile.assistStrength === 'high' ? attempt % 2 === 0 : attempt % 3 === 0);

      const d1 = useInstant
        ? instantClearDefs[Math.floor(rng() * instantClearDefs.length)]
        : pickWeightedDefinition(pool, rng);
      const d2 = pickWeightedDefinition(pool, rng);
      const d3 = pickWeightedDefinition(pool, rng);

      if (d1.id === d2.id && d2.id === d3.id) continue;

      const evalResult = evaluateTrayClearPotential(board, [
        d1.matrix,
        d2.matrix,
        d3.matrix,
      ]);
      if (!evalResult.solvable) continue;

      const rankScore =
        (evalResult.finalAllClear ? 200000 : 0) +
        (evalResult.canAllClear ? 100000 : 0) +
        evalResult.maxLinesCleared * 1000 -
        evalResult.minRemainingCells * 10 +
        rng();

      candidates.push({
        defs: shuffleArray([d1, d2, d3], rng),
        rankScore,
      });
    }

    if (candidates.length > 0) {
      candidates.sort((a, b) => b.rankScore - a.rankScore);
      const useTop =
        profile.assistStrength === 'high' || rng() < 0.7;
      const chosen = useTop
        ? candidates[0]
        : candidates[Math.floor(rng() * Math.min(candidates.length, 6))];
      return toTrayPieces(chosen.defs, rng);
    }
  }

  // Low assist (Challenging) or None (Master)
  if (profile.assistStrength === 'low') {
    let fallbackDefs: PieceDefinition[] | null = null;
    for (let attempt = 0; attempt < 24; attempt++) {
      const d1 = pickWeightedDefinition(pool, rng);
      const d2 = pickWeightedDefinition(pool, rng);
      const d3 = pickWeightedDefinition(pool, rng);
      if (d1.id === d2.id && d2.id === d3.id) continue;

      const evalResult = evaluateTrayClearPotential(board, [
        d1.matrix,
        d2.matrix,
        d3.matrix,
      ]);
      if (!evalResult.solvable) continue;

      if (evalResult.maxLinesCleared > 0) {
        return toTrayPieces([d1, d2, d3], rng);
      }
      if (!fallbackDefs) {
        fallbackDefs = [d1, d2, d3];
      }
    }
    if (fallbackDefs) {
      return toTrayPieces(fallbackDefs, rng);
    }
  } else {
    for (let attempt = 0; attempt < 40; attempt++) {
      const d1 = pickWeightedDefinition(pool, rng);
      const d2 = pickWeightedDefinition(pool, rng);
      const d3 = pickWeightedDefinition(pool, rng);

      if (d1.id === d2.id && d2.id === d3.id) continue;

      if (isTraySolvable(board, [d1.matrix, d2.matrix, d3.matrix])) {
        return toTrayPieces([d1, d2, d3], rng);
      }
    }
  }

  // Tight board fallback: guarantee at least one fitting piece when any exists
  const tierFitting = pool.filter((d) => canPieceFitAnywhere(board, d.matrix));
  const fitting =
    tierFitting.length > 0
      ? tierFitting
      : PIECE_DEFINITIONS.filter((d) => canPieceFitAnywhere(board, d.matrix));

  if (fitting.length > 0) {
    const first = fitting[Math.floor(rng() * fitting.length)];
    const second = pickWeightedDefinition(pool, rng);
    const third = pickWeightedDefinition(pool, rng);
    return toTrayPieces(shuffleArray([first, second, third], rng), rng);
  }

  return toTrayPieces(
    [
      pickWeightedDefinition(pool, rng),
      pickWeightedDefinition(pool, rng),
      pickWeightedDefinition(pool, rng),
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
  const tray = generateSmartTray(board, { score: 0, mode: 'classic' }, rng);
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
  const tray = generateSmartTray(
    board,
    { score: 0, mode: 'adventure', levelId: level.id },
    rng,
  );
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
    nextTray = generateSmartTray(
      result.newBoard,
      {
        score: nextScore,
        mode: state.mode,
        levelId: state.levelId,
      },
      rng,
    );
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
