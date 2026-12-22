import * as T from 'three'

// Both meshes share a rig. Pearl scales, gold settings, eyes and luminous
// inlay use one opaque pass. Only the thin sails need alpha blending.
export function drakeMaterial(accent, web) {
  const material = new T.MeshLambertMaterial({
    vertexColors: true,
    side: web ? T.DoubleSide : T.FrontSide,
    transparent: web,
    depthWrite: !web,
  })
  material.forceSinglePass = true
  material.onBeforeCompile = (shader) => {
    shader.uniforms.glowColor = accent
    shader.vertexShader =
      'attribute vec3 surface; varying vec3 paint;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n paint=surface;',
      )
    shader.fragmentShader =
      'uniform vec3 glowColor;varying vec3 paint;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      vec3 view = normalize(vViewPosition);
      float edge = pow(1.-clamp(dot(view,normal),0.,1.),2.);
      vec3 key=normalize(vec3(-.47,.86,.9));
      vec3 reflection = reflect(-view,normal);
      float spec = max(0.,dot(key,reflection));
      vec3 pearl = mix(vec3(.21,.32,.71),glowColor,.47);
      vec2 local=paint.xy;
      vec2 tiles=local*vec2(41.,27.);
      float fine=1.-smoothstep(.45,1.6,length(fwidth(tiles)));
      float kind=paint.z;
      if (kind<.5) {
        // Stagger tiny scallops around the latitude rings of the hide.
        float lip=cos(tiles.y*6.2832-1.46*cos(tiles.x*3.1416+3.1416*floor(tiles.y)));
        outgoingLight*=.82+.29*local.y+.087*fine*lip;
        outgoingLight+=pearl*(.23*edge+.26*pow(spec,17.));
      } else if(kind<1.5){
        float band=exp(-16.*abs(reflection.y-.22));
        outgoingLight=diffuseColor.rgb*(.47+.86*edge+.96*band)+outgoingLight*.47+pow(spec,19.);
      } else if(kind<2.5){
        outgoingLight=diffuseColor.rgb*glowColor*(1.7+.55*edge)+.21;
      } else if(kind<3.5){
        vec2 pos=local;
        float r=length(pos);
        float sparkle = 1.-smoothstep(.13,.19,length(pos-vec2(-.29,.38)));
        sparkle+=1.-smoothstep(.058,.099,length(pos-vec2(.36,-.37)));
        float streak=cos(49.*atan(pos.y,pos.x)+12.*r);
        vec3 iris=mix(vec3(1.38,.64,.114),vec3(.082,.016,.013),smoothstep(-.8,.61,pos.y));
        iris*=.92+.135*streak*fine;
        vec3 ink=vec3(.006,.009,.029);
        float pupil=smoothstep(.621,.663,length(pos*vec2(1.13,1.)))*(1.-smoothstep(.84,.924,r));
        outgoingLight=mix(ink,iris,pupil)+vec3(.038,.073,.172)*smoothstep(.11,.79,pos.y)+3.4*sparkle+.085*pow(spec,11.);
      } else {
        float t=local.y;
        float vein=sin(local.x*60.+3.*sin(t*5.));
        float seam=1.-smoothstep(.0,.068,min(local.x,1.-local.x));
        float border=smoothstep(.94,1.,t);
        vec3 sail=mix(vec3(.011,.019,.118),glowColor*.37,smoothstep(.22,.98,t));
        outgoingLight=sail*(.74+.41*edge+.048*fine*vein)+.14*outgoingLight+glowColor*(.57*seam+.56*border);
        vec2 starCell=local*vec2(3.,6.);
        float seed=fract(dot(floor(starCell),vec2(.48241,.63829)));
        vec2 mid=vec2(.38+.26*cos(seed*69.),.5+.24*sin(seed*33.));
        float speck=(1.-smoothstep(.058,.104,length(fract(starCell)-mid)))*smoothstep(.16,.73,t);
        float thread=1.-smoothstep(.001,.009,abs(t-.77+.039*sin(local.x*3.1416)));
        outgoingLight+=glowColor*(speck*step(.45,seed)*1.68+thread*.35);
        diffuseColor.a=.79+.12*border+.067*seam;
      }
      #include <opaque_fragment>
      `,
      )
  }
  return material
}
