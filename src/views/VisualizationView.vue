<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useSessionsStore } from '@/stores/sessions.js'
import Viz3D from '@/components/Viz3D.vue'
import { fmtDistance, fmtDuration, fmtSpeed } from '@/utils/interpolate.js'

const props = defineProps({ id: { type: String, required: true } })

const router = useRouter()
const store = useSessionsStore()

const session = ref(null)
const loading = ref(true)
const error = ref(null)

onMounted(async () => {
  try {
    const s = await store.loadSession(props.id)
    if (!s) { error.value = 'Session not found.'; return }
    session.value = s
  } catch (e) {
    error.value = e.message
  } finally {
    loading.value = false
  }
})

const stats = computed(() => {
  if (!session.value) return null
  const seg = session.value.segments
  return {
    distance: fmtDistance(session.value.totalDistance),
    duration: fmtDuration(session.value.duration),
    avgSpeed: fmtSpeed(session.value.avgSpeed),
    maxSpeed: fmtSpeed(session.value.maxSpeed),
    segments: session.value.segmentCount,
    slowestSeg: seg.length ? `${(Math.max(...seg.map((s) => s.timeTaken)) / 1000).toFixed(1)} s` : '—',
    fastestSeg: seg.length ? `${(Math.min(...seg.map((s) => s.timeTaken)) / 1000).toFixed(2)} s` : '—',
  }
})

function exportCSV() {
  if (!session.value) return
  const rows = [
    'segment,start_lat,start_lng,end_lat,end_lng,time_ms,speed_kmh,dist_start_m',
    ...session.value.segments.map((s, i) =>
      `${i + 1},${s.startLat},${s.startLng},${s.endLat},${s.endLng},${s.timeTaken},${s.speedKmh.toFixed(2)},${s.distStart}`,
    ),
  ]
  const blob = new Blob([rows.join('\n')], { type: 'text/csv' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = `${session.value.id}.csv`
  a.click()
  URL.revokeObjectURL(a.href)
}
</script>

<template>
  <div class="viz-view">
    <!-- Top bar -->
    <div class="viz-topbar">
      <button class="back-btn" @click="router.push('/')">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
          <path d="M10 3L5 8l5 5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
      </button>
      <div class="viz-title">
        <span class="viz-name">{{ session?.name ?? '…' }}</span>
        <span class="viz-sub">3D Time-Distance Analysis</span>
      </div>
      <button v-if="session" class="export-btn" @click="exportCSV">
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
          <path d="M7 1v8M4 6l3 3 3-3M2 11h10" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
        CSV
      </button>
    </div>

    <!-- 3D Map -->
    <div class="viz-map-area">
      <div v-if="loading" class="center-state">
        <div class="spinner" />
        <p>Loading session…</p>
      </div>
      <div v-else-if="error" class="center-state error-state">
        <p>{{ error }}</p>
        <button @click="router.push('/')">Back to Dashboard</button>
      </div>
      <div v-else-if="session && session.segments.length === 0" class="center-state">
        <p>No 5-metre segments — route was too short to interpolate.</p>
        <button @click="router.push('/')">Back</button>
      </div>
      <Viz3D v-else-if="session" :session="session" />
    </div>

    <!-- Legend -->
    <div class="legend-bar">
      <div class="legend-title">Speed gradient (height = time per 5 m)</div>
      <div class="legend-scale">
        <span class="swatch" style="background:#ff2828" />
        <span class="leg-label">Stopped</span>
        <span class="swatch" style="background:#ff6400" />
        <span class="leg-label">&lt;5</span>
        <span class="swatch" style="background:#ffc800" />
        <span class="leg-label">5–20</span>
        <span class="swatch" style="background:#32dc50" />
        <span class="leg-label">20–40</span>
        <span class="swatch" style="background:#00b4c8" />
        <span class="leg-label">40–60</span>
        <span class="swatch" style="background:#0064ff" />
        <span class="leg-label">&gt;60 km/h</span>
      </div>
    </div>

    <!-- Stats bar -->
    <div v-if="stats" class="bottom-stats">
      <div class="bstat">
        <span class="bval">{{ stats.distance }}</span>
        <span class="blabel">Distance</span>
      </div>
      <div class="bstat">
        <span class="bval">{{ stats.duration }}</span>
        <span class="blabel">Duration</span>
      </div>
      <div class="bstat">
        <span class="bval">{{ stats.avgSpeed }}</span>
        <span class="blabel">Avg speed</span>
      </div>
      <div class="bstat">
        <span class="bval">{{ stats.maxSpeed }}</span>
        <span class="blabel">Max speed</span>
      </div>
      <div class="bstat">
        <span class="bval">{{ stats.fastestSeg }}</span>
        <span class="blabel">Fastest 5 m</span>
      </div>
      <div class="bstat">
        <span class="bval">{{ stats.slowestSeg }}</span>
        <span class="blabel">Slowest 5 m</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.viz-view {
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
}

/* Top bar */
.viz-topbar {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 0 12px;
  height: 52px;
  min-height: 52px;
  background: var(--bg-surface);
  border-bottom: 1px solid var(--border);
  flex-shrink: 0;
}

.back-btn {
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  color: var(--text-secondary);
  cursor: pointer;
  flex-shrink: 0;
  transition: border-color var(--transition), color var(--transition);
}

.back-btn:hover { border-color: var(--accent); color: var(--accent); }

.viz-title {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.viz-name {
  font-size: 0.85rem;
  font-weight: 600;
  color: var(--text-primary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.viz-sub {
  font-size: 0.65rem;
  color: var(--accent);
  text-transform: uppercase;
  letter-spacing: 0.06em;
}

.export-btn {
  display: flex;
  align-items: center;
  gap: 5px;
  background: var(--bg-card);
  color: var(--text-secondary);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  padding: 5px 10px;
  font-size: 0.75rem;
  font-weight: 600;
  cursor: pointer;
  flex-shrink: 0;
  transition: color var(--transition), border-color var(--transition);
}

.export-btn:hover { color: var(--accent); border-color: var(--accent); }

/* 3D Map area */
.viz-map-area {
  flex: 1;
  min-height: 0;
  position: relative;
}

.center-state {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  color: var(--text-secondary);
  font-size: 0.9rem;
}

.error-state { color: var(--danger); }

.spinner {
  width: 32px;
  height: 32px;
  border: 2px solid var(--border-bright);
  border-top-color: var(--accent);
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin { to { transform: rotate(360deg); } }

/* Legend */
.legend-bar {
  background: var(--bg-surface);
  border-top: 1px solid var(--border);
  padding: 6px 12px;
  flex-shrink: 0;
}

.legend-title {
  font-size: 0.62rem;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.07em;
  margin-bottom: 5px;
}

.legend-scale {
  display: flex;
  align-items: center;
  gap: 4px;
  flex-wrap: wrap;
}

.swatch {
  width: 10px;
  height: 10px;
  border-radius: 2px;
  flex-shrink: 0;
}

.leg-label {
  font-size: 0.68rem;
  color: var(--text-secondary);
  margin-right: 4px;
}

/* Bottom stats */
.bottom-stats {
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  background: var(--bg-surface);
  border-top: 1px solid var(--border);
  flex-shrink: 0;
}

.bstat {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  padding: 8px 4px;
  border-right: 1px solid var(--border);
}

.bstat:last-child { border-right: none; }

.bval {
  font-size: 0.8rem;
  font-weight: 700;
  color: var(--text-primary);
  font-family: var(--font-mono);
  white-space: nowrap;
}

.blabel {
  font-size: 0.58rem;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.05em;
  text-align: center;
}
</style>
