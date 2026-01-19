/**
 * Vehicle Controller - handles kombi physics and control
 * Uses Havok raycast vehicle for realistic simulation
 */

import { Scene } from '@babylonjs/core/scene';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { Quaternion } from '@babylonjs/core/Maths/math.vector';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { PhysicsBody } from '@babylonjs/core/Physics/v2/physicsBody';
import { PhysicsAggregate } from '@babylonjs/core/Physics/v2/physicsAggregate';
import { PhysicsShapeType } from '@babylonjs/core/Physics/v2/IPhysicsEnginePlugin';

import { InputManager } from '../utils/InputManager';
import { VEHICLE_CONFIG } from './VehicleConfig';

import type { VehicleConfig, VehicleState } from '../types';

// Import side effects for physics
import '@babylonjs/core/Physics/v2/physicsEngineComponent';

export class VehicleController {
  private scene: Scene;
  private inputManager: InputManager;
  
  // Vehicle meshes
  private chassisMesh: Mesh | null = null;
  private wheelMeshes: Mesh[] = [];
  private interiorMesh: Mesh | null = null;
  private steeringWheelMesh: Mesh | null = null;
  
  // Physics
  private chassisBody: PhysicsBody | null = null;
  private chassisAggregate: PhysicsAggregate | null = null;
  
  // Vehicle state
  private currentSpeed = 0; // km/h
  private currentRPM = 0;
  private currentGear = 1;
  private engineForce = 0;
  private brakeForce = 0;
  private steeringAngle = 0;
  
  // Wheel info
  private readonly wheelPositions = [
    new Vector3(-0.85, 0.3, 1.4),   // Front left
    new Vector3(0.85, 0.3, 1.4),    // Front right
    new Vector3(-0.85, 0.3, -1.4),  // Rear left
    new Vector3(0.85, 0.3, -1.4),   // Rear right
  ];
  
  private wheelRotations: number[] = [0, 0, 0, 0];
  private wheelSuspension: number[] = [0, 0, 0, 0];
  
  private config: VehicleConfig;
  
  constructor(scene: Scene, inputManager: InputManager) {
    this.scene = scene;
    this.inputManager = inputManager;
    this.config = VEHICLE_CONFIG;
  }
  
  /**
   * Initialize the vehicle
   */
  async initialize(): Promise<void> {
    this.createChassis();
    this.createWheels();
    this.createInterior();
    this.setupPhysics();
  }
  
  /**
   * Create the main chassis mesh
   */
  private createChassis(): void {
    // Create a box approximating the Toyota Quantum shape
    // Dimensions: ~5.4m x 1.9m x 2.3m
    this.chassisMesh = MeshBuilder.CreateBox(
      'chassis',
      {
        width: this.config.dimensions.width,
        height: this.config.dimensions.height * 0.6, // Body height
        depth: this.config.dimensions.length,
      },
      this.scene
    );
    
    // Position chassis body above ground
    this.chassisMesh.position.y = 0.9;
    
    // Create material
    const chassisMaterial = new StandardMaterial('chassisMaterial', this.scene);
    chassisMaterial.diffuseColor = new Color3(1, 1, 1); // White (typical taxi color)
    chassisMaterial.specularColor = new Color3(0.3, 0.3, 0.3);
    this.chassisMesh.material = chassisMaterial;
    
    // Add roof section
    const roof = MeshBuilder.CreateBox(
      'roof',
      {
        width: this.config.dimensions.width - 0.1,
        height: this.config.dimensions.height * 0.3,
        depth: this.config.dimensions.length - 0.5,
      },
      this.scene
    );
    roof.position.y = this.config.dimensions.height * 0.45;
    roof.position.z = -0.1;
    roof.parent = this.chassisMesh;
    roof.material = chassisMaterial;
    
    // Add windshield area (darker)
    const windshield = MeshBuilder.CreateBox(
      'windshield',
      {
        width: this.config.dimensions.width - 0.2,
        height: 0.6,
        depth: 0.1,
      },
      this.scene
    );
    windshield.position.y = 0.5;
    windshield.position.z = this.config.dimensions.length / 2 - 0.1;
    windshield.parent = this.chassisMesh;
    
    const windshieldMaterial = new StandardMaterial('windshieldMaterial', this.scene);
    windshieldMaterial.diffuseColor = new Color3(0.1, 0.1, 0.15);
    windshieldMaterial.specularColor = new Color3(0.5, 0.5, 0.5);
    windshieldMaterial.alpha = 0.7;
    windshield.material = windshieldMaterial;
  }
  
