/**
 * Vehicle Configuration for Toyota Quantum-style Kombi
 * Based on real-world specifications
 */

import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { VehicleConfig } from '../types';

/**
 * Default configuration for a Toyota Quantum-style minibus taxi
 * Tuned for realistic but fun driving feel
 */
export const VEHICLE_CONFIG: VehicleConfig = {
  // Real Toyota Quantum dimensions (approximately)
  dimensions: {
    length: 5.38,      // meters
    width: 1.88,       // meters
    height: 2.28,      // meters (high roof)
    wheelbase: 3.11,   // meters
    trackWidth: 1.62,  // meters
  },
  
  // Mass properties
  mass: {
    empty: 1980,       // kg (kerb weight)
    loaded: 2800,      // kg (with 14-16 passengers)
    // Center of mass offset - high for minibus (causes body roll)
    centerOfMass: new Vector3(0, 0.4, 0.2),
    get centerOfMassOffset() {
      return this.centerOfMass;
    },
  },
  
  // Engine: 2.5L Diesel D-4D (typical)
  engine: {
    maxPower: 100,     // kW @ 3600 rpm
    maxTorque: 260,    // Nm @ 1200-3600 rpm
    maxRPM: 4500,
    idleRPM: 750,
  },
  
  // 5-speed manual transmission
  transmission: {
    gearRatios: [
      0,      // Neutral
      3.6,    // 1st
      2.1,    // 2nd
      1.4,    // 3rd
      1.0,    // 4th
      0.8,    // 5th
      -3.2,   // Reverse
    ],
    finalDriveRatio: 4.1,
    shiftTime: 0.3,   // seconds
  },
  
  // Wheel specifications (typical 15" steel wheels)
  wheels: {
    radius: 0.35,      // meters (~15" wheel + tire)
    width: 0.2,        // meters
    friction: 1.0,     // Friction coefficient
    
    // Suspension (typical minibus - softer for comfort)
    suspensionRestLength: 0.25,
    suspensionStiffness: 35,     // Softer than sports car
    suspensionDamping: 4.0,
    suspensionCompression: 2.0,
    maxSuspensionTravel: 0.2,
    
    // Roll influence (higher = more body roll)
    rollInfluence: 0.3,
  },
  
  // Steering
  steering: {
    maxAngle: 0.6,        // radians (~35 degrees)
    speed: 2.5,           // radians per second
    returnSpeed: 4.0,     // faster return to center
  },
  
  // Brakes
  brakes: {
    maxForce: 15000,      // Newtons
    handbrakeForce: 8000, // Newtons (rear wheels only)
  },
  
  // Performance limits
  performance: {
    topSpeed: 140,        // km/h (governed)
    maxReverseSpeed: 30,  // km/h
  },
};

/**
 * Alternative config for empty kombi (different handling)
 */
export const VEHICLE_CONFIG_EMPTY: VehicleConfig = {
  ...VEHICLE_CONFIG,
  mass: {
    empty: 1980,
    loaded: 2100, // Just driver + few passengers
    centerOfMass: new Vector3(0, 0.35, 0.3),
    get centerOfMassOffset() {
      return this.centerOfMass;
    },
  },
  wheels: {
    ...VEHICLE_CONFIG.wheels,
    suspensionStiffness: 30, // Feels bouncier when empty
  },
};

/**
 * Racing/upgraded config for fun arcade mode
 */
export const VEHICLE_CONFIG_UPGRADED: VehicleConfig = {
  ...VEHICLE_CONFIG,
  engine: {
    maxPower: 150,
    maxTorque: 350,
    maxRPM: 5000,
    idleRPM: 800,
  },
  performance: {
    topSpeed: 180,
    maxReverseSpeed: 40,
  },
  brakes: {
    maxForce: 20000,
    handbrakeForce: 12000,
  },
};
