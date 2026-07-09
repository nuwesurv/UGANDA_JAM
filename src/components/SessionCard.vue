<script setup>
import { fmtDistance, fmtDuration, fmtSpeed } from '@/utils/interpolate.js'

const props = defineProps({
  session: { type: Object, required: true },
})

const emit = defineEmits(['open', 'delete'])

function speedBand(kmh) {
  if (kmh >= 60) return 'fast'
  if (kmh >= 30) return 'medium'
  return 'slow'
}
</script>

<template>
  <article class="card" @click="emit('open', session.id)">
    <div class="card-header">
      <div class="session-name">{{ session.name }}</div>
      <span class="speed-badge" :class="speedBand(session.avgSpeed)">
        avg {{ fmtSpeed(session.avgSpeed) }}
      </span>
    </div>

    <div class="card-stats">
      <div class="stat">
        <span class="stat-val">{{ fmtDistance(session.totalDistance) }}</span>
        <span class="stat-label">Distance</span>
      </div>
      <div class="stat">
        <span class="stat-val">{{ fmtDuration(session.duration) }}</span>
        <span class="stat-label">Duration</span>
      </div>
      <div class="stat">
        <span class="stat-val">{{ session.segmentCount }}</span>
        <span class="stat-label">Segments</span>
      </div>
      <div class="stat">
        <span class="stat-val">{{ fmtSpeed(session.maxSpeed) }}</span>
        <span class="stat-label">Max speed</span>
      </div>
    </div>

    <div class="card-footer">
      <button class="btn-view" @click.stop="emit('open', session.id)">
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
          <path d="M2 7h10M8 4l3 3-3 3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
        View 3D
      </button>
      <button class="btn-delete" @click.stop="emit('delete', session.id)">
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
          <path d="M2 3.5h10M5.5 3.5V2.5h3V3.5M5 6l.5 5M9 6l-.5 5" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>
        </svg>
      </button>
    </div>
  </article>
</template>

<style scoped>
.card {
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  padding: 14px;
  cursor: pointer;
  transition: border-color var(--transition), background var(--transition), transform 150ms ease;
}

.card:hover {
  background: var(--bg-card-hover);
  border-color: var(--border-bright);
  transform: translateY(-1px);
}

.card:active {
  transform: translateY(0);
}

.card-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 12px;
}

.session-name {
  font-size: 0.8rem;
  color: var(--text-secondary);
  font-weight: 500;
  line-height: 1.3;
}

.speed-badge {
  font-size: 0.7rem;
  font-weight: 600;
  padding: 2px 8px;
  border-radius: 20px;
  white-space: nowrap;
  flex-shrink: 0;
}

.speed-badge.fast { background: rgba(0,100,255,0.2); color: #4D9FFF; }
.speed-badge.medium { background: rgba(50,220,80,0.2); color: #50DC50; }
.speed-badge.slow { background: rgba(255,100,0,0.2); color: #FF8040; }

.card-stats {
  display: grid;
  grid-template-columns: 1fr 1fr 1fr 1fr;
  gap: 8px;
  margin-bottom: 12px;
}

.stat {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.stat-val {
  font-size: 0.9rem;
  font-weight: 700;
  color: var(--text-primary);
  font-family: var(--font-mono);
}

.stat-label {
  font-size: 0.65rem;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.card-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  border-top: 1px solid var(--border);
  padding-top: 10px;
}

.btn-view {
  display: flex;
  align-items: center;
  gap: 5px;
  background: var(--accent-dim);
  color: var(--accent);
  border: none;
  border-radius: var(--radius-sm);
  padding: 6px 12px;
  font-size: 0.8rem;
  font-weight: 600;
  cursor: pointer;
  transition: background var(--transition);
}

.btn-view:hover {
  background: rgba(0, 229, 200, 0.25);
}

.btn-delete {
  display: flex;
  align-items: center;
  background: transparent;
  color: var(--text-muted);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  padding: 6px 8px;
  cursor: pointer;
  transition: color var(--transition), border-color var(--transition), background var(--transition);
}

.btn-delete:hover {
  color: var(--danger);
  border-color: var(--danger);
  background: var(--danger-dim);
}
</style>
