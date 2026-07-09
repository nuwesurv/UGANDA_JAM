let watchId = null
let intervalId = null
let wakeLock = null
let points = []
let onPointCb = null
let lastTimestamp = null

export async function startCapture(onPoint) {
  if (!navigator.geolocation) {
    throw new Error('Geolocation is not supported by this browser')
  }

  points = []
  lastTimestamp = null
  onPointCb = onPoint

  try {
    if ('wakeLock' in navigator) {
      wakeLock = await navigator.wakeLock.request('screen')
    }
  } catch {
    // Wake lock is optional
  }

  watchId = navigator.geolocation.watchPosition(handlePosition, handleError, {
    enableHighAccuracy: true,
    maximumAge: 0,
    timeout: 10000,
  })

  intervalId = setInterval(() => {
    navigator.geolocation.getCurrentPosition(handlePosition, () => {}, {
      enableHighAccuracy: true,
      maximumAge: 200,
      timeout: 2000,
    })
  }, 500)
}

export async function stopCapture() {
  if (watchId !== null) {
    navigator.geolocation.clearWatch(watchId)
    watchId = null
  }
  if (intervalId !== null) {
    clearInterval(intervalId)
    intervalId = null
  }
  if (wakeLock) {
    try { await wakeLock.release() } catch { /* ignore */ }
    wakeLock = null
  }
  return [...points]
}

export function getCurrentPoints() {
  return [...points]
}

function handlePosition(pos) {
  if (pos.timestamp === lastTimestamp) return
  lastTimestamp = pos.timestamp

  const pt = {
    lat: pos.coords.latitude,
    lng: pos.coords.longitude,
    accuracy: pos.coords.accuracy,
    speed: pos.coords.speed ?? null,
    heading: pos.coords.heading ?? null,
    timestamp: pos.timestamp,
  }

  points.push(pt)
  if (onPointCb) onPointCb(pt, points)
}

function handleError(err) {
  console.warn('GPS error', err.code, err.message)
}
