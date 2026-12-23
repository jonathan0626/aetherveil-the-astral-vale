// One game minute per second of active play. No wall-clock jumps when
// a journal is reloaded, a menu is open or a background tab wakes up.
export const dawn = 6
export const sunset = 18
export const dark = (hour) => hour < dawn || hour >= sunset
export function readHour(s) {
  return Number.isFinite(s?.hour) && s.hour >= 0 && s.hour < 24
    ? s.hour
    : s?.night === true
      ? 21
      : 9
}
export function setHour(s, hour) {
  s.hour = ((hour % 24) + 24) % 24
  s.night = dark(s.hour)
}
export function tickDay(s, dt) {
  if (dt <= 0 || !Number.isFinite(dt)) return
  s.hour = (s.hour + dt / 60) % 24
  s.night = dark(s.hour)
}
export function duskAt(hour = 9) {
  const noon = Math.abs(hour - 12)
  const t = Math.max(0, Math.min(1, (noon - 4) / 4))
  return 0.13 + 0.87 * t * t * (3 - 2 * t)
}
export function dial(hour) {
  const m = Math.floor(hour * 60 + 1e-7) % 1440
  return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0')
}
export function sleepToDawn(settings, battle, stamina) {
  setHour(settings, dawn)
  battle.hp = 100
  stamina.reset()
}
