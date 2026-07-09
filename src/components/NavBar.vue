<script setup>
import { useSessionsStore } from '@/stores/sessions.js'

const store = useSessionsStore()
</script>

<template>
  <header class="navbar">
    <RouterLink class="brand" to="/">
      <span class="brand-icon">
        <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
          <circle cx="11" cy="11" r="10" stroke="var(--accent)" stroke-width="1.5" />
          <path d="M6 11 Q9 7 11 11 Q13 15 16 11" stroke="var(--accent)" stroke-width="1.8" fill="none" stroke-linecap="round"/>
          <line x1="11" y1="6" x2="11" y2="3" stroke="var(--accent)" stroke-width="1.5" stroke-linecap="round"/>
        </svg>
      </span>
      <span class="brand-text">UgandaJam</span>
    </RouterLink>

    <nav class="nav-links">
      <RouterLink class="nav-link" to="/" active-class="active" exact>Dashboard</RouterLink>
      <RouterLink class="nav-link" to="/record" active-class="active">
        <span v-if="store.isRecording" class="rec-indicator">
          <span class="rec-dot" />
          REC
        </span>
        <span v-else>Record</span>
      </RouterLink>
    </nav>

    <div class="nav-status">
      <span v-if="store.isRecording" class="status-badge recording">● Live</span>
      <span v-else class="status-badge idle">Ready</span>
    </div>
  </header>
</template>

<style scoped>
.navbar {
  height: var(--nav-height);
  min-height: var(--nav-height);
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 0 16px;
  background: var(--bg-surface);
  border-bottom: 1px solid var(--border);
  position: relative;
  z-index: 100;
}

.brand {
  display: flex;
  align-items: center;
  gap: 8px;
  text-decoration: none;
  flex-shrink: 0;
}

.brand-icon {
  display: flex;
  align-items: center;
}

.brand-text {
  font-size: 1.05rem;
  font-weight: 700;
  color: var(--text-primary);
  letter-spacing: -0.02em;
}

.nav-links {
  display: flex;
  gap: 4px;
  margin-left: auto;
}

.nav-link {
  padding: 6px 14px;
  border-radius: var(--radius-sm);
  font-size: 0.875rem;
  font-weight: 500;
  color: var(--text-secondary);
  text-decoration: none;
  transition: background var(--transition), color var(--transition);
}

.nav-link:hover {
  background: var(--bg-card);
  color: var(--text-primary);
}

.nav-link.active {
  background: var(--accent-dim);
  color: var(--accent);
}

.rec-indicator {
  display: flex;
  align-items: center;
  gap: 5px;
}

.rec-dot {
  width: 7px;
  height: 7px;
  background: var(--danger);
  border-radius: 50%;
  animation: rec-pulse 1s ease-in-out infinite;
}

.nav-status {
  flex-shrink: 0;
}

.status-badge {
  font-size: 0.7rem;
  font-weight: 600;
  letter-spacing: 0.05em;
  padding: 3px 8px;
  border-radius: 20px;
}

.status-badge.recording {
  background: var(--danger-dim);
  color: var(--danger);
  animation: rec-pulse 1.5s ease-in-out infinite;
}

.status-badge.idle {
  background: var(--success-dim);
  color: var(--success);
}
</style>
