import { ACCESSORIES, MAX_ACCESSORY_LEVEL } from './shopData';
import { MAPS } from './maps';
import { CHARACTERS } from './characters';
import { RAID_BOSS_ID } from './raidBoss';
import type { MatchConfig, WeatherType } from './types';

export const TOWER_TOTAL_FLOORS = 10;
export const TOWER_BOSS_FLOORS = [5, 10] as const;
export const TOWER_HEAL_RATIO = 0.3;
export const TOWER_ROUND_TIME_SEC = 180;
export const TOWER_ENTRY_FEE_COINS = 3000;
export const TOWER_SPAWN_INTERVAL_SEC = 5;
export const TOWER_COIN_MULT = 1.5;
export const TOWER_RESUME_STORAGE_KEY = 'frx_tower_resume_v1';

export interface TowerFloorReward {
  floor: number;
  coins: number;
  skinTickets: number;
  forgeShards: number;
  rankPoints: number;
  isBoss: boolean;
}

export interface TowerAccessoryOffer {
  id: string;
  name: string;
  level: number;
  description: string;
  strengthText: string;
  weaknessText: string;
  icon: string;
  color: string;
}

export function isTowerBossFloor(floor: number): boolean {
  return floor === 5 || floor === 10;
}

export type TowerDifficulty = 'easy' | 'normal' | 'hard' | 'expert';

export interface TowerPlayerBuff {
  hpMult: number;
  dmgMult: number;
  defMult: number;
  spdMult: number;
  lifestealAdd: number;
  cdrMult: number;
  critAdd: number;
  label: string;
}

export interface TowerDifficultyPreset {
  id: TowerDifficulty;
  label: string;
  desc: string;
  monsterHpMult: number;
  monsterDmgMult: number;
  rewardMult: number;
  entryFeeCoins: number;
  playerBuff: TowerPlayerBuff;
}

export const TOWER_ENTRY_FEE_BY_DIFFICULTY: Record<TowerDifficulty, number> = {
  easy: 1000,
  normal: 2000,
  hard: 3000,
  expert: 4000,
};

export function getTowerEntryFee(diff: TowerDifficulty = 'normal'): number {
  return TOWER_ENTRY_FEE_BY_DIFFICULTY[diff] ?? TOWER_ENTRY_FEE_BY_DIFFICULTY.normal;
}

export const TOWER_DIFFICULTIES: TowerDifficultyPreset[] = [
  {
    id: 'easy',
    label: 'Dễ',
    desc: 'Quái yếu · Thưởng x0.85',
    monsterHpMult: 0.75,
    monsterDmgMult: 0.75,
    rewardMult: 0.85,
    entryFeeCoins: TOWER_ENTRY_FEE_BY_DIFFICULTY.easy,
    playerBuff: {
      hpMult: 1.0,
      dmgMult: 1.1,
      defMult: 1.1,
      spdMult: 1.1,
      lifestealAdd: 0,
      cdrMult: 1.0,
      critAdd: 0,
      label: '+10% DMG · DEF · Tốc độ',
    },
  },
  {
    id: 'normal',
    label: 'Thường',
    desc: 'Cân bằng · Thưởng x1.0',
    monsterHpMult: 1.0,
    monsterDmgMult: 1.0,
    rewardMult: 1.0,
    entryFeeCoins: TOWER_ENTRY_FEE_BY_DIFFICULTY.normal,
    playerBuff: {
      hpMult: 1.1,
      dmgMult: 1.15,
      defMult: 1.1,
      spdMult: 1.05,
      lifestealAdd: 0.05,
      cdrMult: 1.0,
      critAdd: 0,
      label: '+10% HP · +15% DMG · +10% DEF · +5% Hút máu',
    },
  },
  {
    id: 'hard',
    label: 'Khó',
    desc: 'Quái trâu · Thưởng x1.35',
    monsterHpMult: 1.38,
    monsterDmgMult: 1.3,
    rewardMult: 1.35,
    entryFeeCoins: TOWER_ENTRY_FEE_BY_DIFFICULTY.hard,
    playerBuff: {
      hpMult: 1.2,
      dmgMult: 1.25,
      defMult: 1.2,
      spdMult: 1.1,
      lifestealAdd: 0.1,
      cdrMult: 0.9,
      critAdd: 0.08,
      label: '+20% HP · +25% DMG · +20% DEF · +10% Hút máu · -10% CD',
    },
  },
  {
    id: 'expert',
    label: 'Chuyên Gia',
    desc: 'Quái x2 · Thưởng x1.8',
    monsterHpMult: 2.0,
    monsterDmgMult: 2.0,
    rewardMult: 1.8,
    entryFeeCoins: TOWER_ENTRY_FEE_BY_DIFFICULTY.expert,
    playerBuff: {
      hpMult: 1.3,
      dmgMult: 1.4,
      defMult: 1.3,
      spdMult: 1.15,
      lifestealAdd: 0.15,
      cdrMult: 0.82,
      critAdd: 0.15,
      label: '+30% HP · +40% DMG · +30% DEF · +15% Hút máu · -18% CD · +15% Crit',
    },
  },
];

