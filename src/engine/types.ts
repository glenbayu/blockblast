export type BlockColor =
  | 'coral'
  | 'amber'
  | 'emerald'
  | 'cyan'
  | 'royal'
  | 'violet'
  | 'tangerine';

export interface CellData {
  color: BlockColor;
  gem?: boolean;
  id: string;
}

export type Board = (CellData | null)[][];

export type PieceMatrix = number[][];

export type PieceTier = 'easy' | 'medium' | 'hard';

export type DifficultyTier = 'starter' | 'rising' | 'challenging' | 'master';

export interface DifficultyProfile {
  tier: DifficultyTier;
  label: string;
  nextThreshold: number | null;
  allowedTiers: PieceTier[];
  assistStrength: 'high' | 'medium' | 'low' | 'none';
}

export interface PieceDefinition {
  id: string;
  name: string;
  matrix: PieceMatrix;
  weight: number;
  cellCount: number;
  tier: PieceTier;
}

export interface TrayPiece {
  uid: string;
  defId: string;
  name: string;
  matrix: PieceMatrix;
  color: BlockColor;
  placed: boolean;
}

export interface GridCoord {
  r: number;
  c: number;
}

export interface PlacementPreview {
  valid: boolean;
  cells: GridCoord[];
  clearingRows: number[];
  clearingCols: number[];
}

export interface ClearedCellInfo {
  r: number;
  c: number;
  color: BlockColor;
}

export interface ClearResult {
  newBoard: Board;
  placedCells: GridCoord[];
  clearedRows: number[];
  clearedCols: number[];
  clearedCells: ClearedCellInfo[];
  gemsCleared: number;
  linesCleared: number;
  pointsAwarded: number;
  combo: number;
  movesSinceClear: number;
  isAllClear: boolean;
}

export type GameMode = 'classic' | 'adventure';

export type GameStatus = 'playing' | 'gameover' | 'levelclear';

export interface AdventurePresetCell {
  r: number;
  c: number;
  color: BlockColor;
  gem?: boolean;
}

export interface AdventureLevel {
  id: number;
  name: string;
  subtitle: string;
  presetCells: AdventurePresetCell[];
}

export interface GameState {
  mode: GameMode;
  levelId: number;
  board: Board;
  tray: TrayPiece[];
  score: number;
  bestScore: number;
  combo: number;
  movesSinceClear: number;
  linesClearedTotal: number;
  maxCombo: number;
  gemsRemaining: number;
  gemsTarget: number;
  status: GameStatus;
  completedLevels: number[];
}
