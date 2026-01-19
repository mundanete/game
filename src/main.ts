/**
 * Kombi Simulator - Main Entry Point
 * A 3D minibus taxi driving simulator
 */

import { Game } from './game/Game';

// DOM elements
const loadingScreen = document.getElementById('loading-screen');
const loadingBar = document.getElementById('loading-bar');
const loadingText = document.getElementById('loading-text');
const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;

if (!canvas) {
  throw new Error('Canvas element not found');
}

/**
 * Update loading progress UI
 */
function updateLoadingProgress(progress: number, message: string): void {
  if (loadingBar) {
    loadingBar.style.width = `${progress}%`;
  }
  if (loadingText) {
    loadingText.textContent = message;
  }
}

/**
 * Hide loading screen with fade animation
 */
function hideLoadingScreen(): void {
  if (loadingScreen) {
    loadingScreen.classList.add('hidden');
    // Remove from DOM after animation
    setTimeout(() => {
      loadingScreen.style.display = 'none';
    }, 500);
  }
}

/**
 * Show error message
 */
function showError(message: string): void {
  if (loadingText) {
    loadingText.textContent = `Error: ${message}`;
    loadingText.style.color = '#ff4444';
  }
  console.error('Game initialization error:', message);
}

/**
 * Main initialization
 */
async function main(): Promise<void> {
  console.log('🚐 Kombi Simulator - Starting...');
  
  try {
    // Create game instance
    const game = new Game(canvas);
    
    // Initialize with progress callback
    await game.initialize(updateLoadingProgress);
    
    // Hide loading screen
    hideLoadingScreen();
    
    // Start game loop
    game.start();
    
    // Setup debug info (development only)
    if (import.meta.env.DEV) {
      setupDebugUI(game);
    }
    
    console.log('🚐 Kombi Simulator - Ready!');
    console.log('Controls:');
    console.log('  W/↑ - Accelerate');
    console.log('  S/↓ - Brake/Reverse');
    console.log('  A/← - Steer Left');
    console.log('  D/→ - Steer Right');
    console.log('  Space - Handbrake');
    console.log('  V - Toggle Camera');
    console.log('  C - Look Back');
    console.log('  H - Horn');
    
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    showError(message);
    throw error;
  }
}

/**
 * Setup debug UI for development
 */
function setupDebugUI(game: Game): void {
  // Create debug overlay
  const debugDiv = document.createElement('div');
  debugDiv.id = 'debug-overlay';
  debugDiv.style.cssText = `
    position: fixed;
    top: 10px;
    left: 10px;
    background: rgba(0, 0, 0, 0.7);
    color: #00ff00;
    font-family: monospace;
    font-size: 14px;
    padding: 10px;
    border-radius: 4px;
    z-index: 1000;
    pointer-events: none;
  `;
  document.body.appendChild(debugDiv);
  
  // Update debug info
  const updateDebug = (): void => {
    const fps = game.getFPS().toFixed(0);
    const speed = game.getVehicleSpeed();
    const state = game.getGameState();
    
    debugDiv.innerHTML = `
      FPS: ${fps}<br>
      Speed: ${speed} km/h<br>
      State: ${state}<br>
      <br>
      <small>Press V to toggle camera</small>
    `;
    
    requestAnimationFrame(updateDebug);
  };
  
  updateDebug();
}

// Start the game
main().catch(console.error);
