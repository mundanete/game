/**
 * Dashboard UI - In-car instrument display
 * Shows speedometer, RPM, gear, and other vehicle telemetry
 */

import { Scene } from '@babylonjs/core/scene';
import { AdvancedDynamicTexture } from '@babylonjs/gui/2D/advancedDynamicTexture';
import { Rectangle } from '@babylonjs/gui/2D/controls/rectangle';
import { TextBlock } from '@babylonjs/gui/2D/controls/textBlock';
import { Ellipse } from '@babylonjs/gui/2D/controls/ellipse';
import { Line } from '@babylonjs/gui/2D/controls/line';
import { Control } from '@babylonjs/gui/2D/controls/control';

import type { VehicleState } from '../types';

export class Dashboard {
  private advancedTexture: AdvancedDynamicTexture;
  
  // UI Controls
  private speedText: TextBlock | null = null;
  private rpmText: TextBlock | null = null;
  private gearText: TextBlock | null = null;
  private speedNeedle: Line | null = null;
  private rpmNeedle: Line | null = null;
  
  // Dashboard state
  private currentSpeed = 0;
  private currentRPM = 0;
  private currentGear = 1;
  
  // Animation smoothing
  private speedLerp = 0.1;
  private rpmLerp = 0.15;
  
  constructor(_scene: Scene) {
    
    // Create fullscreen UI
    this.advancedTexture = AdvancedDynamicTexture.CreateFullscreenUI('DashboardUI');
    
    // Create dashboard elements
    this.createSpeedometer();
    this.createRPMMeter();
    this.createGearIndicator();
    this.createHUD();
  }
  
  /**
   * Create speedometer gauge
   */
  private createSpeedometer(): void {
    // Speedometer container (bottom-left)
    const container = new Rectangle('speedometerContainer');
    container.width = '200px';
    container.height = '200px';
    container.horizontalAlignment = Control.HORIZONTAL_ALIGNMENT_LEFT;
    container.verticalAlignment = Control.VERTICAL_ALIGNMENT_BOTTOM;
    container.left = 20;
    container.top = -20;
    container.background = 'rgba(0, 0, 0, 0.4)';
    container.cornerRadius = 100;
    container.thickness = 2;
    container.color = 'rgba(255, 255, 255, 0.3)';
    this.advancedTexture.addControl(container);
    
    // Gauge background circle
    const gauge = new Ellipse('speedGauge');
    gauge.width = '180px';
    gauge.height = '180px';
    gauge.color = 'rgba(255, 255, 255, 0.5)';
    gauge.thickness = 3;
    gauge.background = 'rgba(0, 0, 0, 0.2)';
    container.addControl(gauge);
    
    // Speed text (center)
    this.speedText = new TextBlock('speedText', '0');
    this.speedText.fontSize = 48;
    this.speedText.color = '#e8b923';
    this.speedText.fontWeight = 'bold';
    this.speedText.top = -10;
    container.addControl(this.speedText);
    
    // Speed unit label
    const unitLabel = new TextBlock('speedUnit', 'km/h');
    unitLabel.fontSize = 18;
    unitLabel.color = '#888';
    unitLabel.top = 30;
    container.addControl(unitLabel);
    
    // Create tick marks for speedometer (0-180 km/h)
    this.createGaugeTicks(container, 0, 180, 20, 80, 90, 'speed');
    
    // Speed needle
    this.speedNeedle = new Line('speedNeedle');
    this.speedNeedle.lineWidth = 4;
    this.speedNeedle.color = '#e8b923';
    this.speedNeedle.x1 = 0;
    this.speedNeedle.y1 = 0;
    this.speedNeedle.x2 = 0;
    this.speedNeedle.y2 = -70;
    container.addControl(this.speedNeedle);
    
    // Center dot
    const centerDot = new Ellipse('speedCenterDot');
    centerDot.width = '12px';
    centerDot.height = '12px';
    centerDot.background = '#e8b923';
    centerDot.thickness = 0;
    container.addControl(centerDot);
  }
  
