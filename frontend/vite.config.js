import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'
import { validatePublicEnvironment } from './config/deployment.js'

export default defineConfig(({ command, mode }) => {
  const root = fileURLToPath(new URL('.', import.meta.url))
  const hosted = command === 'build' && (process.env.VERCEL === '1' ||
    ['production', 'preview'].includes(process.env.VERCEL_ENV))
  const rawEnv = loadEnv(mode, root, 'VITE_')
const env = Object.fromEntries(
  Object.entries(rawEnv).filter(([k]) => !k.startsWith('VITE_VERCEL_'))
)
const apiUrl = validatePublicEnvironment(env, { hosted })

  return {
    plugins: [react()],
    // Expose only the validated API origin to browser code.
    envPrefix: [],
    define: { 'import.meta.env.VITE_API_URL': JSON.stringify(apiUrl) },
    server: {
      port: 5173,
      proxy: {
        '/api': {
          target: 'http://127.0.0.1:5000',
          changeOrigin: true,
        }
      }
    }
  }
})
