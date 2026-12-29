import { CharacterSkinDef, SkinBuffEntry, SkinBuffStat, SkinRarity } from './types';

export const SKIN_BALANCE = {
  MIN_BUFF_PCT: 0.01,
  MAX_BUFF_PCT: 0.07,
  MAX_SKIN_BUFF_SPREAD: 0.35,
  GACHA_COST_COINS: 220,
  GACHA_COIN_COSTS: {
    1: 220,
    5: 1050,
    10: 1980,
  } as Record<1 | 5 | 10, number>,
  GACHA_DUPLICATE_REFUND_COINS: 40,
  GACHA_DUPLICATE_REFUND_BY_RARITY: {
    common: 40,
    rare: 88,
    epic: 180,
    legendary: 440,
    mythical: 1000,
  } as Record<SkinRarity, number>,
  GACHA_EPIC_PITY: 40,
  GACHA_LEGENDARY_PITY: 100,
  GACHA_MYTHICAL_PITY: 200,
  RARITY_META: {
    common: {
      label: 'Thường',
      minBuff: 0.01,
      maxBuff: 0.01,
      weight: 59.5,
      color: '#94A3B8',
      borderClass: 'border-slate-500/50 bg-slate-800/40 text-slate-200',
    },
    rare: {
      label: 'Uncommon',
      minBuff: 0.02,
      maxBuff: 0.02,
      weight: 29,
      color: '#38BDF8',
      borderClass: 'border-sky-500/50 bg-sky-950/40 text-sky-200',
    },
    epic: {
      label: 'Rare',
      minBuff: 0.03,
      maxBuff: 0.03,
      weight: 10,
      color: '#C084FC',
      borderClass: 'border-purple-500/50 bg-purple-950/40 text-purple-200',
    },
    legendary: {
      label: 'Legend',
      minBuff: 0.05,
      maxBuff: 0.05,
      weight: 1,
      color: '#FACC15',
      borderClass: 'border-amber-400/70 bg-amber-950/40 text-amber-200',
    },
    mythical: {
      label: 'Mythical',
      minBuff: 0.07,
      maxBuff: 0.07,
      weight: 0.5,
      color: '#F43F5E',
      borderClass: 'border-rose-400/80 bg-rose-950/45 text-rose-200',
    },
  },
} as const;

export const SKIN_BUFF_LABELS: Record<SkinBuffStat, string> = {
  hp: 'Máu Tối Đa',
  damage: 'Sát Thương',
  defense: 'Phòng Thủ',
  speed: 'Tốc Độ',
  critRate: 'Tỉ Lệ Chí Mạng',
  cdr: 'Giảm Hồi Chiêu',
  hpRegen: 'Hồi Máu',
  lifesteal: 'Hút Máu',
  jump: 'Lực Nhảy',
};

export function getDuplicateRefundCoins(rarity: SkinRarity): number {
  return (
    SKIN_BALANCE.GACHA_DUPLICATE_REFUND_BY_RARITY[rarity] ??
    SKIN_BALANCE.GACHA_DUPLICATE_REFUND_COINS
  );
}

export function getGachaCoinCost(count: 1 | 5 | 10): number {
  return SKIN_BALANCE.GACHA_COIN_COSTS[count] ?? count * SKIN_BALANCE.GACHA_COST_COINS;
}

export function clampSkinBuffValue(
  value: number,
  rarity?: SkinRarity,
  isSecondary = false
): number {
  const raw = Number.isFinite(value) ? value : SKIN_BALANCE.MIN_BUFF_PCT;
  const globalClamped = Math.max(
    SKIN_BALANCE.MIN_BUFF_PCT,
    Math.min(SKIN_BALANCE.MAX_BUFF_PCT, raw)
  );
  if (!rarity) return Math.round(globalClamped * 100) / 100;
  const range = SKIN_BALANCE.RARITY_META[rarity];
  const minBound = range.minBuff;
  const rarityClamped = Math.max(minBound, Math.min(range.maxBuff, globalClamped));
  return Math.round(rarityClamped * 100) / 100;
}

export function formatSkinBuffLabel(stat: SkinBuffStat, value: number): string {
  const clamped = clampSkinBuffValue(value);
  if (stat === 'hpRegen') {
    const regen = Math.max(1, Math.round(clamped * 100));
    return `+${regen} HP/s Hồi Máu`;
  }
  const pct = Math.round(clamped * 100);
  return `+${pct}% ${SKIN_BUFF_LABELS[stat]}`;
}

export function getResolvedSkinBuffs(skin: CharacterSkinDef): SkinBuffEntry[] {
  if (Array.isArray(skin.buffs) && skin.buffs.length > 0) {
    return skin.buffs.map((b, idx) => ({
      stat: b.stat,
      value: clampSkinBuffValue(b.value, skin.rarity, idx > 0),
    }));
  }
  return [
    {
      stat: skin.buffStat,
      value: clampSkinBuffValue(skin.buffValue, skin.rarity, false),
    },
  ];
}

export function formatSkinBuffSummary(skin: CharacterSkinDef): string {
  return getResolvedSkinBuffs(skin)
    .map((b) => formatSkinBuffLabel(b.stat, b.value))
    .join(' · ');
}

export function getSkinTotalBuffValue(skin: CharacterSkinDef): number {
  const sum = getResolvedSkinBuffs(skin).reduce((acc, b) => acc + b.value, 0);
  return Math.round(sum * 100) / 100;
}

export function getSkinMaxBuffSpread(skins: CharacterSkinDef[]): number {
  if (skins.length === 0) return 0;
  const totals = skins.map((s) => getSkinTotalBuffValue(s));
  const minVal = Math.min(...totals);
  const maxVal = Math.max(...totals);
  return Math.round((maxVal - minVal) * 100) / 100;
}

export function enforceSkinBuffSpreadCap(
  buffs: SkinBuffEntry[],
  maxTotal = SKIN_BALANCE.MAX_SKIN_BUFF_SPREAD
): SkinBuffEntry[] {
  const cap = Math.max(0, maxTotal);
  const result: SkinBuffEntry[] = [];
  let remaining = cap;
  for (const b of buffs) {
    if (remaining <= 0.0001) break;
    const clamped = Math.max(0, Math.min(remaining, Math.min(cap, b.value)));
    const rounded = Math.round(clamped * 100) / 100;
    if (rounded >= 0.01) {
      result.push({ stat: b.stat, value: rounded });
      remaining = Math.round((remaining - rounded) * 100) / 100;
    }
  }
  return result;
}

