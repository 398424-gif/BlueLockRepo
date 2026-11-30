import { PlayerStats } from '../types.ts';

export function calculateOverallRating(
  stats: Pick<PlayerStats, 'offense' | 'shoot' | 'dribble' | 'pass' | 'defense' | 'speed'>
): number {
  const sum =
    stats.offense +
    stats.shoot +
    stats.dribble +
    stats.pass +
    stats.defense +
    stats.speed;
  return Math.round(sum / 6);
}
