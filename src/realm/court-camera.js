// Frame the resident, leaving room for the conversation on the right on
// wide screens and below the face on phones. Never borrow the pilot's pose.
export function conversationView(spot, aspect) {
  const upright = aspect < 1.1
  const bed = spot.id === 'bed'
  const solar = spot.id === 'orrery'
  const yaw = bed ? -Math.PI / 2 : spot.yaw
  const distance = bed ? 4.48 : solar ? 5.5 : upright ? 2.98 : 2.24
  const fov = bed || solar ? 54 : upright ? 50 : 42
  const tilt = Math.tan((fov * Math.PI) / 360)
  const height = bed ? 1.46 : solar ? 1.75 : 1.45
  const focus = bed ? 1.37 : solar ? 2.32 : 1.34
  const offset = upright ? 0 : Math.atan(Math.min(0.84, 0.405 * aspect * tilt))
  const eye = {
    x: spot.x + Math.sin(yaw) * distance,
    y: height,
    z: spot.z + Math.cos(yaw) * distance,
    court: true,
    conversation: true,
  }
  return {
    eye,
    yaw: offset - yaw,
    pitch:
      Math.atan2(focus - height, distance * Math.cos(offset)) -
      Math.atan((upright ? 0.42 : 0.13) * tilt),
    fov,
  }
}
