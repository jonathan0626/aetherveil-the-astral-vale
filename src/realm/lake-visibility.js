// Probe the two real water triangles against the depth already written by land.
// One query per lake, reused only after its result is ready. A busy GPU, new
// view or lost context always falls back to drawing the full reflection.
export function lakeVisibility() {
  let gl, query, pending = false, active = false
  function release() {
    if (!gl) return
    gl.canvas.removeEventListener('webglcontextlost', release)
    if (query && !gl.isContextLost()) gl.deleteQuery(query)
    gl = query = null
    pending = active = false
  }
  function blocked(context) {
    if (gl !== context) {
      release()
      if (!context?.createQuery || context.isContextLost()) return false
      gl = context
      query = gl.createQuery()
      gl.canvas.addEventListener('webglcontextlost', release)
    }
    if (!pending || !gl.getQueryParameter(query, gl.QUERY_RESULT_AVAILABLE)) return false
    pending = false
    // ANGLE reports a GLuint (0/1). A null result is not proof of occlusion.
    const hits = gl.getQueryParameter(query, gl.QUERY_RESULT)
    return hits === 0 || hits === false
  }
  return {
    blocked,
    begin() {
      if (!query || pending || gl.isContextLost()) return
      gl.beginQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE, query)
      active = true
    },
    end() {
      if (!active) return
      gl.endQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE)
      active = false
      pending = true
    },
    release,
  }
}
