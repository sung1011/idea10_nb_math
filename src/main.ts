import { createApp } from 'vue'
import app from './app.vue'
import { registerOfflineCache } from './logic/offlineCache'
import './style.css'

createApp(app).mount('#app')

if (import.meta.env.PROD && typeof window !== 'undefined') {
  window.addEventListener('load', () => {
    void registerOfflineCache({ base: import.meta.env.BASE_URL, enabled: true })
  })
}