export function getTowerDifficultyPreset(diff: TowerDifficulty = 'normal'): TowerDifficultyPreset {
  return TOWER_DIFFICULTIES.find((d) => d.id === diff) || TOWER_DIFFICULTIES[1];
}

export function getTowerSelectableMaps() {
  return MAPS.filter((m) => m.id !== 'practice_arena');
}

export function rollRandomTowerMapId(): string {
  const pool = getTowerSelectableMaps();
  return pool[Math.floor(Math.random() * pool.length)]?.id || 'colosseum';
}

export function getTowerPlayableCharacterIds(): string[] {
  return CHARACTERS.filter((c) => c.id !== RAID_BOSS_ID).map((c) => c.id);
}

export function pickRandomTowerMonsterCharId(): string {
  const pool = getTowerPlayableCharacterIds();
  return pool[Math.floor(Math.random() * pool.length)] || 'doraemon';
}

export function getTowerWaveConfig(
  floor: number,
  difficulty: TowerDifficulty = 'normal',
  humanCount = 1
): {
  totalMonsters: number;
  maxAlive: number;
  spawnIntervalSec: number;
  statScale: number;
  waves: number;
  monstersPerWave: number;
  monsterHp: number;
  monsterDamage: number;
} {
  const preset = getTowerDifficultyPreset(difficulty);
  const safeFloor = Math.max(1, Math.min(TOWER_TOTAL_FLOORS, Math.floor(floor)));
  const totalMonsters = Math.min(
    20,
    Math.max(10, Math.round(9 + safeFloor * 1.25 + (difficulty === 'expert' ? 2 : difficulty === 'hard' ? 1 : 0)))
  );
  const safeHumans = Math.max(1, Math.min(4, Math.floor(humanCount)));
  const maxAlive = Math.min(5, Math.max(3, 2 + Math.floor(safeHumans * 0.75) + (difficulty === 'expert' ? 1 : 0)));
  const spawnIntervalSec = TOWER_SPAWN_INTERVAL_SEC;
  const statScale = 0.5;
  return {
    totalMonsters,
    maxAlive,
    spawnIntervalSec,
    statScale,
    waves: 1,
    monstersPerWave: totalMonsters,
    monsterHp: Math.round(650 * preset.monsterHpMult),
    monsterDamage: Math.round(24 * preset.monsterDmgMult),
  };
}

export function getTowerFloorDifficulty(floor: number, chosen?: TowerDifficulty): TowerDifficulty {
  if (chosen) return chosen;
  if (isTowerBossFloor(floor)) return 'normal';
  if (floor <= 3) return 'easy';
  if (floor <= 6) return 'normal';
  if (floor <= 8) return 'hard';
  return 'expert';
}

const TOWER_TICKETS_BY_DIFF: Record<TowerDifficulty, readonly number[]> = {
  // Totals across 10 floors: Easy=6, Normal=12, Hard=18, Expert=24 (down from 55 flat!)
  easy:   [0, 0, 0, 1, 1, 0, 1, 0, 1, 2],
  normal: [0, 1, 0, 1, 2, 1, 1, 1, 1, 4],
  hard:   [0, 1, 1, 1, 3, 1, 2, 1, 2, 6],
  expert: [1, 1, 1, 2, 4, 1, 2, 2, 2, 8],
};

