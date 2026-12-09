import type { BlockColor, PieceDefinition, PieceMatrix } from './types';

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

function def(id: string, name: string, matrix: PieceMatrix, weight: number): PieceDefinition {
  return {
    id,
    name,
    matrix,
    weight,
    cellCount: countMatrixCells(matrix),
  };
}

export const PIECE_DEFINITIONS: readonly PieceDefinition[] = [
  def('dot-1x1', 'Single', [[1]], 5),
  def('domino-h', 'Domino H', [[1, 1]], 8),
  def('domino-v', 'Domino V', [[1], [1]], 8),
  def('bar-3h', 'Bar 3H', [[1, 1, 1]], 10),
  def('bar-3v', 'Bar 3V', [[1], [1], [1]], 10),
  def('bar-4h', 'Bar 4H', [[1, 1, 1, 1]], 7),
  def('bar-4v', 'Bar 4V', [[1], [1], [1], [1]], 7),
  def('bar-5h', 'Bar 5H', [[1, 1, 1, 1, 1]], 3),
  def('bar-5v', 'Bar 5V', [[1], [1], [1], [1], [1]], 3),
  def('square-2x2', 'Square 2x2', [[1, 1], [1, 1]], 11),
  def('square-3x3', 'Square 3x3', [[1, 1, 1], [1, 1, 1], [1, 1, 1]], 3),
  def('rect-2x3', 'Block 2x3', [[1, 1, 1], [1, 1, 1]], 4),
  def('rect-3x2', 'Block 3x2', [[1, 1], [1, 1], [1, 1]], 4),
  def('corner-2-tl', 'Corner 2 TL', [[1, 1], [1, 0]], 8),
  def('corner-2-tr', 'Corner 2 TR', [[1, 1], [0, 1]], 8),
  def('corner-2-bl', 'Corner 2 BL', [[1, 0], [1, 1]], 8),
  def('corner-2-br', 'Corner 2 BR', [[0, 1], [1, 1]], 8),
  def('corner-3-tl', 'Corner 3 TL', [[1, 1, 1], [1, 0, 0], [1, 0, 0]], 4),
  def('corner-3-tr', 'Corner 3 TR', [[1, 1, 1], [0, 0, 1], [0, 0, 1]], 4),
  def('corner-3-bl', 'Corner 3 BL', [[1, 0, 0], [1, 0, 0], [1, 1, 1]], 4),
  def('corner-3-br', 'Corner 3 BR', [[0, 0, 1], [0, 0, 1], [1, 1, 1]], 4),
  def('l-tall', 'L Shape', [[1, 0], [1, 0], [1, 1]], 6),
  def('j-tall', 'J Shape', [[0, 1], [0, 1], [1, 1]], 6),
  def('t-up', 'T Up', [[0, 1, 0], [1, 1, 1]], 7),
  def('t-down', 'T Down', [[1, 1, 1], [0, 1, 0]], 7),
  def('s-shape', 'S Shape', [[0, 1, 1], [1, 1, 0]], 5),
  def('z-shape', 'Z Shape', [[1, 1, 0], [0, 1, 1]], 5),
] as const;
