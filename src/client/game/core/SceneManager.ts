import * as THREE from 'three';
import {
  CAMERA_FOV,
  CAMERA_NEAR,
  CAMERA_FAR,
  CAMERA_DISTANCE,
  AMBIENT_LIGHT_INTENSITY,
  POINT_LIGHT_INTENSITY,
} from '../utils/Constants';

export class SceneManager {
  private static instance: SceneManager;

  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  private canvas: HTMLCanvasElement;

  private constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;

    // Scene setup
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x1a1a2e);

    // Camera setup - positioned to see 8x8 board
    const aspect = window.innerWidth / window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(CAMERA_FOV, aspect, CAMERA_NEAR, CAMERA_FAR);
    this.camera.position.set(0, 0, CAMERA_DISTANCE);
    this.camera.lookAt(0, 0, 0);

    // Renderer setup
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      alpha: false,
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);

    // Lighting
    this.setupLighting();

    // Resize handler
    window.addEventListener('resize', this.onResize.bind(this));
  }

  static getInstance(canvas?: HTMLCanvasElement): SceneManager {
    if (!SceneManager.instance) {
      if (!canvas) {
        throw new Error('Canvas required for first initialization');
      }
      SceneManager.instance = new SceneManager(canvas);
    }
    return SceneManager.instance;
  }

  private setupLighting(): void {
    // Ambient light for base illumination
    const ambientLight = new THREE.AmbientLight(0xffffff, AMBIENT_LIGHT_INTENSITY);
    this.scene.add(ambientLight);

    // Main point light from front
    const mainLight = new THREE.PointLight(0xffffff, POINT_LIGHT_INTENSITY);
    mainLight.position.set(5, 5, 10);
    this.scene.add(mainLight);

    // Fill light from opposite side
    const fillLight = new THREE.PointLight(0xffffff, POINT_LIGHT_INTENSITY * 0.5);
    fillLight.position.set(-5, -5, 8);
    this.scene.add(fillLight);

    // Top light for sparkle effect
    const topLight = new THREE.PointLight(0xffffff, POINT_LIGHT_INTENSITY * 0.3);
    topLight.position.set(0, 10, 5);
    this.scene.add(topLight);
  }

  private onResize(): void {
    const width = window.innerWidth;
    const height = window.innerHeight;

    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();

    this.renderer.setSize(width, height);
  }

  render(): void {
    this.renderer.render(this.scene, this.camera);
  }

  add(object: THREE.Object3D): void {
    this.scene.add(object);
  }

  remove(object: THREE.Object3D): void {
    this.scene.remove(object);
  }

  getCanvas(): HTMLCanvasElement {
    return this.canvas;
  }

  dispose(): void {
    window.removeEventListener('resize', this.onResize.bind(this));
    this.renderer.dispose();
  }
}
