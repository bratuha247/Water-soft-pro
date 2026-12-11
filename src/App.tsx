import React from 'react';
import { adManager } from './ads/AdManager';
import { RewardPlacement } from './ads/RewardManager';
import { soundEngine, triggerHaptic } from './audio/soundEngine';
import { AchievementsModal } from './components/AchievementsModal';
import { DailyModal } from './components/DailyModal';
import { GameBoard } from './components/GameBoard';
import { LoadingScreen } from './components/LoadingScreen';
import { MissionsModal } from './components/MissionsModal';
import { SettingsModal } from './components/SettingsModal';
import { ShopModal } from './components/ShopModal';
import { StatsModal } from './components/StatsModal';
import { ThemeBackdrop } from './components/ThemeBackdrop';
import { ThemesModal } from './components/ThemesModal';
import { TitleMenu } from './components/TitleMenu';
import { getThemeById } from './data/themes';
import {
  PreloadProgress,
  preloadCriticalAssets,
  preloadSecondaryAssets,
} from './utils/assetPreloader';
import { getDailyChallengeMission, getMission } from './game/missions';
import {
  addExtraBottle,
  applyFreezeBreaker,
  cloneBottles,
  computeStars,
  countCompletedBottles,
  executePour,
  hasValidMoves,
  isBottleComplete,
  isBottleFrozen,
  isBottleLocked,
  isLevelWon,
  reshufflePuzzle,
} from './game/rules';
import { findHintMove } from './game/solver';
import {
  getTodayKey,
  loadSaveData,
  persistSaveData,
  resetSaveData,
} from './storage/saveSystem';
import {
  AchievementDef,
  AppScreen,
  BoosterType,
  Bottle,
  BottleSkinId,
  GameTheme,
  LiquidEffectId,
  MissionConfig,
  ModalView,
  PourAnimationState,
  SaveData,
  ShopItem,
  ThemeId,
} from './types/game';

interface UndoSnapshot {
  bottles: Bottle[];
  moves: number;
}

const DAILY_STREAK_TABLE = [
  { coins: 75, diamonds: 1 },
  { coins: 100, diamonds: 2 },
  { coins: 150, diamonds: 3 },
  { coins: 200, diamonds: 4 },
  { coins: 250, diamonds: 5 },
  { coins: 350, diamonds: 7 },
  { coins: 600, diamonds: 15 },
];

