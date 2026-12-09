import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { soundEngine } from './audio/soundEngine';
import {
  DragOverlay,
  TOUCH_DRAG_OFFSET_Y,
  type ActiveDragState,
} from './components/DragOverlay';
import type { FloatingCallout } from './components/FloatingCallouts';
import type { FxCanvasHandle } from './components/FxCanvas';
import { GameBoard } from './components/GameBoard';
import {
  GameOverModal,
  HelpModal,
  LevelClearModal,
  RestartConfirmModal,
  StagePickerModal,
} from './components/GameModals';
import { HeaderBar } from './components/HeaderBar';
import { PieceTray } from './components/PieceTray';
import { ScoreHud } from './components/ScoreHud';
import {
  BOARD_SIZE,
  canPlacePiece,
  createAdventureGame,
  createClassicGame,
  getNextAdventureLevelId,
  getPlacementPreview,
  playMove,
} from './engine/gameEngine';
import { getPieceDimensions } from './engine/pieces';
import {
  loadPrefs,
  loadSavedGame,
  saveGame,
  savePrefs,
  type UserPrefs,
} from './engine/storage';
import type {
  ClearResult,
  GameMode,
  GameState,
  GridCoord,
  PlacementPreview,
  TrayPiece,
} from './engine/types';

function findFirstValidAnchor(
  board: GameState['board'],
  piece: TrayPiece,
): GridCoord {
  const { rows, cols } = getPieceDimensions(piece.matrix);
  for (let r = 0; r <= BOARD_SIZE - rows; r++) {
    for (let c = 0; c <= BOARD_SIZE - cols; c++) {
      if (canPlacePiece(board, piece.matrix, r, c)) {
        return { r, c };
      }
    }
  }
  return { r: 0, c: 0 };
}

function computeSnappedPlacement(
  boardEl: HTMLDivElement | null,
  piece: TrayPiece,
  clientX: number,
  clientY: number,
  pointerType: string,
): { row: number; col: number; onBoard: boolean } {
  if (!boardEl) {
    return { row: -1, col: -1, onBoard: false };
  }
  const rect = boardEl.getBoundingClientRect();
  const gap = rect.width < 360 ? 4 : 6;
  const cellSize = (rect.width - gap * (BOARD_SIZE - 1)) / BOARD_SIZE;
  const pitch = cellSize + gap;
  const { rows, cols } = getPieceDimensions(piece.matrix);

  const offsetY = pointerType === 'touch' ? TOUCH_DRAG_OFFSET_Y : 0;
  const pieceCenterX = clientX;
  const pieceCenterY = clientY - offsetY;

  const pieceWidth = cols * cellSize + Math.max(0, cols - 1) * gap;
  const pieceHeight = rows * cellSize + Math.max(0, rows - 1) * gap;

  const pieceTopLeftX = pieceCenterX - pieceWidth / 2;
  const pieceTopLeftY = pieceCenterY - pieceHeight / 2;

  const col = Math.round((pieceTopLeftX - rect.left) / pitch);
  const row = Math.round((pieceTopLeftY - rect.top) / pitch);

  const margin = pitch * 0.7;
  const onBoard =
    pieceCenterX >= rect.left - margin &&
    pieceCenterX <= rect.right + margin &&
    pieceCenterY >= rect.top - margin &&
    pieceCenterY <= rect.bottom + margin;

  return { row, col, onBoard };
}

