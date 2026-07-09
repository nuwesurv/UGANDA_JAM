import * as turf from '@turf/turf'

export function processSession(rawPoints) {
  if (rawPoints.length < 2) return { segments: [], totalDistance: 0, totalTime: 0 }

  const coords = rawPoints.map((p) => [p.lng, p.lat])
  const line = turf.lineString(coords)
  const totalDistance = turf.length(line, { units: 'meters' })
  const totalTime = rawPoints[rawPoints.length - 1].timestamp - rawPoints[0].timestamp

  if (totalDistance < 5) return { segments: [], totalDistance, totalTime }

  // Build cumulative distances along the raw track
  const cumDists = [0]
  for (let i = 1; i < rawPoints.length; i++) {
    const d = turf.distance(
      turf.point([rawPoints[i - 1].lng, rawPoints[i - 1].lat]),
      turf.point([rawPoints[i].lng, rawPoints[i].lat]),
      { units: 'meters' },
    )
    cumDists.push(cumDists[i - 1] + d)
  }

  const segments = []
  let dist = 0

  while (dist + 5 <= totalDistance) {
    const t1 = timeAtDist(dist, cumDists, rawPoints)
    const t2 = timeAtDist(dist + 5, cumDists, rawPoints)
    const pt1 = turf.along(line, dist, { units: 'meters' })
    const pt2 = turf.along(line, dist + 5, { units: 'meters' })

    const [lng1, lat1] = pt1.geometry.coordinates
    const [lng2, lat2] = pt2.geometry.coordinates
    const timeTaken = Math.max(t2 - t1, 1) // ms, minimum 1ms
    const speedMs = 5000 / timeTaken
    const speedKmh = speedMs * 3.6

    segments.push({
      startLng: lng1,
      startLat: lat1,
      endLng: lng2,
      endLat: lat2,
      midLng: (lng1 + lng2) / 2,
      midLat: (lat1 + lat2) / 2,
      timeTaken,
      speedMs,
      speedKmh,
      distStart: dist,
    })

    dist += 5
  }

  return { segments, totalDistance, totalTime }
}

function timeAtDist(target, cumDists, points) {
  if (target <= 0) return points[0].timestamp
  const last = cumDists[cumDists.length - 1]
  if (target >= last) return points[points.length - 1].timestamp

  for (let i = 1; i < cumDists.length; i++) {
    if (cumDists[i] >= target) {
      const segLen = cumDists[i] - cumDists[i - 1]
      const t = segLen === 0 ? 0 : (target - cumDists[i - 1]) / segLen
      return points[i - 1].timestamp + t * (points[i].timestamp - points[i - 1].timestamp)
    }
  }

  return points[points.length - 1].timestamp
}

export function speedToRgb(speedKmh) {
  if (speedKmh >= 80) return [0, 100, 255]
  if (speedKmh >= 60) return [0, 180, 200]
  if (speedKmh >= 40) return [50, 220, 80]
  if (speedKmh >= 20) return [255, 200, 0]
  if (speedKmh >= 5)  return [255, 100, 0]
  return [255, 40, 40]
}

export function speedToHex(speedKmh) {
  const [r, g, b] = speedToRgb(speedKmh)
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`
}

export function haversineMeters(p1, p2) {
  const R = 6371000
  const dLat = ((p2.lat - p1.lat) * Math.PI) / 180
  const dLng = ((p2.lng - p1.lng) * Math.PI) / 180
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((p1.lat * Math.PI) / 180) *
      Math.cos((p2.lat * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

export function accumulatedDistance(points) {
  let total = 0
  for (let i = 1; i < points.length; i++) total += haversineMeters(points[i - 1], points[i])
  return total
}

export function fmtDuration(ms) {
  const s = Math.floor(ms / 1000)
  const m = Math.floor(s / 60)
  const h = Math.floor(m / 60)
  if (h > 0) return `${h}h ${String(m % 60).padStart(2, '0')}m`
  if (m > 0) return `${m}m ${String(s % 60).padStart(2, '0')}s`
  return `${s}s`
}

export function fmtDistance(meters) {
  if (meters >= 1000) return `${(meters / 1000).toFixed(2)} km`
  return `${Math.round(meters)} m`
}

export function fmtSpeed(kmh) {
  return `${kmh.toFixed(1)} km/h`
}

export function fmtTimestamp(ts) {
  return new Date(ts).toLocaleString('en-UG', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}
