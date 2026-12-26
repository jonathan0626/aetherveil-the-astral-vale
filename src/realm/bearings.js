// Keep the same wrap at north and the same turn direction at ±π as the camera.
export function relativeAngle(delta) {
  return Math.atan2(Math.sin(delta), Math.cos(delta))
}

// The hall and valley share one pointer. A cached position local to either
// scene would be stale after the player walked through the doors.
export function placeMarker(el, offset) {
  const left = Math.round((50 + offset) * 100) / 100 + '%'
  if (el.style.left !== left) el.style.left = left
}

export function headingStrip(labels) {
  let lastYaw
  return (yaw) => {
    if (yaw === lastYaw) return
    lastYaw = yaw
    for (let i = 0; i < labels.length; i++) {
      const el = labels[i]
      const dx = relativeAngle((i * Math.PI) / 4 - yaw)
      const hidden = Math.abs(dx) > 1.43
      if (el.hidden !== hidden) el.hidden = hidden
      if (!hidden) placeMarker(el, 31.83 * dx)
    }
  }
}
