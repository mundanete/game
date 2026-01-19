/**
 * Kombi Simulator Type Definitions
 */

import type { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { PhysicsBody } from '@babylonjs/core/Physics/v2/physicsBody';

/**
 * Vehicle configuration for the Kombi/Quantum minibus
 */
export interface VehicleConfig {
  // Dimensions (meters)
  dimensions: {
    length: number;
    width: number;
    height: number;
    wheelbase: number;
    trackWidth: number;
  };
  
  // Mass properties (kg)
  mass: {
    empty: number;
    loaded: number;
    centerOfMass: Vector3;
    centerOfMassOffset: Vector3;
  };
  
  // Engine properties
  engine: {
    maxPower: number;      // kW
    maxTorque: number;     // Nm
    maxRPM: number;
    idleRPM: number;
  };
  
  // Transmission
  transmission: {
    gearRatios: number[];
    finalDriveRatio: number;
    shiftTime: number;     // seconds
  };
  
  // Wheel properties
  wheels: {
    radius: number;        // meters
    width: number;         // meters
    friction: number;
    suspensionRestLength: number;
    suspensionStiffness: number;
    suspensionDamping: number;
    suspensionCompression: number;
    maxSuspensionTravel: number;
    rollInfluence: number;
  };
  
  // Steering
  steering: {
    maxAngle: number;      // radians
    speed: number;         // radians per second
    returnSpeed: number;   // radians per second
  };
  
  // Brakes
  brakes: {
    maxForce: number;
    handbrakeForce: number;
  };
  
  // Performance limits
  performance: {
    topSpeed: number;      // km/h
    maxReverseSpeed: number; // km/h
  };
}

/**
 * Input state for vehicle controls
 */
export interface VehicleInputState {
  throttle: number;        // 0 to 1
  brake: number;           // 0 to 1
  steering: number;        // -1 (left) to 1 (right)
  handbrake: boolean;
  horn: boolean;
  lookBack: boolean;
  gearUp: boolean;
  gearDown: boolean;
}

/**
 * Vehicle runtime state
 */
export interface VehicleState {
  speed: number;           // km/h
  rpm: number;
  gear: number;
  position: Vector3;
  rotation: Vector3;
  isGrounded: boolean;
  wheelStates: WheelState[];
}

/**
 * Individual wheel state
 */
export interface WheelState {
  index: number;
  isGrounded: boolean;
  suspensionLength: number;
  skidIntensity: number;
  rpm: number;
}

/**
 * Camera configuration
 */
export interface CameraConfig {
  firstPerson: {
    offset: Vector3;       // Position relative to vehicle
    fov: number;           // Field of view in radians
    lookSensitivity: number;
  };
  thirdPerson: {
    distance: number;
    height: number;
    lookAt: Vector3;
    fov: number;
  };
}

/**
 * Game state
 */
export type GameState = 
  | 'loading'
  | 'menu'
  | 'playing'
  | 'paused'
  | 'gameover';

/**
 * Input key bindings
 */
export interface KeyBindings {
  accelerate: string[];
  brake: string[];
  steerLeft: string[];
  steerRight: string[];
  handbrake: string[];
  horn: string[];
  lookBack: string[];
  toggleCamera: string[];
  pause: string[];
}

/**
 * Audio configuration
 */
export interface AudioConfig {
  engine: {
    idleVolume: number;
    maxVolume: number;
    minPitch: number;
    maxPitch: number;
  };
  ambient: {
    volume: number;
  };
  effects: {
    volume: number;
  };
}

/**
 * Performance settings
 */
export interface QualitySettings {
  shadowQuality: 'off' | 'low' | 'medium' | 'high';
  textureQuality: 'low' | 'medium' | 'high';
  drawDistance: number;
  antiAliasing: boolean;
  postProcessing: boolean;
  targetFPS: number;
}

/**
 * Physics world configuration
 */
export interface PhysicsConfig {
  gravity: Vector3;
  timeStep: number;        // Fixed timestep in seconds
  maxSubSteps: number;
}

/**
 * Loading progress callback
 */
export type LoadingProgressCallback = (progress: number, message: string) => void;

/**
 * Vehicle physics body with wheel info
 */
export interface VehiclePhysicsInfo {
  chassisBody: PhysicsBody;
  wheelMeshes: import('@babylonjs/core/Meshes/mesh').Mesh[];
  wheelBodies: PhysicsBody[];
}
