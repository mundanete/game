/**
 * Audio Manager - handles all game audio (engine sounds, ambient, effects)
 * Uses Web Audio API for dynamic sound playback
 */

import { Scene } from '@babylonjs/core/scene';
import { Sound } from '@babylonjs/core/Audio/sound';

import type { AudioConfig } from '../types';

export class AudioManager {
  private config: AudioConfig;
  
  // Audio context and sources
  private audioContext: AudioContext | null = null;
  private engineOscillator: OscillatorNode | null = null;
  private engineGainNode: GainNode | null = null;
  private engineFilterNode: BiquadFilterNode | null = null;
  
  // Audio state
  private currentRPM = 0;
  
  // Sound effects
  private hornSound: Sound | null = null;
  private brakeSound: Sound | null = null;
  
  // Master volume
  private masterVolume = 0.7;
  private engineEnabled = true;
  
  constructor(_scene: Scene, config?: Partial<AudioConfig>) {
    
    // Default audio config
    this.config = {
      engine: {
        idleVolume: 0.3,
        maxVolume: 0.6,
        minPitch: 80,
        maxPitch: 800,
      },
      ambient: {
        volume: 0.2,
      },
      effects: {
        volume: 0.5,
      },
      ...config,
    };
    
    // Initialize audio system
    this.initializeAudio();
  }
  
  /**
   * Initialize Web Audio API
   */
  private initializeAudio(): void {
    try {
      // Create audio context (will be resumed on user interaction)
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      
      // Create engine sound synthesizer
      this.createEngineSynthesizer();
      
      // Load sound effects (placeholder implementation)
      // In production, these would load actual audio files
      this.loadSoundEffects();
      
    } catch (error) {
      console.warn('Audio initialization failed:', error);
      this.engineEnabled = false;
    }
  }
  
  /**
   * Create synthesized engine sound
   * Uses oscillators to simulate diesel engine rumble
   */
  private createEngineSynthesizer(): void {
    if (!this.audioContext) return;
    
    // Create oscillator for engine base tone
    this.engineOscillator = this.audioContext.createOscillator();
    this.engineOscillator.type = 'sawtooth'; // Rough diesel sound
    this.engineOscillator.frequency.value = this.config.engine.minPitch;
    
    // Create filter for engine character
    this.engineFilterNode = this.audioContext.createBiquadFilter();
    this.engineFilterNode.type = 'lowpass';
    this.engineFilterNode.frequency.value = 400;
    this.engineFilterNode.Q.value = 1;
    
    // Create gain node for volume control
    this.engineGainNode = this.audioContext.createGain();
    this.engineGainNode.gain.value = 0;
    
    // Connect audio graph
    this.engineOscillator.connect(this.engineFilterNode);
    this.engineFilterNode.connect(this.engineGainNode);
    this.engineGainNode.connect(this.audioContext.destination);
    
    // Start oscillator (volume will be 0 until engine starts)
    this.engineOscillator.start();
  }
  
  /**
   * Load sound effect files
   */
  private loadSoundEffects(): void {
    // Note: In a production implementation, these would load actual audio files
    // For now, we'll create placeholder sounds or use synthesized effects
    
    // Horn sound could be loaded from: /assets/audio/horn.mp3
    // this.hornSound = new Sound('horn', '/assets/audio/horn.mp3', this.scene, null, {
    //   volume: this.config.effects.volume,
    //   loop: false,
    // });
    
    // For now, horn will be synthesized in playHorn()
  }
  
  /**
   * Update audio based on vehicle state
   */
  update(_speed: number, rpm: number, throttle: number): void {
    if (!this.engineEnabled || !this.audioContext) return;
    
    // Resume audio context on first user interaction (browser requirement)
    if (this.audioContext.state === 'suspended') {
      this.audioContext.resume();
    }
    
    // Update engine sound
    this.updateEngineSound(rpm, throttle);
  }
  
