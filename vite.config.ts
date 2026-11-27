import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig(({ mode }) => {
  const key = loadEnv(mode, process.cwd(), 'VITE_SUPABASE_').VITE_SUPABASE_ANON_KEY?.trim()
  if (key && !key.startsWith('sb_publishable_')) {
    let role: unknown
    try {
      role = JSON.parse(Buffer.from(key.split('.')[1] ?? '', 'base64url').toString()).role
    } catch {
      // Uma chave pública legada precisa ser um JWT com role anon.
    }
    if (role !== 'anon') {
      throw new Error('VITE_SUPABASE_ANON_KEY deve conter uma chave pública anon ou sb_publishable_.')
    }
  }

  return {
    plugins: [react(), tailwindcss()],
    build: { target: 'chrome111' },
  }
})
