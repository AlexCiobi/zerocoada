import { defineConfig } from 'vite'
// permite citirea din ../shared în dev
export default defineConfig({ server: { fs: { allow: ['..'] } } })