function buildMultiStatBuffs(
  primaryStat: SkinBuffStat,
  _primaryValue: number,
  rarity: SkinRarity,
  charIndex: number
): SkinBuffEntry[] {
  // Buff cố định theo độ hiếm cho từng chỉ số mà skin đó buff:
  // Thường: 1% · Uncommon (rare): 2% · Rare (epic): 3% · Legend (legendary): 5% · Mythical: 7%
  if (rarity === 'common') {
    return [{ stat: primaryStat, value: 0.01 }];
  }

  if (rarity === 'rare') {
    const partnerMap: Record<SkinBuffStat, SkinBuffStat> = {
      damage: charIndex % 2 === 0 ? 'critRate' : 'hpRegen',
      defense: 'hpRegen',
      hp: 'defense',
      speed: 'critRate',
      critRate: 'damage',
      cdr: 'speed',
      hpRegen: 'defense',
      lifesteal: 'damage',
      jump: 'speed',
    };
    return enforceSkinBuffSpreadCap([
      { stat: primaryStat, value: 0.02 },
      { stat: partnerMap[primaryStat], value: 0.02 },
    ]);
  }

  if (rarity === 'epic') {
    const trioMap: Record<SkinBuffStat, [SkinBuffStat, SkinBuffStat]> = {
      damage: charIndex % 2 === 0 ? ['critRate', 'speed'] : ['defense', 'hpRegen'],
      defense: ['hpRegen', 'damage'],
      hp: ['defense', 'hpRegen'],
      speed: ['damage', 'critRate'],
      critRate: ['damage', 'speed'],
      cdr: ['damage', 'hpRegen'],
      hpRegen: ['defense', 'damage'],
      lifesteal: ['damage', 'speed'],
      jump: ['speed', 'damage'],
    };
    const [s1, s2] = trioMap[primaryStat];
    return enforceSkinBuffSpreadCap([
      { stat: primaryStat, value: 0.03 },
      { stat: s1, value: 0.03 },
      { stat: s2, value: 0.03 },
    ]);
  }

  if (rarity === 'mythical') {
    return enforceSkinBuffSpreadCap([
      { stat: 'damage', value: 0.07 },
      { stat: 'defense', value: 0.07 },
      { stat: 'speed', value: 0.07 },
      { stat: 'critRate', value: 0.07 },
      { stat: 'cdr', value: 0.07 },
    ]);
  }

  // Legendary (Legend): 4 stats x 5%
  const coreFour: SkinBuffStat[] = ['damage', 'defense', 'critRate', 'speed'];
  const entries: SkinBuffEntry[] = [{ stat: primaryStat, value: 0.05 }];
  for (const st of coreFour) {
    if (st === primaryStat) continue;
    if (entries.length >= 4) break;
    entries.push({ stat: st, value: 0.05 });
  }
  return enforceSkinBuffSpreadCap(entries);
}

interface PalettePreset {
  suffix: string;
  titlePrefix: string;
  exactName?: string;
  rarity: SkinRarity;
  buffStat: SkinBuffStat;
  buffValue: number;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  auraColor: string;
  useDefaultModel?: boolean;
}