  /**
   * Create RPM gauge
   */
  private createRPMMeter(): void {
    // RPM container (bottom-right)
    const container = new Rectangle('rpmContainer');
    container.width = '180px';
    container.height = '180px';
    container.horizontalAlignment = Control.HORIZONTAL_ALIGNMENT_RIGHT;
    container.verticalAlignment = Control.VERTICAL_ALIGNMENT_BOTTOM;
    container.left = -20;
    container.top = -20;
    container.background = 'rgba(0, 0, 0, 0.4)';
    container.cornerRadius = 90;
    container.thickness = 2;
    container.color = 'rgba(255, 255, 255, 0.3)';
    this.advancedTexture.addControl(container);
    
    // Gauge background
    const gauge = new Ellipse('rpmGauge');
    gauge.width = '160px';
    gauge.height = '160px';
    gauge.color = 'rgba(255, 255, 255, 0.5)';
    gauge.thickness = 2;
    gauge.background = 'rgba(0, 0, 0, 0.2)';
    container.addControl(gauge);
    
    // RPM text
    this.rpmText = new TextBlock('rpmText', '0');
    this.rpmText.fontSize = 36;
    this.rpmText.color = '#ffffff';
    this.rpmText.fontWeight = 'bold';
    this.rpmText.top = -10;
    container.addControl(this.rpmText);
    
    // RPM label
    const label = new TextBlock('rpmLabel', 'RPM x100');
    label.fontSize = 14;
    label.color = '#888';
    label.top = 25;
    container.addControl(label);
    
    // Create tick marks (0-6000 RPM, show as 0-60)
    this.createGaugeTicks(container, 0, 60, 10, 70, 80, 'rpm');
    
    // RPM needle
    this.rpmNeedle = new Line('rpmNeedle');
    this.rpmNeedle.lineWidth = 3;
    this.rpmNeedle.color = '#ffffff';
    this.rpmNeedle.x1 = 0;
    this.rpmNeedle.y1 = 0;
    this.rpmNeedle.x2 = 0;
    this.rpmNeedle.y2 = -60;
    container.addControl(this.rpmNeedle);
    
    // Red line zone (above 4500 RPM = 45 on gauge)
    const redZone = new Ellipse('redZone');
    redZone.width = '165px';
    redZone.height = '165px';
    redZone.color = 'rgba(255, 0, 0, 0.3)';
    redZone.thickness = 8;
    redZone.background = 'transparent';
    container.addControl(redZone);
    
    // Center dot
    const centerDot = new Ellipse('rpmCenterDot');
    centerDot.width = '10px';
    centerDot.height = '10px';
    centerDot.background = '#ffffff';
    centerDot.thickness = 0;
    container.addControl(centerDot);
  }
  
  /**
   * Create gauge tick marks
   */
  private createGaugeTicks(
    container: Rectangle,
    minValue: number,
    maxValue: number,
    step: number,
    radius: number,
    outerRadius: number,
    type: 'speed' | 'rpm'
  ): void {
    const range = maxValue - minValue;
    const angleRange = 270; // degrees (gauge arc)
    const startAngle = -225; // Start from bottom-left
    
    for (let value = minValue; value <= maxValue; value += step) {
      const percent = (value - minValue) / range;
      const angle = startAngle + (angleRange * percent);
      const angleRad = (angle * Math.PI) / 180;
      
      // Create tick mark
      const tick = new Line(`${type}Tick${value}`);
      tick.lineWidth = value % (step * 2) === 0 ? 2 : 1;
      tick.color = value >= maxValue * 0.9 ? '#ff4444' : 'rgba(255, 255, 255, 0.5)';
      
      tick.x1 = Math.cos(angleRad) * radius;
      tick.y1 = Math.sin(angleRad) * radius;
      tick.x2 = Math.cos(angleRad) * outerRadius;
      tick.y2 = Math.sin(angleRad) * outerRadius;
      
      container.addControl(tick);
      
      // Add labels for major ticks
      if (value % (step * 2) === 0) {
        const label = new TextBlock(`${type}Label${value}`, value.toString());
        label.fontSize = 12;
        label.color = 'rgba(255, 255, 255, 0.7)';
        const labelRadius = outerRadius + 15;
        label.left = Math.cos(angleRad) * labelRadius;
        label.top = Math.sin(angleRad) * labelRadius;
        container.addControl(label);
      }
    }
  }
  
  /**
   * Create gear indicator
   */
  private createGearIndicator(): void {
    const container = new Rectangle('gearContainer');
    container.width = '100px';
    container.height = '120px';
    container.horizontalAlignment = Control.HORIZONTAL_ALIGNMENT_CENTER;
    container.verticalAlignment = Control.VERTICAL_ALIGNMENT_BOTTOM;
    container.top = -30;
    container.background = 'rgba(0, 0, 0, 0.5)';
    container.cornerRadius = 10;
    container.thickness = 2;
    container.color = 'rgba(255, 255, 255, 0.3)';
    this.advancedTexture.addControl(container);
    
    // Gear label
    const label = new TextBlock('gearLabel', 'GEAR');
    label.fontSize = 14;
    label.color = '#888';
    label.top = -40;
    container.addControl(label);
    
    // Current gear
    this.gearText = new TextBlock('gearText', '1');
    this.gearText.fontSize = 56;
    this.gearText.color = '#e8b923';
    this.gearText.fontWeight = 'bold';
    this.gearText.top = 5;
    container.addControl(this.gearText);
  }
  
  /**
   * Create HUD overlays (speed, notifications, etc.)
   */
  private createHUD(): void {
    // Top-center info panel
    const infoPanel = new Rectangle('infoPanel');
    infoPanel.width = '300px';
    infoPanel.height = '60px';
    infoPanel.horizontalAlignment = Control.HORIZONTAL_ALIGNMENT_CENTER;
    infoPanel.verticalAlignment = Control.VERTICAL_ALIGNMENT_TOP;
    infoPanel.top = 20;
    infoPanel.background = 'rgba(0, 0, 0, 0.3)';
    infoPanel.cornerRadius = 8;
    infoPanel.thickness = 0;
    this.advancedTexture.addControl(infoPanel);
    
    // Game title
    const title = new TextBlock('gameTitle', 'KOMBI SIMULATOR');
    title.fontSize = 20;
    title.color = '#e8b923';
    title.fontWeight = 'bold';
    title.top = -10;
    infoPanel.addControl(title);
    
    // Hint text
    const hint = new TextBlock('hint', 'Press V to toggle camera');
    hint.fontSize = 12;
    hint.color = '#888';
    hint.top = 15;
    infoPanel.addControl(hint);
  }
  
