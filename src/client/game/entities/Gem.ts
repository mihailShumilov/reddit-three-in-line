import * as THREE from 'three';
import { GemType, GridPosition } from '../../../shared/types/game';
import { getGemColorConfig } from './GemTypes';
import { GEM_SIZE } from '../utils/Constants';
import { gridToWorld, generateGemId } from '../utils/GridUtils';

export class Gem {
  id: string;
  type: GemType;
  position: GridPosition;
  mesh: THREE.Mesh;
  isSelected: boolean = false;
  isDestroying: boolean = false;

  private originalEmissiveIntensity: number = 0.3;
  private material: THREE.MeshStandardMaterial;

  constructor(type: GemType, position: GridPosition) {
    this.id = generateGemId();
    this.type = type;
    this.position = { ...position };

    // Create crystal geometry (icosahedron for gem-like shape)
    const geometry = new THREE.IcosahedronGeometry(GEM_SIZE, 0);

    // Create material with gem colors
    const colorConfig = getGemColorConfig(type);
    this.material = new THREE.MeshStandardMaterial({
      color: colorConfig.color,
      emissive: colorConfig.emissive,
      emissiveIntensity: this.originalEmissiveIntensity,
      metalness: 0.3,
      roughness: 0.2,
    });

    this.mesh = new THREE.Mesh(geometry, this.material);
    this.mesh.userData.gem = this;

    // Set initial world position
    this.updateWorldPosition();

    // Add slight random rotation for visual interest
    this.mesh.rotation.x = Math.random() * Math.PI;
    this.mesh.rotation.y = Math.random() * Math.PI;
  }

  updateWorldPosition(): void {
    const worldPos = gridToWorld(this.position);
    this.mesh.position.x = worldPos.x;
    this.mesh.position.y = worldPos.y;
  }

  setWorldPosition(x: number, y: number): void {
    this.mesh.position.x = x;
    this.mesh.position.y = y;
  }

  setGridPosition(position: GridPosition): void {
    this.position = { ...position };
  }

  select(): void {
    this.isSelected = true;
    this.material.emissiveIntensity = 0.8;
  }

  deselect(): void {
    this.isSelected = false;
    this.material.emissiveIntensity = this.originalEmissiveIntensity;
  }

  setScale(scale: number): void {
    this.mesh.scale.setScalar(scale);
  }

  update(deltaTime: number): void {
    // Subtle rotation animation
    this.mesh.rotation.y += deltaTime * 0.0005;

    // Selection pulse effect
    if (this.isSelected) {
      const pulse = Math.sin(Date.now() * 0.005) * 0.1 + 1.1;
      this.mesh.scale.setScalar(pulse);
    }
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    this.material.dispose();
  }
}
