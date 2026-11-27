import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.livrolivre.app',
  appName: 'LivroLivre',
  webDir: 'dist',
  android: { adjustMarginsForEdgeToEdge: 'auto' },
  plugins: {
    LocalNotifications: { smallIcon: 'ic_lembrete', iconColor: '#214C35' },
  },
}

export default config
