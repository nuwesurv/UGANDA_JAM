import { defineStore } from 'pinia'
import { ref } from 'vue'
import { startCapture, stopCapture } from '@/services/gps.js'
import { processSession, accumulatedDistance, fmtTimestamp } from '@/utils/interpolate.js'
import { saveSession, getAllSessions, getSession, deleteSession } from '@/services/db.js'

export const useSessionsStore = defineStore('sessions', () => {
  const isRecording = ref(false)
  const currentPoints = ref([])
  const currentStats = ref({ speedKmh: 0, distanceM: 0, durationMs: 0, accuracy: 0, pointCount: 0 })
  const sessions = ref([])
  const startTimeMs = ref(null)

  let durationTimer = null

  async function startRecording() {
    if (isRecording.value) return

    currentPoints.value = []
    currentStats.value = { speedKmh: 0, distanceM: 0, durationMs: 0, accuracy: 0, pointCount: 0 }
    startTimeMs.value = Date.now()
    isRecording.value = true

    durationTimer = setInterval(() => {
      if (isRecording.value) {
        currentStats.value.durationMs = Date.now() - startTimeMs.value
      }
    }, 1000)

    await startCapture((point, allPoints) => {
      currentPoints.value = allPoints

      let speedKmh = 0
      if (point.speed != null && point.speed >= 0) {
        speedKmh = point.speed * 3.6
      } else if (allPoints.length >= 2) {
        const p1 = allPoints[allPoints.length - 2]
        const p2 = allPoints[allPoints.length - 1]
        const dt = (p2.timestamp - p1.timestamp) / 1000
        if (dt > 0) {
          const R = 6371000
          const dLat = ((p2.lat - p1.lat) * Math.PI) / 180
          const dLng = ((p2.lng - p1.lng) * Math.PI) / 180
          const a = Math.sin(dLat / 2) ** 2 + Math.cos((p1.lat * Math.PI) / 180) * Math.cos((p2.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2
          const d = R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
          speedKmh = (d / dt) * 3.6
        }
      }

      currentStats.value = {
        speedKmh,
        distanceM: accumulatedDistance(allPoints),
        durationMs: Date.now() - startTimeMs.value,
        accuracy: point.accuracy,
        pointCount: allPoints.length,
      }
    })
  }

  async function stopRecording() {
    if (!isRecording.value) return null
    isRecording.value = false

    if (durationTimer) { clearInterval(durationTimer); durationTimer = null }

    const rawPoints = await stopCapture()
    if (rawPoints.length < 2) return null

    const { segments, totalDistance, totalTime } = processSession(rawPoints)
    const ts = startTimeMs.value

    const session = {
      id: `session-${ts}`,
      name: fmtTimestamp(ts),
      startTime: ts,
      endTime: Date.now(),
      duration: Date.now() - ts,
      totalDistance,
      totalTime,
      segmentCount: segments.length,
      avgSpeed: segments.length > 0 ? segments.reduce((s, x) => s + x.speedKmh, 0) / segments.length : 0,
      maxSpeed: segments.length > 0 ? Math.max(...segments.map((x) => x.speedKmh)) : 0,
      minTimePer5m: segments.length > 0 ? Math.min(...segments.map((x) => x.timeTaken)) : 0,
      maxTimePer5m: segments.length > 0 ? Math.max(...segments.map((x) => x.timeTaken)) : 0,
      rawPoints,
      segments,
    }

    await saveSession(session)
    sessions.value.unshift(session)
    startTimeMs.value = null
    return session.id
  }

  async function loadSessions() {
    sessions.value = await getAllSessions()
  }

  async function loadSession(id) {
    return getSession(id)
  }

  async function removeSession(id) {
    await deleteSession(id)
    sessions.value = sessions.value.filter((s) => s.id !== id)
  }

  return {
    isRecording,
    currentPoints,
    currentStats,
    sessions,
    startTimeMs,
    startRecording,
    stopRecording,
    loadSessions,
    loadSession,
    removeSession,
  }
})