export default function App() {
  const [save, setSave] = React.useState<SaveData>(() => loadSaveData());
  const [screen, setScreen] = React.useState<AppScreen>('title');
  const [modal, setModal] = React.useState<ModalView>(null);

  const [assetsReady, setAssetsReady] = React.useState(false);
  const [loadProgress, setLoadProgress] = React.useState<PreloadProgress>({
    loaded: 0,
    total: 1,
    percent: 0,
    statusLabel: 'Loading Game Assets...',
    failedUrls: [],
  });

  const [activeMission, setActiveMission] = React.useState<MissionConfig>(() =>
    getMission(save.stats.currentMission)
  );
  const [bottles, setBottles] = React.useState<Bottle[]>(() =>
    cloneBottles(activeMission.bottles)
  );
  const [moves, setMoves] = React.useState(0);
  const [undoStack, setUndoStack] = React.useState<UndoSnapshot[]>([]);
  const [usedUndoInRun, setUsedUndoInRun] = React.useState(false);
  const [extraBottlesAdded, setExtraBottlesAdded] = React.useState(0);

  const [selectedIdx, setSelectedIdx] = React.useState<number | null>(null);
  const [shakingIdx, setShakingIdx] = React.useState<number | null>(null);
  const [hintPair, setHintPair] = React.useState<[number, number] | null>(null);
  const [pourAnim, setPourAnim] = React.useState<PourAnimationState | null>(null);
  const [isAnimatingPour, setIsAnimatingPour] = React.useState(false);

  const [lastEarnedStars, setLastEarnedStars] = React.useState(3);
  const [lastEarnedCoins, setLastEarnedCoins] = React.useState(0);
  const [lastEarnedDiamonds, setLastEarnedDiamonds] = React.useState(0);
  const [tempPreviewTheme, setTempPreviewTheme] = React.useState<ThemeId | null>(null);
  const [adStatusMessage, setAdStatusMessage] = React.useState<string | null>(null);
  const [adConfigVersion, setAdConfigVersion] = React.useState(0);

  const bottleRefs = React.useRef<Map<string, HTMLButtonElement | null>>(new Map());
  const pourTimerRef = React.useRef<number | null>(null);

  const activeTheme = getThemeById(tempPreviewTheme ?? save.selectedTheme);

  // Preload & decode critical game assets before displaying Main Menu
  React.useEffect(() => {
    let cancelled = false;
    void preloadCriticalAssets(activeTheme, save.selectedBottleSkin, (prog) => {
      if (!cancelled) setLoadProgress(prog);
    }).then(() => {
      if (cancelled) return;
      setAssetsReady(true);
      preloadSecondaryAssets(activeTheme.id);
    });
    return () => {
      cancelled = true;
    };
    // Run once on initial boot using initial save theme & skin
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync audio engine & persistent storage
  React.useEffect(() => {
    soundEngine.updateSettings(save.settings);
    adManager.syncAudioSettings(save.settings.soundEnabled);
    persistSaveData(save);
  }, [save]);

  // Initialize Capacitor AdMob SDK / H5 ads once at startup
  React.useEffect(() => {
    void adManager.initialize({
      soundEnabled: save.settings.soundEnabled,
      personalizedAds: save.settings.personalizedAds,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync document.body.dataset.state for testability & shell hygiene
  React.useEffect(() => {
    if (screen === 'title') {
      document.body.dataset.state = 'title';
    } else if (modal === 'pause') {
      document.body.dataset.state = 'paused';
    } else if (modal === 'victory' || modal === 'out_of_moves') {
      document.body.dataset.state = 'gameover';
    } else {
      document.body.dataset.state = 'playing';
    }
  }, [screen, modal]);

  // Ad lifecycle management (Main Menu banner vs Gameplay safety)
  React.useEffect(() => {
    const isPlaying = screen === 'playing' && modal === null;
    adManager.setGameplayActive(isPlaying);
    if (screen === 'title' && modal === null) {
      void adManager.showMainMenuBanner(save.settings.personalizedAds);
    } else {
      void adManager.hideMainMenuBanner();
    }
  }, [screen, modal, save.settings.personalizedAds, adConfigVersion]);

  // Playtime counter (1s tick while playing)
  React.useEffect(() => {
    if (screen !== 'playing' || modal !== null) return;
    const id = window.setInterval(() => {
      setSave((prev) => ({
        ...prev,
        stats: {
          ...prev.stats,
          totalPlaytimeSeconds: prev.stats.totalPlaytimeSeconds + 1,
        },
      }));
    }, 1000);
    return () => clearInterval(id);
  }, [screen, modal]);

  const registerBottleRef = React.useCallback(
    (id: string, el: HTMLButtonElement | null) => {
      if (el) bottleRefs.current.set(id, el);
      else bottleRefs.current.delete(id);
    },
    []
  );

  const launchMission = React.useCallback((mission: MissionConfig) => {
    if (pourTimerRef.current !== null) {
      clearTimeout(pourTimerRef.current);
      pourTimerRef.current = null;
    }
    setActiveMission(mission);
    setBottles(cloneBottles(mission.bottles));
    setMoves(0);
    setUndoStack([]);
    setUsedUndoInRun(false);
    setExtraBottlesAdded(0);
    setSelectedIdx(null);
    setShakingIdx(null);
    setHintPair(null);
    setPourAnim(null);
    setIsAnimatingPour(false);
    setModal(null);
    setScreen('playing');
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  }, []);

  const handleStartMissionById = React.useCallback(
    (id: number) => {
      soundEngine.unlockAudio();
      soundEngine.playButton();
      const mission = getMission(id);
      setSave((prev) => ({
        ...prev,
        stats: { ...prev.stats, currentMission: id },
      }));
      launchMission(mission);
    },
    [launchMission]
  );

  const handleStartDailyChallenge = React.useCallback(() => {
    soundEngine.unlockAudio();
    soundEngine.playButton();
    const daily = getDailyChallengeMission(getTodayKey());
    launchMission(daily);
  }, [launchMission]);

  // Support ?autostart=1 query param
  React.useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      const m = getMission(save.stats.currentMission);
      launchMission(m);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleVictory = React.useCallback(
    (finalBottles: Bottle[], totalMoves: number) => {
      soundEngine.playWin();
      triggerHaptic('success', save.settings.vibrationEnabled);

      const stars = computeStars(totalMoves, activeMission.parMoves);
      const isDaily = activeMission.id > 100;
      const priorityDone =
        !activeMission.priorityColor ||
        finalBottles.some(
          (b) =>
            isBottleComplete(b) &&
            b.layers[0]?.color === activeMission.priorityColor
        );

      const coinGain = activeMission.coinReward + (priorityDone && activeMission.priorityColor ? 25 : 0);
      const diamondGain = activeMission.diamondReward;

      setLastEarnedStars(stars);
      setLastEarnedCoins(coinGain);
      setLastEarnedDiamonds(diamondGain);
      setTempPreviewTheme(null);

      setSave((prev) => {
        const prevProg = prev.missionProgress[activeMission.id];
        const isFirstMissionWin = !isDaily && !prevProg?.completed;
        const nextHighest = !isDaily
          ? Math.min(100, Math.max(prev.highestUnlockedMission, activeMission.id + 1))
          : prev.highestUnlockedMission;

        const nextProgress = isDaily
          ? prev.missionProgress
          : {
              ...prev.missionProgress,
              [activeMission.id]: {
                completed: true,
                stars: Math.max(prevProg?.stars ?? 0, stars),
                bestMoves:
                  prevProg?.bestMoves != null
                    ? Math.min(prevProg.bestMoves, totalMoves)
                    : totalMoves,
              },
            };

        const sortedCount = countCompletedBottles(finalBottles);
        const updatedDailyMissions = prev.daily.dailyMissions.map((task) => {
          if (task.type === 'win_levels') {
            return { ...task, progress: task.progress + 1 };
          }
          if (task.type === 'sort_bottles') {
            return { ...task, progress: task.progress + sortedCount };
          }
          if (task.type === 'three_star' && stars === 3) {
            return { ...task, progress: task.progress + 1 };
          }
          return task;
        });

        const nextThreeStars = Object.values(nextProgress).filter(
          (p) => p.stars === 3
        ).length;

        return {
          ...prev,
          coins: prev.coins + coinGain,
          diamonds: prev.diamonds + diamondGain,
          highestUnlockedMission: nextHighest,
          missionProgress: nextProgress,
          stats: {
            ...prev.stats,
            missionsCompleted: isFirstMissionWin
              ? prev.stats.missionsCompleted + 1
              : prev.stats.missionsCompleted,
            bottlesSorted: prev.stats.bottlesSorted + sortedCount,
            bestMovesInLevel:
              prev.stats.bestMovesInLevel === null
                ? totalMoves
                : Math.min(prev.stats.bestMovesInLevel, totalMoves),
            threeStarMissions: nextThreeStars,
            perfectMissions:
              !usedUndoInRun && isFirstMissionWin
                ? prev.stats.perfectMissions + 1
                : prev.stats.perfectMissions,
            totalCoinsCollected: prev.stats.totalCoinsCollected + coinGain,
            totalDiamondsCollected: prev.stats.totalDiamondsCollected + diamondGain,
            dailyChallengesWon: isDaily
              ? prev.stats.dailyChallengesWon + 1
              : prev.stats.dailyChallengesWon,
            currentMission: !isDaily
              ? Math.min(100, activeMission.id + 1)
              : prev.stats.currentMission,
          },
          daily: {
            ...prev.daily,
            dailyChallengeCompleted: isDaily ? true : prev.daily.dailyChallengeCompleted,
            dailyMissions: updatedDailyMissions,
            weeklyProgress: prev.daily.weeklyProgress + 1,
          },
        };
      });

      setModal('victory');
      adManager.setGameplayActive(false);
      adManager.recordLevelCompleted();
      void adManager.tryShowLevelTransitionInterstitial(
        save.settings.personalizedAds
      );
    },
    [activeMission, save.settings.personalizedAds, save.settings.vibrationEnabled, usedUndoInRun]
  );

  const handleSelectBottle = React.useCallback(
    (idx: number, _el: HTMLButtonElement | null) => {
      if (isAnimatingPour || modal !== null) return;
      soundEngine.unlockAudio();

      const completed = countCompletedBottles(bottles);
      const clicked = bottles[idx];
      if (!clicked) return;

      // Locked or frozen bottle feedback
      if (isBottleFrozen(clicked) || isBottleLocked(clicked, completed)) {
        soundEngine.playInvalid();
        triggerHaptic('error', save.settings.vibrationEnabled);
        setShakingIdx(idx);
        window.setTimeout(() => setShakingIdx(null), 380);
        return;
      }

      // Deselect if tapping already selected bottle
      if (selectedIdx === idx) {
        soundEngine.playSelect();
        setSelectedIdx(null);
        return;
      }

      // Select source bottle if none selected
      if (selectedIdx === null) {
        if (clicked.layers.length === 0 || isBottleComplete(clicked)) {
          soundEngine.playInvalid();
          setShakingIdx(idx);
          window.setTimeout(() => setShakingIdx(null), 320);
          return;
        }
        soundEngine.playSelect();
        triggerHaptic('light', save.settings.vibrationEnabled);
        setSelectedIdx(idx);
        setHintPair(null);
        return;
      }

      // Attempt pour from selectedIdx -> idx
      const result = executePour(bottles, selectedIdx, idx);
      if (!result) {
        // Invalid pour: if clicked is a valid non-empty non-complete bottle, switch selection smoothly or shake
        soundEngine.playInvalid();
        triggerHaptic('error', save.settings.vibrationEnabled);
        setShakingIdx(idx);
        window.setTimeout(() => setShakingIdx(null), 380);
        setSelectedIdx(null);
        return;
      }

      // Valid pour!
      const srcBottle = bottles[selectedIdx];
      const dstBottle = bottles[idx];
      const srcEl = bottleRefs.current.get(srcBottle.id);
      const dstEl = bottleRefs.current.get(dstBottle.id);

      const snapshot: UndoSnapshot = {
        bottles: cloneBottles(bottles),
        moves,
      };

      const pourDuration =
        save.settings.animationSpeed === 'reduced'
          ? 0
          : save.settings.animationSpeed === 'fast'
          ? 140
          : 250;

      soundEngine.playPour(result.pouredCount);
      triggerHaptic('medium', save.settings.vibrationEnabled);

      if (srcEl && dstEl && pourDuration > 0) {
        const sRect = srcEl.getBoundingClientRect();
        const dRect = dstEl.getBoundingClientRect();
        setIsAnimatingPour(true);
        setPourAnim({
          fromId: srcBottle.id,
          toId: dstBottle.id,
          color: result.pouredColor,
          count: result.pouredCount,
          fromRect: {
            left: sRect.left,
            top: sRect.top,
            width: sRect.width,
            height: sRect.height,
          },
          toRect: {
            left: dRect.left,
            top: dRect.top,
            width: dRect.width,
            height: dRect.height,
          },
        });
      }

      const commitPour = () => {
        setPourAnim(null);
        setIsAnimatingPour(false);
        setUndoStack((prev) => [...prev, snapshot]);
        const nextMoves = moves + 1;
        setBottles(result.bottles);
        setMoves(nextMoves);
        setSelectedIdx(null);
        setHintPair(null);

        if (result.newlyCompletedBottle) {
          soundEngine.playBottleComplete();
        }

        setSave((prev) => ({
          ...prev,
          stats: {
            ...prev.stats,
            totalMoves: prev.stats.totalMoves + 1,
          },
        }));

        if (isLevelWon(result.bottles)) {
          handleVictory(result.bottles, nextMoves);
        } else if (
          (activeMission.moveLimit !== undefined &&
            nextMoves >= activeMission.moveLimit) ||
          !hasValidMoves(result.bottles)
        ) {
          setModal('out_of_moves');
        }
      };

      if (pourDuration > 0) {
        pourTimerRef.current = window.setTimeout(commitPour, pourDuration);
      } else {
        commitPour();
      }
    },
    [
      activeMission.moveLimit,
      bottles,
      handleVictory,
      isAnimatingPour,
      modal,
      moves,
      save.settings.animationSpeed,
      save.settings.vibrationEnabled,
      selectedIdx,
    ]
  );

  const handleBooster = React.useCallback(
    (type: BoosterType) => {
      if (isAnimatingPour) return;
      soundEngine.unlockAudio();

      if (save.boosters[type] <= 0) return;

      if (type === 'undo') {
        if (undoStack.length === 0) return;
        const last = undoStack[undoStack.length - 1];
        soundEngine.playButton();
        setUndoStack((prev) => prev.slice(0, -1));
        setBottles(last.bottles);
        setMoves(last.moves);
        setSelectedIdx(null);
        setHintPair(null);
        setUsedUndoInRun(true);
        if (modal === 'out_of_moves') setModal(null);
      } else if (type === 'hint') {
        const move = findHintMove(bottles);
        if (!move) {
          soundEngine.playInvalid();
          return;
        }
        soundEngine.playSelect();
        setHintPair([move.from, move.to]);
        setSelectedIdx(null);
      } else if (type === 'extraBottle') {
        if (extraBottlesAdded >= 2) return;
        soundEngine.playButton();
        const cap = activeMission.bottles[0]?.capacity ?? 4;
        setBottles((prev) => addExtraBottle(prev, cap));
        setExtraBottlesAdded((n) => n + 1);
        if (modal === 'out_of_moves') setModal(null);
      } else if (type === 'reshuffle') {
        soundEngine.playPour(2);
        const next = reshufflePuzzle(bottles);
        setBottles(next);
        setSelectedIdx(null);
        setHintPair(null);
        if (modal === 'out_of_moves') setModal(null);
      } else if (type === 'freezeBreaker') {
        if (!bottles.some(isBottleFrozen)) return;
        soundEngine.playBottleComplete();
        setBottles((prev) => applyFreezeBreaker(prev));
      }

      setSave((prev) => ({
        ...prev,
        boosters: {
          ...prev.boosters,
          [type]: Math.max(0, prev.boosters[type] - 1),
        },
        stats: {
          ...prev.stats,
          boostersUsed: prev.stats.boostersUsed + 1,
        },
      }));
    },
    [
      activeMission.bottles,
      bottles,
      extraBottlesAdded,
      isAnimatingPour,
      modal,
      save.boosters,
      undoStack,
    ]
  );

  // Keyboard shortcuts across Title & Playing screens
  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) {
        return;
      }
      if (screen === 'title' && modal === null) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleStartMissionById(save.stats.currentMission);
        }
        return;
      }

      if (screen === 'playing') {
        if (e.key === 'Escape' || e.key.toLowerCase() === 'p') {
          e.preventDefault();
          setModal((m) => (m === 'pause' ? null : m === null ? 'pause' : m));
        } else if (modal === null) {
          if (e.key.toLowerCase() === 'u') handleBooster('undo');
          else if (e.key.toLowerCase() === 'h') handleBooster('hint');
          else if (e.key.toLowerCase() === 'r') launchMission(activeMission);
          else if (e.key.toLowerCase() === 'm') {
            setSave((prev) => ({
              ...prev,
              settings: {
                ...prev.settings,
                soundEnabled: !prev.settings.soundEnabled,
              },
            }));
          }
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeMission,
    handleBooster,
    handleStartMissionById,
    launchMission,
    modal,
    save.stats.currentMission,
    screen,
  ]);

  // Shop / Theme / Daily / Achievement handlers
  const handlePurchaseShopItem = (item: ShopItem) => {
    soundEngine.playButton();
    setSave((prev) => {
      if (item.priceCoins && prev.coins < item.priceCoins) return prev;
      if (item.priceDiamonds && prev.diamonds < item.priceDiamonds) return prev;

      const nextCoins = prev.coins - (item.priceCoins ?? 0);
      const nextDiamonds = prev.diamonds - (item.priceDiamonds ?? 0);
      const next: SaveData = {
        ...prev,
        coins: nextCoins,
        diamonds: nextDiamonds,
      };

      if (item.category === 'bottle_skins') {
        const key = item.unlockKey as BottleSkinId;
        if (!next.unlockedBottleSkins.includes(key)) {
          next.unlockedBottleSkins = [...next.unlockedBottleSkins, key];
        }
        next.selectedBottleSkin = key;
      } else if (item.category === 'liquid_effects') {
        const key = item.unlockKey as LiquidEffectId;
        if (!next.unlockedLiquidEffects.includes(key)) {
          next.unlockedLiquidEffects = [...next.unlockedLiquidEffects, key];
        }
        next.selectedLiquidEffect = key;
      } else if (item.category === 'backgrounds' || item.category === 'color_themes') {
        const key = item.unlockKey as ThemeId;
        if (!next.unlockedThemes.includes(key)) {
          next.unlockedThemes = [...next.unlockedThemes, key];
        }
        next.selectedTheme = key;
      } else if (item.category === 'decorations') {
        if (!next.unlockedDecorations.includes(item.unlockKey)) {
          next.unlockedDecorations = [...next.unlockedDecorations, item.unlockKey];
        }
        next.equippedDecoration = item.unlockKey;
      } else if (item.category === 'booster_packs' && item.boosterBundle) {
        next.boosters = {
          undo: prev.boosters.undo + (item.boosterBundle.undo ?? 0),
          hint: prev.boosters.hint + (item.boosterBundle.hint ?? 0),
          extraBottle:
            prev.boosters.extraBottle + (item.boosterBundle.extraBottle ?? 0),
          reshuffle:
            prev.boosters.reshuffle + (item.boosterBundle.reshuffle ?? 0),
          freezeBreaker:
            prev.boosters.freezeBreaker + (item.boosterBundle.freezeBreaker ?? 0),
        };
      }
      return next;
    });
  };

  const handleEquipShopItem = (item: ShopItem) => {
    soundEngine.playSelect();
    setSave((prev) => {
      if (item.category === 'bottle_skins') {
        return { ...prev, selectedBottleSkin: item.unlockKey as BottleSkinId };
      }
      if (item.category === 'liquid_effects') {
        return { ...prev, selectedLiquidEffect: item.unlockKey as LiquidEffectId };
      }
      if (item.category === 'backgrounds' || item.category === 'color_themes') {
        return { ...prev, selectedTheme: item.unlockKey as ThemeId };
      }
      if (item.category === 'decorations') {
        return {
          ...prev,
          equippedDecoration:
            prev.equippedDecoration === item.unlockKey ? null : item.unlockKey,
        };
      }
      return prev;
    });
  };

  const handleUnlockTheme = (themeObj: GameTheme) => {
    soundEngine.playButton();
    setSave((prev) => {
      if (prev.coins < themeObj.priceCoins || prev.diamonds < themeObj.priceDiamonds) {
        return prev;
      }
      const nextThemes = prev.unlockedThemes.includes(themeObj.id)
        ? prev.unlockedThemes
        : [...prev.unlockedThemes, themeObj.id];
      return {
        ...prev,
        coins: prev.coins - themeObj.priceCoins,
        diamonds: prev.diamonds - themeObj.priceDiamonds,
        unlockedThemes: nextThemes,
        selectedTheme: themeObj.id,
      };
    });
  };

  const handleRewardedAdRequest = async (
    placement: RewardPlacement,
    previewThemeId?: ThemeId
  ) => {
    setAdStatusMessage(null);
    const outcome = await adManager.requestRewardedAd(
      placement,
      save.settings.adConsentGranted,
      save.settings.personalizedAds
    );
    if (!outcome.granted) {
      setAdStatusMessage(
        outcome.reason ?? 'Rewarded video unavailable right now.'
      );
      return;
    }

    soundEngine.playBottleComplete();
    if (placement === 'theme_preview' && previewThemeId) {
      setTempPreviewTheme(previewThemeId);
      setAdStatusMessage('Temporary theme preview activated for your next mission.');
      return;
    }

    setSave((prev) => {
      const next = { ...prev };
      if (placement === 'bonus_coins_100' || placement === 'bonus_daily_reward') {
        const coinsAdd = 100;
        const diamAdd = placement === 'bonus_daily_reward' ? 2 : 0;
        next.coins += coinsAdd;
        next.diamonds += diamAdd;
        next.stats = {
          ...prev.stats,
          totalCoinsCollected: prev.stats.totalCoinsCollected + coinsAdd,
          totalDiamondsCollected: prev.stats.totalDiamondsCollected + diamAdd,
        };
      } else if (placement === 'free_hint') {
        next.boosters = { ...prev.boosters, hint: prev.boosters.hint + 1 };
      } else if (placement === 'extra_bottle') {
        next.boosters = {
          ...prev.boosters,
          extraBottle: prev.boosters.extraBottle + 1,
        };
      } else if (placement === 'booster_pack') {
        next.boosters = {
          ...prev.boosters,
          undo: prev.boosters.undo + 1,
          hint: prev.boosters.hint + 1,
          reshuffle: prev.boosters.reshuffle + 1,
        };
      }
      return next;
    });
    setAdStatusMessage('Reward granted!');
  };

  const handleClaimDailyLogin = () => {
    if (save.daily.claimedTodayReward) return;
    const idx = Math.max(0, Math.min(6, save.daily.streakDays - 1));
    const reward = DAILY_STREAK_TABLE[idx];
    soundEngine.playBottleComplete();
    setSave((prev) => ({
      ...prev,
      coins: prev.coins + reward.coins,
      diamonds: prev.diamonds + reward.diamonds,
      daily: { ...prev.daily, claimedTodayReward: true },
      stats: {
        ...prev.stats,
        totalCoinsCollected: prev.stats.totalCoinsCollected + reward.coins,
        totalDiamondsCollected: prev.stats.totalDiamondsCollected + reward.diamonds,
      },
    }));
  };

  const handleClaimDailyMission = (taskId: string) => {
    soundEngine.playBottleComplete();
    setSave((prev) => {
      let coinsAdd = 0;
      let diamAdd = 0;
      const nextTasks = prev.daily.dailyMissions.map((t) => {
        if (t.id === taskId && !t.claimed && t.progress >= t.target) {
          coinsAdd = t.coinReward;
          diamAdd = t.diamondReward;
          return { ...t, claimed: true };
        }
        return t;
      });
      return {
        ...prev,
        coins: prev.coins + coinsAdd,
        diamonds: prev.diamonds + diamAdd,
        daily: { ...prev.daily, dailyMissions: nextTasks },
        stats: {
          ...prev.stats,
          totalCoinsCollected: prev.stats.totalCoinsCollected + coinsAdd,
          totalDiamondsCollected: prev.stats.totalDiamondsCollected + diamAdd,
        },
      };
    });
  };

  const handleClaimWeekly = () => {
    if (save.daily.weeklyProgress < 15 || save.daily.weeklyClaimed) return;
    soundEngine.playBottleComplete();
    setSave((prev) => ({
      ...prev,
      coins: prev.coins + 450,
      diamonds: prev.diamonds + 12,
      daily: { ...prev.daily, weeklyClaimed: true },
      stats: {
        ...prev.stats,
        totalCoinsCollected: prev.stats.totalCoinsCollected + 450,
        totalDiamondsCollected: prev.stats.totalDiamondsCollected + 12,
      },
    }));
  };

  const handleClaimAchievement = (ach: AchievementDef) => {
    if (save.claimedAchievements.includes(ach.id)) return;
    soundEngine.playBottleComplete();
    setSave((prev) => ({
      ...prev,
      coins: prev.coins + ach.coinReward,
      diamonds: prev.diamonds + ach.diamondReward,
      claimedAchievements: [...prev.claimedAchievements, ach.id],
      stats: {
        ...prev.stats,
        totalCoinsCollected: prev.stats.totalCoinsCollected + ach.coinReward,
        totalDiamondsCollected: prev.stats.totalDiamondsCollected + ach.diamondReward,
      },
    }));
  };

  const activeAdConfig = adManager.getConfig();
  const adBannerLabel = (() => {
    void adConfigVersion;
    if (!adManager.isMonetizationConfigured()) {
      return 'Adaptive Ad Banner · Disabled in AdMob configuration';
    }
    if (activeAdConfig.testMode) {
      return `AdMob Test Banner Ready · ${activeAdConfig.ADMOB_BANNER_ID}`;
    }
    return `AdMob Adaptive Banner Ready · ${activeAdConfig.ADMOB_BANNER_ID}`;
  })();

  if (!assetsReady) {
    return (
      <LoadingScreen
        percent={loadProgress.percent}
        statusLabel={loadProgress.statusLabel}
        theme={activeTheme}
      />
    );
  }

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden">
      <ThemeBackdrop
        theme={activeTheme}
        animationSpeed={save.settings.animationSpeed}
      />

      {screen === 'title' ? (
        <TitleMenu
          save={save}
          theme={activeTheme}
          onStartContinue={() => handleStartMissionById(save.stats.currentMission)}
          onStartDailyChallenge={handleStartDailyChallenge}
          onOpenModal={(m) => {
            soundEngine.unlockAudio();
            soundEngine.playButton();
            setAdStatusMessage(null);
            setModal(m);
          }}
          onPreviewBottleTap={() => {
            soundEngine.unlockAudio();
            soundEngine.playSelect();
            triggerHaptic('light', save.settings.vibrationEnabled);
          }}
          adBannerLabel={adBannerLabel}
        />
      ) : (
        <GameBoard
          mission={activeMission}
          bottles={bottles}
          moves={moves}
          selectedIdx={selectedIdx}
          shakingIdx={shakingIdx}
          hintPair={hintPair}
          pourAnim={pourAnim}
          canUndo={undoStack.length > 0}
          extraBottlesAdded={extraBottlesAdded}
          save={save}
          theme={activeTheme}
          modal={modal}
          lastEarnedStars={lastEarnedStars}
          lastEarnedCoins={lastEarnedCoins}
          lastEarnedDiamonds={lastEarnedDiamonds}
          onSelectBottle={handleSelectBottle}
          onBooster={handleBooster}
          onRestart={() => {
            soundEngine.playButton();
            launchMission(
              activeMission.id > 100
                ? getDailyChallengeMission(getTodayKey())
                : getMission(activeMission.id)
            );
          }}
          onPause={() => {
            soundEngine.playButton();
            setModal('pause');
          }}
          onResume={() => {
            soundEngine.playButton();
            setModal(null);
          }}
          onNextMission={() =>
            handleStartMissionById(Math.min(100, activeMission.id + 1))
          }
          onExitToMenu={() => {
            soundEngine.playButton();
            setTempPreviewTheme(null);
            setModal(null);
            setScreen('title');
          }}
          onToggleMute={() => {
            setSave((prev) => ({
              ...prev,
              settings: {
                ...prev.settings,
                soundEnabled: !prev.settings.soundEnabled,
              },
            }));
          }}
          onOpenSettings={() => setModal('settings')}
          registerBottleRef={registerBottleRef}
        />
      )}

      {/* Feature Modals */}
      {modal === 'missions' && (
        <MissionsModal
          save={save}
          theme={activeTheme}
          onSelectMission={handleStartMissionById}
          onClose={() => setModal(null)}
        />
      )}

      {modal === 'daily' && (
        <DailyModal
          save={save}
          theme={activeTheme}
          onClaimDailyLogin={handleClaimDailyLogin}
          onClaimDailyMission={handleClaimDailyMission}
          onClaimWeekly={handleClaimWeekly}
          onStartDailyChallenge={handleStartDailyChallenge}
          onWatchAdBonusDaily={() => handleRewardedAdRequest('bonus_daily_reward')}
          adStatusMessage={adStatusMessage}
          onClose={() => setModal(null)}
        />
      )}

      {modal === 'shop' && (
        <ShopModal
          save={save}
          theme={activeTheme}
          onPurchaseItem={handlePurchaseShopItem}
          onEquipItem={handleEquipShopItem}
          onRequestRewardedAd={(p) => void handleRewardedAdRequest(p)}
          adStatusMessage={adStatusMessage}
          onClose={() => setModal(null)}
        />
      )}

      {modal === 'themes' && (
        <ThemesModal
          save={save}
          currentTheme={activeTheme}
          onUnlockTheme={handleUnlockTheme}
          onSelectTheme={(id) => {
            soundEngine.playSelect();
            setTempPreviewTheme(null);
            setSave((prev) => ({ ...prev, selectedTheme: id }));
          }}
          onPreviewThemeAd={(id) => void handleRewardedAdRequest('theme_preview', id)}
          adStatusMessage={adStatusMessage}
          onClose={() => setModal(null)}
        />
      )}

      {modal === 'achievements' && (
        <AchievementsModal
          save={save}
          theme={activeTheme}
          onClaimAchievement={handleClaimAchievement}
          onClose={() => setModal(null)}
        />
      )}

      {modal === 'stats' && (
        <StatsModal
          save={save}
          theme={activeTheme}
          onClose={() => setModal(null)}
        />
      )}

      {modal === 'settings' && (
        <SettingsModal
          settings={save.settings}
          theme={activeTheme}
          onUpdateSettings={(nextSettings) =>
            setSave((prev) => ({ ...prev, settings: nextSettings }))
          }
          onAdConfigUpdated={() => setAdConfigVersion((v) => v + 1)}
          onResetProgress={() => {
            const fresh = resetSaveData();
            setSave(fresh);
            setTempPreviewTheme(null);
            setModal(null);
            setScreen('title');
          }}
          onClose={() => setModal(screen === 'playing' ? 'pause' : null)}
        />
      )}
    </div>
  );
}
