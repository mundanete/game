/**
 * Camera Controller - handles first-person and third-person camera views
 */

import { Scene } from '@babylonjs/core/scene';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { UniversalCamera } from '@babylonjs/core/Cameras/universalCamera';
import { ArcRotateCamera } from '@babylonjs/core/Cameras/arcRotateCamera';
import { Mesh } from '@babylonjs/core/Meshes/mesh';

import { InputManager } from '../utils/InputManager';

import type { CameraConfig } from '../types';

export type CameraMode = 'first-person' | 'third-person';

export class CameraController {
  private scene: Scene;
  private targetMesh: Mesh;
  private inputManager: InputManager;
  
  private firstPersonCamera: UniversalCamera | null = null;
  private thirdPersonCamera: ArcRotateCamera | null = null;
  private activeCamera: UniversalCamera | ArcRotateCamera | null = null;
  
  private currentMode: CameraMode = 'first-person';
  private isLookingBack = false;
  
  // Camera smoothing
  private positionLerp = 0.1;
  private rotationLerp = 0.15;
  
  // First person camera offset (driver's head position)
  private readonly fpOffset = new Vector3(-0.4, 1.2, 1.8);
  
  // Third person camera settings
  private readonly tpDistance = 8;
  private readonly tpHeight = 3;
  
  private config: CameraConfig = {
    firstPerson: {
      offset: new Vector3(-0.4, 1.2, 1.8), // Left seat, head height, forward
      fov: 1.2, // ~70 degrees - realistic driving FOV
      lookSensitivity: 0.002,
    },
    thirdPerson: {
      distance: 10,
      height: 4,
      lookAt: new Vector3(0, 1, 0),
      fov: 1.0,
    },
  };
  
  constructor(scene: Scene, targetMesh: Mesh | null, inputManager: InputManager) {
    this.scene = scene;
    this.targetMesh = targetMesh!;
    this.inputManager = inputManager;
    
    // Setup camera toggle callback
    this.inputManager.onCameraToggle(() => this.toggleCamera());
    
    // Create cameras
    this.createFirstPersonCamera();
    this.createThirdPersonCamera();
    
    // Set initial camera
    this.setCamera('first-person');
  }
  
  /**
   * Create first-person (cockpit) camera
   */
  private createFirstPersonCamera(): void {
    this.firstPersonCamera = new UniversalCamera(
      'firstPersonCamera',
      this.config.firstPerson.offset.clone(),
      this.scene
    );
    
    this.firstPersonCamera.fov = this.config.firstPerson.fov;
    this.firstPersonCamera.minZ = 0.1;
    this.firstPersonCamera.maxZ = 1000;
    
    // Disable default controls (we handle movement through vehicle)
    this.firstPersonCamera.inputs.clear();
    
    // Set initial target
    this.firstPersonCamera.setTarget(
      this.config.firstPerson.offset.add(new Vector3(0, 0, 10))
    );
  }
  
  /**
   * Create third-person (chase) camera
   */
  private createThirdPersonCamera(): void {
    this.thirdPersonCamera = new ArcRotateCamera(
      'thirdPersonCamera',
      Math.PI, // Alpha - behind vehicle
      Math.PI / 4, // Beta - above
      this.config.thirdPerson.distance,
      Vector3.Zero(),
      this.scene
    );
    
    this.thirdPersonCamera.fov = this.config.thirdPerson.fov;
    this.thirdPersonCamera.minZ = 0.5;
    this.thirdPersonCamera.maxZ = 1000;
    
    // Limit camera angles
    this.thirdPersonCamera.lowerBetaLimit = 0.2;
    this.thirdPersonCamera.upperBetaLimit = Math.PI / 2.2;
    this.thirdPersonCamera.lowerRadiusLimit = 5;
    this.thirdPersonCamera.upperRadiusLimit = 20;
    
    // Allow user rotation with mouse
    this.thirdPersonCamera.attachControl(true);
  }
  
  /**
   * Set active camera mode
   */
  setCamera(mode: CameraMode): void {
    this.currentMode = mode;
    
    if (mode === 'first-person' && this.firstPersonCamera) {
      this.activeCamera = this.firstPersonCamera;
      this.scene.activeCamera = this.firstPersonCamera;
    } else if (mode === 'third-person' && this.thirdPersonCamera) {
      this.activeCamera = this.thirdPersonCamera;
      this.scene.activeCamera = this.thirdPersonCamera;
      this.thirdPersonCamera.attachControl(true);
    }
  }
  
  /**
   * Toggle between camera modes
   */
  toggleCamera(): void {
    if (this.currentMode === 'first-person') {
      this.setCamera('third-person');
    } else {
      this.setCamera('first-person');
    }
  }
  
