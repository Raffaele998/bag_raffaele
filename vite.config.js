import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],

  // Build output in cartella separata per non interferire con ExtJS
  build: {
    outDir: 'dist-react',
    emptyOutDir: true,
    // Genera file con nomi consistenti per facilità di integrazione
    rollupOptions: {
      output: {
        entryFileNames: 'assets/[name].js',
        chunkFileNames: 'assets/[name].js',
        assetFileNames: 'assets/[name].[ext]'
      }
    }
  },

  // Server di sviluppo
  server: {
    port: 5173,
    open: false,
    // Proxy per chiamate API al backend PHP
    proxy: {
      '/server': {
        target: 'http://localhost',
        changeOrigin: true
      }
    }
  },

  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src-react'),
      '@app': path.resolve(__dirname, './app'),
      '@lib': path.resolve(__dirname, './lib')
    }
  }
})
