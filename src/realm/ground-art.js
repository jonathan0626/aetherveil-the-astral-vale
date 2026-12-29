import * as T from 'three'
import { groundBeast } from './ground-beast.js'
import { isLoomWard, territories, wildlifeCapacity, wildlifeDistance } from './wildlife.js'
import { clamp, surface, prng, radius, terrainSpacing } from './valley.js'

// The simulation uses continuous heights. Sample the rendered triangles
// near a beast instead, so hooves do not hover over the coarser mobile mesh.
function visualFloor(low) {
  const step = terrainSpacing(low)
  // Span the entire world plus the off-edge contact probes on both sides.
  // A fixed 1024-row key aliases the north and south of the wider valley.
  const stride = 2 * Math.ceil(radius / step) + 8
  const cache = new Map()
  function vertex(x, z) {
    const key = x * stride + z
    let height = cache.get(key)
    if (height !== undefined) return height
    if (cache.size >= 2048) cache.delete(cache.keys().next().value)
    height = surface(x * step, z * step)
    cache.set(key, height)
    return height
  }
  function floor(x, z) {
    const u = x / step,
      v = z / step
    const i = Math.floor(u),
      j = Math.floor(v)
    const a = u - i,
      b = v - j
    const east = vertex(i + 1, j),
      south = vertex(i, j + 1)
    return a + b < 1
      ? vertex(i, j) * (1 - a - b) + east * a + south * b
      : vertex(i + 1, j + 1) * (a + b - 1) + east * (1 - b) + south * (1 - a)
  }
  return { floor, vertex, step }
}

// One deterministic, tiled texture for the fur, stone and carapaces. R is combed guard
// hair, G distance to each follicle cluster, B distance to the seam between
// neighbours and A the tint of each patch. Compute these once and mip them
// together instead of running a cell-noise search per screen pixel.
function fibres() {
  const random = prng(7081)
  const values = new Float32Array(128 * 128)
  for (let i = 0; i < 1700; i++) {
    const x = random() * 128,
      y = Math.floor(random() * 128)
    const length = 7 + Math.floor(random() * 16)
    const bend = random() * 3 - 1.5,
      tint = (random() - 0.5) * 159
    for (let j = 0; j < length; j++) {
      const t = j / length
      const dx = x + t * bend + t * t * 1.32
      const row = ((y + j) & 127) * 128
      const strength = tint * (1 - Math.abs(2 * t - 1))
      const col = Math.floor(dx),
        part = dx - col
      values[row + (col & 127)] += strength * (1 - part)
      values[row + ((col + 1) & 127)] += strength * part
    }
  }
  const pixels = new Uint8Array(values.length * 4)
  const seeds = Array.from({ length: 64 }, () => [
    0.18 + random() * 0.64,
    0.18 + random() * 0.64,
    random(),
  ])
  for (let i = 0; i < values.length; i++) {
    const x = (i % 128) / 16,
      y = Math.floor(i / 128) / 16
    const u = Math.floor(x),
      v = Math.floor(y)
    let first = Infinity,
      second = Infinity,
      tint = 0
    for (let a = u - 1; a <= u + 1; a++)
      for (let b = v - 1; b <= v + 1; b++) {
        const seed = seeds[(b & 7) * 8 + (a & 7)]
        const d = (x - a - seed[0]) ** 2 + (y - b - seed[1]) ** 2
        if (d < first) {
          second = first
          first = d
          tint = seed[2]
        } else if (d < second) second = d
      }
    const r = Math.sqrt(first)
    pixels[i * 4] = clamp(Math.round(128 + values[i]), 0, 255)
    pixels[i * 4 + 1] = Math.min(255, r * 255)
    pixels[i * 4 + 2] = Math.min(255, (Math.sqrt(second) - r) * 320)
    pixels[i * 4 + 3] = Math.round(255 * tint)
  }
  const map = new T.DataTexture(pixels, 128, 128, T.RGBAFormat)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = map.needsUpdate = true
  return map
}

// A single program drives all ground silhouettes. gait.zw is the local slope
// under the paws. state is charge, hit flash (negative for death), ice, strike.
const vertex = `
  attribute vec2 rig;
  attribute vec4 state;
  attribute vec4 gait;
  attribute vec4 motion;
  attribute vec4 feet;
  attribute vec3 anatomy;
  attribute vec4 habit;
  varying vec4 details;
  varying vec3 coat;
  varying vec2 strand;
  varying vec4 effects;
  varying float finish;
  uniform float clock;
  uniform float flicker;
  mat2 bend(float t){
    float c=cos(t),s=sin(t);
    return mat2(c,s,-s,c);
  }
`

