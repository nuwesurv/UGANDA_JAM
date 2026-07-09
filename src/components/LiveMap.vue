<script setup>
import { ref, onMounted, onUnmounted, watch } from 'vue'
import L from 'leaflet'

const props = defineProps({
  points: { type: Array, default: () => [] },
  isRecording: { type: Boolean, default: false },
})

const mapEl = ref(null)
let map = null
let polyline = null
let posMarker = null

const KAMPALA = [0.3476, 32.5825]

onMounted(() => {
  map = L.map(mapEl.value, {
    center: KAMPALA,
    zoom: 15,
    zoomControl: true,
    attributionControl: false,
  })

  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '© OpenStreetMap',
  }).addTo(map)

  L.control.attribution({ prefix: '© OpenStreetMap' }).addTo(map)

  polyline = L.polyline([], {
    color: '#00E5C8',
    weight: 3,
    opacity: 0.85,
  }).addTo(map)

  const iconHtml = '<div class="gps-dot"></div>'
  const icon = L.divIcon({ html: iconHtml, className: '', iconSize: [14, 14], iconAnchor: [7, 7] })
  posMarker = L.marker(KAMPALA, { icon, zIndexOffset: 1000 })
})

onUnmounted(() => {
  if (map) { map.remove(); map = null }
})

watch(
  () => props.points,
  (pts) => {
    if (!map || pts.length === 0) return
    const latLngs = pts.map((p) => [p.lat, p.lng])
    polyline.setLatLngs(latLngs)
    const last = pts[pts.length - 1]
    const pos = [last.lat, last.lng]
    posMarker.setLatLng(pos)
    if (!map.hasLayer(posMarker)) posMarker.addTo(map)
    map.panTo(pos, { animate: true, duration: 0.5 })
  },
  { deep: true },
)
</script>

<template>
  <div ref="mapEl" class="live-map" />
</template>

<style scoped>
.live-map {
  width: 100%;
  height: 100%;
  background: var(--bg-base);
}
</style>