  /**
   * Create wheel meshes
   */
  private createWheels(): void {
    const wheelMaterial = new StandardMaterial('wheelMaterial', this.scene);
    wheelMaterial.diffuseColor = new Color3(0.1, 0.1, 0.1);
    wheelMaterial.specularColor = new Color3(0.2, 0.2, 0.2);
    
    const hubMaterial = new StandardMaterial('hubMaterial', this.scene);
    hubMaterial.diffuseColor = new Color3(0.7, 0.7, 0.7);
    hubMaterial.specularColor = new Color3(0.5, 0.5, 0.5);
    
    for (let i = 0; i < 4; i++) {
      // Create wheel cylinder
      const wheel = MeshBuilder.CreateCylinder(
        `wheel_${i}`,
        {
          diameter: this.config.wheels.radius * 2,
          height: this.config.wheels.width,
          tessellation: 24,
        },
        this.scene
      );
      
      // Rotate to correct orientation (wheels are sideways)
      wheel.rotation.z = Math.PI / 2;
      
      // Position wheel
      wheel.position = this.wheelPositions[i]!.clone();
      wheel.material = wheelMaterial;
      
      // Add hub cap
      const hub = MeshBuilder.CreateCylinder(
        `hub_${i}`,
        {
          diameter: this.config.wheels.radius * 0.6,
          height: this.config.wheels.width + 0.02,
          tessellation: 16,
        },
        this.scene
      );
      hub.rotation.z = Math.PI / 2;
      hub.parent = wheel;
      hub.material = hubMaterial;
      
      this.wheelMeshes.push(wheel);
    }
  }
  
  /**
   * Create interior elements (dashboard, steering wheel)
   */
  private createInterior(): void {
    // Dashboard
    const dashboard = MeshBuilder.CreateBox(
      'dashboard',
      { width: 1.6, height: 0.3, depth: 0.4 },
      this.scene
    );
    dashboard.position = new Vector3(0, 0.6, 2.0);
    dashboard.parent = this.chassisMesh;
    
    const dashMaterial = new StandardMaterial('dashMaterial', this.scene);
    dashMaterial.diffuseColor = new Color3(0.15, 0.15, 0.15);
    dashboard.material = dashMaterial;
    
    // Steering wheel
    const steeringWheel = MeshBuilder.CreateTorus(
      'steeringWheel',
      { diameter: 0.4, thickness: 0.03, tessellation: 24 },
      this.scene
    );
    steeringWheel.rotation.x = Math.PI / 2 - 0.4; // Angled toward driver
    steeringWheel.position = new Vector3(-0.4, 0.75, 2.1);
    steeringWheel.parent = this.chassisMesh;
    
    const steeringMaterial = new StandardMaterial('steeringMaterial', this.scene);
    steeringMaterial.diffuseColor = new Color3(0.1, 0.1, 0.1);
    steeringWheel.material = steeringMaterial;
    
    // Store reference for animation
    this.steeringWheelMesh = steeringWheel;
    
    // Steering column
    const column = MeshBuilder.CreateCylinder(
      'steeringColumn',
      { diameter: 0.05, height: 0.3, tessellation: 8 },
      this.scene
    );
    column.rotation.x = Math.PI / 2 - 0.4;
    column.position = new Vector3(-0.4, 0.65, 2.0);
    column.parent = this.chassisMesh;
    column.material = steeringMaterial;
    
    this.interiorMesh = dashboard;
  }
  