const pose = `
  #include <beginnormal_vertex>
  vec3 moved=position;
  coat=position;
  details=vec4(anatomy.x, (abs(position.x)-anatomy.z)*23., (position.y-anatomy.y-.048)*29.,0.);
  strand=rig.x>3.5 ? vec2(position.x+position.z*.8,position.y)
    : vec2(position.x*.72+position.y+sin(position.z*8.+position.y*7.)*.037,position.z+position.x*.31);
  if(position.z>1.02)strand=vec2(position.x,position.y+.71*position.z);
  effects=state;
  finish=rig.y;
  float rest=habit.x*(1.-state.z);
  float watch=habit.y*(1.-state.z);
  float breath=sin(clock*2.6+instanceMatrix[3].x)*(1.-state.z);
  float rush=gait.y;
  float trot=motion.y;
  float crouch=state.x;
  float pounce=state.w;
  bool ram=anatomy.x==1.;
  bool lynx=anatomy.x==2.;
  bool stag=anatomy.x==0.;
  float flex=sin(clock*2.18+instanceMatrix[3].z)*(1.-state.z);
  float leap=lynx ? sin(3.14159265*pounce) : 0.;
  if(anatomy.x>4.5){
    float side=sign(position.x);
    float flinch=max(0.,state.y);
    if(anatomy.x==8.){
      // The folded primaries turn out from the shoulder and the seven
      // flight plumes open in sequence, well before the fan is released.
      float sing=max(0.,habit.z);
      float doze=max(0.,-habit.w);
      float flare=max(sing*.62,max(smoothstep(.06,.77,crouch),smoothstep(.06,.8,pounce)));
      float spring=sin(3.14159265*pounce);
      float bob=.017*breath-.08*rest-.084*motion.z*trot-.104*crouch-.133*doze;
      float recoil=.122*pounce-.05*crouch-.056*flinch;
      if(rig.x==4.||rig.x==5.){
        float plant=1.-smoothstep(.08,.86,position.y);
        float swing=max(0.,side*motion.x);
        float lift=swing*swing*trot*.23;
        moved.y+=mix(bob,feet[int(rig.x)-4]+lift,plant);
        moved.z+=mix(recoil,-side*gait.x,plant);
        objectNormal.yz=bend(.2*side*gait.x)*objectNormal.yz;
      }else{
        if(rig.x==6.||rig.x==7.){
          vec3 pivot=vec3(side*.404,1.22,.217);
          mat2 spread=bend(side*(.064+.033*flex+1.04*flare+.136*rush));
          mat2 lift=bend(side*(.518*flare-.717*spring+.046*breath+.15*motion.z*rush));
          moved.xz=spread*(moved.xz-pivot.xz)+pivot.xz;
          moved.xy=lift*(moved.xy-pivot.xy)+pivot.xy;
          objectNormal.xz=spread*objectNormal.xz;
          objectNormal.xy=lift*objectNormal.xy;
        }else if(rig.x>=3.){
          float ray=rig.x==3.?0.:floor((rig.x-6.)*.5)*(mod(rig.x,2.)==0.?-1.:1.);
          float fold=smoothstep(.03,.4,-position.z-.64);
          mat2 fan=bend(fold*(ray*(.034+.251*flare)+.053*watch+.086*gait.x+.031*flex));
          mat2 raise=bend(fold*(.046*breath+.398*flare-.21*doze-.114*trot*motion.z));
          vec3 root=vec3(0.,1.166,-.645);
          moved.xz=fan*(moved.xz-root.xz)+root.xz;
          moved.yz=raise*(moved.yz-root.yz)+root.yz;
          objectNormal.xz=fan*objectNormal.xz;
          objectNormal.yz=raise*objectNormal.yz;
        }else if(rig.x==1.){
          mat2 nod=bend(1.643*rest-.211*sing+.066*trot*motion.z+.035*breath
            +.124*crouch-.144*spring-.343*motion.w*flare);
          vec3 base=vec3(0.,1.123,.409);
          mat2 glance=bend(.294*watch+.043*flex);
          moved.yz=nod*(moved.yz-base.yz)+base.yz;
          moved.xz=glance*(moved.xz-base.xz)+base.xz;
          objectNormal.yz=nod*objectNormal.yz;
          objectNormal.xz=glance*objectNormal.xz;
        }
        moved.y+=bob;
        moved.z+=recoil;
      }
      moved.y+=.167*spring;
    }else if(anatomy.x==9.){
      // First brace the scales and tuck the muzzle below the collar.
      float brace=max(smoothstep(.08,.86,crouch),smoothstep(.05,.49,pounce));
      float doze=max(0.,-habit.w);
      float pound=sin(28.*pounce)*step(.001,pounce);
      float dip=.021*breath-.139*brace-.104*rest-.063*trot*motion.z-.071*doze+.047*pound;
      float thrust=.141*pounce-.055*flinch-.109*crouch;
      if(rig.x>=4.){
        float pair=rig.x==4.||rig.x==7.?1.:-1.;
        float plant=1.-smoothstep(.094,.821,position.y);
        float swing=max(0.,-pair*motion.x);
        float rake=rig.x<6. ? smoothstep(.59,.88,rest)*sin(8.*clock)*pair*(1.-doze) : 0.;
        moved.y+=mix(dip,feet[int(rig.x)-4]+swing*swing*trot*.192+
          max(0.,rake)*.119+.136*abs(pound),plant);
        moved.z+=mix(thrust,pair*(gait.x+.226*pound)+.145*rake,plant);
        objectNormal.yz=bend(-.42*pair*gait.x)*objectNormal.yz;
      }else{
        if(rig.x==3.){
          float along=smoothstep(.798,2.5,-position.z);
          vec3 hinge=vec3(0.,.815,-.864);
          mat2 swish=bend((.132*flex+.271*gait.x+.062*watch+.507*doze)*along);
          mat2 lift=bend((.468*brace+.045*breath+.096*pound)*along);
          moved.xz=swish*(moved.xz-hinge.xz)+hinge.xz;
          moved.yz=lift*(moved.yz-hinge.yz)+hinge.yz;
          objectNormal.xz=swish*objectNormal.xz;
          objectNormal.yz=lift*objectNormal.yz;
        }else if(rig.x==1.){
          mat2 sniff=bend(.469*rest+.208*brace+.042*trot*motion.z+.023*breath);
          mat2 track=bend(.435*watch+.036*flex);
          vec3 hinge=vec3(0.,.916,.77);
          moved.yz=sniff*(moved.yz-hinge.yz)+hinge.yz;
          moved.xz=track*(moved.xz-hinge.xz)+hinge.xz;
          objectNormal.yz=sniff*objectNormal.yz;
          objectNormal.xz=track*objectNormal.xz;
          moved.z-=.239*brace;
        }else if(rig.y>1.5){
          float raise=brace*(.15+.064*sin(7.*position.z+8.*crouch));
          moved.xy+=(moved.xy-vec2(0.,.873))*raise;
        }
        moved.y+=dip;
        moved.z+=thrust;
      }
      // Wrap the spine around the two shoulders. Claws tuck inside,
      // the thick tail protects the underside and the overlapping mantle
      // stays on the outside of the roll. Share the actual lunge clock.
      if(crouch>.28||pounce>.02){
        float curl=max(smoothstep(.28,.93,crouch),smoothstep(.02,.24,pounce));
        float tail=smoothstep(1.,2.24,-position.z);
        float radius=.736+.46*(position.y-.91)+.416*tail;
        float arc=1.43*position.z;
        float spin=6.2831853*clamp((1.-pounce)/.76,0.,1.);
        mat2 coil=bend(arc+spin);
        moved.x*=1.-curl*.085;
        moved.yz=mix(moved.yz,vec2(1.148,0.)+coil*vec2(radius,0.),curl);
        objectNormal.yz=bend(arc*curl+spin)*objectNormal.yz;
      }
    }else if(anatomy.x==5.){
      // The colossus carries its weight high. Sink the shoulders first,
      // then rotate the fists together over the runestone before they hit.
      float wind=smoothstep(.05,.75,crouch)*(1.-smoothstep(.79,1.,crouch));
      float lift=wind;
      float impact=smoothstep(.8,1.,crouch)+smoothstep(.18,.93,pounce);
      float bodyY=.023*breath-.19*rest-.062*trot*motion.z-.146*wind-.28*impact;
      float gaitRoll=.046*trot*motion.x;
      float twist=.066*gait.x+.18*watch+.153*wind-.082*impact;
      float bodyZ=.185*impact-.064*wind-.083*flinch;
      if(rig.x>=6.){
        float pair=rig.x>6.5?-1.:1.;
        float swing=max(0.,-pair*motion.x);
        float ankle=1.-smoothstep(.22,1.36,position.y);
        moved.z+=mix(bodyZ,pair*gait.x,ankle)+.19*ankle*(1.-ankle)*swing;
        moved.y+=mix(bodyY,feet[int(rig.x)-6]+.212*trot*swing*swing,ankle);
        moved.x+=gaitRoll*(1.-ankle);
        objectNormal.yz=bend(-.16*pair*gait.x)*objectNormal.yz;
      }else{
        if(rig.x>3.5){
          vec3 hinge=vec3(side*.996,2.218,-.034);
          mat2 guard=bend((.053-.202*wind-.109*impact)*side);
          mat2 punch=bend(-1.793*lift+.218*impact-.218-side*.555*gait.x);
          moved.xy=guard*(moved.xy-hinge.xy)+hinge.xy;
          moved.yz=punch*(moved.yz-hinge.yz)+hinge.yz;
          objectNormal.xy=guard*objectNormal.xy;
          objectNormal.yz=punch*objectNormal.yz;
        }else if(rig.x>2.5){
          moved.xy=(moved.xy-vec2(0.,2.014))*(1.+.051*flex+.16*wind)+vec2(0.,2.014);
        }else if(rig.x>.5){
          mat2 look=bend(rest*.28+flex*.074-wind*.138+impact*.234);
          moved.yz=look*(moved.yz-vec2(2.402,.052))+vec2(2.402,.052);
          objectNormal.yz=look*objectNormal.yz;
        }
        mat2 sway=bend(twist);
        moved.xz=sway*moved.xz;
        objectNormal.xz=sway*objectNormal.xz;
        moved+=vec3(gaitRoll,bodyY,bodyZ);
      }
    }else{
      bool beetle=anatomy.x==6.;
      float dip=.019*breath-.12*rest-.027*trot*motion.z-crouch*.107;
      float fly=sin(pounce*3.14159265);
      float surge=beetle?.127*fly:.15*pounce;
      float bodyZ=surge-crouch*.088-.043*flinch;
      if(beetle)dip+=fly*.117;
      if(rig.x>=4.&&rig.x<11.5){
        // Alternating tripods are planted in opposition. Additional
        // insect feet interpolate the probes at the outer legs.
        float index=floor((rig.x-4.)*.5);
        float along=index/(beetle?2.:3.);
        float pair=side*(mod(index,2.)<.5?-1.:1.);
        float swing=max(0.,-pair*motion.x);
        float plant=1.-smoothstep(.08,.87,position.y);
        float foot=mix(feet[int(mod(rig.x,2.))],feet[2+int(mod(rig.x,2.))],along);
        float raised=swing*swing*trot*.211;
        moved.y+=mix(dip,raised+foot,plant)+.106*fly*plant;
        moved.z+=mix(bodyZ,pair*gait.x,plant);
        moved.x+=side*(.043*crouch-.148*raised)*smoothstep(.28,1.06,abs(position.x));
        objectNormal.xz=bend(.113*gait.x*pair)*objectNormal.xz;
      }else{
        if(rig.x>11.5){
          if(beetle){
            mat2 fan=bend(side*(.022+.184*crouch+.424*fly+.045*breath));
            mat2 hinge=bend(side*(.022+.125*crouch+.079*fly+.027*flex));
            vec3 pivot=vec3(.138*side,1.048,.083);
            moved.xz=fan*(moved.xz-pivot.xz)+pivot.xz;
            moved.xy=hinge*(moved.xy-pivot.xy)+pivot.xy;
            objectNormal.xz=fan*objectNormal.xz;
            objectNormal.xy=hinge*objectNormal.xy;
          }else{
            vec3 pivot=vec3(.44*side,.49,.53);
            mat2 spread=bend(side*(-.237*crouch+.328*pounce+.079*flex+.045*motion.x*trot));
            mat2 raise=bend(-.263*crouch+.224*pounce+.05*side*trot);
            moved.xz=spread*(moved.xz-pivot.xz)+pivot.xz;
            moved.yz=raise*(moved.yz-pivot.yz)+pivot.yz;
            objectNormal.xz=spread*objectNormal.xz;
            objectNormal.yz=raise*objectNormal.yz;
          }
        }else if(!beetle&&rig.x>2.5){
          // Lift the sting while winding up. The thorax stays anchored
          // while the end of the tail snaps forward in a tighter arc.
          float along=smoothstep(.65,1.72,position.y);
          float strike=smoothstep(.79,.98,crouch)+smoothstep(.05,.73,pounce);
          mat2 sting=bend(along*(.055*breath+.06*watch-.19*crouch+.089*pounce));
          // Point the telson into the fan at release. Its aim was recorded
          // at the start of the cast, never after the rider sidesteps.
          float tip=smoothstep(-.624,.022,position.z)*smoothstep(1.016,1.311,position.y);
          mat2 barb=bend(tip*strike*(-1.171-motion.w));
          moved.yz=barb*(moved.yz-vec2(1.827,-.052))+vec2(1.827,-.052);
          objectNormal.yz=barb*objectNormal.yz;
          moved.yz=sting*(moved.yz-vec2(.71,-.79))+vec2(.71,-.79);
          objectNormal.yz=sting*objectNormal.yz;
          moved.x+=along*(.127*flex+.064*motion.x*trot);
        }else if(rig.x>.5&&rig.x<2.5){
          mat2 nod=bend(.16*rest+.018*breath+.162*crouch-.27*pounce);
          moved.yz=nod*(moved.yz-vec2(.642,.524))+vec2(.642,.524);
          objectNormal.yz=nod*objectNormal.yz;
          if(rig.x>1.5)moved.x+=side*(.068*crouch-.045*pounce+.046*flex);
        }
        moved.y+=dip;
        moved.z+=bodyZ;
      }
    }
  }else{
  // The two signed channels are exclusive pairs of idle gestures.
  // Their easing is shared by all the vertices on this animal.
  float call=max(habit.z,0.);
  float groom=max(-habit.z,0.);
  float listen=max(habit.w,0.);
  float doze=max(-habit.w,0.);
  float shoulder=smoothstep(.56,1.24,moved.y);
  float roll=trot*motion.x*(.014+rush*.024);
  float front=smoothstep(-.9,.82,moved.z);
  // A visible rib-cage breath at rest, weight transfer onto the planted diagonal.
  moved.x+=shoulder*(front-.5)*roll;
  moved.x*=1.+.026*breath*shoulder*(1.-smoothstep(.45,1.05,position.z));
  float rise=.018*breath-trot*(.032+.026*rush)*motion.z;
  // Carry the shoulders into the cut and shift the body's weight. The
  // ground contact at the wrists is reapplied below each shoulder.
  float brace=smoothstep(.06,.84,crouch);
  float swipe=smoothstep(.04,.88,pounce);
  if(!ram&&!lynx) {
    float lean=(brace*.082-swipe*.157)*smoothstep(.12,1.18,position.y);
    moved.x+=lean*front;
    moved.z+=.134*front*swipe;
    objectNormal.xy=bend(-lean*.5)*objectNormal.xy;
  }
  if(stag)rise+=.068*brace-.102*swipe;
  if(ram)rise+=.154*front*brace-.087*swipe;
  float drop=rise-.18*rest*front-crouch*(.077+.186*front)+pounce*(.07+.138*front);
  if(ram)drop-=front*pounce*.35+.22*doze;
  if(lynx)drop-=crouch*.09;
  float thrust=pounce*(.082+.17*front)-crouch*.095;
  if(rig.x>3.5 && rig.x<7.5){
    bool fore=rig.x<5.5;
    // Opposite limbs meet in diagonal pairs. In the stance half-cycle a
    // paw travels backwards at the body's ground speed, then lifts to swing.
    float pair=(rig.x==4.||rig.x==7.)?1.:-1.;
    float swing=max(0.,-pair*motion.x);
    float advance=pair*gait.x;
    float lift=swing*swing*((stag?.216:.17)+.14*rush)*trot;
    float low=1.-smoothstep(.11,1.125,position.y);
    float joint=sin(low*3.14159265);
    float fold=(fore?-1.:1.)*(.083*trot*swing+crouch*.139)*joint;
    // Front paw reaches as the head swings across the target.
    if(!ram&&!lynx)moved.x += (rig.x==4.?-.14:.035)*low*pounce;
    moved.z+=mix(thrust,advance,low)+fold;
    moved.y+=mix(drop,lift+feet[int(rig.x)-4],low);
    if(ram){
      // Kneel at rest. Before a friendly bout one hoof reaches out,
      // rakes the soil and plants again while the other three stay put.
      moved.z+=(fore?-1.:1.)*(.19*joint+.18*low)*doze;
      if(rig.x==4.){
        float scrape=groom*flicker*low;
        moved.z+=scrape*(.12+.19*flex);
        moved.y+=scrape*(.112+.112*breath);
      }
    }
    // A lifted pastern flexes under the carpus and extends before contact.
    moved.z-=(fore?.094:.044)*swing*trot*(1.-smoothstep(.06,.36,position.y));
    if(lynx){
      moved.z+=(fore?.46:-.38)*low*leap;
      moved.y+=low*leap*(fore?.21:.11);
    }else if(!ram){
      moved.z+=(fore?(rig.x==4.?.52:.22):-.22)*low*pounce;
      moved.y+=low*pounce*(fore?(rig.x==4.?.41:.21):.04);
    }
    objectNormal.yz=bend(-advance*joint)*objectNormal.yz;
  }else{
    if(rig.x==3.){
      float tail=max(0.,-position.z-.81);
      moved.x+=sin(1.9*clock+tail*1.72+instanceMatrix[3].z)*tail*.22*(1.-state.z);
      moved.y+=tail*(.07*breath+.14*trot+.14*flex*flex-crouch*.22+.23*listen-.23*doze);
      objectNormal.xz=bend(.21*tail*flex)*objectNormal.xz;
    }else if(rig.x>.5){
      if(rig.x==2.){
        float gape=stag || ram ? .032*(1.+flex)*rest+.07*crouch : .034+rest*.05*(1.+flex)+.515*crouch+.37*pounce+.037*breath;
        mat2 jaw=bend(gape+call*(.35+.066*breath));
        vec2 hinge=vec2(anatomy.y-.149,1.14);
        moved.yz=jaw*(moved.yz-hinge)+hinge;
        objectNormal.yz=jaw*objectNormal.yz;
      }
      if(rig.y==3. || (rig.y==5. && position.y>anatomy.y-.026)){
        // Both eyelids close on the same beat, staggered across the herd.
        float phase=fract(.269*clock+instanceMatrix[3].x*.571+instanceMatrix[3].z*.037);
        float blink=1.-smoothstep(.004,.032,abs(phase-.62));
        details.w=max(doze,blink*flicker*(1.-state.z)*(1.-crouch));
        float line=anatomy.y+.039+.37*(abs(position.x)-anatomy.z);
        moved.y=mix(moved.y,line,.925*details.w);
      }
      // Flick the nearer ear towards a sound. Its root stays on the skull
      // through the neck arc, independent of the branched antlers.
      if(rig.x==8.){
        float side=sign(position.x);
        float phase=fract(.311*clock+instanceMatrix[3].z*.27+side*.23);
        float flick=(1.-smoothstep(.0,.054,abs(phase-.43)))*flicker*(1.-state.z);
        float turn=.27*watch*side+.25*listen-.29*flick-.44*crouch-.21*doze;
        float perk=.21*listen+.24*flick-.38*doze-.32*crouch+.05*breath;
        vec3 hinge=vec3(.14*side,anatomy.y+.12,1.04);
        mat2 swivel=bend(side*turn);
        mat2 lift=bend(side*perk);
        moved.xz=swivel*(moved.xz-hinge.xz)+hinge.xz;
        moved.xy=lift*(moved.xy-hinge.xy)+hinge.xy;
        objectNormal.xz=swivel*objectNormal.xz;
        objectNormal.xy=lift*objectNormal.xy;
      }else if(!stag && anatomy.x!=4. && rig.y==0. && moved.z>.72 && moved.z<1.09){
        float ear=smoothstep(.23,.54,position.y-anatomy.y);
        moved.z-=ear*(.119*crouch+.038*flex);
        moved.y-=ear*.134*crouch;
      }
      // Bow from the withers and counter-rotate at the poll so the
      // muzzle can reach the water or grass without burying the horns.
      if(rig.x!=9. && (stag || ram || anatomy.x==4.)){
        float tilt=ram ? -.12*rest-.23*call : (stag?-.22*rest:0.)-.44*call;
        tilt+=.08*groom-.09*listen;
        mat2 poll=bend(tilt);
        vec2 base=vec2(anatomy.y,1.01);
        moved.yz=poll*(moved.yz-base)+base;
        objectNormal.yz=poll*objectNormal.yz;
      }
      float bow=stag ? 1.41 : ram ? 1.37 : .59;
      float nodAngle=bow*rest+.052*trot*motion.w+.033*breath+(stag?.29:.38)*crouch+(ram?.58:stag?.52:-.18)*pounce-.29*max(0.,state.y)-.24*call;
      if(rig.x==9.)nodAngle*=smoothstep(.73,1.185,position.y)*smoothstep(.18,.735,position.z);
      mat2 nod=bend(nodAngle);
      moved.yz=nod*(moved.yz-vec2(1.205,.568))+vec2(1.205,.568);
      objectNormal.yz=nod*objectNormal.yz;
      // The crest flattens over the shoulder blades instead of bulging
      // outwards as the broad base of the neck rotates to the water.
      if(rig.x==9.)moved.y-=.211*rest*smoothstep(1.3,1.51,position.y)*(1.-smoothstep(.62,.985,position.z));
      mat2 sweep=bend((.38+.69*groom+.28*listen)*watch+(!ram&&!lynx ? .19*crouch-.32*pounce : 0.)+.059*flex*(1.-rush)-roll*.55);
      moved.xz=sweep*(moved.xz-vec2(0.,.72))+vec2(0.,.72);
      objectNormal.xz=sweep*objectNormal.xz;
    }
    moved.y+=drop;
    moved.z+=thrust;
  }
  }
  float death=max(0.,-state.y);
  moved.y+=.35*leap;
  moved.y*=1.-.83*death*death;
  moved.y+=dot(gait.zw,moved.xz)*(1.-.32*smoothstep(.14,1.4,moved.y));
`
function fur(clock, low, motion) {
  const hairs = fibres()
  const material = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 0.72,
    metalness: 0.09,
  })
  if (!low) material.defines.VALE_FINE = 1
  material.customProgramCacheKey = () => 'vale-wildlife'
  material.onBeforeCompile = (shader) => {
    shader.uniforms.clock = clock
    shader.uniforms.flicker = { value: motion ? 1 : 0 }
    shader.uniforms.hairs = { value: hairs }
    shader.uniforms.horizon = { value: wildlifeDistance(low) }
    shader.vertexShader =
      vertex +
      shader.vertexShader
        .replace('#include <beginnormal_vertex>', pose)
        .replace('#include <begin_vertex>', 'vec3 transformed=moved;')
    shader.fragmentShader =
      `
      varying vec3 coat;
      varying vec4 details;
      varying vec2 strand;
      varying vec4 effects;
      varying float finish;
      uniform sampler2D hairs;
      uniform float horizon;
    ` +
      shader.fragmentShader
        .replace(
          '#include <roughnessmap_fragment>',
          `
      #include <roughnessmap_fragment>
      float far2=dot(vViewPosition,vViewPosition);
      float start=(horizon-18.)*(horizon-18.);
      if(far2>start){
        float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));
        if(grain<smoothstep(start,horizon*horizon,far2))discard;
      }
      roughnessFactor=finish>6.5?.315:finish>5.5?.76:finish<.5?.91:finish>2.5?.278:.464;
    `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
      float rim=pow(max(0.,1.-abs(dot(normal,normalize(vViewPosition)))),2.);
      vec3 fire=vec3(2.9,.116,.014);
      vec3 glint=vec3(.26,.34,.51)*rim;
      float keyLight=pow(max(dot(normal,vec3(-.46,.66,.59)),0.),7.);
      #ifdef VALE_FINE
      vec3 reflected=reflect(-normalize(vViewPosition),normal);
      float skyBand=1.-smoothstep(.04,.26,abs(reflected.y-.46));
      vec3 sky=vec3(.13,.173,.26)*skyBand;
      #endif
      if(finish<.5){
        vec4 tufts=texture2D(hairs,strand*vec2(.82,1.14));
        vec2 skin=vec2(coat.z-abs(coat.x)*.39,coat.y+abs(coat.x)*.23);
        skin+=.012*sin(skin.yx*33.+skin.xy*7.)+.019*(tufts.r-.5);
        vec4 fur=texture2D(hairs,skin*vec2(.91,1.4));
        float hair=.64*tufts.r+.36*fur.r;
        float mask=(1.-smoothstep(.64,1.05,coat.z))*smoothstep(.25,.8,coat.y);
        float back=smoothstep(1.11,1.46,coat.y);
        float flank=mask*(1.-back);
        float spotRadius=fur.g+.052*(tufts.r-.5);
        vec3 tint=diffuseColor.rgb;
        if(details.x<.5){
          float spot=1.-smoothstep(.11,.236,spotRadius);
          outgoingLight*=1.+.56*(hair-.5);
          float dew=flank*spot*fur.a*smoothstep(.76,.98,coat.y);
          outgoingLight+=dew*(vec3(.74,.57,.28)+.07*rim);
        }else if(details.x<1.5){
          // Wool gathers in scallops below the circular horn.
          outgoingLight*=.85+.21*tufts.g+.25*fur.b;
          outgoingLight+=mask*vec3(.12,.067,.026)*fur.b;
        }else if(details.x<2.5){
          float rosette=smoothstep(.135,.216,spotRadius)*(1.-smoothstep(.24,.386,spotRadius));
          outgoingLight*=1.-flank*rosette*.91;
          outgoingLight+=flank*vec3(.162,.067,.29)*(1.-smoothstep(.06,.164,spotRadius))*fur.a;
        }else if(details.x<3.5){
          float ash=1.-smoothstep(.02,.133,fur.b);
          outgoingLight*=.68+.46*fur.a;
          outgoingLight+=mask*ash*tufts.g*vec3(2.7,.207,.024)*(.28+1.7*effects.x);
        }else{
          outgoingLight*=1.-mask*back*.47;
          outgoingLight+=flank*vec3(.086,.125,.173)*tufts.g;
          outgoingLight+=smoothstep(.52,.86,hair)*vec3(.061,.136,.204)*rim;
        }
        outgoingLight*=.38+1.14*hair+.108*fur.a;
        outgoingLight+=rim*(.072+.32*hair)*(.5*sqrt(tint)+vec3(.27,.32,.39));
        outgoingLight+=keyLight*hair*sqrt(tint)*.22;
        #ifdef VALE_FINE
        // A softer undercoat beneath the long, light-tipped guard hairs.
        // Reuse the existing mipmapped fibres, keeping distant fur calm.
        float tips=smoothstep(.47,.76,hair);
        float velvet=1.-abs(normal.y);
        float rise=smoothstep(.18,.97,coat.y);
        float belly=flank*(1.-smoothstep(.55,.98,coat.y));
        outgoingLight*=.76+.22*rise+.06*tufts.a-.193*belly;
        outgoingLight+=sqrt(tint)*tips*(.074+.19*rim+.16*keyLight)*velvet;
        #endif
      }else if(finish>5.5){
        vec2 proj=vec2(coat.z*.77+abs(coat.x),coat.y+.24*abs(coat.x)+.133*coat.z);
        vec4 chip=texture2D(hairs,proj*.66);
        vec4 grit=texture2D(hairs,proj*3.76);
        float facet=chip.a*.27+grit.r*.28+grit.g*.104;
        if(finish>7.5){
          vec3 frost=mix(vec3(.086,.338,.49),vec3(.29,.917,.97),chip.r);
          outgoingLight=mix(outgoingLight,frost,.23*chip.a);
          outgoingLight+=rim*frost*(.65+.31*chip.r)+keyLight*.176;
        }else if(finish<6.5){
          // Broken basalt and ice leaking through the hairline faults.
          float seam=(1.-smoothstep(.007,.099,chip.b))*grit.a;
          float frost=smoothstep(.3,.88,normal.y)*(.31+.69*grit.r);
          outgoingLight*=.53+facet+.131*grit.a;
          outgoingLight+=vec3(.12,.19,.25)*frost+glint*.28;
          outgoingLight+=vec3(.026,.68,1.02)*seam*(.59+.35*chip.a+effects.x*2.92);
          #ifdef VALE_FINE
          // Recess each fracture and pick out only its chipped upper edge.
          float bank=smoothstep(.018,.124,chip.b)*(1.-smoothstep(.124,.24,chip.b));
          outgoingLight*=.94-.41*bank;
          outgoingLight+=vec3(.184,.32,.42)*bank*grit.a*frost;
          #endif
        }else{
          bool jade=abs(details.x-6.)<.5;
          bool mirror=details.x>8.5;
          vec3 oil=mirror?vec3(.16,.68,.86):jade?vec3(.025,.716,.59):vec3(.819,.115,.035);
          vec3 sheen=mirror?vec3(.19,.32,.52):jade?vec3(.135,.166,.206):vec3(.275,.061,.047);
          float stria=smoothstep(.43,.651,grit.r);
          outgoingLight*=.461+facet*(.77+.283*chip.a);
          outgoingLight+=oil*keyLight*(.176+.136*stria)+rim*mix(sheen,oil,chip.a)*.251;
          outgoingLight+=glint*.191+vec3(.256,.21,.15)*pow(keyLight,3.);
          #ifdef VALE_FINE
          outgoingLight+=sky*((mirror?1.26:.42)+.39*chip.a)*(.47+rim);
          #endif
        }
      }else if(finish>4.5){
        outgoingLight=diffuseColor.rgb*.182;
      }else if(finish>2.5&&finish<3.5){
        // A shaded limbal ring, pupil and tiny corneal reflection, all on
        // the surface of the eye. No separate billboards or luminous dots.
        vec2 eye=details.yz;
        eye.y-=.45*eye.x;
        float feline=1.-step(.5,abs(details.x-2.));
        vec2 aperture=details.x<.5 ? vec2(.73,1.04) : mix(vec2(1.05,1.),vec2(1.85,.68),feline);
        if(abs(details.x-1.)<.5)aperture=vec2(.72,1.79);
        float pupil=length(eye*aperture);
        float iris=1.-smoothstep(.65,1.27,length(eye));
        vec2 lens=vec2(eye.x*sign(coat.x),eye.y);
        float shine=1.-smoothstep(.087,.261,length(lens-vec2(-.21,.24)));
        vec3 hue=mix(diffuseColor.rgb,fire,effects.x);
        float fibre=1.-.21*rim;
        #ifdef VALE_FINE
        float angle=atan(eye.y,eye.x+.0001);
        fibre*=.87+.13*sin(34.*angle+2.*cos(11.*angle)+pupil*5.);
        #endif
        outgoingLight=glint*.17+iris*hue*(.03+1.52*fibre*smoothstep(.31,.49,pupil));
        outgoingLight+=2.4*shine*vec3(.78,.95,1.);
        #ifdef VALE_FINE
        float lid=smoothstep(.0,.78,eye.y);
        outgoingLight*=1.-.48*lid;
        outgoingLight+=iris*(.66*sky+.22*hue*max(0.,-eye.y));
        #endif
        float closed=smoothstep(.86,1.05,abs(eye.y)*.84+details.w*1.12);
        outgoingLight=mix(outgoingLight,vec3(.008,.009,.014),closed);
      }else if(finish>1.5&&finish<2.5){
        outgoingLight=mix(diffuseColor.rgb*2.18,fire,effects.x);
      }else{
        float polished=step(3.5,finish);
        vec4 etched=texture2D(hairs,vec2(coat.x+coat.z*.67,coat.y)*2.72);
        outgoingLight*=.792+etched.r*.316;
        outgoingLight+=glint*(.22+polished*.16)+(.042+.336*polished)*keyLight*vec3(1.,.77,.59);
        #ifdef VALE_FINE
        if(polished>.5 && abs(details.x-1.)<.5){
          float arch=atan(.948-coat.z,coat.y-1.637);
          float ring=smoothstep(.49,.94,cos(arch*32.+.55*etched.r));
          outgoingLight*=1.-.17*ring;
        }
        #endif
        if(details.x<.5 && coat.y>1.97){
          float vein=smoothstep(.27,.49,etched.b);
          float tip=smoothstep(2.34,2.78,coat.y);
          vec3 sap=vec3(.31,1.,.66);
          outgoingLight+=tip*sap*(.17+.64*rim+.43*vein);
          outgoingLight+=vec3(1.,.65,.16)*keyLight*.36;
        }
      }
      outgoingLight+=(1.-details.w)*(.088*diffuseColor.rgb+rim*(vec3(.025,.034,.048)+effects.x*.84*fire));
      outgoingLight=mix(outgoingLight,outgoingLight*.34+vec3(.24,1.,2.3)*(.38+rim),effects.z);
      outgoingLight+=max(0.,effects.y)*(.17+1.12*rim)*vec3(1.39,.84,.56);
      if(effects.y<0.){
        float cut=coat.y+sin(coat.x*38.+coat.z*23.)*.12+effects.y*3.4;
        if(cut<0.)discard;
        outgoingLight+=vec3(1.6,.86,.25)*(1.-smoothstep(.0,.23,cut));
      }
      #include <opaque_fragment>
    `,
        )
  }
  return material
}

// One draw for every contact shadow. Match the local 3x3 cells exactly,
// including their diagonals, so the ellipse never cuts through a hillside.
function contact(step, capacity, limit) {
  const geometry = new T.PlaneGeometry(3 * step, 3 * step, 3, 3).rotateX(-Math.PI / 2)
  const heights = new T.InstancedBufferAttribute(new Float32Array(16 * capacity), 16)
  geometry.setAttribute('heights', heights.setUsage(T.DynamicDrawUsage))
  geometry.setAttribute(
    'extent',
    new T.InstancedBufferAttribute(new Float32Array(2 * capacity), 2).setUsage(T.DynamicDrawUsage),
  )
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { limit: { value: limit } },
    vertexShader: `
      uniform float limit;
      varying float shade;
      attribute vec4 gait;
      attribute mat4 heights;
      attribute vec2 extent;
      varying vec2 coord;
      void main(){
        coord=mat2(gait.x,gait.y,-gait.y,gait.x)*(position.xz+gait.zw)/extent;
        ivec2 cell=ivec2(round(vec2(uv.x,1.-uv.y)*3.));
        vec4 point=instanceMatrix*vec4(position,1.);
        point.y=heights[cell.y][cell.x]+.011;
        gl_Position=projectionMatrix*modelViewMatrix*point;
        shade=1.-smoothstep(limit-14.,limit,length((modelViewMatrix*point).xyz));
      }
    `,
    fragmentShader: `
      varying vec2 coord;
      varying float shade;
      void main(){
        float d=dot(coord,coord);
        gl_FragColor=vec4(.016,.011,.04,.74*shade*(1.-smoothstep(.02,1.,d)));
      }
    `,
  })
  return { geometry, material }
}

export function groundArt(root, low, motion = true) {
  const clock = { value: 0 }
  const material = fur(clock, low, motion)
  const capacity = wildlifeCapacity
  const batches = []
  function batch(name, g, m) {
    const mesh = new T.InstancedMesh(g, m, capacity)
    mesh.name = name
    mesh.visible = false
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    for (const attribute of m === material
      ? ['state', 'gait', 'motion', 'feet', 'habit']
      : ['gait']) {
      g.setAttribute(
        attribute,
        new T.InstancedBufferAttribute(new Float32Array(4 * capacity), 4).setUsage(
          T.DynamicDrawUsage,
        ),
      )
    }
    batches.push(mesh)
    root.add(mesh)
    return mesh
  }
  const models = {},
    silhouettes = {}
  for (const id of new Set(territories.map(({ species, gate }) => species ?? gate.id))) {
    const body = groundBeast(id, low)
    const anatomy = new T.InstancedBufferAttribute(new Float32Array(capacity * 3), 3)
    for (let i = 0; i < capacity; i++) anatomy.setXYZ(i, ...body.userData.anatomy)
    body.setAttribute('anatomy', anatomy)
    const outline = new T.BufferGeometry()
    for (const key of Object.keys(body.attributes)) outline.setAttribute(key, body.attributes[key])
    outline.setIndex(body.userData.horizon)
    outline.userData = { ...body.userData, coarse: outline.index.count }
    outline.boundingSphere = body.boundingSphere
    silhouettes[id] = batch(id + ' silhouettes', outline, material)
    models[id] = batch(id + ' prowlers', body, material)
  }
  const { floor, vertex, step } = visualFloor(low)
  const limit = low ? 54 : 73
  const { geometry, material: shade } = contact(step, capacity, limit)
  const shadows = batch('Paw shadows', geometry, shade)
  const spot = new T.Matrix4()
  const pose = new T.Object3D()
  const cache = new WeakMap()
  const range = wildlifeDistance(low) ** 2
  return (time, battle, p) => {
    clock.value = motion ? time : 0
    for (const mesh of batches) {
      mesh.count = 0
      if (mesh !== shadows) mesh.geometry.setDrawRange(0, mesh.geometry.userData.coarse)
    }
    if (battle.wildlife)
      for (const e of battle.patrols?.ground ?? battle.wildlife) {
        const d = (p.x - e.x) ** 2 + (p.z - e.z) ** 2 + (p.y - e.floor) ** 2
        if (d > range) continue
        const far = d > limit * limit
        const group = (far ? silhouettes : models)[e.species ?? e.gate.id]
        if (!group || group.count === capacity || shadows.count === capacity) continue
        let state = cache.get(e)
        if (!state) {
          if (!e.alive) continue
          state = {
            lastX: Infinity,
            lastZ: Infinity,
            dead: null,
            grid: new Float32Array(16),
            paws: new Float32Array(4),
            signal: 0,
            ears: 0,
          }
          cache.set(e, state)
        }
        if (e.alive) state.dead = null
        else state.dead ??= time
        const fade = e.alive ? e.arrival || 0 : (time - state.dead) * 3.4
        if (fade >= 1) continue
        // One index stream per species. Keep its finer layer whenever one
        // group member is close, with hysteresis to avoid flicker at the edge.
        const detailRange = (low ? 15 : 23) + (state.near ? 3 : 0)
        state.near = !far && (e.inspected === true || d < detailRange * detailRange)
        if (state.near) group.geometry.setDrawRange(0, group.geometry.index.count)
        // Distance ticks keep both poses on tested terrain. Smooth out
        // the position and the joint animation together between checks.
        const trail = e.trail
        const blend = trail ? Math.min(1, trail.age / trail.period) : 1
        const px = trail ? T.MathUtils.lerp(trail.x, e.x, blend) : e.x
        const pz = trail ? T.MathUtils.lerp(trail.z, e.z, blend) : e.z
        if ((state.lastX - px) ** 2 + (state.lastZ - pz) ** 2 > (far ? 0.64 : 0.0625)) {
          state.dx = clamp((floor(px + 0.68, pz) - floor(px - 0.68, pz)) / 1.36, -0.72, 0.72)
          state.dz = clamp((floor(px, pz + 0.68) - floor(px, pz - 0.68)) / 1.36, -0.72, 0.72)
          state.lastX = px
          state.lastZ = pz
        }
        const yaw = trail ? T.MathUtils.lerp(trail.yaw, e.yaw, blend) : e.yaw || 0,
          c = Math.cos(yaw),
          s = Math.sin(yaw)
        const dx = state.dx * c - state.dz * s,
          dz = state.dx * s + state.dz * c
        if (state.x !== px || state.z !== pz) {
          state.x = px
          state.z = pz
          state.floor = floor(px, pz)
          state.pawYaw = null
        }
        pose.position.set(px, state.floor, pz)
        pose.rotation.y = yaw
        // The two sanctuary juveniles share the wild rigs and one shadow pass.
        const size = isLoomWard(e) ? (e.species === 'plume' ? 0.55 : 0.62) : 1
        pose.scale.setScalar(size)
        pose.updateMatrix()
        group.setMatrixAt(group.count, pose.matrix)
        const a = group.geometry.attributes
        const frozen = Math.min(1, (e.frozen || 0) * 5)
        const dt = time - state.lastPose
        state.lastPose = time
        const activity = e.hunting || frozen || !e.alive ? null : e.activity
        const signal = activity === 'call' ? 1 : activity === 'groom' || activity === 'paw' ? -1 : 0
        const ears = activity === 'listen' ? 1 : activity === 'rest' ? -1 : 0
        const changing = Math.abs(state.signal - signal) + Math.abs(state.ears - ears) > 0.001
        const weight =
          changing && activity && motion && dt >= 0 && dt < 0.33 ? Math.exp(-dt * 8) : 0
        state.signal = signal + (state.signal - signal) * weight
        state.ears = ears + (state.ears - ears) * weight
        const lower = trail ? T.MathUtils.lerp(trail.lower, e.lower, blend) : e.lower || 0
        const look = trail ? T.MathUtils.lerp(trail.look, e.look, blend) : e.look || 0
        a.habit.setXYZW(group.count, lower, look, state.signal, state.ears)
        a.state.setXYZW(group.count, e.charge || 0, fade ? -fade : e.hit || 0, frozen, e.lunge || 0)
        // Share stride values between the pose shader and the four terrain
        // probes. Keep a swinging paw's lift relative to its local surface.
        const stride = trail ? T.MathUtils.lerp(trail.stride, e.stride, blend) : e.stride || 0,
          speed = trail ? T.MathUtils.lerp(trail.speed, e.speed, blend) : e.speed || 0
        const sweep = Math.sin(stride),
          stroke = Math.cos(stride)
        const trot = T.MathUtils.smoothstep(speed, 0, 1.33) * (1 - frozen)
        const kind = group.geometry.userData.anatomy[0]
        const backpedal = kind === 7 && e.timer > 0 && e.hunting && !e.lunge
        const advance = stroke * (0.323 + 0.102 * stroke * stroke) * trot * (backpedal ? -1 : 1)
        a.motion.setXYZW(
          group.count,
          sweep,
          trot,
          1 - 2 * sweep * sweep,
          kind === 7 || kind === 8 ? clamp(e.shotPitch || 0, -0.72, 0.72) : 2 * sweep * stroke,
        )
        const plant = 1 - T.MathUtils.smoothstep(d, 16 ** 2, 30 ** 2)
        if (plant) {
          // A stationary animal can listen, drink or sleep without probing
          // the same four triangles again. Distance fade stays per frame.
          const paws = state.paws
          if (state.pawYaw !== yaw || state.advance !== advance) {
            state.pawYaw = yaw
            state.advance = advance
            const insect = kind === 6 || kind === 7
            const fore = insect ? 1.24 : kind === 5 ? 0.18 : kind === 8 ? 0.06 : 0.77
            const rear = insect ? -1.24 : -0.715
            const count = kind === 5 || kind === 8 ? 2 : 4
            for (let k = 0; k < count; k++) {
              const x = (k % 2 ? 1 : -1) * group.geometry.userData.pawWidth
              const z = (k < 2 ? fore : rear) + (k === 0 || k === 3 ? advance : -advance)
              const y = floor(e.x + c * x + s * z, e.z - s * x + c * z)
              paws[k] = clamp(y - pose.position.y - dx * x - dz * z, -0.22, 0.22)
            }
          }
          a.feet.setXYZW(
            group.count,
            plant * paws[0],
            plant * paws[1],
            plant * paws[2],
            plant * paws[3],
          )
        } else a.feet.setXYZW(group.count, 0, 0, 0, 0)
        a.gait.setXYZW(group.count++, advance, T.MathUtils.smoothstep(speed, 1.7, 6.5), dx, dz)
        if (far) continue
        const i = Math.floor(px / step),
          j = Math.floor(pz / step)
        if (i !== state.i || j !== state.j) {
          state.i = i
          state.j = j
          for (let z = 0; z < 4; z++)
            for (let x = 0; x < 4; x++) state.grid[4 * z + x] = vertex(i + x - 1, j + z - 1)
        }
        const x = (i + 0.5) * step,
          z = (j + 0.5) * step
        shadows.setMatrixAt(shadows.count, spot.makeTranslation(x, e.floor, z))
        geometry.attributes.heights.array.set(state.grid, 16 * shadows.count)
        geometry.attributes.extent.setXY(
          shadows.count,
          size * (kind === 5 ? 1.562 : kind === 8 ? 0.83 : kind === 9 ? 1.19 : kind > 5 ? 1.634 : 0.925),
          size * (kind === 5 ? 1.12 : kind > 5 ? 1.77 : 1.49),
        )
        geometry.attributes.gait.setXYZW(shadows.count++, c, s, x - px, z - pz)
      }
    for (const mesh of batches) {
      mesh.visible = !!mesh.count
      if (!mesh.visible) continue
      mesh.computeBoundingSphere()
      mesh.boundingSphere.radius += 1.4
      mesh.instanceMatrix.needsUpdate = true
      mesh.geometry.attributes.gait.needsUpdate = true
      if (mesh !== shadows) {
        mesh.geometry.attributes.habit.needsUpdate = true
        mesh.geometry.attributes.state.needsUpdate = true
        mesh.geometry.attributes.motion.needsUpdate = true
        mesh.geometry.attributes.feet.needsUpdate = true
      } else geometry.attributes.heights.needsUpdate = geometry.attributes.extent.needsUpdate = true
    }
  }
}