const TOWER_BOSS_SHARDS_BY_DIFF: Record<TowerDifficulty, { f5: number; f10: number }> = {
  easy: { f5: 1, f10: 1 },
  normal: { f5: 1, f10: 2 },
  hard: { f5: 2, f10: 3 },
  expert: { f5: 2, f10: 4 },
};

export function getTowerFloorReward(floor: number, difficulty: TowerDifficulty = 'normal'): TowerFloorReward {
  const safeFloor = Math.max(1, Math.min(TOWER_TOTAL_FLOORS, Math.floor(floor)));
  const isBoss = isTowerBossFloor(safeFloor);
  const mult = getTowerDifficultyPreset(difficulty).rewardMult;
  const ticketTable = TOWER_TICKETS_BY_DIFF[difficulty] || TOWER_TICKETS_BY_DIFF.normal;
  const skinTickets = ticketTable[safeFloor - 1] ?? 0;
  const shardCfg = TOWER_BOSS_SHARDS_BY_DIFF[difficulty] || TOWER_BOSS_SHARDS_BY_DIFF.normal;

  if (safeFloor === 10) {
    return {
      floor: safeFloor,
      coins: Math.round(1200 * TOWER_COIN_MULT * mult),
      skinTickets,
      forgeShards: shardCfg.f10,
      rankPoints: Math.round(60 * mult),
      isBoss: true,
    };
  }
  if (safeFloor === 5) {
    return {
      floor: safeFloor,
      coins: Math.round(500 * TOWER_COIN_MULT * mult),
      skinTickets,
      forgeShards: shardCfg.f5,
      rankPoints: Math.round(25 * mult),
      isBoss: true,
    };
  }
  return {
    floor: safeFloor,
    coins: Math.round((90 + safeFloor * 35) * TOWER_COIN_MULT * mult),
    skinTickets,
    forgeShards: 0,
    rankPoints: Math.round((6 + safeFloor * 2) * mult),
    isBoss,
  };
}

export function getTowerTotalRewardsForClearedFloor(
  highestClearedFloor: number,
  difficulty: TowerDifficulty = 'normal'
): {
  coins: number;
  skinTickets: number;
  forgeShards: number;
  rankPoints: number;
} {
  let coins = 0;
  let skinTickets = 0;
  let forgeShards = 0;
  let rankPoints = 0;
  const maxFloor = Math.max(0, Math.min(TOWER_TOTAL_FLOORS, Math.floor(highestClearedFloor)));
  for (let f = 1; f <= maxFloor; f++) {
    const r = getTowerFloorReward(f, difficulty);
    coins += r.coins;
    skinTickets += r.skinTickets;
    forgeShards += r.forgeShards;
    rankPoints += r.rankPoints;
  }
  return { coins, skinTickets, forgeShards, rankPoints };
}

/** Pick 3 distinct random accessories (all at max level) excluding already owned tower picks if possible. */
export function rollTowerAccessoryChoices(alreadyPicked: string[] = []): TowerAccessoryOffer[] {
  const pickedSet = new Set(alreadyPicked);
  const pool = ACCESSORIES.filter((a) => !pickedSet.has(a.id));
  const source = pool.length >= 3 ? [...pool] : [...ACCESSORIES];

  // Fisher-Yates shuffle
  for (let i = source.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [source[i], source[j]] = [source[j], source[i]];
  }

  return source.slice(0, 3).map((acc) => ({
    id: acc.id,
    name: acc.name,
    level: MAX_ACCESSORY_LEVEL,
    description: acc.description,
    strengthText: acc.strength || acc.description,
    weaknessText: acc.weakness || '',
    icon: 'shield',
    color: acc.color,
  }));
}

export function buildTowerAccessoryLevelsMap(accessoryIds: string[]): Record<string, number> {
  const map: Record<string, number> = {};
  for (const id of accessoryIds) {
    map[id] = MAX_ACCESSORY_LEVEL;
  }
  return map;
}