  /**
   * Setup physics for the vehicle
   */
  private setupPhysics(): void {
    if (!this.chassisMesh) return;
    
    // Create physics aggregate for chassis
    this.chassisAggregate = new PhysicsAggregate(
      this.chassisMesh,
      PhysicsShapeType.BOX,
      {
        mass: this.config.mass.loaded,
        friction: 0.5,
        restitution: 0.1,
      },
      this.scene
    );
    
    this.chassisBody = this.chassisAggregate.body;
    
    // Set center of mass offset (higher for minibus = more body roll)
    // Note: In Havok, we adjust this through mass distribution
    this.chassisBody.setMassProperties({
      mass: this.config.mass.loaded,
      centerOfMass: this.config.mass.centerOfMassOffset,
      inertia: new Vector3(
        this.config.mass.loaded * 2.5,  // Roll inertia (x)
        this.config.mass.loaded * 1.0,  // Yaw inertia (y)
        this.config.mass.loaded * 3.0   // Pitch inertia (z)
      ),
    });
    
    // Set linear damping to simulate air resistance
    this.chassisBody.setLinearDamping(0.1);
    this.chassisBody.setAngularDamping(0.5);
    
    // Create ground detection for wheels
    this.setupGroundPlane();
  }
  
  /**
   * Setup ground plane physics
   */
  private setupGroundPlane(): void {
    // The ground should already have physics from the Game class
    // This is where we'd setup wheel raycasts in a full implementation
  }
  
  /**
   * Update vehicle physics and controls
   */
  update(deltaTime: number): void {
    if (!this.chassisBody || !this.chassisMesh) return;
    
    // Get input
    const throttle = this.inputManager.getThrottle();
    const brake = this.inputManager.getBrake();
    const steeringInput = this.inputManager.getSteering();
    const handbrake = this.inputManager.isHandbrakeEngaged();
    
    // Calculate speed (km/h)
    const velocity = this.chassisBody.getLinearVelocity();
    const forwardDir = this.chassisMesh.forward;
    const forwardVelocity = Vector3.Dot(velocity, forwardDir);
    this.currentSpeed = forwardVelocity * 3.6; // m/s to km/h
    
    // Update steering
    this.updateSteering(steeringInput, deltaTime);
    
    // Update engine
    this.updateEngine(throttle, brake, handbrake, deltaTime);
    
    // Apply forces
    this.applyForces(deltaTime);
    
    // Update wheel visuals
    this.updateWheels(deltaTime);
    
    // Update steering wheel rotation
    this.updateSteeringWheel();
  }
  
  /**
   * Update steering angle
   */
  private updateSteering(input: number, deltaTime: number): void {
    const targetAngle = input * this.config.steering.maxAngle;
    const steeringSpeed = input !== 0 
      ? this.config.steering.speed 
      : this.config.steering.returnSpeed;
    
    // Smoothly interpolate to target angle
    const diff = targetAngle - this.steeringAngle;
    const maxChange = steeringSpeed * deltaTime;
    
    if (Math.abs(diff) <= maxChange) {
      this.steeringAngle = targetAngle;
    } else {
      this.steeringAngle += Math.sign(diff) * maxChange;
    }
  }
  
