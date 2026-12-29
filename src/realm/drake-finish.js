import * as T from 'three'

// Both meshes share a rig. Pearl scales, gold settings, eyes and luminous
// inlay use one opaque pass. Only the thin sails need alpha blending.
export function drakeMaterial(accent, gaze, web) {
  const material = new T.MeshLambertMaterial({
    vertexColors: true,
    side: web ? T.DoubleSide : T.FrontSide,
    transparent: web,
    depthWrite: !web,
  })
  material.forceSinglePass = true
  material.onBeforeCompile = (shader) => {
    shader.uniforms.glowColor = accent
    shader.uniforms.gaze = gaze
    shader.vertexShader =
      'attribute vec3 surface; varying vec3 paint;\n' +
      shader.vertexShader
        // The rig stores two influences at most, including the wing membranes.
        .replace(
          '#include <skinbase_vertex>',
          `#ifdef USE_SKINNING
            mat4 boneMatX = getBoneMatrix(skinIndex.x);
            mat4 boneMatY = getBoneMatrix(skinIndex.y);
            const mat4 boneMatZ = mat4(0.), boneMatW = mat4(0.);
           #endif`,
        )
        .replace('#include <begin_vertex>', '#include <begin_vertex>\n paint=surface;')
    shader.fragmentShader =
      'uniform vec3 glowColor; uniform vec4 gaze; varying vec3 paint;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      vec3 view = normalize(vViewPosition);
      float edge = 1.-clamp(dot(view,normal),0.,1.);
      edge*=edge;
      vec3 key=normalize(vec3(-.47,.86,.9));
      vec3 reflection = reflect(-view,normal);
      float spec = max(0.,dot(key,reflection));
      vec3 pearl = mix(vec3(.21,.32,.71),glowColor,.42);
      vec2 local=paint.xy;
      vec2 pixel=fwidth(local);
      float fine=1.-smoothstep(.45,1.6,length(pixel*vec2(41.,27.)));
      float kind=paint.z;
      if (kind<.5) {
        // Short down follows the skin rather than the screen.
        float fibres=sin(local.x*619.+3.*sin(local.y*31.+local.x*69.));
        outgoingLight*=.84+.23*local.y+.072*fibres*(1.-smoothstep(.002,.006,pixel.x));
        outgoingLight+=pearl*(.24*edge+.105*pow(spec,15.));
      } else if(kind<1.5){
        float band=exp(-16.*abs(reflection.y-.22));
        outgoingLight=diffuseColor.rgb*(.47+.86*edge+.96*band)+outgoingLight*.47+pow(spec,19.);
      } else if(kind<2.5){
        outgoingLight=diffuseColor.rgb*glowColor*(1.7+.55*edge)+.21;
      } else if(kind<3.5){
        // Colour, aperture and the fine radial fibres sit behind a clear
        // cornea. Its two highlights travel with the viewing angle.
        vec2 pos=local-gaze.xy;
        float r=length(pos);
        float aperture=length(pos*vec2(gaze.w,1.));
        float aa=clamp(.55*max(pixel.x,pixel.y),.02,.15);
        float fibres=cos(29.*atan(pos.y,pos.x+.00001)+12.*r);
        float radial=1.-smoothstep(.025,.103,max(pixel.x,pixel.y));
        float ring=smoothstep(gaze.z-aa,gaze.z+aa,aperture)*(1.-smoothstep(.85-aa,.85+aa,r));
        vec3 iris=diffuseColor.rgb*(.23+1.16*smoothstep(-.51,.87,-pos.y));
        iris*=.92+.2*fibres*radial;
        vec3 ink=vec3(.006,.009,.029);
        float caustic=1.-smoothstep(.02,.12+aa,abs(r-.69));
        iris+=caustic*max(0.,-pos.y)*(.74*diffuseColor.rgb+.19);
        vec2 glint=local-.06*reflection.xy;
        float shine=1.-smoothstep(.145-aa,.145+aa,length(glint-vec2(-.25,.335)));
        shine+=1.-smoothstep(.069-aa,.069+aa,length(glint-vec2(.37,-.345)));
        float cap=smoothstep(.05,.59,local.y)*(1.-smoothstep(.63,.96,length(local)));
        outgoingLight=mix(ink,iris,ring)+vec3(.065,.11,.22)*cap+2.15*shine+.079*pow(spec,13.);
      } else if(kind<4.5){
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
      } else if(kind<6.5){
        // A pale tapering rachis with oblique barbs, or the branching
        // veins of Sylvan's leaves. Fade fine marks on distant creatures.
        bool leaf=kind>5.5;
        float x=abs(local.x*2.-1.);
        float t=local.y;
        float line=.027+.066*(1.-t);
        float shaft=1.-smoothstep(line*.4,line+pixel.x*2.,x);
        float curl=t-.21*x*(.54+.51*t);
        float vane=cos((leaf?35.:94.)*curl);
        float strip=1.-smoothstep(.54,.925,abs(vane));
        float visible=1.-smoothstep(.016,.077,pixel.y+.18*pixel.x);
        float scallop=smoothstep(.79,.93,cos(curl*23.))*smoothstep(.33,.93,x);
        outgoingLight*=.66+.41*t+.18*(1.-x)-.21*scallop+.13*strip*visible;
        outgoingLight+=pearl*(.21*edge+.13*pow(spec,16.));
        outgoingLight+=(.175+.19*diffuseColor.rgb)*(shaft+.26*max(0.,vane)*visible)*smoothstep(.06,.44,t);
      } else {
        vec2 tiles=local*vec2(41.,27.);
        float lip=cos(tiles.y*6.2832-1.46*cos(tiles.x*3.1416+3.1416*floor(tiles.y)));
        outgoingLight*=.77+.27*local.y+.132*fine*lip;
        outgoingLight+=pearl*(.32*edge+.25*pow(spec,17.));
      }
      #include <opaque_fragment>
      `,
      )
  }
  return material
}