export function App() {
  const [game, setGame] = useState<GameState>(() => {
    return loadSavedGame() ?? createClassicGame();
  });
  const [prefs, setPrefs] = useState<UserPrefs>(() => {
    const initial = loadPrefs();
    soundEngine.setMuted(initial.muted);
    return initial;
  });

  const [displayScore, setDisplayScore] = useState<number>(() => game.score);
  const [previousBest, setPreviousBest] = useState<number>(() => game.bestScore);

  const [drag, setDrag] = useState<ActiveDragState | null>(null);
  const [dragAnchor, setDragAnchor] = useState<GridCoord | null>(null);

  const [selectedUid, setSelectedUid] = useState<string | null>(null);
  const [hoverAnchor, setHoverAnchor] = useState<GridCoord | null>(null);
  const [keyboardCursor, setKeyboardCursor] = useState<GridCoord | null>(null);

  const [newlyPlacedKeys, setNewlyPlacedKeys] = useState<Set<string>>(
    () => new Set(),
  );
  const [callouts, setCallouts] = useState<FloatingCallout[]>([]);
  const [shakeActive, setShakeActive] = useState(false);

  const [helpOpen, setHelpOpen] = useState(false);
  const [stagePickerOpen, setStagePickerOpen] = useState(false);
  const [restartPromptOpen, setRestartPromptOpen] = useState(false);
  const [inspectingBoard, setInspectingBoard] = useState(false);

  const boardRef = useRef<HTMLDivElement | null>(null);
  const fxRef = useRef<FxCanvasHandle | null>(null);
  const dragOriginRef = useRef<{ x: number; y: number } | null>(null);
  const dragMovedRef = useRef(false);

  // Sync theme attribute and persist preferences
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', prefs.theme);
    soundEngine.setMuted(prefs.muted);
    savePrefs(prefs);
  }, [prefs]);

  // Persist game state
  useEffect(() => {
    saveGame(game);
  }, [game]);

  // Smoothly animate displayed score
  useEffect(() => {
    if (displayScore === game.score) return;
    let rafId = 0;
    const step = () => {
      setDisplayScore((prev) => {
        const diff = game.score - prev;
        if (Math.abs(diff) <= 1) return game.score;
        return prev + Math.ceil(diff * 0.25);
      });
      rafId = requestAnimationFrame(step);
    };
    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [game.score, displayScore]);

  const spawnCallout = useCallback(
    (result: ClearResult) => {
      if (result.linesCleared === 0 && !result.isAllClear) return;

      const avgR =
        result.clearedCells.reduce((sum, cell) => sum + cell.r, 0) /
        Math.max(1, result.clearedCells.length);
      const avgC =
        result.clearedCells.reduce((sum, cell) => sum + cell.c, 0) /
        Math.max(1, result.clearedCells.length);

      const xPercent = Math.min(82, Math.max(18, ((avgC + 0.5) / BOARD_SIZE) * 100));
      const yPercent = Math.min(82, Math.max(18, ((avgR + 0.5) / BOARD_SIZE) * 100));

      let label = `+${result.pointsAwarded}`;
      let sublabel: string | undefined;
      let tone: FloatingCallout['tone'] = 'score';

      if (result.isAllClear) {
        label = 'ALL CLEAR!';
        sublabel = `+${result.pointsAwarded}`;
        tone = 'allclear';
      } else if (result.combo >= 2) {
        label = `COMBO x${result.combo}`;
        sublabel = `+${result.pointsAwarded}`;
        tone = 'combo';
      } else if (result.linesCleared >= 3) {
        label = 'AMAZING!';
        sublabel = `+${result.pointsAwarded}`;
      } else if (result.linesCleared === 2) {
        label = 'GREAT!';
        sublabel = `+${result.pointsAwarded}`;
      }

      const id = `callout-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setCallouts((prev) => [
        ...prev.slice(-3),
        { id, label, sublabel, xPercent, yPercent, tone },
      ]);

      window.setTimeout(() => {
        setCallouts((prev) => prev.filter((item) => item.id !== id));
      }, 920);
    },
    [],
  );

  const commitPlacement = useCallback(
    (piece: TrayPiece, row: number, col: number): boolean => {
      const move = playMove(game, piece.uid, row, col);
      if (!move) {
        soundEngine.playInvalid();
        return false;
      }

      const { nextState, result } = move;
      setGame(nextState);
      setSelectedUid(null);
      setHoverAnchor(null);
      setKeyboardCursor(null);
      setInspectingBoard(false);

      // Highlight newly placed cells
      if (result.linesCleared === 0) {
        const keys = new Set(result.placedCells.map((p) => `${p.r}-${p.c}`));
        setNewlyPlacedKeys(keys);
        window.setTimeout(() => setNewlyPlacedKeys(new Set()), 230);
        soundEngine.playPlace();
      } else {
        soundEngine.playClear(
          result.linesCleared,
          result.combo,
          result.isAllClear,
        );
        fxRef.current?.triggerClearFx(
          result.clearedCells,
          result.clearedRows,
          result.clearedCols,
          result.isAllClear,
        );
        spawnCallout(result);

        if (result.linesCleared >= 2 || result.combo >= 3 || result.isAllClear) {
          setShakeActive(true);
          window.setTimeout(() => setShakeActive(false), 260);
        }
      }

      if (nextState.status === 'levelclear') {
        window.setTimeout(() => soundEngine.playLevelClear(), 140);
      } else if (nextState.status === 'gameover') {
        window.setTimeout(() => soundEngine.playGameOver(), 180);
      }

      return true;
    },
    [game, spawnCallout],
  );

  const startFreshClassic = useCallback(() => {
    setPreviousBest(game.bestScore);
    setGame(createClassicGame(game.bestScore, game.completedLevels));
    setDisplayScore(0);
    setSelectedUid(null);
    setHoverAnchor(null);
    setKeyboardCursor(null);
    setInspectingBoard(false);
    setRestartPromptOpen(false);
  }, [game.bestScore, game.completedLevels]);

  const startAdventureLevel = useCallback(
    (levelId: number) => {
      setGame(
        createAdventureGame(levelId, game.bestScore, game.completedLevels),
      );
      setDisplayScore(0);
      setSelectedUid(null);
      setHoverAnchor(null);
      setKeyboardCursor(null);
      setInspectingBoard(false);
      setStagePickerOpen(false);
      setRestartPromptOpen(false);
    },
    [game.bestScore, game.completedLevels],
  );

  const handleModeChange = useCallback(
    (nextMode: GameMode) => {
      if (nextMode === game.mode) return;
      if (nextMode === 'classic') {
        startFreshClassic();
      } else {
        startAdventureLevel(game.levelId || 1);
      }
    },
    [game.mode, game.levelId, startFreshClassic, startAdventureLevel],
  );

  const handleRequestRestart = useCallback(() => {
    if (game.score > 0 && game.status === 'playing') {
      setRestartPromptOpen(true);
    } else if (game.mode === 'classic') {
      startFreshClassic();
    } else {
      startAdventureLevel(game.levelId);
    }
  }, [game.score, game.status, game.mode, game.levelId, startFreshClassic, startAdventureLevel]);

  const handleConfirmRestart = useCallback(() => {
    if (game.mode === 'classic') {
      startFreshClassic();
    } else {
      startAdventureLevel(game.levelId);
    }
  }, [game.mode, game.levelId, startFreshClassic, startAdventureLevel]);

  const handleStartDrag = useCallback(
    (piece: TrayPiece, event: ReactPointerEvent<HTMLButtonElement>) => {
      if (game.status !== 'playing') return;
      event.preventDefault();

      const rect = boardRef.current?.getBoundingClientRect();
      const boardWidth = rect?.width ?? 360;
      const cellGap = boardWidth < 360 ? 4 : 6;
      const cellSize = (boardWidth - cellGap * (BOARD_SIZE - 1)) / BOARD_SIZE;

      dragOriginRef.current = { x: event.clientX, y: event.clientY };
      dragMovedRef.current = false;

      soundEngine.playPickup();

      setDrag({
        piece,
        pointerId: event.pointerId,
        pointerType: event.pointerType,
        clientX: event.clientX,
        clientY: event.clientY,
        cellSize,
        cellGap,
      });

      const snapped = computeSnappedPlacement(
        boardRef.current,
        piece,
        event.clientX,
        event.clientY,
        event.pointerType,
      );
      setDragAnchor(snapped.onBoard ? { r: snapped.row, c: snapped.col } : null);
    },
    [game.status],
  );

  const handleSelectPiece = useCallback(
    (piece: TrayPiece) => {
      if (game.status !== 'playing' || piece.placed) return;
      setSelectedUid((prev) => {
        if (prev === piece.uid) {
          setKeyboardCursor(null);
          setHoverAnchor(null);
          return null;
        }
        soundEngine.playPickup();
        const firstAnchor = findFirstValidAnchor(game.board, piece);
        setKeyboardCursor(firstAnchor);
        setHoverAnchor(firstAnchor);
        return piece.uid;
      });
    },
    [game.status, game.board],
  );

  // Global pointer listeners while dragging
  useEffect(() => {
    if (!drag) return;

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerId !== drag.pointerId) return;
      if (dragOriginRef.current) {
        const dx = e.clientX - dragOriginRef.current.x;
        const dy = e.clientY - dragOriginRef.current.y;
        if (Math.hypot(dx, dy) >= 6) {
          dragMovedRef.current = true;
        }
      }

      setDrag((prev) =>
        prev
          ? {
              ...prev,
              clientX: e.clientX,
              clientY: e.clientY,
            }
          : null,
      );

      const snapped = computeSnappedPlacement(
        boardRef.current,
        drag.piece,
        e.clientX,
        e.clientY,
        drag.pointerType,
      );
      setDragAnchor(snapped.onBoard ? { r: snapped.row, c: snapped.col } : null);
    };

    const onPointerUp = (e: PointerEvent) => {
      if (e.pointerId !== drag.pointerId) return;

      const snapped = computeSnappedPlacement(
        boardRef.current,
        drag.piece,
        e.clientX,
        e.clientY,
        drag.pointerType,
      );

      if (!dragMovedRef.current && !snapped.onBoard) {
        // Treat stationary click/tap in tray as select/deselect
        handleSelectPiece(drag.piece);
      } else if (snapped.onBoard) {
        commitPlacement(drag.piece, snapped.row, snapped.col);
      }

      setDrag(null);
      setDragAnchor(null);
      dragOriginRef.current = null;
    };

    const onPointerCancel = (e: PointerEvent) => {
      if (e.pointerId !== drag.pointerId) return;
      setDrag(null);
      setDragAnchor(null);
      dragOriginRef.current = null;
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerCancel);

    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerCancel);
    };
  }, [drag, commitPlacement, handleSelectPiece]);

  const activeSelectedPiece = useMemo(
    () => game.tray.find((p) => p.uid === selectedUid && !p.placed) ?? null,
    [game.tray, selectedUid],
  );

  // Keyboard controls for piece selection, board navigation, and shortcuts
  useEffect(() => {
    const anyModalOpen =
      helpOpen ||
      stagePickerOpen ||
      restartPromptOpen ||
      (game.status === 'gameover' && !inspectingBoard) ||
      game.status === 'levelclear';

    const onKeyDown = (e: KeyboardEvent) => {
      if (anyModalOpen) return;

      if (e.key === 'm' || e.key === 'M') {
        e.preventDefault();
        setPrefs((prev) => ({ ...prev, muted: !prev.muted }));
        return;
      }

      if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        handleRequestRestart();
        return;
      }

      if (game.status !== 'playing') return;

      if (e.key === '1' || e.key === '2' || e.key === '3') {
        const idx = Number(e.key) - 1;
        const piece = game.tray[idx];
        if (piece && !piece.placed) {
          e.preventDefault();
          handleSelectPiece(piece);
        }
        return;
      }

      if (e.key === 'Escape') {
        if (selectedUid) {
          e.preventDefault();
          setSelectedUid(null);
          setKeyboardCursor(null);
          setHoverAnchor(null);
        }
        return;
      }

      if (!activeSelectedPiece) return;

      const { rows, cols } = getPieceDimensions(activeSelectedPiece.matrix);
      const maxR = BOARD_SIZE - rows;
      const maxC = BOARD_SIZE - cols;
      const cur = keyboardCursor ?? hoverAnchor ?? { r: 0, c: 0 };

      let nextR = cur.r;
      let nextC = cur.c;
      let moved = false;

      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        nextR = Math.max(0, cur.r - 1);
        moved = true;
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        nextR = Math.min(maxR, cur.r + 1);
        moved = true;
      } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        nextC = Math.max(0, cur.c - 1);
        moved = true;
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        nextC = Math.min(maxC, cur.c + 1);
        moved = true;
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        commitPlacement(activeSelectedPiece, cur.r, cur.c);
        return;
      }

      if (moved) {
        e.preventDefault();
        const nextPos = { r: nextR, c: nextC };
        setKeyboardCursor(nextPos);
        setHoverAnchor(nextPos);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    helpOpen,
    stagePickerOpen,
    restartPromptOpen,
    game.status,
    game.tray,
    inspectingBoard,
    selectedUid,
    activeSelectedPiece,
    keyboardCursor,
    hoverAnchor,
    handleRequestRestart,
    handleSelectPiece,
    commitPlacement,
  ]);

  // Compute current placement preview (from active drag OR selected piece hover/cursor)
  const { preview, previewColor } = useMemo<{
    preview: PlacementPreview | null;
    previewColor: TrayPiece['color'] | null;
  }>(() => {
    if (drag && dragAnchor) {
      return {
        preview: getPlacementPreview(
          game.board,
          drag.piece.matrix,
          dragAnchor.r,
          dragAnchor.c,
        ),
        previewColor: drag.piece.color,
      };
    }

    const anchor = hoverAnchor ?? keyboardCursor;
    if (activeSelectedPiece && anchor) {
      return {
        preview: getPlacementPreview(
          game.board,
          activeSelectedPiece.matrix,
          anchor.r,
          anchor.c,
        ),
        previewColor: activeSelectedPiece.color,
      };
    }

    return { preview: null, previewColor: null };
  }, [drag, dragAnchor, activeSelectedPiece, hoverAnchor, keyboardCursor, game.board]);

  const nextLevelId = getNextAdventureLevelId(game.levelId);
  const isNewBest = game.score > 0 && game.score >= game.bestScore && game.score > previousBest;

  return (
    <div className="min-h-dvh w-full flex flex-col items-center justify-between px-3 py-3 sm:py-5 gap-3">
      <HeaderBar
        mode={game.mode}
        theme={prefs.theme}
        muted={prefs.muted}
        onModeChange={handleModeChange}
        onToggleTheme={() =>
          setPrefs((prev) => ({
            ...prev,
            theme: prev.theme === 'dark' ? 'light' : 'dark',
          }))
        }
        onToggleMute={() =>
          setPrefs((prev) => ({ ...prev, muted: !prev.muted }))
        }
        onOpenHelp={() => setHelpOpen(true)}
        onRequestRestart={handleRequestRestart}
      />

      <main className="w-full flex-1 flex flex-col items-center justify-center gap-3 sm:gap-4">
        <ScoreHud
          mode={game.mode}
          displayScore={displayScore}
          bestScore={game.bestScore}
          combo={game.combo}
          movesSinceClear={game.movesSinceClear}
          levelId={game.levelId}
          gemsRemaining={game.gemsRemaining}
          gemsTarget={game.gemsTarget}
          onOpenStagePicker={() => setStagePickerOpen(true)}
        />

        <GameBoard
          board={game.board}
          boardRef={boardRef}
          fxRef={fxRef}
          callouts={callouts}
          preview={preview}
          previewColor={previewColor}
          newlyPlacedKeys={newlyPlacedKeys}
          shakeActive={shakeActive}
          hasSelectedPiece={Boolean(activeSelectedPiece)}
          keyboardCursor={activeSelectedPiece ? keyboardCursor : null}
          onCellHover={(r, c) => setHoverAnchor({ r, c })}
          onBoardLeave={() => {
            if (!keyboardCursor) setHoverAnchor(null);
          }}
          onCellClick={(r, c) => {
            if (activeSelectedPiece) {
              commitPlacement(activeSelectedPiece, r, c);
            }
          }}
        />

        {game.status === 'gameover' && inspectingBoard ? (
          <div
            className="w-full max-w-[460px] flex items-center justify-between gap-3 px-4 py-3 rounded-2xl"
            style={{
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-strong)',
            }}
          >
            <div>
              <div className="font-display font-bold text-sm">
                Final Score: {game.score.toLocaleString()}
              </div>
              <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                Inspecting final board
              </div>
            </div>
            <button
              type="button"
              onClick={handleConfirmRestart}
              className="min-h-[44px] px-4 rounded-xl font-display font-bold text-sm"
              style={{
                backgroundColor: 'var(--accent)',
                color: 'var(--accent-text)',
              }}
            >
              Play Again
            </button>
          </div>
        ) : (
          <PieceTray
            board={game.board}
            tray={game.tray}
            activeDragUid={drag?.piece.uid ?? null}
            selectedUid={selectedUid}
            disabled={game.status !== 'playing'}
            onStartDrag={handleStartDrag}
            onSelectPiece={handleSelectPiece}
          />
        )}
      </main>

      <footer
        className="text-[11px] text-center"
        style={{ color: 'var(--text-muted)' }}
      >
        Drag blocks onto the grid, or press 1 to 3 + Arrows + Enter
      </footer>

      <DragOverlay drag={drag} />

      <GameOverModal
        open={game.status === 'gameover' && !inspectingBoard}
        mode={game.mode}
        score={game.score}
        bestScore={game.bestScore}
        isNewBest={isNewBest}
        linesClearedTotal={game.linesClearedTotal}
        maxCombo={game.maxCombo}
        onPlayAgain={handleConfirmRestart}
        onInspectBoard={() => setInspectingBoard(true)}
      />

      <LevelClearModal
        open={game.status === 'levelclear'}
        levelId={game.levelId}
        hasNextLevel={nextLevelId !== null}
        score={game.score}
        linesClearedTotal={game.linesClearedTotal}
        onNextStage={() => {
          if (nextLevelId !== null) startAdventureLevel(nextLevelId);
        }}
        onReplayStage={() => startAdventureLevel(game.levelId)}
        onSwitchClassic={startFreshClassic}
      />

      <StagePickerModal
        open={stagePickerOpen}
        currentLevelId={game.levelId}
        completedLevels={game.completedLevels}
        onSelectLevel={startAdventureLevel}
        onClose={() => setStagePickerOpen(false)}
      />

      <HelpModal open={helpOpen} onClose={() => setHelpOpen(false)} />

      <RestartConfirmModal
        open={restartPromptOpen}
        onConfirm={handleConfirmRestart}
        onCancel={() => setRestartPromptOpen(false)}
      />
    </div>
  );
}

export default App;