const CHAR_SKIN_TEMPLATES: {
  charId: string;
  charName: string;
  presets: [PalettePreset, PalettePreset, PalettePreset, PalettePreset];
}[] = [
  {
    charId: 'doraemon',
    charName: 'Doraemon',
    presets: [
      { suffix: 'cobalt', titlePrefix: 'Cobalt Steel', rarity: 'common', buffStat: 'hp', buffValue: 0.02, primaryColor: '#0EA5E9', secondaryColor: '#CBD5E1', accentColor: '#38BDF8', auraColor: '#38BDF8' },
      { suffix: 'sakura', titlePrefix: 'Sakura Blossom', rarity: 'rare', buffStat: 'cdr', buffValue: 0.04, primaryColor: '#DC2626', secondaryColor: '#FFF1F2', accentColor: '#F9A8D4', auraColor: '#FB7185' },
      { suffix: 'cyber', titlePrefix: '22nd Century', rarity: 'epic', buffStat: 'damage', buffValue: 0.06, primaryColor: '#0284C7', secondaryColor: '#0F172A', accentColor: '#22D3EE', auraColor: '#22D3EE' },
      { suffix: 'golden', titlePrefix: 'Classic Gold', rarity: 'legendary', buffStat: 'damage', buffValue: 0.12, primaryColor: '#FACC15', secondaryColor: '#FFFBEB', accentColor: '#EF4444', auraColor: '#FDE047' },
    ],
  },
  {
    charId: 'steve',
    charName: 'Steve',
    presets: [
      { suffix: 'iron', titlePrefix: 'Iron Armor', rarity: 'common', buffStat: 'defense', buffValue: 0.02, primaryColor: '#CBD5E1', secondaryColor: '#64748B', accentColor: '#F1F5F9', auraColor: '#CBD5E1' },
      { suffix: 'redstone', titlePrefix: 'Diamond Armor', rarity: 'rare', buffStat: 'damage', buffValue: 0.04, primaryColor: '#22D3EE', secondaryColor: '#0284C7', accentColor: '#E0F2FE', auraColor: '#38BDF8' },
      { suffix: 'netherite', titlePrefix: 'Netherite Armor', rarity: 'epic', buffStat: 'hp', buffValue: 0.08, primaryColor: '#44403C', secondaryColor: '#1C1917', accentColor: '#A855F7', auraColor: '#78716C' },
      { suffix: 'enchant', titlePrefix: 'Elytra', rarity: 'legendary', buffStat: 'defense', buffValue: 0.15, primaryColor: '#6366F1', secondaryColor: '#1E1B4B', accentColor: '#C084FC', auraColor: '#A855F7' },
    ],
  },
  {
    charId: 'baoc',
    charName: 'BaoC',
    presets: [
      { suffix: 'graphite', titlePrefix: 'Graphite Steel', rarity: 'common', buffStat: 'hp', buffValue: 0.02, primaryColor: '#64748B', secondaryColor: '#1E293B', accentColor: '#38BDF8', auraColor: '#64748B' },
      { suffix: 'magma', titlePrefix: 'Magma Core', rarity: 'rare', buffStat: 'damage', buffValue: 0.04, primaryColor: '#EA580C', secondaryColor: '#431407', accentColor: '#FACC15', auraColor: '#F97316' },
      { suffix: 'emerald', titlePrefix: 'Emerald Fortress', rarity: 'epic', buffStat: 'defense', buffValue: 0.07, primaryColor: '#10B981', secondaryColor: '#064E3B', accentColor: '#A7F3D0', auraColor: '#34D399' },
      { suffix: 'titan', titlePrefix: 'Solar Guardian', rarity: 'legendary', buffStat: 'hp', buffValue: 0.13, primaryColor: '#F59E0B', secondaryColor: '#0F172A', accentColor: '#FEF08A', auraColor: '#FACC15' },
    ],
  },
  {
    charId: 'ninja',
    charName: 'Ninja',
    presets: [
      { suffix: 'mist', titlePrefix: 'Hidden Mist', rarity: 'common', buffStat: 'speed', buffValue: 0.02, primaryColor: '#334155', secondaryColor: '#0F172A', accentColor: '#94A3B8', auraColor: '#94A3B8' },
      { suffix: 'crimson', titlePrefix: 'Blood Moon', rarity: 'rare', buffStat: 'critRate', buffValue: 0.04, primaryColor: '#991B1B', secondaryColor: '#18181B', accentColor: '#F43F5E', auraColor: '#F43F5E' },
      { suffix: 'phantom', titlePrefix: 'Violet Phantom', rarity: 'epic', buffStat: 'cdr', buffValue: 0.10, primaryColor: '#6D28D9', secondaryColor: '#090D16', accentColor: '#C084FC', auraColor: '#C084FC' },
      { suffix: 'kage', titlePrefix: 'Shadow Kage', rarity: 'legendary', buffStat: 'critRate', buffValue: 0.14, primaryColor: '#020617', secondaryColor: '#312E81', accentColor: '#22D3EE', auraColor: '#38BDF8' },
    ],
  },
  {
    charId: 'bo_chien_binh',
    charName: 'Bull Warrior',
    presets: [
      { suffix: 'cream', titlePrefix: 'Fresh Cream', rarity: 'common', buffStat: 'hp', buffValue: 0.02, primaryColor: '#F8FAFC', secondaryColor: '#475569', accentColor: '#38BDF8', auraColor: '#BAE6FD' },
      { suffix: 'choco', titlePrefix: 'Dark Cocoa', rarity: 'rare', buffStat: 'defense', buffValue: 0.04, primaryColor: '#78350F', secondaryColor: '#451A03', accentColor: '#FBBF24', auraColor: '#F59E0B' },
      { suffix: 'plasma', titlePrefix: 'Plasma Milk', rarity: 'epic', buffStat: 'damage', buffValue: 0.09, primaryColor: '#0284C7', secondaryColor: '#0F172A', accentColor: '#67E8F9', auraColor: '#22D3EE' },
      { suffix: 'taurus', titlePrefix: 'Golden Taurus', rarity: 'legendary', buffStat: 'damage', buffValue: 0.11, primaryColor: '#FACC15', secondaryColor: '#78350F', accentColor: '#FFFFFF', auraColor: '#FDE047' },
    ],
  },
  {
    charId: 'pyra',
    charName: 'Ace',
    presets: [
      { suffix: 'alabasta', titlePrefix: 'Desert Cloak', rarity: 'common', buffStat: 'damage', buffValue: 0.01, primaryColor: '#92400E', secondaryColor: '#1E293B', accentColor: '#FB923C', auraColor: '#FB923C' },
      { suffix: 'spade', titlePrefix: 'Spade Pirate', rarity: 'rare', buffStat: 'speed', buffValue: 0.02, primaryColor: '#1D4ED8', secondaryColor: '#0F172A', accentColor: '#FACC15', auraColor: '#F97316' },
      { suffix: 'whitebeard', titlePrefix: '2nd Division', rarity: 'epic', buffStat: 'damage', buffValue: 0.03, primaryColor: '#DC2626', secondaryColor: '#18181B', accentColor: '#FDE047', auraColor: '#EF4444' },
      { suffix: 'entei', titlePrefix: 'Flame Emperor', rarity: 'legendary', buffStat: 'damage', buffValue: 0.05, primaryColor: '#FACC15', secondaryColor: '#9A3412', accentColor: '#FFFFFF', auraColor: '#FB923C' },
    ],
  },
  {
    charId: 'glacius',
    charName: 'Uraume',
    presets: [
      { suffix: 'frost', titlePrefix: 'Cold Frost', rarity: 'common', buffStat: 'defense', buffValue: 0.02, primaryColor: '#BAE6FD', secondaryColor: '#334155', accentColor: '#FFFFFF', auraColor: '#BAE6FD' },
      { suffix: 'crimson', titlePrefix: 'Crimson Ice', rarity: 'rare', buffStat: 'hp', buffValue: 0.04, primaryColor: '#9F1239', secondaryColor: '#E0F2FE', accentColor: '#FDA4AF', auraColor: '#FB7185' },
      { suffix: 'aurora', titlePrefix: 'Aurora Frost', rarity: 'epic', buffStat: 'cdr', buffValue: 0.06, primaryColor: '#2DD4BF', secondaryColor: '#0F172A', accentColor: '#A7F3D0', auraColor: '#5EEAD4' },
      { suffix: 'zero', titlePrefix: 'Absolute Zero', rarity: 'legendary', buffStat: 'cdr', buffValue: 0.12, primaryColor: '#0284C7', secondaryColor: '#F8FAFC', accentColor: '#38BDF8', auraColor: '#E0F2FE' },
    ],
  },
  {
    charId: 'volt',
    charName: 'Kashimo',
    presets: [
      { suffix: 'static', titlePrefix: 'Static Volt', rarity: 'common', buffStat: 'speed', buffValue: 0.02, primaryColor: '#0891B2', secondaryColor: '#1E293B', accentColor: '#67E8F9', auraColor: '#22D3EE' },
      { suffix: 'amber', titlePrefix: 'Amber Spark', rarity: 'rare', buffStat: 'critRate', buffValue: 0.04, primaryColor: '#F59E0B', secondaryColor: '#0F172A', accentColor: '#FEF08A', auraColor: '#FACC15' },
      { suffix: 'storm', titlePrefix: 'Violet Storm', rarity: 'epic', buffStat: 'speed', buffValue: 0.08, primaryColor: '#8B5CF6', secondaryColor: '#090D16', accentColor: '#22D3EE', auraColor: '#A78BFA' },
      { suffix: 'mythic', titlePrefix: 'Mythical Beast Amber', rarity: 'legendary', buffStat: 'speed', buffValue: 0.15, primaryColor: '#22D3EE', secondaryColor: '#FEF08A', accentColor: '#FFFFFF', auraColor: '#67E8F9' },
    ],
  },
  {
    charId: 'seraphina',
    charName: 'Hana',
    presets: [
      { suffix: 'dawn', titlePrefix: 'First Dawn', rarity: 'common', buffStat: 'hp', buffValue: 0.02, primaryColor: '#FEF9C3', secondaryColor: '#F59E0B', accentColor: '#FFFFFF', auraColor: '#FDE047' },
      { suffix: 'rose', titlePrefix: 'Rose Halo', rarity: 'rare', buffStat: 'cdr', buffValue: 0.04, primaryColor: '#F472B6', secondaryColor: '#FFF1F2', accentColor: '#FDE047', auraColor: '#F472B6' },
      { suffix: 'valkyrie', titlePrefix: 'Light Valkyrie', rarity: 'epic', buffStat: 'damage', buffValue: 0.07, primaryColor: '#38BDF8', secondaryColor: '#F8FAFC', accentColor: '#FACC15', auraColor: '#7DD3FC' },
      { suffix: 'seraph', titlePrefix: 'Six-Wing Seraph', rarity: 'legendary', buffStat: 'cdr', buffValue: 0.13, primaryColor: '#FFFFFF', secondaryColor: '#FACC15', accentColor: '#FEF08A', auraColor: '#FEF08A' },
    ],
  },
  {
    charId: 'graviton',
    charName: 'Graviton',
    presets: [
      { suffix: 'slate', titlePrefix: 'Magnetic Slate', rarity: 'common', buffStat: 'defense', buffValue: 0.02, primaryColor: '#6366F1', secondaryColor: '#0F172A', accentColor: '#A5B4FC', auraColor: '#818CF8' },
      { suffix: 'nebula', titlePrefix: 'Nebula Drift', rarity: 'rare', buffStat: 'hp', buffValue: 0.04, primaryColor: '#A855F7', secondaryColor: '#1E1B4B', accentColor: '#F472B6', auraColor: '#C084FC' },
      { suffix: 'quasar', titlePrefix: 'Crimson Quasar', rarity: 'epic', buffStat: 'damage', buffValue: 0.10, primaryColor: '#E11D48', secondaryColor: '#090D16', accentColor: '#FDA4AF', auraColor: '#FB7185' },
      { suffix: 'singularity', titlePrefix: 'Eternal Singularity', rarity: 'legendary', buffStat: 'damage', buffValue: 0.14, primaryColor: '#020617', secondaryColor: '#4C1D95', accentColor: '#E879F9', auraColor: '#C084FC' },
    ],
  },
  {
    charId: 'boomer',
    charName: 'Kim Jong Un',
    presets: [
      { suffix: 'olive', titlePrefix: 'Field Olive', rarity: 'common', buffStat: 'hp', buffValue: 0.02, primaryColor: '#4D7C0F', secondaryColor: '#1A2E05', accentColor: '#FACC15', auraColor: '#84CC16' },
      { suffix: 'crimson', titlePrefix: 'Red Alert', rarity: 'rare', buffStat: 'damage', buffValue: 0.04, primaryColor: '#B91C1C', secondaryColor: '#18181B', accentColor: '#FDE047', auraColor: '#EF4444' },
      { suffix: 'cobalt', titlePrefix: 'Top Secret', rarity: 'epic', buffStat: 'cdr', buffValue: 0.09, primaryColor: '#1E3A8A', secondaryColor: '#0F172A', accentColor: '#38BDF8', auraColor: '#60A5FA' },
      { suffix: 'atomic', titlePrefix: 'Golden Atomic', rarity: 'legendary', buffStat: 'damage', buffValue: 0.11, primaryColor: '#FACC15', secondaryColor: '#7F1D1D', accentColor: '#EF4444', auraColor: '#FACC15' },
    ],
  },
  {
    charId: 'chronos',
    charName: 'Dr. Strange',
    presets: [
      { suffix: 'astral', titlePrefix: 'Astral Azure', rarity: 'common', buffStat: 'cdr', buffValue: 0.02, primaryColor: '#0284C7', secondaryColor: '#1E293B', accentColor: '#F59E0B', auraColor: '#38BDF8' },
      { suffix: 'timegem', titlePrefix: 'Time Stone', rarity: 'rare', buffStat: 'cdr', buffValue: 0.04, primaryColor: '#10B981', secondaryColor: '#064E3B', accentColor: '#6EE7B7', auraColor: '#34D399' },
      { suffix: 'multiverse', titlePrefix: 'Violet Multiverse', rarity: 'epic', buffStat: 'damage', buffValue: 0.05, primaryColor: '#7C3AED', secondaryColor: '#1E1B4B', accentColor: '#F59E0B', auraColor: '#A78BFA' },
      { suffix: 'sorcerer', titlePrefix: 'Sorcerer Supreme', rarity: 'legendary', buffStat: 'cdr', buffValue: 0.10, primaryColor: '#DC2626', secondaryColor: '#1E3A8A', accentColor: '#FDE047', auraColor: '#F59E0B' },
    ],
  },
  {
    charId: 'kensei',
    charName: 'Tanjiro',
    presets: [
      { suffix: 'water', titlePrefix: 'Water Breathing', rarity: 'common', buffStat: 'speed', buffValue: 0.02, primaryColor: '#0284C7', secondaryColor: '#0F172A', accentColor: '#7DD3FC', auraColor: '#38BDF8' },
      { suffix: 'wisteria', titlePrefix: 'Wisteria Bloom', rarity: 'rare', buffStat: 'critRate', buffValue: 0.04, primaryColor: '#9333EA', secondaryColor: '#1E1B4B', accentColor: '#E9D5FF', auraColor: '#C084FC' },
      { suffix: 'hinokami', titlePrefix: 'Hinokami Kagura', rarity: 'epic', buffStat: 'damage', buffValue: 0.06, primaryColor: '#EA580C', secondaryColor: '#090D16', accentColor: '#FDE047', auraColor: '#F97316' },
      { suffix: 'sun', titlePrefix: 'Solar Eclipse', rarity: 'legendary', buffStat: 'critRate', buffValue: 0.12, primaryColor: '#DC2626', secondaryColor: '#FEF08A', accentColor: '#FACC15', auraColor: '#FDE047' },
    ],
  },
  {
    charId: 'chef_bun_bo',
    charName: 'Chef Bun Bo',
    presets: [
      { suffix: 'herb', titlePrefix: 'Hue Herbs', rarity: 'common', buffStat: 'hp', buffValue: 0.02, primaryColor: '#16A34A', secondaryColor: '#F8FAFC', accentColor: '#FACC15', auraColor: '#4ADE80' },
      { suffix: 'chili', titlePrefix: 'Spicy Chili', rarity: 'rare', buffStat: 'damage', buffValue: 0.04, primaryColor: '#DC2626', secondaryColor: '#FEF2F2', accentColor: '#F97316', auraColor: '#EF4444' },
      { suffix: 'royal', titlePrefix: 'Royal Feast', rarity: 'epic', buffStat: 'hp', buffValue: 0.08, primaryColor: '#D97706', secondaryColor: '#451A03', accentColor: '#FEF08A', auraColor: '#F59E0B' },
      { suffix: 'michelin', titlePrefix: 'Master Chef', rarity: 'legendary', buffStat: 'damage', buffValue: 0.15, primaryColor: '#FFFFFF', secondaryColor: '#0F172A', accentColor: '#FACC15', auraColor: '#FDE047' },
    ],
  },
  {
    charId: 'gojo',
    charName: 'Gojo',
    presets: [
      { suffix: 'midnight', titlePrefix: 'Midnight Sorcerer', rarity: 'common', buffStat: 'speed', buffValue: 0.02, primaryColor: '#1E293B', secondaryColor: '#020617', accentColor: '#38BDF8', auraColor: '#38BDF8' },
      { suffix: 'red_rev', titlePrefix: 'Reversal Red', rarity: 'rare', buffStat: 'damage', buffValue: 0.04, primaryColor: '#DC2626', secondaryColor: '#0F172A', accentColor: '#FCA5A5', auraColor: '#F43F5E' },
      { suffix: 'hollow', titlePrefix: 'Hollow Purple', rarity: 'epic', buffStat: 'cdr', buffValue: 0.07, primaryColor: '#9333EA', secondaryColor: '#090D16', accentColor: '#E879F9', auraColor: '#C084FC' },
      { suffix: 'sixeyes', titlePrefix: 'Six Eyes Supreme', rarity: 'legendary', buffStat: 'damage', buffValue: 0.13, primaryColor: '#F8FAFC', secondaryColor: '#0284C7', accentColor: '#7DD3FC', auraColor: '#38BDF8' },
    ],
  },
  {
    charId: 'mahoraga',
    charName: 'Mahoraga',
    presets: [
      { suffix: 'ivory', titlePrefix: 'Ancient Ivory', rarity: 'common', buffStat: 'defense', buffValue: 0.02, primaryColor: '#E2E8F0', secondaryColor: '#334155', accentColor: '#F59E0B', auraColor: '#CBD5E1' },
      { suffix: 'obsidian', titlePrefix: 'Obsidian Core', rarity: 'rare', buffStat: 'hp', buffValue: 0.04, primaryColor: '#18181B', secondaryColor: '#450A0A', accentColor: '#EF4444', auraColor: '#EF4444' },
      { suffix: 'jade', titlePrefix: 'Jade Adaptation', rarity: 'epic', buffStat: 'defense', buffValue: 0.10, primaryColor: '#10B981', secondaryColor: '#022C22', accentColor: '#FACC15', auraColor: '#34D399' },
      { suffix: 'wheel', titlePrefix: 'Golden Dharma Wheel', rarity: 'legendary', buffStat: 'hp', buffValue: 0.14, primaryColor: '#FDE047', secondaryColor: '#090D16', accentColor: '#FFFFFF', auraColor: '#FACC15' },
    ],
  },
  {
    charId: 'sukuna',
    charName: 'Sukuna',
    presets: [
      { suffix: 'ash', titlePrefix: 'Blood Ash', rarity: 'common', buffStat: 'damage', buffValue: 0.02, primaryColor: '#475569', secondaryColor: '#0F172A', accentColor: '#F43F5E', auraColor: '#F43F5E' },
      { suffix: 'crimson', titlePrefix: 'Shinjuku Crimson', rarity: 'rare', buffStat: 'critRate', buffValue: 0.04, primaryColor: '#BE123C', secondaryColor: '#18181B', accentColor: '#FDA4AF', auraColor: '#FB7185' },
      { suffix: 'fuga', titlePrefix: 'Divine Arrow Fuga', rarity: 'epic', buffStat: 'damage', buffValue: 0.09, primaryColor: '#EA580C', secondaryColor: '#450A0A', accentColor: '#FDE047', auraColor: '#F97316' },
      { suffix: 'king', titlePrefix: 'King of Curses', rarity: 'legendary', buffStat: 'damage', buffValue: 0.11, primaryColor: '#F8FAFC', secondaryColor: '#881337', accentColor: '#F43F5E', auraColor: '#EF4444' },
    ],
  },
  {
    charId: 'megumi',
    charName: 'Megumi',
    presets: [
      { suffix: 'slate', titlePrefix: 'Jujutsu High', rarity: 'common', buffStat: 'cdr', buffValue: 0.02, primaryColor: '#1E293B', secondaryColor: '#020617', accentColor: '#38BDF8', auraColor: '#38BDF8' },
      { suffix: 'emerald', titlePrefix: 'Emerald Divine Dog', rarity: 'rare', buffStat: 'speed', buffValue: 0.04, primaryColor: '#059669', secondaryColor: '#090D16', accentColor: '#34D399', auraColor: '#10B981' },
      { suffix: 'indigo', titlePrefix: 'Ten Shadows', rarity: 'epic', buffStat: 'cdr', buffValue: 0.05, primaryColor: '#4338CA', secondaryColor: '#020617', accentColor: '#818CF8', auraColor: '#6366F1' },
      { suffix: 'chimera', titlePrefix: 'Chimera Shadow', rarity: 'legendary', buffStat: 'cdr', buffValue: 0.10, primaryColor: '#0F172A', secondaryColor: '#0284C7', accentColor: '#7DD3FC', auraColor: '#38BDF8' },
    ],
  },
  {
    charId: 'xi_beo',
    charName: 'Xi Beo',
    presets: [
      { suffix: 'snack', titlePrefix: 'Golden Snack', rarity: 'common', buffStat: 'hp', buffValue: 0.02, primaryColor: '#F59E0B', secondaryColor: '#451A03', accentColor: '#FEF08A', auraColor: '#FBBF24' },
      { suffix: 'matcha', titlePrefix: 'Matcha Milk Tea', rarity: 'rare', buffStat: 'defense', buffValue: 0.04, primaryColor: '#65A30D', secondaryColor: '#1A2E05', accentColor: '#D9F99D', auraColor: '#84CC16' },
      { suffix: 'burger', titlePrefix: 'Fast Food King', rarity: 'epic', buffStat: 'hp', buffValue: 0.06, primaryColor: '#EA580C', secondaryColor: '#7C2D12', accentColor: '#FACC15', auraColor: '#FB923C' },
      { suffix: 'titan', titlePrefix: 'Feast Titan', rarity: 'legendary', buffStat: 'hp', buffValue: 0.12, primaryColor: '#A855F7', secondaryColor: '#FACC15', accentColor: '#FFFFFF', auraColor: '#FDE047' },
    ],
  },
  {
    charId: 'goat',
    charName: 'Goat',
    presets: [
      { suffix: 'meadow', titlePrefix: 'Green Meadow', rarity: 'common', buffStat: 'speed', buffValue: 0.02, primaryColor: '#22C55E', secondaryColor: '#14532D', accentColor: '#BBF7D0', auraColor: '#4ADE80' },
      { suffix: 'mountain', titlePrefix: 'Silver Peak', rarity: 'rare', buffStat: 'defense', buffValue: 0.04, primaryColor: '#CBD5E1', secondaryColor: '#334155', accentColor: '#38BDF8', auraColor: '#94A3B8' },
      { suffix: 'wildfire', titlePrefix: 'Wildfire Horns', rarity: 'epic', buffStat: 'damage', buffValue: 0.08, primaryColor: '#DC2626', secondaryColor: '#450A0A', accentColor: '#F59E0B', auraColor: '#F97316' },
      { suffix: 'baphomet', titlePrefix: 'Lord G.O.A.T', rarity: 'legendary', buffStat: 'speed', buffValue: 0.15, primaryColor: '#10B981', secondaryColor: '#020617', accentColor: '#FACC15', auraColor: '#FDE047' },
    ],
  },
  {
    charId: 'banana_guy',
    charName: 'Banana Guy',
    presets: [
      { suffix: 'ripe', titlePrefix: 'Ripe Gold', rarity: 'common', buffStat: 'speed', buffValue: 0.02, primaryColor: '#FACC15', secondaryColor: '#713F12', accentColor: '#FEF9C3', auraColor: '#FACC15' },
      { suffix: 'green', titlePrefix: 'Green Peel', rarity: 'rare', buffStat: 'defense', buffValue: 0.04, primaryColor: '#22C55E', secondaryColor: '#14532D', accentColor: '#86EFAC', auraColor: '#4ADE80' },
      { suffix: 'berry', titlePrefix: 'Berry Smoothie', rarity: 'epic', buffStat: 'cdr', buffValue: 0.07, primaryColor: '#EC4899', secondaryColor: '#500724', accentColor: '#F9A8D4', auraColor: '#F472B6' },
      { suffix: 'goldbunch', titlePrefix: 'Golden Bunch', rarity: 'legendary', buffStat: 'damage', buffValue: 0.13, primaryColor: '#FEF08A', secondaryColor: '#B45309', accentColor: '#FFFFFF', auraColor: '#FDE047' },
    ],
  },
  {
    charId: 'binh_tubi',
    charName: 'Binh Tubi',
    presets: [
      { suffix: 'cyber', titlePrefix: 'Cyber Scan', rarity: 'common', buffStat: 'cdr', buffValue: 0.02, primaryColor: '#0EA5E9', secondaryColor: '#0F172A', accentColor: '#BAE6FD', auraColor: '#38BDF8' },
      { suffix: 'crimson_eye', titlePrefix: 'Crimson Laser', rarity: 'rare', buffStat: 'damage', buffValue: 0.04, primaryColor: '#EF4444', secondaryColor: '#18181B', accentColor: '#FCA5A5', auraColor: '#F43F5E' },
      { suffix: 'hypno', titlePrefix: 'Violet Hypno', rarity: 'epic', buffStat: 'speed', buffValue: 0.10, primaryColor: '#9333EA', secondaryColor: '#090D16', accentColor: '#E879F9', auraColor: '#C084FC' },
      { suffix: 'omega', titlePrefix: 'Omega Mind', rarity: 'legendary', buffStat: 'critRate', buffValue: 0.14, primaryColor: '#F8FAFC', secondaryColor: '#1E1B4B', accentColor: '#22D3EE', auraColor: '#22D3EE' },
    ],
  },
  {
    charId: 'chou',
    charName: 'Chou',
    presets: [
      { suffix: 'silver', titlePrefix: 'Silver Moon', rarity: 'common', buffStat: 'critRate', buffValue: 0.02, primaryColor: '#E2E8F0', secondaryColor: '#1E293B', accentColor: '#94A3B8', auraColor: '#CBD5E1' },
      { suffix: 'bloodmoon', titlePrefix: 'Blood Moon', rarity: 'rare', buffStat: 'damage', buffValue: 0.04, primaryColor: '#9F1239', secondaryColor: '#090D16', accentColor: '#FB7185', auraColor: '#F43F5E' },
      { suffix: 'eclipse', titlePrefix: 'Violet Eclipse', rarity: 'epic', buffStat: 'speed', buffValue: 0.09, primaryColor: '#581C87', secondaryColor: '#020617', accentColor: '#E879F9', auraColor: '#C084FC' },
      { suffix: 'kokushibo', titlePrefix: 'Upper Moon One', rarity: 'legendary', buffStat: 'critRate', buffValue: 0.11, primaryColor: '#F8FAFC', secondaryColor: '#4C1D95', accentColor: '#FDE047', auraColor: '#E879F9' },
    ],
  },
  {
    charId: 'goku',
    charName: 'Son Goku',
    presets: [
      { suffix: 'turtle', titlePrefix: 'Turtle Hermit', rarity: 'common', buffStat: 'hp', buffValue: 0.01, primaryColor: '#EA580C', secondaryColor: '#1D4ED8', accentColor: '#FACC15', auraColor: '#FB923C' },
      { suffix: 'ssj', titlePrefix: 'Super Saiyan', rarity: 'rare', buffStat: 'damage', buffValue: 0.02, primaryColor: '#FACC15', secondaryColor: '#C2410C', accentColor: '#FEF08A', auraColor: '#FDE047' },
      { suffix: 'god', titlePrefix: 'Super Saiyan God', rarity: 'epic', buffStat: 'speed', buffValue: 0.03, primaryColor: '#E11D48', secondaryColor: '#1E293B', accentColor: '#FDA4AF', auraColor: '#F43F5E' },
      { suffix: 'ui', titlePrefix: 'Ultra Instinct', rarity: 'legendary', buffStat: 'damage', buffValue: 0.04, primaryColor: '#E2E8F0', secondaryColor: '#0F172A', accentColor: '#38BDF8', auraColor: '#BAE6FD' },
    ],
  },
  {
    charId: 'ryu',
    charName: 'Ryu Ishigori',
    presets: [
      { suffix: 'sendai', titlePrefix: 'Sendai Noir', rarity: 'common', buffStat: 'damage', buffValue: 0.01, primaryColor: '#1E293B', secondaryColor: '#090D16', accentColor: '#EC4899', auraColor: '#F472B6' },
      { suffix: 'dessert', titlePrefix: 'Sweet Dessert', rarity: 'rare', buffStat: 'cdr', buffValue: 0.02, primaryColor: '#BE185D', secondaryColor: '#1F2937', accentColor: '#FDE047', auraColor: '#F472B6' },
      { suffix: 'granite', titlePrefix: 'Granite Cannon', rarity: 'epic', buffStat: 'damage', buffValue: 0.03, primaryColor: '#EC4899', secondaryColor: '#111827', accentColor: '#38BDF8', auraColor: '#F43F5E' },
      { suffix: 'emperor', titlePrefix: 'Cannon Emperor', rarity: 'legendary', buffStat: 'damage', buffValue: 0.04, primaryColor: '#FACC15', secondaryColor: '#1E1B4B', accentColor: '#F43F5E', auraColor: '#F472B6' },
    ],
  },
  {
    charId: 'hakari',
    charName: 'Hakari',
    presets: [
      { suffix: 'tokyo', titlePrefix: 'Tokyo High', rarity: 'common', buffStat: 'hp', buffValue: 0.01, primaryColor: '#1E293B', secondaryColor: '#0F172A', accentColor: '#86EFAC', auraColor: '#4ADE80' },
      { suffix: 'fever', titlePrefix: 'Casino Fever', rarity: 'rare', buffStat: 'speed', buffValue: 0.02, primaryColor: '#6D28D9', secondaryColor: '#1E1B4B', accentColor: '#F472B6', auraColor: '#E879F9' },
      { suffix: 'crimson', titlePrefix: 'Crimson Train', rarity: 'epic', buffStat: 'critRate', buffValue: 0.03, primaryColor: '#BE123C', secondaryColor: '#18181B', accentColor: '#FACC15', auraColor: '#FB7185' },
      { suffix: 'jackpot', titlePrefix: 'Jackpot 777', rarity: 'legendary', buffStat: 'damage', buffValue: 0.04, primaryColor: '#065F46', secondaryColor: '#022C22', accentColor: '#FACC15', auraColor: '#4ADE80' },
    ],
  },
  {
    charId: 'luffy',
    charName: 'Luffy',
    presets: [
      { suffix: 'gear2', titlePrefix: 'Gear 2', rarity: 'rare', buffStat: 'speed', buffValue: 0.02, primaryColor: '#FB7185', secondaryColor: '#1E3A8A', accentColor: '#FFE4E6', auraColor: '#FDA4AF' },
      { suffix: 'gear3', titlePrefix: 'Gear 3', rarity: 'epic', buffStat: 'hp', buffValue: 0.03, primaryColor: '#991B1B', secondaryColor: '#090D16', accentColor: '#FACC15', auraColor: '#EF4444' },
      { suffix: 'gear4', titlePrefix: 'Gear 4', rarity: 'epic', buffStat: 'damage', buffValue: 0.03, primaryColor: '#7F1D1D', secondaryColor: '#090D16', accentColor: '#F43F5E', auraColor: '#DC2626' },
      { suffix: 'gear5', titlePrefix: 'Gear 5', rarity: 'legendary', buffStat: 'damage', buffValue: 0.04, primaryColor: '#F8FAFC', secondaryColor: '#E2E8F0', accentColor: '#FACC15', auraColor: '#FEF08A' },
    ],
  },
  {
    charId: 'jungle_boy',
    charName: 'Jungle Boy',
    presets: [
      { suffix: 'leaf', titlePrefix: 'Wild Leaf', rarity: 'common', buffStat: 'speed', buffValue: 0.01, primaryColor: '#16A34A', secondaryColor: '#713F12', accentColor: '#BEF264', auraColor: '#4ADE80' },
      { suffix: 'snow', titlePrefix: 'Snow Wolf', rarity: 'rare', buffStat: 'defense', buffValue: 0.02, primaryColor: '#38BDF8', secondaryColor: '#1E293B', accentColor: '#F8FAFC', auraColor: '#7DD3FC' },
      { suffix: 'elder', titlePrefix: 'Ancient Oak', rarity: 'epic', buffStat: 'hp', buffValue: 0.03, primaryColor: '#15803D', secondaryColor: '#451A03', accentColor: '#FACC15', auraColor: '#22C55E' },
      { suffix: 'apex', titlePrefix: 'Apex Wild', rarity: 'legendary', buffStat: 'damage', buffValue: 0.05, primaryColor: '#059669', secondaryColor: '#0F172A', accentColor: '#FDE047', auraColor: '#34D399' },
    ],
  },
  {
    charId: 'spiderman',
    charName: 'Spider Man',
    presets: [
      { suffix: 'tobey', titlePrefix: 'Tobey', exactName: 'Spider Man - Tobey', rarity: 'common', buffStat: 'speed', buffValue: 0.01, primaryColor: '#DC2626', secondaryColor: '#1D4ED8', accentColor: '#F8FAFC', auraColor: '#EF4444', useDefaultModel: true },
      { suffix: 'andrew', titlePrefix: 'Andrew', exactName: 'Spider Man - Andrew', rarity: 'rare', buffStat: 'critRate', buffValue: 0.02, primaryColor: '#DC2626', secondaryColor: '#1D4ED8', accentColor: '#F8FAFC', auraColor: '#3B82F6', useDefaultModel: true },
      { suffix: 'tom_holland', titlePrefix: 'Tom Holland', exactName: 'Spider Man - Tom Holland', rarity: 'epic', buffStat: 'cdr', buffValue: 0.03, primaryColor: '#DC2626', secondaryColor: '#1D4ED8', accentColor: '#F8FAFC', auraColor: '#EF4444', useDefaultModel: true },
      { suffix: 'venom', titlePrefix: 'Venom', exactName: 'Venom', rarity: 'legendary', buffStat: 'damage', buffValue: 0.05, primaryColor: '#09090B', secondaryColor: '#1E1B4B', accentColor: '#F8FAFC', auraColor: '#A855F7', useDefaultModel: false },
    ],
  },
  {
    charId: 'monve',
    charName: 'Monve',
    presets: [
      { suffix: 'amethyst', titlePrefix: 'Amethyst Fang', rarity: 'common', buffStat: 'cdr', buffValue: 0.01, primaryColor: '#7C3AED', secondaryColor: '#2E1065', accentColor: '#DDD6FE', auraColor: '#A855F7' },
      { suffix: 'acid', titlePrefix: 'Toxic Orchid', rarity: 'rare', buffStat: 'damage', buffValue: 0.02, primaryColor: '#9333EA', secondaryColor: '#14532D', accentColor: '#A3E635', auraColor: '#C084FC' },
      { suffix: 'nightshade', titlePrefix: 'Nightshade Serpent', rarity: 'epic', buffStat: 'speed', buffValue: 0.03, primaryColor: '#581C87', secondaryColor: '#090D16', accentColor: '#E879F9', auraColor: '#A855F7' },
      { suffix: 'royal_venom', titlePrefix: 'Venom Sovereign', rarity: 'legendary', buffStat: 'damage', buffValue: 0.05, primaryColor: '#A855F7', secondaryColor: '#1E1B4B', accentColor: '#FACC15', auraColor: '#E879F9' },
    ],
  },
  {
    charId: 'eniugnstra',
    charName: 'Eniugnstra',
    presets: [
      { suffix: 'dusk', titlePrefix: 'Dusk Stalker', rarity: 'common', buffStat: 'lifesteal', buffValue: 0.01, primaryColor: '#991B1B', secondaryColor: '#18181B', accentColor: '#FCA5A5', auraColor: '#DC2626' },
      { suffix: 'scarlet', titlePrefix: 'Scarlet Feral', rarity: 'rare', buffStat: 'damage', buffValue: 0.02, primaryColor: '#DC2626', secondaryColor: '#450A0A', accentColor: '#FDE047', auraColor: '#F43F5E' },
      { suffix: 'eclipse', titlePrefix: 'Blood Eclipse', rarity: 'epic', buffStat: 'critRate', buffValue: 0.03, primaryColor: '#4C0519', secondaryColor: '#090D16', accentColor: '#FB7185', auraColor: '#E11D48' },
      { suffix: 'count', titlePrefix: 'Crimson Sovereign', rarity: 'legendary', buffStat: 'lifesteal', buffValue: 0.05, primaryColor: '#E11D48', secondaryColor: '#0F172A', accentColor: '#FEF08A', auraColor: '#F43F5E' },
    ],
  },
  {
    charId: 'nohnmacguns',
    charName: 'Nohnmacguns',
    presets: [
      { suffix: 'phantom', titlePrefix: 'Obsidian Phantom', rarity: 'common', buffStat: 'speed', buffValue: 0.01, primaryColor: '#0F172A', secondaryColor: '#020617', accentColor: '#38BDF8', auraColor: '#0EA5E9' },
      { suffix: 'frostfang', titlePrefix: 'Frostfang Dagger', rarity: 'rare', buffStat: 'critRate', buffValue: 0.02, primaryColor: '#1E293B', secondaryColor: '#0B1120', accentColor: '#22D3EE', auraColor: '#38BDF8' },
      { suffix: 'eclipse', titlePrefix: 'Abyssal Eclipse', rarity: 'epic', buffStat: 'damage', buffValue: 0.03, primaryColor: '#312E81', secondaryColor: '#090D16', accentColor: '#A78BFA', auraColor: '#6366F1' },
      { suffix: 'sovereign', titlePrefix: 'Night Sovereign', rarity: 'legendary', buffStat: 'damage', buffValue: 0.05, primaryColor: '#090D16', secondaryColor: '#1E1B4B', accentColor: '#67E8F9', auraColor: '#818CF8' },
    ],
  },
  {
    charId: 'sasuke',
    charName: 'Sasuke',
    presets: [
      { suffix: 'wanderer', titlePrefix: 'Shadow Wanderer', rarity: 'common', buffStat: 'speed', buffValue: 0.01, primaryColor: '#312E81', secondaryColor: '#0F172A', accentColor: '#A855F7', auraColor: '#6366F1' },
      { suffix: 'bolt', titlePrefix: 'Storm Lightning', rarity: 'rare', buffStat: 'critRate', buffValue: 0.02, primaryColor: '#1D4ED8', secondaryColor: '#0B1120', accentColor: '#38BDF8', auraColor: '#0EA5E9' },
      { suffix: 'amaterasu', titlePrefix: 'Black Flame', rarity: 'epic', buffStat: 'damage', buffValue: 0.03, primaryColor: '#111827', secondaryColor: '#020617', accentColor: '#C084FC', auraColor: '#7E22CE' },
      { suffix: 'susanoo', titlePrefix: 'Indra Sovereign', rarity: 'legendary', buffStat: 'damage', buffValue: 0.05, primaryColor: '#4C1D95', secondaryColor: '#090D16', accentColor: '#E879F9', auraColor: '#A855F7' },
    ],
  },
];

