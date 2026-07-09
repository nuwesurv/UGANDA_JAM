<script setup>
import { ref, onMounted, onUnmounted, watch } from 'vue'
import maplibregl from 'maplibre-gl'
import { speedToHex } from '@/utils/interpolate.js'

const props = defineProps({
  session: { type: Object, default: null },
})

const mapEl = ref(null)
let map = null

onMounted(() => {
  if (props.session?.segments?.length) initMap()
})

onUnmounted(() => {
  if (map) { map.remove(); map = null }
})

watch(
  () => props.session,
  (s) => {
    if (s?.segments?.length && !map) initMap()
    else if (s?.segments?.length && map) refreshLayers()
  },
)

function getCenter(segments) {
  const mid = segments[Math.floor(segments.length / 2)]
  return [mid.midLng, mid.midLat]
}

function getBounds(segments) {
  let minLng = Infinity, maxLng = -Infinity, minLat = Infinity, maxLat = -Infinity
  for (const s of segments) {
    minLng = Math.min(minLng, s.startLng, s.endLng)
    maxLng = Math.max(maxLng, s.startLng, s.endLng)
    minLat = Math.min(minLat, s.startLat, s.endLat)
    maxLat = Math.max(maxLat, s.startLat, s.endLat)
  }
  return [[minLng, minLat], [maxLng, maxLat]]
}

function initMap() {
  const { segments } = props.session
  const center = getCenter(segments)

  map = new maplibregl.Map({
    container: mapEl.value,
    style: {
      version: 8,
      sources: {
        osm: {
          type: 'raster',
          tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
          tileSize: 256,
          attribution: '© OpenStreetMap contributors',
        },
      },
      layers: [{ id: 'osm-tiles', type: 'raster', source: 'osm' }],
    },
    center,
    zoom: 15,
    pitch: 55,
    bearing: -25,
    antialias: true,
  })

  map.addControl(new maplibregl.NavigationControl({ showCompass: true }), 'top-right')
  map.addControl(new maplibregl.ScaleControl({ unit: 'metric' }), 'bottom-left')

  map.on('load', () => {
    addLayers()
    // Fit to route then animate to pitched view
    const bounds = getBounds(segments)
    map.fitBounds(bounds, { padding: 60, pitch: 0, bearing: 0, duration: 0 })
    setTimeout(() => {
      map.easeTo({ pitch: 55, bearing: -25, duration: 2000, easing: (t) => t * (2 - t) })
    }, 400)
  })
}

function buildGeoJSON(segments) {
  const maxTime = Math.max(...segments.map((s) => s.timeTaken))
  // Scale: worst case (stopped) → 80m height, best case → near 0
  const heightScale = maxTime > 0 ? 80 / (maxTime / 1000) : 1

  // Route line
  const routeCoords = []
  for (const s of segments) {
    routeCoords.push([s.startLng, s.startLat])
  }
  if (segments.length > 0) {
    const last = segments[segments.length - 1]
    routeCoords.push([last.endLng, last.endLat])
  }

  // Column polygons at each segment midpoint
  const columnFeatures = segments.map((seg) => {
    const color = speedToHex(seg.speedKmh)
    const height = Math.max((seg.timeTaken / 1000) * heightScale, 1)
    const hw = 0.000022 // ~2.5m half-width at equator
    const { midLng: lng, midLat: lat } = seg

    return {
      type: 'Feature',
      properties: { color, height, speedKmh: seg.speedKmh, timeTaken: seg.timeTaken },
      geometry: {
        type: 'Polygon',
        coordinates: [[
          [lng - hw, lat - hw],
          [lng + hw, lat - hw],
          [lng + hw, lat + hw],
          [lng - hw, lat + hw],
          [lng - hw, lat - hw],
        ]],
      },
    }
  })

  return { routeCoords, columnFeatures }
}

function addLayers() {
  const { segments } = props.session
  const { routeCoords, columnFeatures } = buildGeoJSON(segments)

  map.addSource('route', {
    type: 'geojson',
    data: { type: 'Feature', geometry: { type: 'LineString', coordinates: routeCoords } },
  })

  map.addLayer({
    id: 'route-line',
    type: 'line',
    source: 'route',
    paint: { 'line-color': '#334455', 'line-width': 2, 'line-opacity': 0.7 },
  })

  map.addSource('columns', {
    type: 'geojson',
    data: { type: 'FeatureCollection', features: columnFeatures },
  })

  map.addLayer({
    id: 'columns-3d',
    type: 'fill-extrusion',
    source: 'columns',
    paint: {
      'fill-extrusion-color': ['get', 'color'],
      'fill-extrusion-height': ['get', 'height'],
      'fill-extrusion-base': 0,
      'fill-extrusion-opacity': 0.92,
    },
  })

  // Tooltip on hover
  map.on('mousemove', 'columns-3d', (e) => {
    if (e.features.length > 0) {
      map.getCanvas().style.cursor = 'pointer'
    }
  })

  map.on('mouseleave', 'columns-3d', () => {
    map.getCanvas().style.cursor = ''
  })
}

function refreshLayers() {
  if (!map || !map.loaded()) return
  const { segments } = props.session
  const { routeCoords, columnFeatures } = buildGeoJSON(segments)

  if (map.getSource('route')) {
    map.getSource('route').setData({ type: 'Feature', geometry: { type: 'LineString', coordinates: routeCoords } })
  }
  if (map.getSource('columns')) {
    map.getSource('columns').setData({ type: 'FeatureCollection', features: columnFeatures })
  }
}
</script>

<template>
  <div ref="mapEl" class="viz-3d" />
</template>

<style scoped>
.viz-3d {
  width: 100%;
  height: 100%;
  background: var(--bg-base);
}
</style>
