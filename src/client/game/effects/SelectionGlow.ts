import * as THREE from 'three';
import { Gem } from '../entities/Gem';
import { GEM_SIZE } from '../utils/Constants';

export class SelectionGlow {
  private mesh: THREE.Mesh;
  private material: THREE.MeshBasicMaterial;
  private targetGem: Gem | null = null;

  constructor() {
    const geometry = new THREE.RingGeometry(GEM_SIZE * 1.2, GEM_SIZE * 1.5, 32);
    this.material = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.6,
      side: THREE.DoubleSide,
    });
    this.mesh = new THREE.Mesh(geometry, this.material);
    this.mesh.visible = false;
    this.mesh.position.z = 0.1;
  }

  attachTo(gem: Gem): void {
    this.targetGem = gem;
    this.mesh.visible = true;
    this.updatePosition();
  }

  detach(): void {
    this.targetGem = null;
    this.mesh.visible = false;
  }

  update(deltaTime: number): void {
    if (this.targetGem && this.mesh.visible) {
      this.updatePosition();

      // Pulsing effect
      const pulse = Math.sin(Date.now() * 0.005) * 0.2 + 0.6;
      this.material.opacity = pulse;

      // Subtle rotation
      this.mesh.rotation.z += deltaTime * 0.001;
    }
  }

  private updatePosition(): void {
    if (this.targetGem) {
      this.mesh.position.x = this.targetGem.mesh.position.x;
      this.mesh.position.y = this.targetGem.mesh.position.y;
    }
  }

  getMesh(): THREE.Mesh {
    return this.mesh;
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    this.material.dispose();
  }
}