export interface TowerResumeFighterState {
  index: number;
  team: 0 | 1;
  charId: string;
  playerName?: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  delayedHp: number;
  rage: number;
  isRageActive: boolean;
  rageRemaining: number;
  burstUsedThisRound: boolean;
  skillCooldowns: [number, number, number];
  bossPhase?: 1 | 2 | 3 | 4;
}

export interface TowerBattleResumeSnapshot {
  version: 1;
  savedAt: number;
  ownerUserId?: string | null;
  run: {
    isOnline: boolean;
    characterId: string;
    difficulty: TowerDifficulty;
    currentFloor: number;
    highestClearedFloor: number;
    hpRatio: number;
    pickedAccessories: string[];
    totalDamage?: number;
    totalTimeSec?: number;
  };
  matchConfig: MatchConfig;
  timeRemaining: number;
  weather: WeatherType;
  towerSpawnedCount: number;
  towerTotalMonsters: number;
  towerMaxAlive: number;
  towerSpawnInterval: number;
  towerSpawnTimer: number;
  fighters: TowerResumeFighterState[];
}

function getTowerResumeStorageKey(ownerUserId?: string | null): string {
  const safeId = typeof ownerUserId === 'string' && ownerUserId.trim().length > 0 ? ownerUserId.trim() : null;
  return safeId ? `${TOWER_RESUME_STORAGE_KEY}_${safeId}` : `${TOWER_RESUME_STORAGE_KEY}_guest`;
}

export function saveTowerResumeSnapshot(snap: TowerBattleResumeSnapshot, ownerUserId?: string | null): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    const normalizedOwner = typeof ownerUserId === 'string' && ownerUserId.trim().length > 0 ? ownerUserId.trim() : null;
    const payload: TowerBattleResumeSnapshot = { ...snap, ownerUserId: normalizedOwner };
    // Always remove legacy un-scoped key so switching accounts never leaks saves
    window.localStorage.removeItem(TOWER_RESUME_STORAGE_KEY);
    window.localStorage.setItem(getTowerResumeStorageKey(normalizedOwner), JSON.stringify(payload));
  } catch {
    // Ignore storage quota or private mode failures
  }
}

export function loadTowerResumeSnapshot(currentUserId?: string | null): TowerBattleResumeSnapshot | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const normalizedCurrent =
      typeof currentUserId === 'string' && currentUserId.trim().length > 0 ? currentUserId.trim() : null;
    // Purge legacy un-scoped key unconditionally to prevent cross-account leakage
    window.localStorage.removeItem(TOWER_RESUME_STORAGE_KEY);
    const key = getTowerResumeStorageKey(normalizedCurrent);
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<TowerBattleResumeSnapshot>;
    if (
      !parsed ||
      parsed.version !== 1 ||
      !parsed.run ||
      parsed.run.isOnline ||
      !parsed.matchConfig ||
      !parsed.matchConfig.towerFloor ||
      !Array.isArray(parsed.fighters) ||
      parsed.fighters.length === 0
    ) {
      return null;
    }
    const snapOwner =
      typeof parsed.ownerUserId === 'string' && parsed.ownerUserId.trim().length > 0
        ? parsed.ownerUserId.trim()
        : null;
    if (snapOwner !== normalizedCurrent) {
      return null;
    }
    const hasLivingP1 = parsed.fighters.some((f) => f && f.team === 0 && f.hp > 0);
    if (!hasLivingP1 || (parsed.timeRemaining ?? 0) <= 0) {
      window.localStorage.removeItem(key);
      return null;
    }
    return parsed as TowerBattleResumeSnapshot;
  } catch {
    return null;
  }
}

export function clearTowerResumeSnapshot(ownerUserId?: string | null): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.removeItem(TOWER_RESUME_STORAGE_KEY);
    const normalizedOwner =
      typeof ownerUserId === 'string' && ownerUserId.trim().length > 0 ? ownerUserId.trim() : null;
    window.localStorage.removeItem(getTowerResumeStorageKey(normalizedOwner));
  } catch {
    // Ignore storage errors
  }
}