  /**
   * Update dashboard with current vehicle state
   */
  update(vehicleState: VehicleState, _deltaTime: number): void {
    // Smooth speed transition
    const targetSpeed = Math.abs(vehicleState.speed);
    this.currentSpeed += (targetSpeed - this.currentSpeed) * this.speedLerp;
    
    // Smooth RPM transition
    const targetRPM = vehicleState.rpm;
    this.currentRPM += (targetRPM - this.currentRPM) * this.rpmLerp;
    
    // Update gear (instant)
    this.currentGear = vehicleState.gear;
    
    // Update UI elements
    this.updateSpeedometer();
    this.updateRPM();
    this.updateGear();
  }
  
  /**
   * Update speedometer needle and text
   */
  private updateSpeedometer(): void {
    if (!this.speedText || !this.speedNeedle) return;
    
    // Update speed text
    this.speedText.text = Math.round(this.currentSpeed).toString();
    
    // Update needle rotation (0-180 km/h -> -225 to 45 degrees)
    const maxSpeed = 180;
    const speedPercent = Math.min(this.currentSpeed / maxSpeed, 1);
    const angleRange = 270; // -225 to 45 degrees
    const startAngle = -225;
    const angle = startAngle + (angleRange * speedPercent);
    const angleRad = (angle * Math.PI) / 180;
    
    // Calculate needle end position
    const needleLength = 70;
    this.speedNeedle.x2 = Math.cos(angleRad) * needleLength;
    this.speedNeedle.y2 = Math.sin(angleRad) * needleLength;
    
    // Change color based on speed
    if (this.currentSpeed > 100) {
      this.speedText.color = '#ff4444';
    } else if (this.currentSpeed > 60) {
      this.speedText.color = '#ffa500';
    } else {
      this.speedText.color = '#e8b923';
    }
  }
  
  /**
   * Update RPM meter needle and text
   */
  private updateRPM(): void {
    if (!this.rpmText || !this.rpmNeedle) return;
    
    // Update RPM text (display as hundreds)
    const rpmHundreds = Math.round(this.currentRPM / 100);
    this.rpmText.text = rpmHundreds.toString();
    
    // Update needle rotation (0-6000 RPM -> -225 to 45 degrees)
    const maxRPM = 6000;
    const rpmPercent = Math.min(this.currentRPM / maxRPM, 1);
    const angleRange = 270;
    const startAngle = -225;
    const angle = startAngle + (angleRange * rpmPercent);
    const angleRad = (angle * Math.PI) / 180;
    
    // Calculate needle end position
    const needleLength = 60;
    this.rpmNeedle.x2 = Math.cos(angleRad) * needleLength;
    this.rpmNeedle.y2 = Math.sin(angleRad) * needleLength;
    
    // Change color in red zone (above 4500 RPM)
    if (this.currentRPM > 4500) {
      this.rpmText.color = '#ff4444';
      this.rpmNeedle.color = '#ff4444';
    } else {
      this.rpmText.color = '#ffffff';
      this.rpmNeedle.color = '#ffffff';
    }
  }
  
  /**
   * Update gear indicator
   */
  private updateGear(): void {
    if (!this.gearText) return;
    
    // Display gear (N for neutral, R for reverse)
    if (this.currentGear === 0) {
      this.gearText.text = 'N';
    } else if (this.currentGear < 0) {
      this.gearText.text = 'R';
    } else {
      this.gearText.text = this.currentGear.toString();
    }
  }
  
  /**
   * Show a notification message
   */
  showNotification(message: string, duration: number = 3000): void {
    const notification = new Rectangle('notification');
    notification.width = '400px';
    notification.height = '60px';
    notification.horizontalAlignment = Control.HORIZONTAL_ALIGNMENT_CENTER;
    notification.verticalAlignment = Control.VERTICAL_ALIGNMENT_TOP;
    notification.top = 100;
    notification.background = 'rgba(232, 185, 35, 0.9)';
    notification.cornerRadius = 10;
    notification.thickness = 0;
    this.advancedTexture.addControl(notification);
    
    const text = new TextBlock('notificationText', message);
    text.fontSize = 18;
    text.color = '#1a1a2e';
    text.fontWeight = 'bold';
    notification.addControl(text);
    
    // Auto-remove after duration
    setTimeout(() => {
      this.advancedTexture.removeControl(notification);
    }, duration);
  }
  
  /**
   * Set dashboard visibility
   */
  setVisible(visible: boolean): void {
    this.advancedTexture.rootContainer.isVisible = visible;
  }
  
  /**
   * Clean up resources
   */
  dispose(): void {
    this.advancedTexture.dispose();
  }
}