export const CHARACTER_SKINS: CharacterSkinDef[] = CHAR_SKIN_TEMPLATES.flatMap((entry, charIdx) => {
  const regularSkins: CharacterSkinDef[] = entry.presets.map((p) => {
    const buffValue = clampSkinBuffValue(p.buffValue, p.rarity, false);
    const buffs = buildMultiStatBuffs(p.buffStat, buffValue, p.rarity, charIdx);
    return {
      id: `skin_${entry.charId}_${p.suffix}`,
      charId: entry.charId,
      name: p.exactName || `${entry.charName} · ${p.titlePrefix}`,
      rarity: p.rarity,
      buffStat: p.buffStat,
      buffValue,
      buffs,
      primaryColor: p.primaryColor,
      secondaryColor: p.secondaryColor,
      accentColor: p.accentColor,
      auraColor: p.auraColor,
      ...(p.useDefaultModel ? { useDefaultModel: true } : {}),
    };
  });

  const isSpider = entry.charId === 'spiderman';
  const mythicalPrimeSkin: CharacterSkinDef = {
    id: `skin_${entry.charId}_prime`,
    charId: entry.charId,
    name: `${entry.charName} Prime`,
    rarity: 'mythical',
    buffStat: 'damage',
    buffValue: 0.07,
    buffs: buildMultiStatBuffs('damage', 0.07, 'mythical', charIdx),
    primaryColor: isSpider ? '#DC2626' : '#F43F5E',
    secondaryColor: isSpider ? '#1D4ED8' : '#0F172A',
    accentColor: isSpider ? '#F8FAFC' : '#FACC15',
    auraColor: isSpider ? '#EF4444' : '#F43F5E',
    useDefaultModel: true,
  };

  return [...regularSkins, mythicalPrimeSkin];
});

