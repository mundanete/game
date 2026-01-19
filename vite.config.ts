import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
  // Base path for GitHub Pages deployment (repository name)
  base: '/game/',
  
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src'),
    },
  },
  
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    // Optimize chunk splitting for Babylon.js
    rollupOptions: {
      output: {
        manualChunks: {
          'babylon-core': ['@babylonjs/core'],
          'babylon-loaders': ['@babylonjs/loaders'],
          'babylon-gui': ['@babylonjs/gui'],
          'havok': ['@babylonjs/havok'],
        },
      },
    },
    // Target modern browsers for better performance
    target: 'esnext',
    // Increase chunk size warning limit for game assets
    chunkSizeWarningLimit: 2000,
  },
  
  // Asset handling
  assetsInclude: ['**/*.glb', '**/*.gltf', '**/*.env', '**/*.hdr'],
  
  // Optimize dependencies
  optimizeDeps: {
    include: [
      '@babylonjs/core',
      '@babylonjs/loaders',
      '@babylonjs/gui',
      '@babylonjs/havok',
    ],
  },
  
  server: {
    port: 3000,
    open: true,
  },
  
  preview: {
    port: 4173,
  },
});
