/**
 * Main Game class - orchestrates the Kombi Simulator
 */

import { Engine } from '@babylonjs/core/Engines/engine';
import { Scene } from '@babylonjs/core/scene';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { Color3, Color4 } from '@babylonjs/core/Maths/math.color';
import { HemisphericLight } from '@babylonjs/core/Lights/hemisphericLight';
import { DirectionalLight } from '@babylonjs/core/Lights/directionalLight';
import { ShadowGenerator } from '@babylonjs/core/Lights/Shadows/shadowGenerator';
import { HavokPlugin } from '@babylonjs/core/Physics/v2/Plugins/havokPlugin';
import HavokPhysics from '@babylonjs/havok';
import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { Texture } from '@babylonjs/core/Materials/Textures/texture';

import { VehicleController } from '../vehicle/VehicleController';
import { CameraController } from '../camera/CameraController';
import { InputManager } from '../utils/InputManager';
import { Dashboard } from '../ui/Dashboard';
import { AudioManager } from '../audio/AudioManager';

import type { GameState, LoadingProgressCallback, QualitySettings } from '../types';

// Required side effects for Babylon.js
import '@babylonjs/core/Physics/physicsEngineComponent';
import '@babylonjs/core/Lights/Shadows/shadowGeneratorSceneComponent';
import '@babylonjs/core/Materials/standardMaterial';
import '@babylonjs/core/Meshes/meshBuilder';

export class Game {
  private canvas: HTMLCanvasElement;
  private engine: Engine;
  private scene: Scene | null = null;
  private havokPlugin: HavokPlugin | null = null;
  
  private vehicleController: VehicleController | null = null;
  private cameraController: CameraController | null = null;
  private inputManager: InputManager | null = null;
  private dashboard: Dashboard | null = null;
  private audioManager: AudioManager | null = null;
  
  private shadowGenerator: ShadowGenerator | null = null;
  private sunLight: DirectionalLight | null = null;
  
  private gameState: GameState = 'loading';
  private isRunning = false;
  
  private qualitySettings: QualitySettings = {
    shadowQuality: 'medium',
    textureQuality: 'medium',
    drawDistance: 500,
    antiAliasing: true,
    postProcessing: false,
    targetFPS: 60,
  };
  
  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    
    // Initialize Babylon.js engine
    this.engine = new Engine(canvas, this.qualitySettings.antiAliasing, {
      preserveDrawingBuffer: true,
      stencil: true,
      antialias: this.qualitySettings.antiAliasing,
      powerPreference: 'high-performance',
    });
    
