# Kombi Simulator 🚐

A 3D first-person driving simulator featuring a South African-style minibus taxi (kombi/quantum). Drive through township streets, pick up passengers, dodge traffic cops, pay bribes, and work your way to becoming a legitimate licensed taxi operator.

## 🎮 Play Now

[Play Kombi Simulator](https://mundanete.github.io/game/)

## 🕹️ Controls

| Action | Keyboard | Gamepad |
|--------|----------|---------|
| Accelerate | W / ↑ | Right Trigger |
| Brake/Reverse | S / ↓ | Left Trigger |
| Steer Left | A / ← | Left Stick |
| Steer Right | D / → | Left Stick |
| Handbrake | Space | A Button |
| Horn | H | B Button |
| Look Back | C | Right Stick Click |
| Toggle Camera | V | - |
| Pause | Escape / P | Start |

## 🛠️ Technology Stack

- **[Babylon.js](https://www.babylonjs.com/)** - 3D rendering engine
- **[Havok Physics](https://www.havok.com/)** - Realistic vehicle physics
- **[Vite](https://vitejs.dev/)** - Fast build tooling
- **[TypeScript](https://www.typescriptlang.org/)** - Type-safe development
- **GitHub Pages** - Static hosting

## 🚀 Development

### Prerequisites

- Node.js 20+
- npm

### Setup

```bash
# Clone the repository
git clone https://github.com/mundanete/game.git
cd game

# Install dependencies
npm install

# Start development server
npm run dev
```

### Build

```bash
# Build for production
npm run build

# Preview production build
npm run preview
```

## 📁 Project Structure

```
kombi-simulator/
├── src/
│   ├── main.ts              # Entry point
│   ├── game/
│   │   └── Game.ts          # Main game class
│   ├── vehicle/
│   │   ├── VehicleController.ts  # Vehicle physics & control
│   │   └── VehicleConfig.ts      # Vehicle configuration
│   ├── camera/
│   │   └── CameraController.ts   # Camera system
│   ├── utils/
│   │   └── InputManager.ts       # Input handling
│   └── types/
│       └── index.ts              # TypeScript interfaces
├── public/
│   └── assets/              # Game assets (models, textures, audio)
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts
```

## 🎯 Roadmap

### Phase 1: Core Driving (Current)
- [x] Project setup with Babylon.js + Havok
- [x] Basic vehicle physics
- [x] First-person camera
- [x] Keyboard/gamepad controls
- [ ] Vehicle tuning for realistic minibus feel

### Phase 2: Environment
- [ ] Township map layout
- [ ] Road network
- [ ] Traffic lights and signs
- [ ] Basic buildings

### Phase 3: Traffic & Pedestrians
- [ ] AI traffic vehicles
- [ ] Pedestrians
- [ ] Collision handling

### Phase 4: Game Systems
- [ ] Passenger pickup/dropoff
- [ ] Money system
- [ ] Cop patrol AI
- [ ] Bribe mechanic
- [ ] Business license progression

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- Inspired by South African minibus taxi culture
- Built with the amazing Babylon.js community
- Havok Physics for realistic vehicle dynamics