  /**
   * Update engine force based on input
   */
  private updateEngine(
    throttle: number,
    brake: number,
    handbrake: boolean,
    _deltaTime: number
  ): void {
    const absSpeed = Math.abs(this.currentSpeed);
    
    // Calculate engine force
    // Minibus has low power-to-weight ratio
    const maxEngineForce = this.config.engine.maxTorque * 10; // Simplified
    
    // Reduce engine force at higher speeds
    const speedFactor = 1 - Math.min(absSpeed / this.config.performance.topSpeed, 1);
    
    if (throttle > 0) {
      // Forward
      this.engineForce = throttle * maxEngineForce * speedFactor;
    } else if (brake > 0 && this.currentSpeed < 5) {
      // Reverse (only when nearly stopped)
      this.engineForce = -brake * maxEngineForce * 0.5;
    } else {
      // Engine braking
      this.engineForce = -Math.sign(this.currentSpeed) * 500;
    }
    
    // Calculate brake force
    if (brake > 0 && this.currentSpeed > 2) {
      this.brakeForce = brake * this.config.brakes.maxForce;
    } else if (handbrake) {
      this.brakeForce = this.config.brakes.handbrakeForce;
    } else {
      this.brakeForce = 0;
    }
    
    // Simulate RPM
    this.currentRPM = this.config.engine.idleRPM + 
      (absSpeed / this.config.performance.topSpeed) * 
      (this.config.engine.maxRPM - this.config.engine.idleRPM);
  }
  
  /**
   * Apply physics forces to vehicle
   */
  private applyForces(_deltaTime: number): void {
    if (!this.chassisBody || !this.chassisMesh) return;
    
    const velocity = this.chassisBody.getLinearVelocity();
    const absSpeed = Math.abs(this.currentSpeed);
    
    // Get vehicle orientation vectors
    const forward = this.chassisMesh.forward.clone();
    const right = this.chassisMesh.right.clone();
    const up = this.chassisMesh.up.clone();
    
    // Apply engine force
    if (Math.abs(this.engineForce) > 0.1) {
      // Calculate steering-adjusted direction
      const steerFactor = Math.sin(this.steeringAngle) * 0.3;
      const driveDirection = forward.add(right.scale(steerFactor)).normalize();
      
      const forceVector = driveDirection.scale(this.engineForce);
      this.chassisBody.applyForce(forceVector, this.chassisMesh.position);
    }
    
    // Apply braking force
    if (this.brakeForce > 0 && absSpeed > 0.5) {
      const brakeVector = velocity.normalize().scale(-this.brakeForce);
      this.chassisBody.applyForce(brakeVector, this.chassisMesh.position);
    }
    
    // Apply lateral friction (prevents sliding)
    const lateralVelocity = right.scale(Vector3.Dot(velocity, right));
    const lateralFriction = lateralVelocity.scale(-this.config.wheels.friction * 2000);
    this.chassisBody.applyForce(lateralFriction, this.chassisMesh.position);
    
    // Apply steering torque
    if (absSpeed > 1 && Math.abs(this.steeringAngle) > 0.01) {
      const steerTorque = this.steeringAngle * absSpeed * 50;
      this.chassisBody.applyForce(
        right.scale(steerTorque),
        this.chassisMesh.position.add(forward.scale(2))
      );
      this.chassisBody.applyForce(
        right.scale(-steerTorque),
        this.chassisMesh.position.add(forward.scale(-2))
      );
    }
    
    // Downforce at speed (keeps vehicle planted)
    if (absSpeed > 20) {
      const downforce = up.scale(-absSpeed * 10);
      this.chassisBody.applyForce(downforce, this.chassisMesh.position);
    }
  }
  
  /**
   * Update wheel positions and rotations
   */
  private updateWheels(deltaTime: number): void {
    if (!this.chassisMesh) return;
    
    const wheelRotationSpeed = (this.currentSpeed / 3.6) / this.config.wheels.radius;
    
    for (let i = 0; i < this.wheelMeshes.length; i++) {
      const wheel = this.wheelMeshes[i];
      if (!wheel) continue;
      
      // Update wheel rotation (rolling)
      this.wheelRotations[i]! += wheelRotationSpeed * deltaTime;
      wheel.rotation.x = this.wheelRotations[i]!;
      
      // Apply steering to front wheels
      if (i < 2) {
        // Front wheels steer
        wheel.rotation.y = this.steeringAngle;
      }
      
      // Update wheel position relative to chassis
      const basePos = this.wheelPositions[i]!.clone();
      const worldPos = Vector3.TransformCoordinates(
        basePos,
        this.chassisMesh.getWorldMatrix()
      );
      
      // Simple suspension simulation
      // TODO: Implement proper raycast suspension
      const suspOffset = Math.sin(Date.now() / 100 + i) * 0.02 * Math.abs(this.currentSpeed / 50);
      wheel.position = worldPos.add(new Vector3(0, suspOffset - this.config.wheels.radius, 0));
      
      // Match chassis rotation for wheel orientation
      const chassisRotation = this.chassisMesh.rotationQuaternion || 
        Quaternion.FromEulerAngles(
          this.chassisMesh.rotation.x,
          this.chassisMesh.rotation.y,
          this.chassisMesh.rotation.z
        );
      
      // Combine with wheel's own rotation
      const wheelQuaternion = Quaternion.FromEulerAngles(
        this.wheelRotations[i]!,
        i < 2 ? this.steeringAngle : 0,
        Math.PI / 2
      );
      
      wheel.rotationQuaternion = chassisRotation.multiply(wheelQuaternion);
    }
  }
  