  /**
   * Update engine sound based on RPM and throttle
   */
  private updateEngineSound(rpm: number, throttle: number): void {
    if (!this.engineOscillator || !this.engineGainNode || !this.engineFilterNode) return;
    
    const currentTime = this.audioContext!.currentTime;
    
    // Smooth RPM transition
    const targetRPM = rpm;
    this.currentRPM += (targetRPM - this.currentRPM) * 0.1;
    
    // Calculate frequency based on RPM (diesel engine range)
    const minFreq = this.config.engine.minPitch;
    const maxFreq = this.config.engine.maxPitch;
    const rpmPercent = Math.min(this.currentRPM / 6000, 1);
    const frequency = minFreq + (maxFreq - minFreq) * rpmPercent;
    
    // Smooth frequency change
    this.engineOscillator.frequency.setTargetAtTime(
      frequency,
      currentTime,
      0.05
    );
    
    // Calculate volume based on throttle and RPM
    const baseVolume = this.config.engine.idleVolume;
    const maxVolume = this.config.engine.maxVolume;
    const throttleVolume = throttle * 0.4; // Throttle adds volume
    const rpmVolume = rpmPercent * 0.3; // RPM adds volume
    const targetVolume = Math.min(
      baseVolume + throttleVolume + rpmVolume,
      maxVolume
    ) * this.masterVolume;
    
    // Smooth volume transition
    this.engineGainNode.gain.setTargetAtTime(
      targetVolume,
      currentTime,
      0.1
    );
    
    // Adjust filter for engine character
    const filterFreq = 200 + (rpmPercent * 600); // Higher RPM = brighter sound
    this.engineFilterNode.frequency.setTargetAtTime(
      filterFreq,
      currentTime,
      0.05
    );
  }
  
  /**
   * Play horn sound
   */
  playHorn(): void {
    if (!this.audioContext || !this.engineEnabled) return;
    
    // Synthesize horn sound (two-tone)
    const currentTime = this.audioContext.currentTime;
    const duration = 0.3;
    
    // First tone (lower)
    const osc1 = this.audioContext.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.value = 400;
    
    // Second tone (higher)
    const osc2 = this.audioContext.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.value = 500;
    
    // Gain for horn
    const gainNode = this.audioContext.createGain();
    gainNode.gain.value = this.config.effects.volume * this.masterVolume * 0.3;
    gainNode.gain.setValueAtTime(gainNode.gain.value, currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, currentTime + duration);
    
    // Connect and play
    osc1.connect(gainNode);
    osc2.connect(gainNode);
    gainNode.connect(this.audioContext.destination);
    
    osc1.start(currentTime);
    osc2.start(currentTime);
    osc1.stop(currentTime + duration);
    osc2.stop(currentTime + duration);
  }
  
  /**
   * Play brake/skid sound
   */
  playBrakeSound(intensity: number): void {
    if (!this.audioContext || !this.engineEnabled) return;
    
    // Synthesize brake/skid sound
    const currentTime = this.audioContext.currentTime;
    const duration = 0.2;
    
    // Noise generator for skid
    const bufferSize = this.audioContext.sampleRate * duration;
    const buffer = this.audioContext.createBuffer(1, bufferSize, this.audioContext.sampleRate);
    const data = buffer.getChannelData(0);
    
    // Generate white noise
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * intensity;
    }
    
    const noiseSource = this.audioContext.createBufferSource();
    noiseSource.buffer = buffer;
    
    // Filter for tire sound
    const filter = this.audioContext.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 800;
    filter.Q.value = 1;
    
    const gainNode = this.audioContext.createGain();
    gainNode.gain.value = this.config.effects.volume * this.masterVolume * 0.2;
    
    noiseSource.connect(filter);
    filter.connect(gainNode);
    gainNode.connect(this.audioContext.destination);
    
    noiseSource.start(currentTime);
    noiseSource.stop(currentTime + duration);
  }
  
  /**
   * Set master volume
   */
  setMasterVolume(volume: number): void {
    this.masterVolume = Math.max(0, Math.min(1, volume));
  }
  
  /**
   * Get master volume
   */
  getMasterVolume(): number {
    return this.masterVolume;
  }
  
  /**
   * Enable or disable engine sound
   */
  setEngineEnabled(enabled: boolean): void {
    this.engineEnabled = enabled;
    
    if (!enabled && this.engineGainNode) {
      // Fade out
      const currentTime = this.audioContext!.currentTime;
      this.engineGainNode.gain.setTargetAtTime(0, currentTime, 0.1);
    }
  }
  
  /**
   * Check if audio is enabled
   */
  isEngineEnabled(): boolean {
    return this.engineEnabled;
  }
  
  /**
   * Mute all audio
   */
  mute(): void {
    this.setMasterVolume(0);
  }
  
  /**
   * Unmute audio
   */
  unmute(): void {
    this.setMasterVolume(0.7);
  }
  
  /**
   * Clean up audio resources
   */
  dispose(): void {
    if (this.engineOscillator) {
      try {
        this.engineOscillator.stop();
      } catch (e) {
        // Oscillator may already be stopped
      }
      this.engineOscillator = null;
    }
    
    if (this.audioContext) {
      this.audioContext.close();
      this.audioContext = null;
    }
    
    if (this.hornSound) {
      this.hornSound.dispose();
      this.hornSound = null;
    }
    
    if (this.brakeSound) {
      this.brakeSound.dispose();
      this.brakeSound = null;
    }
  }
}
