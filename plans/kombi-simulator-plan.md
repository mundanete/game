# Kombi Simulator - Technical Architecture and Implementation Plan

## Executive Summary

A 3D first-person driving simulator featuring a South African-style minibus taxi (kombi/quantum). The game focuses on realistic vehicle physics and authentic township driving experience, with planned expansion into passenger management, cop encounters, bribery mechanics, and business progression.

**Core Technology Stack:**
- Babylon.js 7.x (3D rendering engine)
- Havok Physics (realistic vehicle dynamics)
- Vite (build tooling)
- TypeScript (type-safe development)
- GitHub Pages (static hosting)

---

## Table of Contents

1. [Project Vision](#1-project-vision)
2. [Technical Architecture](#2-technical-architecture)
3. [Vehicle Physics System](#3-vehicle-physics-system)
4. [Environment Design](#4-environment-design)
5. [Asset Strategy](#5-asset-strategy)
6. [Project Structure](#6-project-structure)
7. [Implementation Phases](#7-implementation-phases)
8. [GitHub Pages Deployment](#8-github-pages-deployment)
9. [Performance Optimization](#9-performance-optimization)
10. [Future Game Systems](#10-future-game-systems)
11. [Risks and Mitigations](#11-risks-and-mitigations)

---

## 1. Project Vision

### Game Concept
Drive a Toyota Quantum-style minibus taxi through South African township streets. Start as an unlicensed driver, dodge traffic cops, pay bribes when caught, and eventually earn enough to obtain a legitimate business license.

### MVP Focus
**Phase 1 priority: Nail the driving physics.**
- First-person cockpit view with functional dashboard
- Realistic heavy vehicle handling (minibus characteristics)
- Basic township environment to test driving
- Solid 60fps performance on mid-range hardware

### Visual References
- **Vehicle:** Toyota Quantum/HiAce 16-seater minibus
- **Environment:** South African township - dusty roads, informal settlements, busy streets
- **Aesthetic:** Realistic but optimized for web performance

---

## 2. Technical Architecture

### High-Level System Architecture

```mermaid
graph TB
    subgraph Core Engine
        BJS[Babylon.js Renderer]
        HAV[Havok Physics]
        ASSETS[Asset Manager]
    end
    
    subgraph Game Systems
        VEH[Vehicle Controller]
        CAM[Camera System]
        INPUT[Input Manager]
        AUDIO[Audio Manager]
        UI[UI System]
    end
    
    subgraph World
        ENV[Environment]
        TRAFFIC[Traffic System]
        AI[AI Agents]
    end
    
    subgraph Future Systems
        PASS[Passenger System]
        COP[Cop Encounters]
        ECON[Economy/Progression]
    end
    
    BJS --> VEH
    HAV --> VEH
    VEH --> CAM
    INPUT --> VEH
    VEH --> AUDIO
    ENV --> BJS
    TRAFFIC --> HAV
    AI --> TRAFFIC
    
    VEH -.-> PASS
    VEH -.-> COP
    PASS -.-> ECON
    COP -.-> ECON
```

### Technology Stack Deep Dive

#### Babylon.js 7.x
- **Why:** Industry-leading WebGL/WebGPU engine with excellent TypeScript support
- **Key Features Used:**
  - PBR materials for realistic vehicle rendering
  - Scene optimization tools (LOD, occlusion culling)
  - Built-in Havok physics integration
  - First-person camera with smooth controls
  - GUI system for dashboard instruments

#### Havok Physics
- **Why:** Professional-grade physics now free for Babylon.js
- **Vehicle Physics:** Raycast vehicle model for realistic wheel simulation
- **Key Capabilities:**
  - Accurate mass/inertia calculations for heavy minibus
  - Suspension simulation
  - Tire friction models
  - Collision detection for traffic/obstacles

#### Vite + TypeScript
- **Why:** Fast development iteration, type safety, modern tooling
- **Benefits:**
  - Hot module replacement for rapid testing
  - Tree-shaking for optimized bundles
  - Native ES modules support
  - Excellent Babylon.js compatibility

---

## 3. Vehicle Physics System

### Toyota Quantum Characteristics

```typescript
interface VehicleConfig {
  // Dimensions (approximate real values)
  length: 5.38;  // meters
  width: 1.88;   // meters  
  height: 2.28;  // meters
  wheelbase: 3.11; // meters
  
  // Mass properties
  mass: 2800;           // kg (loaded with passengers)
  massEmpty: 1980;      // kg
  centerOfMassHeight: 0.9; // meters (high, prone to roll)
  
  // Engine
  maxPower: 100;        // kW
  maxTorque: 260;       // Nm at 1200-3600 rpm
  
  // Performance
  topSpeed: 140;        // km/h
  acceleration0to100: 18; // seconds (slow, heavy)
}
```

### Physics Implementation Strategy

#### Raycast Vehicle Model
Havok's raycast vehicle is ideal for this project:

```mermaid
graph LR
    subgraph Vehicle Body
        CHASSIS[Chassis Rigid Body]
    end
    
    subgraph Wheel Simulation
        W1[Front Left Ray]
        W2[Front Right Ray]
        W3[Rear Left Ray]
        W4[Rear Right Ray]
    end
    
    subgraph Forces
        ENG[Engine Force]
        BRAKE[Brake Force]
        STEER[Steering Angle]
        SUSP[Suspension Force]
        FRIC[Tire Friction]
    end
    
    CHASSIS --> W1
    CHASSIS --> W2
    CHASSIS --> W3
    CHASSIS --> W4
    
    ENG --> W3
    ENG --> W4
    BRAKE --> W1
    BRAKE --> W2
    BRAKE --> W3
    BRAKE --> W4
    STEER --> W1
    STEER --> W2
    SUSP --> W1
    SUSP --> W2
    SUSP --> W3
    SUSP --> W4
```

#### Key Handling Characteristics to Simulate
1. **Heavy, sluggish acceleration** - Low power-to-weight ratio
2. **Body roll in corners** - High center of gravity
3. **Nose dive under braking** - Weight transfer
4. **Rear-wheel drive behavior** - Oversteer tendency when pushed
5. **Bouncy suspension** - Typical of loaded minibuses

### Input Mapping

```typescript
interface InputConfig {
  keyboard: {
    accelerate: ['W', 'ArrowUp'];
    brake: ['S', 'ArrowDown'];
    steerLeft: ['A', 'ArrowLeft'];
    steerRight: ['D', 'ArrowRight'];
    handbrake: ['Space'];
    horn: ['H'];
    lookBack: ['C'];
  };
  
  // Gamepad support (recommended for driving)
  gamepad: {
    accelerate: 'RightTrigger';
    brake: 'LeftTrigger';
    steering: 'LeftStickX';
    handbrake: 'A';
    horn: 'B';
    lookBack: 'RightStickClick';
  };
}
```

---

## 4. Environment Design

### Township Map Layout (MVP)

```mermaid
graph TB
    subgraph Main Road
        A[Taxi Rank - Start Point]
        B[Main Street]
        C[Traffic Circle]
        D[Shops Area]
    end
    
    subgraph Side Streets
        E[Residential Area 1]
        F[Residential Area 2]
        G[Market Area]
    end
    
    subgraph Features
        H[Traffic Lights x3]
        I[Stop Signs x5]
        J[Speed Bumps]
        K[Potholes]
    end
    
    A --> B
    B --> C
    C --> D
    B --> E
    C --> F
    D --> G
```

### Environment Elements

| Element | Purpose | Implementation |
|---------|---------|----------------|
| Roads | Driving surface | Heightmap or modeled mesh |
| Buildings | Visual context | Low-poly instanced meshes |
| Traffic Lights | Gameplay mechanic | State machine with timers |
| Stop Signs | Gameplay mechanic | Trigger zones |
| Pedestrians | Atmosphere/hazard | Animated sprites or low-poly |
| Other Vehicles | Traffic | AI pathfinding |
| Potholes | Handling challenge | Physics bumps |
| Dust/Particles | Atmosphere | Particle system |

### Lighting Setup
- **Fixed daytime** for MVP (11am-3pm sun angle)
- Single directional light (sun)
- Ambient light for shadow fill
- SSAO for depth perception
- Optional: Light probes for vehicle reflections

---

## 5. Asset Strategy

### 3D Model Sources

#### Vehicle (Kombi/Quantum)

**Option 1: Free Assets (Recommended for MVP)**
- Sketchfab (filter: Creative Commons, downloadable)
- TurboSquid (free section)
- Free3D.com
- Search terms: "minibus", "van", "hiace", "quantum", "taxi"

**Option 2: Paid Assets**
- CGTrader - Professional quality minibus models ($20-100)
- Unity Asset Store models (can be converted)

**Option 3: Custom Creation**
- Blender modeling (significant time investment)
- Commission from freelancer (Fiverr, Upwork)

**Interior Requirements:**
- Dashboard with speedometer mount point
- Steering wheel
- Rearview mirror
- Side mirrors
- Driver seat perspective point

#### Environment Assets

**Township Buildings:**
- KenShape or Asset Forge for quick low-poly buildings
- Sketchfab has South African/African building packs
- Kitbash approach: combine simple shapes

**Props:**
- Street signs
- Traffic lights (model or find free)
- Barriers/cones
- Market stalls
- Informal structures

**Terrain:**
- Procedural or heightmap-based
- Babylon.js terrain extension
- Road textures from Poly Haven (free PBR textures)

### Audio Assets

**Engine Sounds:**
- Freesound.org - Search "diesel engine", "van engine"
- Need: idle loop, acceleration layers, deceleration

**Ambient:**
- Township atmosphere: distant voices, dogs, music
- Traffic sounds
- Horn sounds (distinct taxi horn patterns)

**Recommended License-Free Sources:**
- Freesound.org (CC0/CC-BY)
- Zapsplat
- OpenGameArt

---

## 6. Project Structure

```
kombi-simulator/
├── src/
│   ├── main.ts                 # Entry point
│   ├── game/
│   │   ├── Game.ts            # Main game class
│   │   ├── GameState.ts       # State management
│   │   └── GameLoop.ts        # Update/render loop
│   ├── vehicle/
│   │   ├── VehicleController.ts    # Main vehicle class
│   │   ├── VehiclePhysics.ts       # Havok physics setup
│   │   ├── VehicleInput.ts         # Input handling
│   │   ├── VehicleAudio.ts         # Engine sounds
│   │   └── VehicleConfig.ts        # Tuning parameters
│   ├── camera/
│   │   ├── CameraController.ts     # Camera management
│   │   ├── FirstPersonCam.ts       # Cockpit view
│   │   └── ThirdPersonCam.ts       # Chase cam (optional)
│   ├── world/
│   │   ├── Environment.ts          # World setup
│   │   ├── Roads.ts               # Road network
│   │   ├── TrafficLight.ts        # Traffic light logic
│   │   └── Props.ts               # Static objects
│   ├── ui/
│   │   ├── Dashboard.ts           # In-car instruments
│   │   ├── HUD.ts                 # On-screen info
│   │   └── MenuSystem.ts          # Menus
│   ├── audio/
│   │   └── AudioManager.ts        # Sound management
│   ├── utils/
│   │   ├── AssetLoader.ts         # Asset management
│   │   ├── InputManager.ts        # Unified input
│   │   └── PerformanceMonitor.ts  # FPS/debug
│   └── types/
│       └── index.ts               # TypeScript interfaces
├── public/
│   ├── assets/
│   │   ├── models/               # GLB/GLTF files
│   │   ├── textures/             # Images
│   │   └── audio/                # Sound files
│   └── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
└── README.md
```

---

## 7. Implementation Phases

### Phase 1: Foundation (Core Driving)
**Goal:** Drivable vehicle in empty world

```
[ ] Project setup (Vite + TypeScript + Babylon.js)
[ ] Basic scene with ground plane
[ ] Havok physics initialization
[ ] Placeholder vehicle (box/primitive)
[ ] Raycast vehicle physics implementation
[ ] Basic keyboard controls
[ ] First-person camera attached to vehicle
[ ] Vehicle config tuning for minibus feel
[ ] Basic skybox/lighting
```

### Phase 2: Vehicle Polish
**Goal:** Realistic kombi driving experience

```
[ ] Import actual kombi 3D model
[ ] Vehicle interior setup
[ ] Dashboard UI (speedometer)
[ ] Steering wheel animation
[ ] Engine audio (idle, acceleration, decel)
[ ] Camera shake on rough terrain
[ ] Rearview mirror rendering
[ ] Gamepad support
```

### Phase 3: Environment MVP
**Goal:** Basic township to drive around

```
[ ] Road network (main loop + side streets)
[ ] Basic buildings (instanced low-poly)
[ ] Traffic lights (functional)
[ ] Stop signs
[ ] Speed bumps physics
[ ] Potholes
[ ] Ambient audio
[ ] Dust particle effects
```

### Phase 4: Traffic & Pedestrians
**Goal:** Living, breathing world

```
[ ] Simple AI vehicle pathfinding
[ ] AI traffic following roads
[ ] Traffic light adherence
[ ] Pedestrians (basic)
[ ] Collision responses
[ ] Other kombis on the road
```

### Phase 5: Core Game Loop (Future)
**Goal:** Basic gameplay systems

```
[ ] Passenger pickup/dropoff points
[ ] Money counter
[ ] Cop patrol AI
[ ] Basic cop encounter (pull over)
[ ] Simple bribe mechanic
[ ] Business license goal tracker
[ ] Save/load progress
```

### Phase 6: Polish & Expansion (Future)
**Goal:** Full game experience

```
[ ] Multiple routes
[ ] Passenger satisfaction
[ ] Vehicle upgrades
[ ] More complex bribe negotiation
[ ] Additional maps
[ ] Mobile controls
[ ] Leaderboards
```

---

## 8. GitHub Pages Deployment

### Vite Configuration for GitHub Pages

```typescript
// vite.config.ts
import { defineConfig } from 'vite';

export default defineConfig({
  base: '/game/', // Repository name
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    // Optimize chunk splitting for Babylon.js
    rollupOptions: {
      output: {
        manualChunks: {
          babylon: ['@babylonjs/core', '@babylonjs/loaders'],
          havok: ['@babylonjs/havok'],
        },
      },
    },
  },
  // Asset handling
  assetsInclude: ['**/*.glb', '**/*.gltf', '**/*.env'],
});
```

### GitHub Actions Workflow

```yaml
# .github/workflows/deploy.yml
name: Deploy to GitHub Pages

on:
  push:
    branches: [main]
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      
      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'npm'
          
      - name: Install dependencies
        run: npm ci
        
      - name: Build
        run: npm run build
        
      - name: Upload artifact
        uses: actions/upload-pages-artifact@v3
        with:
          path: dist

  deploy:
    needs: build
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - name: Deploy to GitHub Pages
        id: deployment
        uses: actions/deploy-pages@v4
```

### Asset Optimization for Web

1. **3D Models:**
   - Use GLB format (binary GLTF)
   - Compress with gltf-pipeline or glTF-Transform
   - Target < 5MB for main vehicle
   - Use Draco compression for meshes

2. **Textures:**
   - Use WebP or compressed JPG
   - Maximum 2K textures, 1K preferred
   - Use texture atlases where possible
   - Implement mipmaps

3. **Audio:**
   - Use MP3 or OGG format
   - Compress to 128kbps for effects
   - Loop points for engine sounds

---

## 9. Performance Optimization

### Target Performance
- 60 FPS on mid-range hardware (GTX 1060 / integrated recent)
- 30 FPS minimum on low-end (older integrated graphics)
- < 3 second initial load time
- < 100MB total asset size

### Optimization Strategies

#### Rendering
```typescript
// Scene optimization settings
scene.performancePriority = ScenePerformancePriority.BackwardCompatible;
scene.skipPointerMovePicking = true;
scene.autoClear = false; // If using skybox
scene.blockMaterialDirtyMechanism = true; // During load
```

#### Level of Detail (LOD)
- Vehicle: High detail cockpit, lower detail exterior
- Buildings: 3 LOD levels (50m, 100m, 200m)
- Merge static meshes
- Use instances for repeated objects

#### Physics Optimization
- Simplified collision meshes (convex hulls)
- Physics timestep: 60Hz fixed
- Deactivation thresholds for stopped objects
- Limited active physics bodies (nearby only)

#### Memory Management
- Dispose unused assets
- Texture compression
- Asset streaming for large maps (future)

### Debug Tools
```typescript
// Performance monitoring
scene.debugLayer.show();
engine.displayLoadingUI();

// FPS counter
scene.registerBeforeRender(() => {
  console.log(`FPS: ${engine.getFps().toFixed()}`);
});
```

---

## 10. Future Game Systems

### Passenger System Architecture

```mermaid
stateDiagram-v2
    [*] --> Waiting: Passenger Spawned
    Waiting --> Boarding: Kombi Stops
    Boarding --> Riding: Animation Complete
    Riding --> Requesting: Near Destination
    Requesting --> Exiting: Kombi Stops
    Exiting --> [*]: Paid
    
    Riding --> Angry: Missed Stop
    Angry --> Exiting: Force Stop
```

### Cop Encounter System

```mermaid
stateDiagram-v2
    [*] --> Patrol: Cop Spawned
    Patrol --> Suspicious: Violation Detected
    Suspicious --> Chase: Player Flees
    Suspicious --> PullOver: Player Stops
    Chase --> Busted: Caught
    Chase --> Escaped: Lost Cops
    PullOver --> Bribe: Negotiation
    Bribe --> Released: Bribe Accepted
    Bribe --> Busted: Refused/Failed
    Busted --> [*]: Fine Paid
    Released --> [*]: Continue
    Escaped --> [*]: Continue
```

### Violation Types
| Violation | Detection Method | Severity |
|-----------|------------------|----------|
| No License | Random check | High |
| Overloading | Visual + weight | Medium |
| Speeding | Speed zones | Low-Medium |
| Red Light | Traffic light triggers | Medium |
| Dangerous Driving | Collision events | High |
| Stop Sign | Trigger zones | Low |

### Economy Progression
```typescript
interface ProgressionConfig {
  startingMoney: 0;
  businessLicenseCost: 50000; // Rands
  
  incomePerPassenger: {
    short: 15,
    medium: 25,
    long: 40,
  };
  
  bribeCosts: {
    minor: [100, 300],
    moderate: [300, 800],
    severe: [500, 2000],
  };
  
  upgrades: [
    { name: 'Better Tires', cost: 2000, effect: 'handling' },
    { name: 'Louder Horn', cost: 500, effect: 'pedestrianClearance' },
    { name: 'AC', cost: 3000, effect: 'passengerSatisfaction' },
    { name: 'Music System', cost: 1500, effect: 'passengerSatisfaction' },
  ];
}
```

---

## 11. Risks and Mitigations

### Technical Risks

| Risk | Likelihood | Impact | Mitigation |
|------|------------|--------|------------|
| Vehicle physics feel wrong | Medium | High | Extensive tuning iteration; reference real videos |
| Performance issues on web | Medium | High | Early optimization; LOD; simplify if needed |
| Asset quality/availability | Medium | Medium | Multiple source options; placeholder approach |
| Havok learning curve | Low | Medium | Good documentation; Babylon.js community |
| GitHub Pages limitations | Low | Low | Static-only; no backend needed for MVP |

### Scope Risks

| Risk | Likelihood | Impact | Mitigation |
|------|------------|--------|------------|
| Feature creep | High | High | Strict MVP focus; defer game systems |
| Underestimating complexity | Medium | High | Phase-based approach; working prototype first |
| 3D modeling requirements | Medium | Medium | Source existing assets; don't build from scratch |

### Mitigations in Practice
1. **Prototype Early:** Get a box driving around before any polish
2. **Test Frequently:** Deploy to GitHub Pages with each phase
3. **Fallback Plans:** Simpler environment if performance issues
4. **Community Resources:** Babylon.js forum is very active

---

## Appendix A: Package.json Template

```json
{
  "name": "kombi-simulator",
  "version": "0.1.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc && vite build",
    "preview": "vite preview",
    "lint": "eslint src --ext .ts"
  },
  "dependencies": {
    "@babylonjs/core": "^7.0.0",
    "@babylonjs/loaders": "^7.0.0",
    "@babylonjs/havok": "^1.3.0",
    "@babylonjs/gui": "^7.0.0",
    "@babylonjs/inspector": "^7.0.0"
  },
  "devDependencies": {
    "typescript": "^5.3.0",
    "vite": "^5.0.0",
    "@types/node": "^20.0.0",
    "eslint": "^8.56.0",
    "@typescript-eslint/eslint-plugin": "^6.0.0",
    "@typescript-eslint/parser": "^6.0.0"
  }
}
```

---

## Appendix B: Useful References

### Babylon.js Resources
- [Vehicle Physics Tutorial](https://doc.babylonjs.com/features/featuresDeepDive/physics/havokPlugin)
- [First Person Camera](https://doc.babylonjs.com/features/featuresDeepDive/cameras/camera_introduction)
- [Performance Best Practices](https://doc.babylonjs.com/features/featuresDeepDive/scene/optimize_your_scene)

### South African Taxi Culture Research
- YouTube: Search "South African taxi rank", "minibus taxi driving"
- Reference videos for authentic horn patterns, driving style
- Township street layouts and typical scenery

### Similar Games for Inspiration
- Euro Truck Simulator 2 (cockpit UI, driving feel)
- Jalopy (vehicle maintenance, personality)
- Mini Motor Racing (arcade approach)
- Taxi Life (passenger mechanics)

---

## Summary

This plan outlines a phased approach to building a Kombi Simulator that prioritizes the core driving experience. By using Babylon.js with Havok physics and deploying to GitHub Pages, we create an accessible web-based game that can evolve from a driving prototype to a full simulation with passengers, cops, and progression.

**Immediate Next Steps:**
1. Initialize project with Vite + TypeScript + Babylon.js
2. Set up basic scene with Havok physics
3. Implement raycast vehicle with placeholder geometry
4. Tune physics for minibus handling
5. Add first-person camera
6. Deploy initial prototype to GitHub Pages

The focus on driving physics first ensures a solid foundation. Game systems (passengers, cops, economy) can be layered on top once the core experience feels right.
