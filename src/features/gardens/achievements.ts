import { gardenCareCount } from './careActivity';
import { achievementCatalog, type AchievementId, type Rewards } from './rewards';
import { describeStreak, getStreak } from './streak';
import type { GardenDetails } from './types';

export type Achievement = {
  id: AchievementId;
  title: string;
  points: number;
  state: 'claimable' | 'pending' | 'claimed';
  /** What is missing, for pending achievements. */
  detail: string;
  /** Current streak towards the milestone. Only streak achievements have it. */
  progress?: { value: number; total: number };
};

/**
 * The best streak unlocks a milestone, but progress follows the current one: after a break the
 * count restarts, so showing the best would promise a milestone sooner than it can happen.
 */
export function getAchievements(gardens: GardenDetails[], rewards: Rewards, now = new Date()): Achievement[] {
  const { current, best } = getStreak(gardens, now);
  const firsts = {
    'first-garden': gardens.length > 0,
    'first-plant': gardens.some((garden) => garden.plants.length > 0),
    'first-care': gardens.some((garden) => gardenCareCount(garden) > 0),
  };
  return achievementCatalog.map((item) => {
    const reached = 'days' in item ? best >= item.days : firsts[item.id];
    // Claimed achievements stay claimed even if the garden or record is deleted later.
    const state = rewards.achievements.includes(item.id) ? 'claimed' : reached ? 'claimable' : 'pending';
    if (!('days' in item)) return { id: item.id, title: item.title, points: item.points, state, detail: item.hint };
    const value = Math.min(current, item.days);
    return { id: item.id, title: describeStreak(item.days), points: item.points, state, detail: `${value} de ${item.days} dias`, progress: { value, total: item.days } };
  });
}
