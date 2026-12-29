// A fixed portrait from the visitor's side of each counter. Reuse the same
// pose until the conversation ends. Looking away, switching stalls or opening
// the shop from the plaza must never move the player or turn the pilot.
export function marketCamera() {
  const eye = { conversation: true }
  const view = { eye, yaw: 0, pitch: 0, fov: 0 }
  return function frame(host, aspect) {
    const upright = aspect <= 1.1
    const tall = host.id === 'hare' || host.id === 'tavi'
    // Leave room for Mica's long ears and the dialogue below the face.
    const extra = upright ? 0 : Math.max(0, 1.6 - aspect) * 1.45
    const distance = upright ? (tall ? 4.35 : 3.28) : (tall ? 3.1 : 2.34) + extra
    view.fov = upright ? 58 : 45
    const half = Math.tan((view.fov * Math.PI) / 360)
    const offset = upright ? 0 : Math.atan(Math.min(0.47, aspect * 0.51 * half))
    const rise = tall ? 0.15 : 0.18
    const bearing = (host.facing * Math.PI) / 2
    const vista = host.keeper || host.loom
    eye.x = host.x + (vista ? Math.sin(bearing) : host.facing) * distance
    eye.y = host.y + host.eyeLevel + rise
    eye.z = host.z + (vista ? Math.cos(bearing) * distance : 0)
    eye.speaker = host.id
    eye.reply = null
    eye.replyAge = 0
    view.yaw = offset - bearing
    const above = upright ? (tall ? 0.516 : 0.585) : 0.1
    view.pitch = Math.atan2(-rise, distance * Math.cos(offset)) - Math.atan(above * half)
    return view
  }
}
