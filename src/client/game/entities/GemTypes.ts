import { GemType, GEM_TYPE_COUNT } from '../../../shared/types/game';
import { GEM_COLORS, GEM_EMISSIVE_COLORS } from '../utils/Constants';

export interface GemColorConfig {
  color: number;
  emissive: number;
}

export function getGemColorConfig(type: GemType): GemColorConfig {
  return {
    color: GEM_COLORS[type] ?? 0xffffff,
    emissive: GEM_EMISSIVE_COLORS[type] ?? 0x333333,
  };
}

export function getRandomGemType(): GemType {
  return Math.floor(Math.random() * GEM_TYPE_COUNT) as GemType;
}

export function getRandomGemTypeExcluding(excluded: GemType[]): GemType {
  const available: GemType[] = [];
  for (let i = 0; i < GEM_TYPE_COUNT; i++) {
    if (!excluded.includes(i as GemType)) {
      available.push(i as GemType);
    }
  }
  if (available.length === 0) {
    return getRandomGemType();
  }
  const selected = available[Math.floor(Math.random() * available.length)];
  return selected !== undefined ? selected : GemType.RED;
}