  /**
   * Update camera position and rotation
   */
  update(deltaTime: number): void {
    if (!this.targetMesh) return;
    
    // Check look back state
    this.isLookingBack = this.inputManager.isLookingBack();
    
    if (this.currentMode === 'first-person') {
      this.updateFirstPerson(deltaTime);
    } else {
      this.updateThirdPerson(deltaTime);
    }
  }
  
  /**
   * Update first-person camera
   */
  private updateFirstPerson(deltaTime: number): void {
    if (!this.firstPersonCamera || !this.targetMesh) return;
    
    // Get vehicle transform
    const vehiclePosition = this.targetMesh.position.clone();
    const vehicleRotation = this.targetMesh.rotation.clone();
    
    // Calculate camera position in world space
    const offset = this.config.firstPerson.offset.clone();
    
    // If looking back, move camera to rear-view position
    if (this.isLookingBack) {
      offset.z = -offset.z + 0.5; // Flip to look backward
    }
    
    // Transform offset by vehicle rotation
    const rotationMatrix = this.targetMesh.getWorldMatrix();
    const worldOffset = Vector3.TransformCoordinates(
      offset,
      rotationMatrix
    );
    
    // Calculate target position
    const targetPosition = new Vector3(
      worldOffset.x,
      worldOffset.y,
      worldOffset.z
    );
    
    // Smooth camera position
    this.firstPersonCamera.position = Vector3.Lerp(
      this.firstPersonCamera.position,
      targetPosition,
      this.positionLerp * (deltaTime * 60)
    );
    
    // Calculate look target
    let lookDirection = this.targetMesh.forward.clone();
    if (this.isLookingBack) {
      lookDirection = lookDirection.scale(-1);
    }
    
    const lookTarget = this.firstPersonCamera.position.add(
      lookDirection.scale(10)
    );
    
    // Smooth look direction
    const currentTarget = this.firstPersonCamera.getTarget();
    const newTarget = Vector3.Lerp(
      currentTarget,
      lookTarget,
      this.rotationLerp * (deltaTime * 60)
    );
    
    this.firstPersonCamera.setTarget(newTarget);
    
    // Add slight head bob based on speed (optional, comment out if nauseating)
    // const speed = Math.abs(vehicleController?.getSpeed() ?? 0);
    // const bobAmount = Math.sin(Date.now() / 100) * 0.01 * (speed / 50);
    // this.firstPersonCamera.position.y += bobAmount;
  }
  
  /**
   * Update third-person camera
   */
  private updateThirdPerson(deltaTime: number): void {
    if (!this.thirdPersonCamera || !this.targetMesh) return;
    
    // Update target to follow vehicle
    const targetPosition = this.targetMesh.position.clone();
    targetPosition.y += this.config.thirdPerson.height / 2;
    
    // Smooth target following
    this.thirdPersonCamera.target = Vector3.Lerp(
      this.thirdPersonCamera.target,
      targetPosition,
      0.1 * (deltaTime * 60)
    );
    
    // Auto-rotate to follow vehicle heading (slowly)
    if (!this.isLookingBack) {
      const vehicleHeading = Math.atan2(
        this.targetMesh.forward.x,
        this.targetMesh.forward.z
      );
      
      // Smoothly rotate alpha to follow vehicle
      const alphaDiff = this.normalizeAngle(
        vehicleHeading + Math.PI - this.thirdPersonCamera.alpha
      );
      
      this.thirdPersonCamera.alpha += alphaDiff * 0.02 * (deltaTime * 60);
    }
  }
  
  /**
   * Normalize angle to -PI to PI
   */
  private normalizeAngle(angle: number): number {
    while (angle > Math.PI) angle -= 2 * Math.PI;
    while (angle < -Math.PI) angle += 2 * Math.PI;
    return angle;
  }
  
  /**
   * Get current camera mode
   */
  getMode(): CameraMode {
    return this.currentMode;
  }
  
  /**
   * Get active camera
   */
  getActiveCamera(): UniversalCamera | ArcRotateCamera | null {
    return this.activeCamera;
  }
  
  /**
   * Set camera sensitivity
   */
  setSensitivity(sensitivity: number): void {
    this.config.firstPerson.lookSensitivity = sensitivity;
  }
  
  /**
   * Set camera FOV
   */
  setFOV(fov: number): void {
    if (this.firstPersonCamera) {
      this.firstPersonCamera.fov = fov;
    }
    if (this.thirdPersonCamera) {
      this.thirdPersonCamera.fov = fov;
    }
  }
  
  /**
   * Clean up cameras
   */
  dispose(): void {
    this.firstPersonCamera?.dispose();
    this.thirdPersonCamera?.dispose();
  }
}