export const SKIN_BY_ID = new Map<string, CharacterSkinDef>(
  CHARACTER_SKINS.map((s) => [s.id, s])
);

export function getSkinById(skinId: string | null | undefined): CharacterSkinDef | null {
  if (!skinId) return null;
  return SKIN_BY_ID.get(skinId) || null;
}

export function getSkinsForCharacter(charId: string): CharacterSkinDef[] {
  return CHARACTER_SKINS.filter((s) => s.charId === charId);
}

export function sanitizeOwnedSkins(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const out: string[] = [];
  for (const id of raw) {
    if (typeof id === 'string' && SKIN_BY_ID.has(id) && !out.includes(id)) {
      out.push(id);
    }
  }
  return out;
}

export function sanitizeEquippedSkins(
  raw: unknown,
  ownedSkins: string[]
): Record<string, string> {
  const ownedSet = new Set(ownedSkins);
  const out: Record<string, string> = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [charId, skinId] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof skinId !== 'string') continue;
    const def = SKIN_BY_ID.get(skinId);
    if (!def || def.charId !== charId) continue;
    if (!ownedSet.has(skinId)) continue;
    out[charId] = skinId; // strictly max 1 skin per character
  }
  return out;
}

export const MAX_SHOWCASE_SKINS = 3;

export function sanitizeShowcaseSkins(raw: unknown, ownedSkins: string[]): string[] {
  if (!Array.isArray(raw)) return [];
  const ownedSet = new Set(ownedSkins);
  const out: string[] = [];
  for (const id of raw) {
    if (typeof id !== 'string') continue;
    if (!SKIN_BY_ID.has(id) || !ownedSet.has(id) || out.includes(id)) continue;
    out.push(id);
    if (out.length >= MAX_SHOWCASE_SKINS) break;
  }
  return out;
}