  /**
   * Update steering wheel rotation based on steering angle
   */
  private updateSteeringWheel(): void {
    if (!this.steeringWheelMesh) return;
    
    // Rotate steering wheel around its Z-axis (roll)
    // Steering wheel is angled, so we rotate around local Z
    // Max rotation: ~2.5 turns (900 degrees) for full lock
    const maxSteeringWheelRotation = Math.PI * 2.5; // ~900 degrees
    const normalizedSteering = this.steeringAngle / this.config.steering.maxAngle;
    const wheelRotation = normalizedSteering * maxSteeringWheelRotation;
    
    // Apply rotation (keep X rotation for angle, add Z rotation for steering)
    this.steeringWheelMesh.rotation.z = wheelRotation;
  }
  
  /**
   * Get the main vehicle mesh
   */
  getVehicleMesh(): Mesh | null {
    return this.chassisMesh;
  }
  
  /**
   * Get current speed in km/h
   */
  getSpeed(): number {
    return Math.round(this.currentSpeed);
  }
  
  /**
   * Get current RPM
   */
  getRPM(): number {
    return Math.round(this.currentRPM);
  }
  
  /**
   * Get current gear
   */
  getGear(): number {
    return this.currentGear;
  }
  
  /**
   * Get current steering angle
   */
  getSteeringAngle(): number {
    return this.steeringAngle;
  }
  
  /**
   * Get vehicle state for UI/telemetry
   */
  getState(): VehicleState {
    return {
      speed: this.currentSpeed,
      rpm: this.currentRPM,
      gear: this.currentGear,
      position: this.chassisMesh?.position.clone() ?? Vector3.Zero(),
      rotation: this.chassisMesh?.rotation.clone() ?? Vector3.Zero(),
      isGrounded: true, // TODO: Implement proper ground check
      wheelStates: this.wheelMeshes.map((_, i) => ({
        index: i,
        isGrounded: true,
        suspensionLength: this.wheelSuspension[i] ?? 0,
        skidIntensity: 0,
        rpm: this.wheelRotations[i] ?? 0,
      })),
    };
  }
  
  /**
   * Reset vehicle to starting position
   */
  reset(): void {
    if (!this.chassisMesh || !this.chassisBody) return;
    
    // Reset position and rotation
    this.chassisMesh.position = new Vector3(0, 1, 0);
    this.chassisMesh.rotation = new Vector3(0, 0, 0);
    this.chassisMesh.rotationQuaternion = null;
    
    // Reset physics
    this.chassisBody.setLinearVelocity(Vector3.Zero());
    this.chassisBody.setAngularVelocity(Vector3.Zero());
    
    // Reset state
    this.currentSpeed = 0;
    this.engineForce = 0;
    this.brakeForce = 0;
    this.steeringAngle = 0;
  }
  
  /**
   * Clean up resources
   */
  dispose(): void {
    this.chassisAggregate?.dispose();
    this.chassisMesh?.dispose();
    this.wheelMeshes.forEach(w => w.dispose());
    this.interiorMesh?.dispose();
  }
}
