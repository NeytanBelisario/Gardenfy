import { getTodayOverview } from './today';
import type { GardenDetails } from './types';

export const WATER_POINTS = 2;
export const DAILY_BONUS_POINTS = 5;
export const DAILY_WATER_LIMIT = 5;

export const rewardCatalog = [
  { id: 'terracotta', name: 'Vaso terracota', cost: 30, icon: 'color-palette-outline', description: 'Borda terracota nas fotos das suas plantas.' },
  { id: 'foliage', name: 'Moldura Folhagem', cost: 55, icon: 'leaf-outline', description: 'Moldura verde no avatar do seu perfil.' },
  { id: 'greenhouse', name: 'Tema Estufa', cost: 90, icon: 'home-outline', description: 'Novo tom de verde no painel dos seus jardins.' },
] as const;

export type RewardId = typeof rewardCatalog[number]['id'];
export type WaterReward = { day: string; gardenId: string; plantId: string; recordId: string };
export type Rewards = { water: WaterReward[]; bonuses: string[]; redeemed: RewardId[] };

export function emptyRewards(): Rewards {
  return { water: [], bonuses: [], redeemed: [] };
}

export function rewardDay(date: Date) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((part) => String(part).padStart(2, '0')).join('-');
}

export function pointsForWater(rewards: Rewards, day: string, gardenId: string, plantId: string) {
  const today = rewards.water.filter((entry) => entry.day === day);
  return today.length < DAILY_WATER_LIMIT && !today.some((entry) => entry.gardenId === gardenId && entry.plantId === plantId)
    ? WATER_POINTS : 0;
}

export function dailyBonusStatus(rewards: Rewards, gardens: GardenDetails[], now: Date) {
  const day = rewardDay(now);
  if (rewards.bonuses.includes(day)) return 'claimed';
  if (!rewards.water.some((entry) => entry.day === day)) return 'unavailable';
  return getTodayOverview(gardens, now).due.length ? 'pending' : 'available';
}

export function pointBalance(rewards: Rewards) {
  const spent = rewardCatalog.reduce((total, reward) => total + (rewards.redeemed.includes(reward.id) ? reward.cost : 0), 0);
  return rewards.water.length * WATER_POINTS + rewards.bonuses.length * DAILY_BONUS_POINTS - spent;
}

export function correctWaterReward(rewards: Rewards, recordId: string, occurredAt: string, gardens: GardenDetails[], now = new Date()) {
  const grant = rewards.water.find((entry) => entry.recordId === recordId);
  const day = rewardDay(new Date(occurredAt));
  const bonusInvalidated = day === rewardDay(now) && rewards.bonuses.includes(day) && getTodayOverview(gardens, now).due.length > 0;
  if (!grant && !bonusInvalidated) return rewards;
  const water = rewards.water.filter((entry) => entry.recordId !== recordId);
  const bonuses = rewards.bonuses.filter((entry) => entry !== (grant?.day ?? day));
  return { ...rewards, water, bonuses };
}