export function getResolvedSkinForCharacter(
  charId: string,
  skinId: string | null | undefined,
  ownedSkins?: string[]
): CharacterSkinDef | null {
  if (!skinId) return null;
  const def = SKIN_BY_ID.get(skinId);
  if (!def || def.charId !== charId) return null;
  if (ownedSkins && !ownedSkins.includes(skinId)) return null;
  return def;
}

const SKIN_RARITY_SCORE: Record<SkinRarity, number> = {
  common: 1,
  rare: 2,
  epic: 3,
  legendary: 4,
  mythical: 5,
};

function getSkinPowerScore(skin: CharacterSkinDef): number {
  const buffs = getResolvedSkinBuffs(skin);
  return buffs.reduce((sum, b) => sum + b.value, 0);
}

export function getBestSkinForCharacter(
  charId: string,
  ownedSkins: string[],
  currentSkinId?: string | null
): CharacterSkinDef | null {
  const ownedSet = new Set(ownedSkins);
  const owned = CHARACTER_SKINS.filter((s) => s.charId === charId && ownedSet.has(s.id));
  if (owned.length === 0) return null;
  owned.sort((a, b) => {
    const rarityDiff = SKIN_RARITY_SCORE[b.rarity] - SKIN_RARITY_SCORE[a.rarity];
    if (rarityDiff !== 0) return rarityDiff;
    const scoreDiff = getSkinPowerScore(b) - getSkinPowerScore(a);
    if (Math.abs(scoreDiff) > 1e-6) return scoreDiff;
    if (a.id === currentSkinId) return -1;
    if (b.id === currentSkinId) return 1;
    return 0;
  });
  return owned[0];
}

