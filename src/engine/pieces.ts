import type { BlockColor, PieceDefinition, PieceMatrix, PieceTier } from './types';

export const BLOCK_COLORS: readonly BlockColor[] = [
  'coral',
  'amber',
  'emerald',
  'cyan',
  'royal',
  'violet',
  'tangerine',
] as const;

export const COLOR_HEX: Record<BlockColor, { main: string; light: string; dark: string }> = {
  coral: { main: '#f43f5e', light: '#fda4af', dark: '#be123c' },
  amber: { main: '#f59e0b', light: '#fde68a', dark: '#b45309' },
  emerald: { main: '#10b981', light: '#6ee7b7', dark: '#047857' },
  cyan: { main: '#06b6d4', light: '#67e8f9', dark: '#0e7490' },
  royal: { main: '#3b82f6', light: '#93c5fd', dark: '#1d4ed8' },
  violet: { main: '#8b5cf6', light: '#c4b5fd', dark: '#6d28d9' },
  tangerine: { main: '#f97316', light: '#fdba74', dark: '#c2410c' },
};

export function countMatrixCells(matrix: PieceMatrix): number {
  let count = 0;
  for (let r = 0; r < matrix.length; r++) {
    for (let c = 0; c < matrix[r].length; c++) {
      if (matrix[r][c] === 1) count++;
    }
  }
  return count;
}

export function getPieceDimensions(matrix: PieceMatrix): { rows: number; cols: number } {
  return {
    rows: matrix.length,
    cols: matrix[0]?.length ?? 0,
  };
}

function def(
  id: string,
  name: string,
  matrix: PieceMatrix,
  weight: number,
  tier: PieceTier,
): PieceDefinition {
  return {
    id,
    name,
    matrix,
    weight,
    cellCount: countMatrixCells(matrix),
    tier,
  };
}

export const PIECE_DEFINITIONS: readonly PieceDefinition[] = [
  def('dot-1x1', 'Single', [[1]], 5, 'easy'),
  def('domino-h', 'Domino H', [[1, 1]], 8, 'easy'),
  def('domino-v', 'Domino V', [[1], [1]], 8, 'easy'),
  def('bar-3h', 'Bar 3H', [[1, 1, 1]], 10, 'easy'),
  def('bar-3v', 'Bar 3V', [[1], [1], [1]], 10, 'easy'),
  def('bar-4h', 'Bar 4H', [[1, 1, 1, 1]], 7, 'easy'),
  def('bar-4v', 'Bar 4V', [[1], [1], [1], [1]], 7, 'easy'),
  def('bar-5h', 'Bar 5H', [[1, 1, 1, 1, 1]], 3, 'hard'),
  def('bar-5v', 'Bar 5V', [[1], [1], [1], [1], [1]], 3, 'hard'),
  def('square-2x2', 'Square 2x2', [[1, 1], [1, 1]], 11, 'easy'),
  def('square-3x3', 'Square 3x3', [[1, 1, 1], [1, 1, 1], [1, 1, 1]], 3, 'hard'),
  def('rect-2x3', 'Block 2x3', [[1, 1, 1], [1, 1, 1]], 4, 'medium'),
  def('rect-3x2', 'Block 3x2', [[1, 1], [1, 1], [1, 1]], 4, 'medium'),
  def('corner-2-tl', 'Corner 2 TL', [[1, 1], [1, 0]], 8, 'easy'),
  def('corner-2-tr', 'Corner 2 TR', [[1, 1], [0, 1]], 8, 'easy'),
  def('corner-2-bl', 'Corner 2 BL', [[1, 0], [1, 1]], 8, 'easy'),
  def('corner-2-br', 'Corner 2 BR', [[0, 1], [1, 1]], 8, 'easy'),
  def('corner-3-tl', 'Corner 3 TL', [[1, 1, 1], [1, 0, 0], [1, 0, 0]], 4, 'hard'),
  def('corner-3-tr', 'Corner 3 TR', [[1, 1, 1], [0, 0, 1], [0, 0, 1]], 4, 'hard'),
  def('corner-3-bl', 'Corner 3 BL', [[1, 0, 0], [1, 0, 0], [1, 1, 1]], 4, 'hard'),
  def('corner-3-br', 'Corner 3 BR', [[0, 0, 1], [0, 0, 1], [1, 1, 1]], 4, 'hard'),
  def('l-tall', 'L Shape', [[1, 0], [1, 0], [1, 1]], 6, 'medium'),
  def('j-tall', 'J Shape', [[0, 1], [0, 1], [1, 1]], 6, 'medium'),
  def('t-up', 'T Up', [[0, 1, 0], [1, 1, 1]], 7, 'medium'),
  def('t-down', 'T Down', [[1, 1, 1], [0, 1, 0]], 7, 'medium'),
  def('s-shape', 'S Shape', [[0, 1, 1], [1, 1, 0]], 5, 'hard'),
  def('z-shape', 'Z Shape', [[1, 1, 0], [0, 1, 1]], 5, 'hard'),
] as const;

export const OPENING_ALL_CLEAR_SETS: readonly (readonly [string, string, string])[] = [
  ['bar-3h', 'bar-3h', 'domino-h'],
  ['bar-4h', 'domino-h', 'domino-h'],
  ['bar-4h', 'bar-3h', 'dot-1x1'],
  ['bar-3v', 'bar-3v', 'domino-v'],
  ['bar-4v', 'domino-v', 'domino-v'],
  ['bar-4v', 'bar-3v', 'dot-1x1'],
] as const;

export function getPieceDefinitionById(id: string): PieceDefinition | undefined {
  return PIECE_DEFINITIONS.find((d) => d.id === id);
}
