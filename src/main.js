import { createApp } from 'vue'
import { createPinia } from 'pinia'
import maplibregl from 'maplibre-gl'
import MaplibreWorker from 'maplibre-gl/dist/maplibre-gl-csp-worker?worker'
import 'maplibre-gl/dist/maplibre-gl.css'
import 'leaflet/dist/leaflet.css'
import './assets/main.css'
import App from './App.vue'
import router from './router'

// Wire up the CSP worker so Vite bundles it correctly for production
maplibregl.workerClass = MaplibreWorker

const app = createApp(App)
app.use(createPinia())
app.use(router)
app.mount('#app')
