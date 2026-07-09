<script setup>
import { ref, computed, onBeforeUnmount } from 'vue'
import { useRouter } from 'vue-router'
import { useSessionsStore } from '@/stores/sessions.js'
import LiveMap from '@/components/LiveMap.vue'
import { fmtDistance, fmtDuration } from '@/utils/interpolate.js'

const router = useRouter()
const store = useSessionsStore()

const error = ref(null)
const processing = ref(false)

const durationDisplay = computed(() => fmtDuration(store.currentStats.durationMs))
const distanceDisplay = computed(() => fmtDistance(store.currentStats.distanceM))
const speedDisplay = computed(() => `${store.currentStats.speedKmh.toFixed(1)}`)
const accuracyDisplay = computed(() => {
  const a = store.currentStats.accuracy
  return a ? `±${Math.round(a)} m` : '—'
})
const pointCount = computed(() => store.currentStats.pointCount)

const signalQuality = computed(() => {
  const a = store.currentStats.accuracy
  if (!a) return { label: 'No signal', cls: 'none' }
  if (a <= 5) return { label: 'Excellent', cls: 'excellent' }
  if (a <= 15) return { label: 'Good', cls: 'good' }
  if (a <= 40) return { label: 'Fair', cls: 'fair' }
  return { label: 'Poor', cls: 'poor' }
})

async function toggleRecording() {
  error.value = null
  if (store.isRecording) {
    processing.value = true
    try {
      const sessionId = await store.stopRecording()
      if (sessionId) {
        router.push({ name: 'visualize', params: { id: sessionId } })
      } else {
        error.value = 'Not enough data recorded (need at least 5 m of movement).'
        processing.value = false
      }
    } catch (e) {
      error.value = e.message
      processing.value = false
    }
  } else {
    try {
      await store.startRecording()
    } catch (e) {
      error.value = e.message
    }
  }
}

onBeforeUnmount(async () => {
  if (store.isRecording) {
    await store.stopRecording()
  }
})
</script>

<template>
  <div class="recording-view">
    <!-- Live Map -->
    <div class="map-area">
      <LiveMap :points="store.currentPoints" :is-recording="store.isRecording" />
      <div v-if="processing" class="processing-overlay">
        <div class="spinner" />
        <p>Processing route data…</p>
      </div>
    </div>

    <!-- Stats Panel -->
    <div class="stats-panel">
      <div class="stats-grid">
        <div class="stat-block">
          <span class="stat-number">{{ speedDisplay }}</span>
          <span class="stat-unit">km/h</span>
          <span class="stat-label">Speed</span>
        </div>
        <div class="stat-block">
          <span class="stat-number">{{ distanceDisplay }}</span>
          <span class="stat-label">Distance</span>
        </div>
        <div class="stat-block">
          <span class="stat-number">{{ durationDisplay }}</span>
          <span class="stat-label">Duration</span>
        </div>
      </div>

      <div class="meta-row">
        <span class="meta-item">
          <span class="signal-dot" :class="signalQuality.cls" />
          GPS {{ signalQuality.label }} {{ accuracyDisplay }}
        </span>
        <span class="meta-item">{{ pointCount }} pts captured</span>
      </div>
    </div>

    <!-- Error Banner -->
    <div v-if="error" class="error-banner">{{ error }}</div>

    <!-- Record Button -->
    <div class="action-area">
      <button
        class="record-btn"
        :class="{ recording: store.isRecording }"
        :disabled="processing"
        @click="toggleRecording"
      >
        <span v-if="processing" class="btn-spinner" />
        <template v-else>
          <span class="btn-icon">
            <span v-if="store.isRecording" class="stop-icon" />
            <span v-else class="rec-circle" />
          </span>
          <span class="btn-label">{{ store.isRecording ? 'Stop & Visualise' : 'Start Recording' }}</span>
        </template>
      </button>
      <p class="action-hint">
        {{ store.isRecording
          ? 'Drive your route — GPS captured every 0.5 s'
          : 'Position your vehicle and tap to begin' }}
      </p>
    </div>
  </div>
</template>

<style scoped>
.recording-view {
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
}

/* Map */
.map-area {
  flex: 1;
  min-height: 0;
  position: relative;
}

.processing-overlay {
  position: absolute;
  inset: 0;
  background: rgba(8, 14, 26, 0.85);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  color: var(--text-secondary);
  font-size: 0.9rem;
  z-index: 10;
}

.spinner {
  width: 32px;
  height: 32px;
  border: 2px solid var(--border-bright);
  border-top-color: var(--accent);
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin { to { transform: rotate(360deg); } }

/* Stats */
.stats-panel {
  background: var(--bg-surface);
  border-top: 1px solid var(--border);
  padding: 10px 16px 8px;
  flex-shrink: 0;
}

.stats-grid {
  display: grid;
  grid-template-columns: 1fr 1fr 1fr;
  gap: 8px;
  margin-bottom: 8px;
}

.stat-block {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1px;
}

.stat-number {
  font-size: 1.5rem;
  font-weight: 800;
  color: var(--text-primary);
  font-family: var(--font-mono);
  line-height: 1;
}

.stat-unit {
  font-size: 0.65rem;
  color: var(--text-secondary);
  text-transform: uppercase;
}

.stat-label {
  font-size: 0.65rem;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.meta-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.meta-item {
  font-size: 0.72rem;
  color: var(--text-secondary);
  display: flex;
  align-items: center;
  gap: 5px;
}

.signal-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  flex-shrink: 0;
}
.signal-dot.excellent { background: var(--success); }
.signal-dot.good { background: #80E040; }
.signal-dot.fair { background: var(--warn); }
.signal-dot.poor { background: var(--danger); }
.signal-dot.none { background: var(--text-muted); }

/* Error */
.error-banner {
  background: var(--danger-dim);
  border-top: 1px solid var(--danger);
  color: var(--danger);
  font-size: 0.8rem;
  padding: 8px 16px;
  text-align: center;
}

/* Action */
.action-area {
  padding: 12px 16px 16px;
  background: var(--bg-surface);
  border-top: 1px solid var(--border);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.record-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  width: 100%;
  max-width: 340px;
  height: 52px;
  border: none;
  border-radius: var(--radius-lg);
  font-size: 0.95rem;
  font-weight: 700;
  cursor: pointer;
  background: var(--success);
  color: #000;
  transition: opacity var(--transition), transform 100ms ease;
}

.record-btn:active { transform: scale(0.98); }
.record-btn:disabled { opacity: 0.5; cursor: not-allowed; }

.record-btn.recording {
  background: var(--danger);
  color: #fff;
}

.btn-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
}

.rec-circle {
  width: 16px;
  height: 16px;
  background: #000;
  border-radius: 50%;
}

.stop-icon {
  width: 14px;
  height: 14px;
  background: #fff;
  border-radius: 2px;
}

.btn-spinner {
  width: 20px;
  height: 20px;
  border: 2px solid rgba(0,0,0,0.3);
  border-top-color: #000;
  border-radius: 50%;
  animation: spin 0.7s linear infinite;
}

.record-btn.recording .btn-spinner {
  border: 2px solid rgba(255,255,255,0.3);
  border-top-color: #fff;
}

.action-hint {
  font-size: 0.72rem;
  color: var(--text-muted);
  text-align: center;
}
</style>
