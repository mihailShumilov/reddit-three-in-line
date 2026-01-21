import * as THREE from 'three';
import { GridPosition, GemType } from '../../../shared/types/game';
import { gridToWorld } from '../utils/GridUtils';
import { GEM_COLORS, PARTICLE_COUNT, PARTICLE_LIFETIME } from '../utils/Constants';
import { SceneManager } from '../core/SceneManager';
import { EventBus, GameEvents } from '../core/EventBus';

interface Particle {
  mesh: THREE.Mesh;
  velocity: THREE.Vector3;
  life: number;
  maxLife: number;
}

export class ParticleSystem {
  private sceneManager: SceneManager;
  private particles: Particle[] = [];
  private geometry: THREE.SphereGeometry;
  private eventBus: EventBus;

  constructor(sceneManager: SceneManager) {
    this.sceneManager = sceneManager;
    this.eventBus = EventBus.getInstance();
    this.geometry = new THREE.SphereGeometry(0.08, 8, 8);

    this.setupEventListeners();
  }

  private setupEventListeners(): void {
    this.eventBus.on<{ positions: GridPosition[]; types?: GemType[] }>(
      GameEvents.GEMS_DESTROYED,
      (data) => {
        if (data) {
          this.emitAtPositions(data.positions);
        }
      }
    );
  }

  emitAtPositions(positions: GridPosition[], color: number = 0xffffff): void {
    for (const pos of positions) {
      const worldPos = gridToWorld(pos);
      this.emit(worldPos.x, worldPos.y, color);
    }
  }

  emit(x: number, y: number, color: number = 0xffffff): void {
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const material = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 1,
      });

      const mesh = new THREE.Mesh(this.geometry, material);
      mesh.position.set(x, y, 0.2);

      // Random velocity in all directions
      const angle = Math.random() * Math.PI * 2;
      const speed = 0.01 + Math.random() * 0.02;
      const velocity = new THREE.Vector3(
        Math.cos(angle) * speed,
        Math.sin(angle) * speed + 0.01, // Slight upward bias
        (Math.random() - 0.5) * speed * 0.5
      );

      this.particles.push({
        mesh,
        velocity,
        life: PARTICLE_LIFETIME,
        maxLife: PARTICLE_LIFETIME,
      });

      this.sceneManager.add(mesh);
    }
  }

  emitWithColor(x: number, y: number, gemType: GemType): void {
    this.emit(x, y, GEM_COLORS[gemType] ?? 0xffffff);
  }

  update(deltaTime: number): void {
    const gravity = -0.00005 * deltaTime;

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const particle = this.particles[i];
      if (!particle) continue;

      // Update position
      particle.mesh.position.add(particle.velocity.clone().multiplyScalar(deltaTime));

      // Apply gravity
      particle.velocity.y += gravity;

      // Update life and opacity
      particle.life -= deltaTime;
      const lifeRatio = particle.life / particle.maxLife;
      (particle.mesh.material as THREE.MeshBasicMaterial).opacity = lifeRatio;

      // Scale down over time
      const scale = lifeRatio * 0.5 + 0.5;
      particle.mesh.scale.setScalar(scale);

      // Remove dead particles
      if (particle.life <= 0) {
        this.sceneManager.remove(particle.mesh);
        (particle.mesh.material as THREE.MeshBasicMaterial).dispose();
        this.particles.splice(i, 1);
      }
    }
  }

  dispose(): void {
    for (const particle of this.particles) {
      this.sceneManager.remove(particle.mesh);
      (particle.mesh.material as THREE.MeshBasicMaterial).dispose();
    }
    this.particles = [];
    this.geometry.dispose();
  }
}
