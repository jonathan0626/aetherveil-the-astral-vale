import * as T from 'three'

// Bake a finish ID beside each primitive's local UVs. The pupil, coat
// and polished fittings stay in the same draw as their animated parent.
export function addFinishes(geometry, parts) {
  const uv = geometry.attributes.uv
  let offset = 0
  for (const { g, finish } of parts) {
    // Leave a unit gap so a seam at u=1 keeps the correct finish.
    for (let end = offset + g.attributes.position.count; offset < end; offset++) {
      uv.array[offset * 2] += finish * 2
    }
  }
  return geometry
}

export function keeperMaterial() {
  const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 grain;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
   #include <begin_vertex>
   float surface=floor(uv.x*.5+.125);
   grain=vec3(uv.x-2.*surface,uv.y,surface);
 `,
      )
    shader.fragmentShader =
      'varying vec3 grain;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      vec3 incident=normalize(vViewPosition);
      vec3 env=reflect(-incident,normal);
      vec3 key=normalize(vec3(-.57,.92,.73));
      float fillLight = dot(normal, key);
      float rim = pow(1.-clamp(dot(normal,incident),0.,1.), 3.);
      outgoingLight += diffuseColor.rgb*(.32+.42*max(0.,fillLight)+.29*rim);
      // Filter close-up strokes before they become sub-pixel.
      vec2 uvGrain=grain.xy;
      vec2 spread=fwidth(uvGrain);
      float fine=1.-smoothstep(.003,.024,max(spread.x,spread.y*.42));
      float kind=grain.z;
      if (kind>.5 && kind<2.5) {
         float gloss=pow(max(0.,dot(env, key)),9.);
         if(kind<1.5) {
           float ray=sin(240.*uvGrain.x+12.*uvGrain.y);
           outgoingLight*=.52+.27*ray*fine+1.05*(1.-smoothstep(.3,.68,uvGrain.y));
         }else{
           outgoingLight+=vec3(.033,.054,.102)*smoothstep(.5,.83,uvGrain.y);
         }
         outgoingLight+=vec3(.47,.67,1.)*(gloss*.42+rim*.26);
      } else if(kind>2.5 && kind<4.5) {
         float curl=sin(uvGrain.x*37.+uvGrain.y*6.);
         float strand=uvGrain.x*817.+2.3*curl+5.*uvGrain.y+sin(38.*uvGrain.y+125.*uvGrain.x);
         float nap=sin(strand)*.089+sin(strand*1.73)*.08;
         float shade=.73+.32*smoothstep(.13,.69,uvGrain.y);
         if(kind<3.5){
           vec2 row=uvGrain*vec2(22.,9.);
           float scallop=cos(6.283*row.y+2.31*cos(row.x*3.1416));
           nap+=.14*scallop;
         }
         outgoingLight*=shade+nap*fine;
         outgoingLight+=rim*(.27*diffuseColor.rgb+vec3(.023,.041,.073));
      } else if(kind>4.5&&kind<5.5){
         float shine=exp(-17.*abs(env.y-.34))+.85*pow(max(0.,dot(env,key)),7.);
         outgoingLight=outgoingLight*(.58+.34*env.y)+(.18+diffuseColor.rgb)*(shine+rim*.55);
      } else if(kind>5.5) {
         float thread=sin(530.*uvGrain.x)*sin(126.*uvGrain.y);
         if(kind>6.5) {
           float slat=fract(uvGrain.x*16.+.5);
           float cut=1.-smoothstep(.006,.02+spread.x*8.,min(slat,1.-slat));
           thread=.6*sin(706.*uvGrain.x+3.*sin(uvGrain.y*10.+uvGrain.x*57.))-.45-3.*cut;
         }else outgoingLight+=rim*vec3(.065,.078,.132);
         outgoingLight*=1.+.15*fine*thread;
      }
      #include <opaque_fragment>
    `,
      )
  }
  return material
}