export function computeBestEquippedSkins(
  ownedSkins: string[],
  currentEquipped: Record<string, string> = {},
  onlyCharId?: string
): { equipped: Record<string, string>; changedCount: number; totalEquipped: number } {
  const next = sanitizeEquippedSkins(currentEquipped, ownedSkins);
  const charIds = onlyCharId
    ? [onlyCharId]
    : Array.from(
        new Set(
          ownedSkins
            .map((id) => SKIN_BY_ID.get(id)?.charId)
            .filter((cid): cid is string => Boolean(cid))
        )
      );
  let changedCount = 0;
  for (const cid of charIds) {
    const best = getBestSkinForCharacter(cid, ownedSkins, next[cid] ?? null);
    if (!best) continue;
    if (next[cid] !== best.id) {
      next[cid] = best.id;
      changedCount += 1;
    }
  }
  return {
    equipped: sanitizeEquippedSkins(next, ownedSkins),
    changedCount,
    totalEquipped: Object.keys(next).length,
  };
}

export function rollSkinGachaServer(
  ownedSkins: string[],
  epicPity: number,
  legendaryPity: number,
  forceMinUncommonPlus = false,
  mythicalPity = 0,
  luckBoostPct = 0
): {
  skin: CharacterSkinDef;
  isDuplicate: boolean;
  refundCoins: number;
  nextEpicPity: number;
  nextLegendaryPity: number;
  nextMythicalPity: number;
} {
  let rolledRarity: SkinRarity;
  if (mythicalPity + 1 >= SKIN_BALANCE.GACHA_MYTHICAL_PITY) {
    rolledRarity = 'mythical';
  } else if (legendaryPity + 1 >= SKIN_BALANCE.GACHA_LEGENDARY_PITY) {
    rolledRarity = 'legendary';
  } else if (epicPity + 1 >= SKIN_BALANCE.GACHA_EPIC_PITY) {
    rolledRarity = Math.random() < (0.09 * (1 + Math.max(0, luckBoostPct))) ? 'legendary' : 'epic';
  } else {
    const weights = SKIN_BALANCE.RARITY_META;
    const luckMult = 1 + Math.max(0, luckBoostPct);
    const wMyth = weights.mythical.weight * luckMult;
    const wLeg = weights.legendary.weight * luckMult;
    const wEpic = weights.epic.weight * luckMult;
    const wRare = weights.rare.weight;
    const wCommon = weights.common.weight;
    const total = wCommon + wRare + wEpic + wLeg + wMyth;
    let r = Math.random() * total;
    if (r < wMyth) rolledRarity = 'mythical';
    else if ((r -= wMyth) < wLeg) rolledRarity = 'legendary';
    else if ((r -= wLeg) < wEpic) rolledRarity = 'epic';
    else if ((r -= wEpic) < wRare) rolledRarity = 'rare';
    else rolledRarity = 'common';
  }

  if (forceMinUncommonPlus && rolledRarity === 'common') {
    rolledRarity = 'rare';
  }

  const pool = CHARACTER_SKINS.filter((s) => s.rarity === rolledRarity);
  const ownedSet = new Set(ownedSkins);
  const unownedInTier = pool.filter((s) => !ownedSet.has(s.id));
  const pickPool = unownedInTier.length > 0 && Math.random() < 0.85 ? unownedInTier : pool;
  const picked = pickPool[Math.floor(Math.random() * pickPool.length)] || CHARACTER_SKINS[0];
  const isDuplicate = ownedSet.has(picked.id);

  return {
    skin: picked,
    isDuplicate,
    refundCoins: isDuplicate ? getDuplicateRefundCoins(picked.rarity) : 0,
    nextEpicPity:
      picked.rarity === 'epic' || picked.rarity === 'legendary' || picked.rarity === 'mythical'
        ? 0
        : epicPity + 1,
    nextLegendaryPity:
      picked.rarity === 'legendary' || picked.rarity === 'mythical' ? 0 : legendaryPity + 1,
    nextMythicalPity: picked.rarity === 'mythical' ? 0 : mythicalPity + 1,
  };
}