    // Handle window resize
    window.addEventListener('resize', () => {
      this.engine.resize();
    });
  }
  
  /**
   * Initialize the game - call this after construction
   */
  async initialize(onProgress?: LoadingProgressCallback): Promise<void> {
    try {
      onProgress?.(0, 'Initializing physics engine...');
      
      // Initialize Havok physics
      const havokInstance = await HavokPhysics();
      this.havokPlugin = new HavokPlugin(true, havokInstance);
      
      onProgress?.(20, 'Creating scene...');
      
      // Create the main scene
      this.scene = new Scene(this.engine);
      this.scene.clearColor = new Color4(0.529, 0.808, 0.922, 1); // Sky blue
      
      // Enable physics
      this.scene.enablePhysics(new Vector3(0, -9.81, 0), this.havokPlugin);
      
      onProgress?.(30, 'Setting up lighting...');
      
      // Setup lighting
      this.setupLighting();
      
      onProgress?.(40, 'Creating environment...');
      
      // Create ground and basic environment
      this.createEnvironment();
      
      onProgress?.(60, 'Initializing input system...');
      
      // Initialize input manager
      this.inputManager = new InputManager(this.canvas);
      
      onProgress?.(70, 'Creating vehicle...');
      
      // Create vehicle controller
      this.vehicleController = new VehicleController(this.scene, this.inputManager);
      await this.vehicleController.initialize();
      
      onProgress?.(85, 'Setting up camera...');
      
      // Create camera controller
      this.cameraController = new CameraController(
        this.scene,
        this.vehicleController.getVehicleMesh(),
        this.inputManager
      );
      
      onProgress?.(90, 'Initializing dashboard...');
      
      // Create dashboard UI
      this.dashboard = new Dashboard(this.scene);
      
      onProgress?.(95, 'Initializing audio...');
      
      // Create audio manager
      this.audioManager = new AudioManager(this.scene);
      
      onProgress?.(98, 'Finalizing...');
      
      // Optimize scene
      this.optimizeScene();
      
      this.gameState = 'playing';
      
      onProgress?.(100, 'Ready!');
      
    } catch (error) {
      console.error('Failed to initialize game:', error);
      throw error;
    }
  }
  
  /**
   * Setup scene lighting
   */
  private setupLighting(): void {
    if (!this.scene) return;
    
    // Ambient light for overall illumination
    const ambientLight = new HemisphericLight(
      'ambientLight',
      new Vector3(0, 1, 0),
      this.scene
    );
    ambientLight.intensity = 0.4;
    ambientLight.groundColor = new Color3(0.4, 0.35, 0.3); // Dusty ground bounce
    
    // Main sun light with shadows
    this.sunLight = new DirectionalLight(
      'sunLight',
      new Vector3(-0.5, -1, -0.5).normalize(),
      this.scene
    );
    this.sunLight.intensity = 1.2;
    this.sunLight.position = new Vector3(50, 100, 50);
    
    // Setup shadow generator
    if (this.qualitySettings.shadowQuality !== 'off') {
      const shadowMapSize = this.getShadowMapSize();
      this.shadowGenerator = new ShadowGenerator(shadowMapSize, this.sunLight);
      this.shadowGenerator.useBlurExponentialShadowMap = true;
      this.shadowGenerator.blurKernel = 32;
      this.shadowGenerator.depthScale = 50;
    }
  }
  
  /**
   * Get shadow map size based on quality settings
   */
  private getShadowMapSize(): number {
    switch (this.qualitySettings.shadowQuality) {
      case 'low': return 512;
      case 'medium': return 1024;
      case 'high': return 2048;
      default: return 1024;
    }
  }
  
  /**
   * Create the basic game environment
   */
  private createEnvironment(): void {
    if (!this.scene) return;
    
    // Create ground plane
    const ground = MeshBuilder.CreateGround(
      'ground',
      { width: 500, height: 500, subdivisions: 32 },
      this.scene
    );
    ground.receiveShadows = true;
    
    // Ground material
    const groundMaterial = new StandardMaterial('groundMaterial', this.scene);
    groundMaterial.diffuseColor = new Color3(0.6, 0.5, 0.4); // Dusty road color
    groundMaterial.specularColor = new Color3(0.1, 0.1, 0.1);
    
    // Create a simple checkerboard pattern for visual reference
    const groundTexture = new Texture(
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAYAAABytg0kAAAAEklEQVQIW2NkYGD4z8DAwMgAABQpAQFxRC5JAAAAAElFTkSuQmCC',
      this.scene
    );
    groundTexture.uScale = 100;
    groundTexture.vScale = 100;
    groundMaterial.diffuseTexture = groundTexture;
    
    ground.material = groundMaterial;
    
    // Add physics to ground
    ground.physicsBody?.setMassProperties({ mass: 0 });
    
    // Create some reference markers/cones to help judge speed and movement
    this.createReferenceMarkers();
    
    // Create simple road markings
    this.createRoadMarkings();
  }
  
  /**
   * Create reference markers around the environment
   */
  private createReferenceMarkers(): void {
    if (!this.scene) return;
    
    const markerMaterial = new StandardMaterial('markerMaterial', this.scene);
    markerMaterial.diffuseColor = new Color3(1, 0.5, 0);
    markerMaterial.emissiveColor = new Color3(0.3, 0.15, 0);
    
    // Create cones at regular intervals
    const positions = [
      new Vector3(20, 0, 0),
      new Vector3(40, 0, 0),
      new Vector3(60, 0, 0),
      new Vector3(80, 0, 0),
      new Vector3(100, 0, 0),
      new Vector3(-20, 0, 0),
      new Vector3(-40, 0, 0),
      new Vector3(0, 0, 20),
      new Vector3(0, 0, 40),
      new Vector3(0, 0, -20),
      new Vector3(0, 0, -40),
    ];
    
    positions.forEach((pos, index) => {
      const cone = MeshBuilder.CreateCylinder(
        `marker_${index}`,
        {
          diameterTop: 0,
          diameterBottom: 0.5,
          height: 1,
          tessellation: 8,
        },
        this.scene!
      );
      cone.position = pos.add(new Vector3(0, 0.5, 0));
      cone.material = markerMaterial;
      
      if (this.shadowGenerator) {
        this.shadowGenerator.addShadowCaster(cone);
      }
    });
  }
  
  /**
   * Create simple road markings for visual reference
   */
  private createRoadMarkings(): void {
    if (!this.scene) return;
    
    const roadMaterial = new StandardMaterial('roadMaterial', this.scene);
    roadMaterial.diffuseColor = new Color3(0.2, 0.2, 0.2); // Asphalt
    roadMaterial.specularColor = new Color3(0.05, 0.05, 0.05);
    
    // Main road strip
    const road = MeshBuilder.CreateGround(
      'road',
      { width: 10, height: 200 },
      this.scene
    );
    road.position.y = 0.01; // Slightly above ground to prevent z-fighting
    road.material = roadMaterial;
    
    // Road line material
    const lineMaterial = new StandardMaterial('lineMaterial', this.scene);
    lineMaterial.diffuseColor = new Color3(1, 1, 1);
    lineMaterial.emissiveColor = new Color3(0.2, 0.2, 0.2);
    
    // Center line dashes
    for (let z = -95; z < 100; z += 10) {
      const dash = MeshBuilder.CreateGround(
        `dash_${z}`,
        { width: 0.2, height: 3 },
        this.scene
      );
      dash.position.y = 0.02;
      dash.position.z = z;
      dash.material = lineMaterial;
    }
  }
  
  /**
   * Apply scene optimizations
   */
  private optimizeScene(): void {
    if (!this.scene) return;
    
    // Freeze materials that won't change
    this.scene.materials.forEach(mat => {
      if (mat instanceof StandardMaterial) {
        mat.freeze();
      }
    });
    
    // Enable auto-clear optimization if using solid skybox
    this.scene.autoClear = true;
    this.scene.autoClearDepthAndStencil = true;
    
    // Skip pointer move picking for better performance
    this.scene.skipPointerMovePicking = true;
    
    // Use deterministic lock step for physics
    this.scene.useConstantAnimationDeltaTime = true;
  }
  
  /**
   * Start the game loop
   */
  start(): void {
    if (this.isRunning) return;
    this.isRunning = true;
    
    this.engine.runRenderLoop(() => {
      this.update();
    });
  }
  
  /**
   * Stop the game loop
   */
  stop(): void {
    this.isRunning = false;
    this.engine.stopRenderLoop();
  }
  
  /**
   * Main update loop
   */
  private update(): void {
    if (!this.scene || this.gameState !== 'playing') {
      this.scene?.render();
      return;
    }
    
    // Get delta time
    const deltaTime = this.engine.getDeltaTime() / 1000;
    
    // Update input
    this.inputManager?.update();
    
    // Update vehicle
    this.vehicleController?.update(deltaTime);
    
    // Update camera
    this.cameraController?.update(deltaTime);
    
    // Update dashboard
    if (this.dashboard && this.vehicleController) {
      const vehicleState = this.vehicleController.getState();
      this.dashboard.update(vehicleState, deltaTime);
    }
    
    // Update audio
    if (this.audioManager && this.vehicleController) {
      const speed = this.vehicleController.getSpeed();
      const rpm = this.vehicleController.getRPM();
      const throttle = this.inputManager?.getThrottle() ?? 0;
      this.audioManager.update(speed, rpm, throttle);
      
      // Play horn if pressed
      if (this.inputManager?.isHornPressed()) {
        this.audioManager.playHorn();
      }
    }
    
    // Render
    this.scene.render();
  }
  
  /**
   * Get current FPS
   */
  getFPS(): number {
    return this.engine.getFps();
  }
  
  /**
   * Get vehicle speed in km/h
   */
  getVehicleSpeed(): number {
    return this.vehicleController?.getSpeed() ?? 0;
  }
  
  /**
   * Get game state
   */
  getGameState(): GameState {
    return this.gameState;
  }
  
  /**
   * Pause the game
   */
  pause(): void {
    if (this.gameState === 'playing') {
      this.gameState = 'paused';
    }
  }
  
  /**
   * Resume the game
   */
  resume(): void {
    if (this.gameState === 'paused') {
      this.gameState = 'playing';
    }
  }
  
  /**
   * Toggle pause state
   */
  togglePause(): void {
    if (this.gameState === 'playing') {
      this.pause();
    } else if (this.gameState === 'paused') {
      this.resume();
    }
  }
  
  /**
   * Get the shadow generator for adding shadow casters
   */
  getShadowGenerator(): ShadowGenerator | null {
    return this.shadowGenerator;
  }
  
  /**
   * Clean up resources
   */
  dispose(): void {
    this.stop();
    
    this.vehicleController?.dispose();
    this.cameraController?.dispose();
    this.inputManager?.dispose();
    this.dashboard?.dispose();
    this.audioManager?.dispose();
    
    this.scene?.dispose();
    this.engine.dispose();
  }
}
