import * as T from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'

// Keep highlights in linear HDR until the final pass. The light pyramid never
// exceeds a quarter of the drawing-buffer area. Skip it on tile-limited devices.
export function lens(renderer, low) {
  if (low || !renderer.extensions.has('EXT_color_buffer_float'))
    return { resize() {}, render: (scene, camera) => renderer.render(scene, camera) }
  const gl = renderer.getContext()
  const supported = gl.getInternalformatParameter(gl.RENDERBUFFER, gl.RGBA16F, gl.SAMPLES)
  const frame = new T.WebGLRenderTarget(1, 1, {
    type: T.HalfFloatType,
    samples: supported?.length ? 2 : 0,
  })
  const scales = [2, 4, 8, 16, 32]
  const pyramid = scales.map(
    () => new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType, depthBuffer: false }),
  )
  const stage = (uniforms, fragmentShader) =>
    new FullScreenQuad(
      new T.ShaderMaterial({
        uniforms,
        depthTest: false,
        depthWrite: false,
        vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
        fragmentShader: 'varying vec2 vUv;\n' + fragmentShader,
      }),
    )
  const src = { value: null },
    stepSize = { value: new T.Vector2() },
    cut = { value: 0 }
  const reduce = stage(
    { src, stepSize, cut },
    `
    uniform sampler2D src;uniform vec2 stepSize;uniform float cut;
    void main(){
      vec2 u=stepSize;
      vec3 c=.25*(texture2D(src,vUv-u).rgb+texture2D(src,vUv+u).rgb
        +texture2D(src,vUv+vec2(u.x,-u.y)).rgb+texture2D(src,vUv+vec2(-u.x,u.y)).rgb);
      float l=dot(c,vec3(.3,.6,.1));
      gl_FragColor=vec4(min(vec3(5.),c)*mix(1.,smoothstep(.56,1.36,l),cut),1.);
    }`,
  )
  const output = stage(
    { base: { value: frame.texture }, glow: { value: pyramid.map((p) => p.texture) } },
    `
    uniform sampler2D base,glow[5];
    void main(){
      vec3 c=texture2D(base,vUv).rgb;
      vec3 mist=texture2D(glow[0],vUv).rgb*.09+texture2D(glow[1],vUv).rgb*.12+
        texture2D(glow[2],vUv).rgb*.16+texture2D(glow[3],vUv).rgb*.2+texture2D(glow[4],vUv).rgb*.23;
      vec2 d=vUv-.5;
      c=(c+mist*.47)*(1.03-.59*dot(d,d));
      c*=vec3(.99,.995,1.04);
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  )
  return {
    resize(w, h) {
      frame.setSize(w, h)
      pyramid.forEach((p, i) =>
        p.setSize(Math.max(1, (w / scales[i]) | 0), Math.max(1, (h / scales[i]) | 0)),
      )
    },
    render(scene, camera) {
      renderer.setRenderTarget(frame)
      renderer.render(scene, camera)
      let prev = frame
      for (const p of pyramid) {
        src.value = prev.texture
        cut.value = prev === frame ? 1 : 0
        const spread = cut.value ? 0.58 : 1.21
        stepSize.value.set(spread / prev.width, spread / prev.height)
        renderer.setRenderTarget(p)
        reduce.render(renderer)
        prev = p
      }
      renderer.setRenderTarget(null)
      output.render(renderer)
    },
  }
}
