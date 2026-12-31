import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// Exact repo casing matches GitHub Pages path:
// https://daniel-valdes-22.github.io/Caribbeans-Many-Islands/
export default defineConfig({
  base: '/Caribbeans-Many-Islands/',
  plugins: [react(), tailwindcss()],
  build: {
    outDir: 'dist',
    sourcemap: false,
    chunkSizeWarningLimit: 1200,
    modulePreload: {
      resolveDependencies(_filename, deps) {
        // Keep the lazy 3D chunk out of the initial HTML modulepreload graph
        // so non-WebGL devices and initial paint aren't blocked by Three.js.
        return deps.filter((dep) => !dep.includes('three-'));
      },
    },
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/three') || id.includes('node_modules/@react-three')) {
            return 'three';
          }
          if (id.includes('node_modules/framer-motion')) {
            return 'motion';
          }
          return undefined;
        },
      },
    },
  },
});
