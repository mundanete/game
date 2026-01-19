/**
 * Input Manager - handles keyboard and gamepad input
 */

import type { KeyBindings, VehicleInputState } from '../types';

export class InputManager {
  private canvas: HTMLCanvasElement;
  private keysPressed: Set<string> = new Set();
  private gamepad: Gamepad | null = null;
  
  private readonly keyBindings: KeyBindings = {
    accelerate: ['KeyW', 'ArrowUp'],
    brake: ['KeyS', 'ArrowDown'],
    steerLeft: ['KeyA', 'ArrowLeft'],
    steerRight: ['KeyD', 'ArrowRight'],
    handbrake: ['Space'],
    horn: ['KeyH'],
    lookBack: ['KeyC'],
    toggleCamera: ['KeyV'],
    pause: ['Escape', 'KeyP'],
  };
  
  private vehicleInput: VehicleInputState = {
    throttle: 0,
    brake: 0,
    steering: 0,
    handbrake: false,
    horn: false,
    lookBack: false,
    gearUp: false,
    gearDown: false,
  };
  
  private onPauseCallback: (() => void) | null = null;
  private onCameraToggleCallback: (() => void) | null = null;
  
  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.setupEventListeners();
  }
  
  /**
   * Setup keyboard and gamepad event listeners
   */
  private setupEventListeners(): void {
    // Keyboard events
    window.addEventListener('keydown', this.onKeyDown.bind(this));
    window.addEventListener('keyup', this.onKeyUp.bind(this));
    
    // Gamepad events
    window.addEventListener('gamepadconnected', this.onGamepadConnected.bind(this));
    window.addEventListener('gamepaddisconnected', this.onGamepadDisconnected.bind(this));
    
    // Prevent default browser actions for game keys
    window.addEventListener('keydown', (e) => {
      if (this.isGameKey(e.code)) {
        e.preventDefault();
      }
    });
    
    // Focus handling
    this.canvas.addEventListener('click', () => {
      this.canvas.focus();
    });
    
    // Make canvas focusable
    this.canvas.tabIndex = 1;
  }
  
  /**
   * Check if a key is used by the game
   */
  private isGameKey(code: string): boolean {
    return Object.values(this.keyBindings).flat().includes(code);
  }
  
  /**
   * Handle key down events
   */
  private onKeyDown(event: KeyboardEvent): void {
    this.keysPressed.add(event.code);
    
    // Handle single-press actions
    if (this.keyBindings.pause.includes(event.code)) {
      this.onPauseCallback?.();
    }
    
    if (this.keyBindings.toggleCamera.includes(event.code)) {
      this.onCameraToggleCallback?.();
    }
  }
  
  /**
   * Handle key up events
   */
  private onKeyUp(event: KeyboardEvent): void {
    this.keysPressed.delete(event.code);
  }
  
  /**
   * Handle gamepad connected
   */
  private onGamepadConnected(event: GamepadEvent): void {
    console.log('Gamepad connected:', event.gamepad.id);
    this.gamepad = event.gamepad;
  }
  
  /**
   * Handle gamepad disconnected
   */
  private onGamepadDisconnected(event: GamepadEvent): void {
    console.log('Gamepad disconnected:', event.gamepad.id);
    if (this.gamepad?.index === event.gamepad.index) {
      this.gamepad = null;
    }
  }
  
  /**
   * Check if any key from a binding is pressed
   */
  private isKeyPressed(keys: string[]): boolean {
    return keys.some(key => this.keysPressed.has(key));
  }
  
  /**
   * Update input state - call once per frame
   */
  update(): void {
    // Update keyboard input
    this.updateKeyboardInput();
    
    // Update gamepad input (overrides keyboard if connected)
    this.updateGamepadInput();
  }
  
  /**
   * Update input state from keyboard
   */
  private updateKeyboardInput(): void {
    // Throttle/Brake
    this.vehicleInput.throttle = this.isKeyPressed(this.keyBindings.accelerate) ? 1 : 0;
    this.vehicleInput.brake = this.isKeyPressed(this.keyBindings.brake) ? 1 : 0;
    
    // Steering (-1 left, 1 right)
    let steeringInput = 0;
    if (this.isKeyPressed(this.keyBindings.steerLeft)) {
      steeringInput -= 1;
    }
    if (this.isKeyPressed(this.keyBindings.steerRight)) {
      steeringInput += 1;
    }
    this.vehicleInput.steering = steeringInput;
    
    // Other inputs
    this.vehicleInput.handbrake = this.isKeyPressed(this.keyBindings.handbrake);
    this.vehicleInput.horn = this.isKeyPressed(this.keyBindings.horn);
    this.vehicleInput.lookBack = this.isKeyPressed(this.keyBindings.lookBack);
  }
  
  /**
   * Update input state from gamepad
   */
  private updateGamepadInput(): void {
    // Get fresh gamepad state
    const gamepads = navigator.getGamepads();
    const gp = gamepads[this.gamepad?.index ?? 0];
    
    if (!gp) return;
    
    // Update gamepad reference
    this.gamepad = gp;
    
    // Triggers for throttle/brake (axis 2-5 or buttons 6-7 depending on browser)
    // Standard mapping: buttons[6] = LT, buttons[7] = RT
    const rightTrigger = gp.buttons[7]?.value ?? 0;
    const leftTrigger = gp.buttons[6]?.value ?? 0;
    
    if (rightTrigger > 0.1 || leftTrigger > 0.1) {
      this.vehicleInput.throttle = rightTrigger;
      this.vehicleInput.brake = leftTrigger;
    }
    
    // Left stick for steering
    const stickDeadzone = 0.15;
    const leftStickX = gp.axes[0] ?? 0;
    
    if (Math.abs(leftStickX) > stickDeadzone) {
      this.vehicleInput.steering = leftStickX;
    }
    
    // A button for handbrake (button 0)
    if (gp.buttons[0]?.pressed) {
      this.vehicleInput.handbrake = true;
    }
    
    // B button for horn (button 1)
    if (gp.buttons[1]?.pressed) {
      this.vehicleInput.horn = true;
    }
    
    // Right stick click for look back (button 11)
    if (gp.buttons[11]?.pressed) {
      this.vehicleInput.lookBack = true;
    }
    
    // Start button for pause (button 9)
    if (gp.buttons[9]?.pressed) {
      this.onPauseCallback?.();
    }
  }
  
  /**
   * Get current vehicle input state
   */
  getVehicleInput(): VehicleInputState {
    return { ...this.vehicleInput };
  }
  
  /**
   * Get raw steering value with smoothing applied
   */
  getSteering(): number {
    return this.vehicleInput.steering;
  }
  
  /**
   * Get throttle value (0-1)
   */
  getThrottle(): number {
    return this.vehicleInput.throttle;
  }
  
  /**
   * Get brake value (0-1)
   */
  getBrake(): number {
    return this.vehicleInput.brake;
  }
  
  /**
   * Check if handbrake is engaged
   */
  isHandbrakeEngaged(): boolean {
    return this.vehicleInput.handbrake;
  }
  
  /**
   * Check if horn is pressed
   */
  isHornPressed(): boolean {
    return this.vehicleInput.horn;
  }
  
  /**
   * Check if look back is active
   */
  isLookingBack(): boolean {
    return this.vehicleInput.lookBack;
  }
  
  /**
   * Set pause callback
   */
  onPause(callback: () => void): void {
    this.onPauseCallback = callback;
  }
  
  /**
   * Set camera toggle callback
   */
  onCameraToggle(callback: () => void): void {
    this.onCameraToggleCallback = callback;
  }
  
  /**
   * Check if a gamepad is connected
   */
  hasGamepad(): boolean {
    return this.gamepad !== null;
  }
  
  /**
   * Get key bindings for UI display
   */
  getKeyBindings(): KeyBindings {
    return { ...this.keyBindings };
  }
  
  /**
   * Clean up event listeners
   */
  dispose(): void {
    window.removeEventListener('keydown', this.onKeyDown.bind(this));
    window.removeEventListener('keyup', this.onKeyUp.bind(this));
    window.removeEventListener('gamepadconnected', this.onGamepadConnected.bind(this));
    window.removeEventListener('gamepaddisconnected', this.onGamepadDisconnected.bind(this));
  }
}
