import * as T from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'

// Keep highlights in linear HDR until the final pass. The light pyramid never
// exceeds a quarter of the drawing-buffer area. Skip it on tile-limited devices.
export function lens(renderer, low) {
  if (low || !renderer.extensions.has('EXT_color_buffer_float'))
    return {
      resize() {},
      render: (scene, camera, sun, dusk, time, draw) =>
        draw ? draw() : renderer.render(scene, camera),
    }
  const gl = renderer.getContext()
  const supported = gl.getInternalformatParameter(gl.RENDERBUFFER, gl.RGBA16F, gl.SAMPLES)
  const frame = new T.WebGLRenderTarget(1, 1, {
    type: T.HalfFloatType,
    depthTexture: new T.DepthTexture(1, 1, T.UnsignedIntType),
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
  const depth = { value: frame.depthTexture },
    invProjection = { value: new T.Matrix4() },
    worldFromView = { value: new T.Matrix4() },
    shadowTransform = { value: new T.Matrix4() },
    mapDepth = { value: null },
    skyTime = { value: 0 },
    outdoors = { value: true },
    fogLight = { value: new T.Color() },
    pixel = { value: new T.Vector2() }
  // The broad shafts of light are smooth away from depth boundaries.
  // Trace them once per 2×2 pixels and keep the ray length for the resolve.
  const mistBuffer = new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType, depthBuffer: false })
  const shared = {
    depth,
    invProjection,
    worldFromView,
    shadowTransform,
    mapDepth,
    skyTime,
    fogLight,
    outdoors,
  }
  const atmosphere = `
    #include <packing>
    uniform sampler2D depth,mapDepth;
    uniform mat4 invProjection,worldFromView,shadowTransform;
    uniform float skyTime;
    uniform vec3 fogLight;
    uniform bool outdoors;
    vec3 viewPos(vec2 uv){
      vec4 v=invProjection*vec4(uv*2.-1.,texture2D(depth,uv).r*2.-1.,1.);
      return v.xyz/v.w;
    }
    // Integrate illuminated mist along the camera ray with the same
    // shadow projection used by the opaque scene. Jitter removes bands.
    vec3 haze(vec3 eye,vec3 ray,float lengthInAir,float seed){
      float total=0.,weight=0.;
      vec3 stepVec=ray*min(lengthInAir,190.)/12.;
      vec3 shadowEye=(shadowTransform*vec4(eye,1.)).xyz;
      vec3 shadowStep=mat3(shadowTransform)*stepVec;
      // Orthographic sunlight makes this segment affine. When both ends
      // miss the same side, reach is exactly zero at all 12 sample points.
      // Include the full jitter interval and leave a margin at the border.
      vec2 endUV=shadowEye.xy+12.*shadowStep.xy;
      bool outside=any(lessThan(max(shadowEye.xy,endUV),vec2(-.0001))) ||
                   any(greaterThan(min(shadowEye.xy,endUV),vec2(1.0001)));
      for(int i=0;i<12;i++){
        vec3 pos=eye+stepVec*(float(i)+seed);
        float cloud=sin(pos.x*.132+skyTime*.1)*sin(pos.z*.091+pos.y*.086);
        float vapor=exp(-max(0.,pos.y-2.)*.062)*(.85+.15*cloud);
        float light=.6;
        if(!outside){
          vec3 proj=shadowEye+shadowStep*(float(i)+seed);
          float reach=1.-smoothstep(.415,.5,max(abs(proj.x-.5),abs(proj.y-.5)));
          float lit=step(proj.z-.0007,unpackRGBAToDepth(textureLod(mapDepth,proj.xy,0.)));
          light=mix(.6,lit,reach);
        }
        total+=light*vapor;
        weight+=vapor;
      }
      return (fogLight*total+vec3(.05,.084,.145)*weight)*length(stepVec)*.00185;
    }
`
  const scatter = stage(
    shared,
    atmosphere +
      `
    void main(){
      vec3 vp=viewPos(vUv);
      vec3 ray=mat3(worldFromView)*normalize(vp);
      float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
      float limit=min(length(vp),190.);
      gl_FragColor=vec4(haze(worldFromView[3].xyz,ray,limit,jitter),limit);
    }`,
  )
  const output = stage(
    {
      ...shared,
      pixel,
      mistBuffer: { value: mistBuffer.texture },
      base: { value: frame.texture },
      glow: { value: pyramid.map((p) => p.texture) },
    },
    atmosphere +
      `
    uniform sampler2D base,glow[5],mistBuffer;
    uniform vec2 pixel;
    // Screen-space contact shadow between nearby surfaces. Reject
    // depth discontinuities so the skyline cannot bleed onto the buildings.
    float contact(vec3 p,vec3 n,float seed){
      if(p.z< -85.)return 1.;
      float span=clamp(-.034*p.z,.18,1.35);
      vec2 d=vec2(cos(seed),sin(seed));
      vec2 width=vec2(pixel.x/pixel.y,1.)*clamp(span*1.45/-p.z,.006,.085);
      float sum=0.;
      for(int i=0;i<9;i++){
        vec3 v=viewPos(vUv+d*width*(.095+float(i)*.097))-p;
        float dist=length(v);
        sum+=max(dot(n,v)/(dist+.001)-.16,0.)*(1.-smoothstep(span*.45,span*2.75,dist));
        d=mat2(-.7374,.6755,-.6755,-.7374)*d;
      }
      return 1.-min(.51,sum*.169);
    }
    void main(){
      float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
      vec3 eye=worldFromView[3].xyz;
      vec3 vp=viewPos(vUv);
      vec3 ray=mat3(worldFromView)*normalize(vp);
      vec3 normal=normalize(cross(dFdx(vp),dFdy(vp))+vec3(0.,0.,1e-9));
      vec3 c=texture2D(base,vUv).rgb;
      c*=contact(vp,normal,jitter*6.283);
      if(outdoors){
      vec4 fog=texture2D(mistBuffer,vUv);
      float limit=min(length(vp),190.);
      // Thin foliage and silhouettes can straddle a depth edge. Trace
      // only unresolved pixels again instead of borrowing the sky's light.
      if(abs(limit-fog.a)>max(.15,.055*limit))
        c+=haze(eye,ray,limit,jitter);
      else
        c+=fog.rgb*limit/max(.001,fog.a);
      }
      vec3 mist=texture2D(glow[0],vUv).rgb*.09+texture2D(glow[1],vUv).rgb*.12+
        texture2D(glow[2],vUv).rgb*.16+texture2D(glow[3],vUv).rgb*.2+texture2D(glow[4],vUv).rgb*.23;
      vec2 d=vUv-.5;
      c=(c+mist*.39)*(1.03-.63*dot(d,d));
      float luma=dot(c,vec3(.2126,.7152,.0722));
      c=mix(vec3(luma),c,.94)*mix(vec3(.87,.97,1.09),vec3(1.055,1.012,.967),smoothstep(0.,.53,luma));
      c=max(vec3(0.),c*(1.05-.115*exp(-luma*7.)));
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  )
  return {
    frame,
    resize(w, h) {
      pixel.value.set(1 / w, 1 / h)
      frame.setSize(w, h)
      mistBuffer.setSize(Math.max(1, w >> 1), Math.max(1, h >> 1))
      pyramid.forEach((p, i) =>
        p.setSize(Math.max(1, (w / scales[i]) | 0), Math.max(1, (h / scales[i]) | 0)),
      )
    },
    render(scene, camera, sun, dusk, time, draw, air = 1) {
      renderer.setRenderTarget(frame)
      if (draw) draw()
      else renderer.render(scene, camera)
      invProjection.value.copy(camera.projectionMatrixInverse)
      worldFromView.value.copy(camera.matrixWorld)
      outdoors.value = !!sun
      if (sun) {
        shadowTransform.value.copy(sun.shadow.matrix)
        mapDepth.value = sun.shadow.map.texture
        skyTime.value = time
        fogLight.value.copy(sun.color).multiplyScalar((0.53 - 0.31 * dusk) * air)
        renderer.setRenderTarget(mistBuffer)
        scatter.render(renderer)
      }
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
