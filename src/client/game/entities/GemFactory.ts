import * as THREE from 'three';
import { GemType, GridPosition } from '../../../shared/types/game';
import { Gem } from './Gem';

export class GemFactory {
  private static instance: GemFactory;
  private geometryCache: THREE.IcosahedronGeometry | null = null;

  private constructor() {}

  static getInstance(): GemFactory {
    if (!GemFactory.instance) {
      GemFactory.instance = new GemFactory();
    }
    return GemFactory.instance;
  }

  createGem(type: GemType, position: GridPosition): Gem {
    return new Gem(type, position);
  }

  dispose(): void {
    if (this.geometryCache) {
      this.geometryCache.dispose();
      this.geometryCache = null;
    }
  }
}
