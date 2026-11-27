import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'HUB_')
  const target = env.HUB_API_TARGET || 'http://127.0.0.1:8000'
  const proxy = { '/api': target, '/sanctum': target }
  return { plugins: [react()], server: { proxy }, preview: { proxy } }
})
