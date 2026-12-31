import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  // The workspace keeps generated JavaScript beside maintained TypeScript.
  // Match the app config so library bundles never pick stale .js siblings.
  resolve: { extensions: ['.mjs', '.mts', '.ts', '.tsx', '.vue', '.js', '.jsx', '.json'] },
  plugins: [vue({
    // XAML-style bindings inside controls read the component setup state.
    features: { prodDevtools: true }
  })],
  build: {
    outDir: 'dist-lib',
    emptyOutDir: true,
    sourcemap: true,
    lib: {
      entry: {
        index: fileURLToPath(new URL('./src/index.ts', import.meta.url)),
        api: fileURLToPath(new URL('./src/api.ts', import.meta.url)),
        system: fileURLToPath(new URL('./src/system.ts', import.meta.url)),
        windowing: fileURLToPath(new URL('./src/windowing.ts', import.meta.url)),
        runtime: fileURLToPath(new URL('./src/runtime.ts', import.meta.url)),
        'system-accent-color': fileURLToPath(new URL('./src/systemAccentColor.ts', import.meta.url)),
        'startup-splash': fileURLToPath(new URL('./src/startupSplash.ts', import.meta.url)),
        'startup-splash-plugin': fileURLToPath(new URL('./src/startupSplashPlugin.ts', import.meta.url)),
      },
      formats: ['es'],
      fileName: (_format, entryName) => `${entryName}.js`,
      cssFileName: 'style'
    },
    rollupOptions: {
      external: ['vue', 'mathlive/ssr', 'rtf.js'],
      output: { exports: 'named' }
    }
  }
})
