<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useSessionsStore } from '@/stores/sessions.js'
import SessionCard from '@/components/SessionCard.vue'
import { fmtDistance, fmtDuration } from '@/utils/interpolate.js'

const router = useRouter()
const store = useSessionsStore()
const loading = ref(true)
const deleteConfirmId = ref(null)

onMounted(async () => {
  await store.loadSessions()
  loading.value = false
})

const totalDistance = computed(() => store.sessions.reduce((s, x) => s + x.totalDistance, 0))
const totalDuration = computed(() => store.sessions.reduce((s, x) => s + x.duration, 0))
const avgSpeed = computed(() => {
  const s = store.sessions
  return s.length ? s.reduce((acc, x) => acc + x.avgSpeed, 0) / s.length : 0
})

function openSession(id) {
  router.push({ name: 'visualize', params: { id } })
}

async function confirmDelete(id) {
  if (deleteConfirmId.value === id) {
    await store.removeSession(id)
    deleteConfirmId.value = null
  } else {
    deleteConfirmId.value = id
    setTimeout(() => { deleteConfirmId.value = null }, 3000)
  }
}

function exportSession(session) {
  const rows = [
    'segment,start_lat,start_lng,end_lat,end_lng,time_ms,speed_kmh,dist_start_m',
    ...session.segments.map((s, i) =>
      `${i + 1},${s.startLat},${s.startLng},${s.endLat},${s.endLng},${s.timeTaken},${s.speedKmh.toFixed(2)},${s.distStart}`,
    ),
  ]
  const blob = new Blob([rows.join('\n')], { type: 'text/csv' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = `${session.id}.csv`
  a.click()
  URL.revokeObjectURL(a.href)
}
</script>

<template>
  <div class="dashboard">
    <!-- Summary Bar -->
    <section class="summary-bar">
      <div class="summary-item">
        <span class="summary-val">{{ store.sessions.length }}</span>
        <span class="summary-label">Sessions</span>
      </div>
      <div class="divider" />
      <div class="summary-item">
        <span class="summary-val">{{ fmtDistance(totalDistance) }}</span>
        <span class="summary-label">Total distance</span>
      </div>
      <div class="divider" />
      <div class="summary-item">
        <span class="summary-val">{{ fmtDuration(totalDuration) }}</span>
        <span class="summary-label">Total time</span>
      </div>
      <div class="divider" />
      <div class="summary-item">
        <span class="summary-val">{{ avgSpeed.toFixed(1) }} <small>km/h</small></span>
        <span class="summary-label">Avg speed</span>
      </div>
    </section>

    <!-- Session List -->
    <section class="sessions-section">
      <div class="section-header">
        <h2 class="section-title">Recorded Sessions</h2>
        <RouterLink to="/record" class="btn-record-new">
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <circle cx="7" cy="7" r="5" stroke="currentColor" stroke-width="1.5" />
            <circle cx="7" cy="7" r="2.5" fill="currentColor" />
          </svg>
          New Recording
        </RouterLink>
      </div>

      <div v-if="loading" class="state-block">
        <div class="spinner" />
        <p>Loading sessions…</p>
      </div>

      <div v-else-if="store.sessions.length === 0" class="state-block empty">
        <div class="empty-icon">
          <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
            <circle cx="24" cy="24" r="22" stroke="var(--border-bright)" stroke-width="1.5" />
            <path d="M14 24 Q19 16 24 24 Q29 32 34 24" stroke="var(--border-bright)" stroke-width="2" fill="none" stroke-linecap="round"/>
            <line x1="24" y1="13" x2="24" y2="10" stroke="var(--border-bright)" stroke-width="2" stroke-linecap="round"/>
          </svg>
        </div>
        <p class="empty-title">No sessions yet</p>
        <p class="empty-sub">Tap <strong>New Recording</strong> to capture your first route</p>
        <RouterLink to="/record" class="btn-start-big">Start Recording</RouterLink>
      </div>

      <div v-else class="sessions-list">
        <div v-for="session in store.sessions" :key="session.id" class="session-item">
          <SessionCard
            :session="session"
            @open="openSession"
            @delete="confirmDelete"
          />
          <div v-if="deleteConfirmId === session.id" class="delete-confirm">
            <span>Tap delete again to confirm</span>
            <button class="btn-export" @click="exportSession(session)">Export CSV</button>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.dashboard {
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
}

/* Summary */
.summary-bar {
  display: flex;
  align-items: center;
  gap: 0;
  padding: 0 16px;
  height: 70px;
  min-height: 70px;
  background: var(--bg-surface);
  border-bottom: 1px solid var(--border);
  overflow-x: auto;
}

.summary-item {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 0 20px;
  flex-shrink: 0;
}

.summary-val {
  font-size: 1.1rem;
  font-weight: 700;
  color: var(--text-primary);
  font-family: var(--font-mono);
  white-space: nowrap;
}

.summary-val small {
  font-size: 0.7rem;
  color: var(--text-secondary);
}

.summary-label {
  font-size: 0.65rem;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.06em;
}

.divider {
  width: 1px;
  height: 32px;
  background: var(--border);
  flex-shrink: 0;
}

/* Section */
.sessions-section {
  flex: 1;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  padding: 16px;
  gap: 12px;
}

.section-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-shrink: 0;
}

.section-title {
  font-size: 0.85rem;
  font-weight: 600;
  color: var(--text-secondary);
  text-transform: uppercase;
  letter-spacing: 0.08em;
}

.btn-record-new {
  display: flex;
  align-items: center;
  gap: 6px;
  background: var(--accent-dim);
  color: var(--accent);
  border: 1px solid var(--accent);
  border-radius: var(--radius-sm);
  padding: 6px 12px;
  font-size: 0.8rem;
  font-weight: 600;
  text-decoration: none;
  transition: background var(--transition), box-shadow var(--transition);
}

.btn-record-new:hover {
  background: rgba(0, 229, 200, 0.25);
  box-shadow: var(--shadow-accent);
}

/* States */
.state-block {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  color: var(--text-secondary);
}

.spinner {
  width: 32px;
  height: 32px;
  border: 2px solid var(--border-bright);
  border-top-color: var(--accent);
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.empty { gap: 8px; }
.empty-icon { margin-bottom: 4px; opacity: 0.5; }
.empty-title { font-size: 1rem; font-weight: 600; color: var(--text-primary); }
.empty-sub { font-size: 0.8rem; color: var(--text-secondary); text-align: center; }

.btn-start-big {
  margin-top: 8px;
  padding: 12px 28px;
  background: var(--accent);
  color: #000;
  border-radius: var(--radius-md);
  font-size: 0.9rem;
  font-weight: 700;
  text-decoration: none;
  transition: opacity var(--transition);
}

.btn-start-big:hover { opacity: 0.85; }

/* List */
.sessions-list {
  flex: 1;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding-bottom: 16px;
}

.session-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.delete-confirm {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 6px 10px;
  background: var(--danger-dim);
  border: 1px solid var(--danger);
  border-radius: var(--radius-sm);
  font-size: 0.75rem;
  color: var(--danger);
}

.btn-export {
  background: transparent;
  color: var(--accent);
  border: none;
  font-size: 0.75rem;
  font-weight: 600;
  cursor: pointer;
  padding: 2px 6px;
}
</style>
