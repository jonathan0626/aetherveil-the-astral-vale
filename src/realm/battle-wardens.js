import * as T from 'three'
import { beast } from './beast-forms.js'
import { groundArt } from './ground-art.js'
import { gates } from './valley.js'
import { skyRange } from './ecosystem.js'

const { sin } = Math
// Only the dragon has a second jaw pivot and leathery wings.
const isDrake = (id) => Number(id === 'ember')

function enamel(boss, low) {
  const material = new T.MeshStandardMaterial({
    roughness: 0.28,
    metalness: 0.49,
    side: T.DoubleSide,
    vertexColors: true,
  })
  if (!low) material.defines.VALE_FINE = 1
  material.customProgramCacheKey = () => (boss ? 'regent' : 'warden')
  material.onBeforeCompile = (shader) => {
    const linked = `
      varying vec4 status;
      varying float fury;
      varying vec3 crystal;
      varying float enamel;
      varying vec2 vein;
    `
    shader.vertexShader =
      linked +
      `
      attribute vec4 panel;
      attribute vec4 state;
      attribute vec2 rage;
      attribute float drake;
    ` +
      shader.vertexShader
        .replace(
          '#include <beginnormal_vertex>',
          `
      #include <beginnormal_vertex>
      vec3 moved = position;
      status=state;
      fury=rage.x;
      float roost=rage.y;
      enamel=panel.y;
      vein=panel.zw/255.;
      crystal=position/.89;
      float time=state.w;
      float flex=state.x*(1.-state.y);
      float side=sign(position.x);
      float reach=abs(position.x);
      if(panel.x>11.5) {
        // The silk train catches the updraft as the weaver prepares a cast.
        // Keep the roots pinned and the flare legible with motion disabled.
        float along=vein.y;
        float pulse=time*2.85-6.8*along+.32*side;
        float drift=along*along*(1.-.76*roost);
        float a=side*drift*(.24*sin(pulse)+.53*flex);
        mat2 curve=mat2(cos(a),sin(a),-sin(a),cos(a));
        moved.xy=curve*moved.xy;
        moved.y+=drift*(.33*cos(pulse)+.48*flex);
        objectNormal.xy=curve*objectNormal.xy;
      } else if(panel.x>10.5) {
        // Progressive tail bend propagated from the spine to its tip.
        float lag=max(0.,-position.z-.72);
        moved.x+=lag*(.19+.08*flex)*sin(time*2.47-1.8*lag);
        moved.y+=lag*.147*cos(time*2.52-1.25*lag);
      } else if(panel.x>9.5) {
        float a=side*(.138*sin(time*1.93-.31*reach)+.21*flex);
        mat2 rock=mat2(cos(a),sin(a),-sin(a),cos(a));
        vec2 base=vec2(1.2*side,0.);
        moved.xy=rock*(moved.xy-base)+base;
        objectNormal.xy=rock*objectNormal.xy;
      } else if(panel.x>8.5){
        // The aureole only forms on a wind-up, outside the silhouette.
        float angle=time*(.113+.047*fury);
        mat2 drift=mat2(cos(angle),sin(angle),-sin(angle),cos(angle));
        moved.xy=drift*moved.xy*(1.22-.194*flex)*smoothstep(.02,.31,flex);
        objectNormal.xy=drift*objectNormal.xy;
      } else if(panel.x>7.5){
        // A ray passes the beat through its entire foil. The gills and
        // cephalic fins move much less than the wing's trailing edge.
        float span=smoothstep(.63,3.65,reach);
        float phase=time*2.38-.72*reach+position.z*.35;
        float undulate=span*(1.-.77*roost);
        moved.y+=undulate*(.68*sin(phase)+.39*flex)-span*.39*roost;
        moved.z+=undulate*.29*cos(phase);
        objectNormal.x+=side*undulate*.42*cos(phase)*objectNormal.y;
      } else if(panel.x>6.5) {
        float a=sign(position.y)*(.044*sin(time*1.88)-flex*.235);
        mat2 close=mat2(cos(a),sin(a),-sin(a),cos(a));
        moved.yz=close*moved.yz;
        objectNormal.yz=close*objectNormal.yz;
      } else if(panel.x>5.5){
        float curl=max(0.,-position.y-.59);
        moved.z+=curl*(.19*side*sin(time*2.4+position.z)+.31*flex);
        moved.y+=curl*(.135*side*cos(time*2.4+position.z)+.23*flex);
      } else if(panel.x>4.5){
        // Pivot below the ear so that fangs stay fixed to the upper muzzle.
        float angle=(.038+.36*flex+.026*sin(time*2.67));
        mat2 jaw=mat2(cos(angle),sin(angle),-sin(angle),cos(angle));
        vec2 pin=drake>.5 ? vec2(.37,1.44):vec2(.02,1.25);
        moved.yz=jaw*(moved.yz-pin)+pin;
        objectNormal.yz=jaw*objectNormal.yz;
      } else if(panel.x>3.5){
        float bias=max(0.,-.14-moved.y);
        moved.x+=sin(time*3.5+moved.y*2.)*.099*bias;
        moved.y+=.042*sin(time*2.48+position.x*2.7)*bias;
        moved.z+=bias*(.061*flex+.05*cos(time*3.47+moved.y*2.));
      } else if(panel.x>.5){
        // A shoulder beat followed by a delayed wrist rotation. All
        // edges sharing a point get the same bend, including wing inlay.
        float angle=panel.x<2.5?time*.66:-time*.42;
        vec2 pivot=vec2(0.);
        if(panel.x<1.5){
          bool dragon=drake>.5;
          float hand=smoothstep(1.24,3.4,reach);
          float beat=time*(dragon ? 2.63 : 3.48)-.82*hand;
          // The long outer feathers follow the wrist. The downstroke is
          // quicker than the recovery, with a short glide at full span.
          float flap=sin(beat+.22*cos(beat));
          float travel=dragon ? .218 : .26;
          // Fold the wrist behind the shoulder at rest. The leading
          // edge still lifts a little, keeping the hovering body aloft.
          float stroke=1.-.81*roost;
          moved.z+=hand*(.36*cos(beat)*stroke-.42*flex-1.13*roost);
          moved.x-=side*hand*(.14*(1.-flap)*stroke+.58*roost);
          angle=side*(stroke*(travel*flap+.106*hand*sin(beat-.61))+.19*flex-.116*state.z-(.15+.31*hand)*roost);
          pivot=dragon ? vec2(.34*side,-.1) : vec2(.41*side,.16);
        }
        mat2 rotation=mat2(cos(angle),sin(angle),-sin(angle),cos(angle));
        moved.xy=rotation*(moved.xy-pivot)+pivot;
        objectNormal.xy=rotation*objectNormal.xy;
      }
    `,
        )
        .replace('#include <begin_vertex>', 'vec3 transformed=moved;')
    shader.fragmentShader =
      linked +
      shader.fragmentShader
        .replace(
          '#include <roughnessmap_fragment>',
          `
        #include <roughnessmap_fragment>
        if(enamel>4.5 && enamel<7.5) roughnessFactor=.55;
        if(enamel>10.5 && enamel<11.5) roughnessFactor=.84;
        #ifdef VALE_FINE
        // Leave the narrow spar glossy and let the leather scatter light.
        if(enamel>8.5 && enamel<9.5) roughnessFactor=.49+.18*vein.y;
        #endif
      `,
        )
        .replace(
          '#include <metalnessmap_fragment>',
          `#include <metalnessmap_fragment>
           if(enamel>4.5) metalnessFactor = enamel>7.5 && enamel<8.5 ? .28 : .055;
          `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
      float clock=status.w;
      float charge=status.x*(1.-status.y);
      vec3 ice=vec3(.25,1.12,1.94);
      vec3 hot=vec3(2.8,.041,.014);
      vec3 hue=${boss ? 'vec3(1.86,.24,.62)' : 'vec3(.69,.085,2.9)'};
      hue=mix(hue,hot,charge);
      float rim=1.-abs(dot(normal,normalize(vViewPosition))); rim*=rim;
      // Soft directional kick on burnished metal, even during moonless play.
      float key=pow(max(dot(normal,normalize(vec3(-.6,.69,.49))),0.),7.);
      outgoingLight+=diffuseColor.rgb*(.123+.52*key)+rim*vec3(.098,.125,.215);
      float shell=1.-smoothstep(.12,.73,length(fwidth(vein)*18.));
      #ifdef VALE_FINE
      // A broad strip of sky catches the upward turn of polished surfaces.
      vec3 reflected=reflect(-normalize(vViewPosition),normal);
      float skyBand=1.-smoothstep(.035,.27,abs(reflected.y-.49));
      vec3 sky=skyBand*vec3(.13,.175,.26);
      #endif
      if(enamel>14.5) {
        // A bronze selvedge and an embroidered eye on each silk pennant.
        float edge=abs(vein.x*2.-1.);
        float hem=smoothstep(.77,.92,edge);
        float pupil=length(vec2(edge,(vein.y-.76)*5.1));
        float ring=1.-smoothstep(.05,.14,abs(pupil-.54));
        float gleam=1.-smoothstep(.07,.24,pupil);
        vec3 dye=mix(vec3(.04,.72,.67),vec3(1.72,.42,.03),charge);
        outgoingLight+=dye*(gleam+.16*rim+.32*charge);
        outgoingLight+=vec3(.96,.54,.17)*(.52*hem+.81*ring);
        #ifdef VALE_FINE
        float thread=.5+.5*sin(35.*vein.y-2.9*clock-3.*edge);
        outgoingLight+=sky*(.31+rim)+dye*(.09+.23*charge)*thread*shell;
        #endif
      } else if(enamel>13.5) {
        // Inlaid silver arcs picked out by grazing light along the eclipse blades.
        float scallop=.47+.2*sin(3.14159*vein.x);
        float ribbon=1.-smoothstep(.009,.03,abs(vein.y-scallop));
        float fade=smoothstep(.06,.24,vein.x)*(1.-smoothstep(.81,.98,vein.x));
        outgoingLight+=vec3(.43,.26,.74)*fade*ribbon*(.68+1.87*charge);
        outgoingLight+=.3*rim*vec3(.15,.04,.26);
        #ifdef VALE_FINE
        outgoingLight+=sky*(.31+rim);
        #endif
      } else if(enamel>.5 && enamel<1.5){
        float r=length(crystal.xy);
        float a=atan(crystal.y,crystal.x+.000001);
        // Threadlike radial fibres sit beneath a dark limbal ring.
        float iris=(1.-smoothstep(.501,.539,r))*step(0.,crystal.z);
        float lensDist=abs(crystal.x)+abs(crystal.y)*.278;
        float slit=1.-smoothstep(.096-.034*charge,.12-.034*charge,lensDist);
        float rings=.5+.5*sin(a*9.+r*9.-clock*.46);
        float rays=.5+.5*cos(a*74.+2.2*sin(a*8.+r*15.-clock*.63));
        float fibre=.16+.47*rays+.21*rings;
        float inner=1.-smoothstep(.12,.427,lensDist);
        float edge=smoothstep(.32,.505,r);
        vec3 stain=mix(hue,vec3(2.32,.69,.19),.62*inner);
        vec3 lit=stain*fibre*(.34+inner)*(1.-edge*.88);
        lit+=vec3(1.18,.72,.43)*smoothstep(.414,.483,r)*(1.-smoothstep(.48,.5,r));
        vec3 shellColor=vec3(.009,.021,.067)+vec3(.13,.068,.26)*rim;
        outgoingLight=mix(shellColor,mix(lit,vec3(.003,.001,.01),slit),iris);
        float shine=length(crystal.xy-vec2(-.202,.225));
        outgoingLight+=vec3(1.7,1.62,1.5)*(1.-smoothstep(.036,.073,shine));
        outgoingLight+=vec3(.196,.174,.34)*pow(max(0.,normal.y),4.);
        #ifdef VALE_FINE
        outgoingLight+=sky*(.32+.83*rim);
        #endif
      } else if(enamel>12.5){
        // Dense sections of the broken aureole flare in sequence. These
        // markings remain behind the body, leaving the projectile path clear.
        float head=fract(vein.x+.6*clock);
        float spark=smoothstep(.64,.99,head);
        outgoingLight=mix(diffuseColor.rgb*(.49+spark*1.13),vec3(2.71,.157,.031),charge);
        outgoingLight+=vec3(1.39,1.02,.44)*spark*charge;
      } else if(enamel>11.5) {
        // A narrow tide line breaks into a row of ocelli. Keep the
        // belly quiet, especially at the scale of a distant patrol.
        float u=vein.x, v=vein.y;
        float curve=.48+.139*sin(5.7*u-1.1);
        float line=abs(v-curve);
        float edge=1.-smoothstep(.003,.023,line);
        float spot=length(vec2(fract(u*10.)-.5,(v-curve-.136)*3.8));
        float pearls=(1.-smoothstep(.08,.179,spot))*shell;
        float ripple=.5+.5*cos(u*8.+v*24.+sin(7.*u)+clock*.67);
        float tide=smoothstep(.03,.21,v)*(1.-smoothstep(.24,.59,v));
        vec3 crest=vec3(.038,.59,.58);
        outgoingLight+=crest*(edge*.61+pearls*.97)*smoothstep(.09,.26,u);
        outgoingLight+=rim*vec3(.023,.155,.2)+crest*(.16*smoothstep(.6,1.,v)+.074*tide*ripple);
        #ifdef VALE_FINE
        outgoingLight+=sky*(.22+.56*rim)*tide;
        #endif
      } else if(enamel>10.5) {
        // Down and guard hairs follow each lock's local coordinates.
        float shaft=vein.x*22.+1.1*cos(5.4*vein.y+4.*vein.x);
        float barb=cos(6.283*shaft+.34*sin(91.*vein.y));
        outgoingLight*=.945+.103*vein.y+.048*shell*barb;
        outgoingLight+=diffuseColor.rgb*rim*(.25+.085*shell*barb);
        #ifdef VALE_FINE
        // Darken the root, open the tips to a soft silver nap.
        float tips=smoothstep(.26,.93,vein.y);
        outgoingLight*=.82+.21*tips+.033*shell*barb;
        outgoingLight+=sqrt(diffuseColor.rgb)*tips*(.174*rim+.088*key);
        #endif
      } else if(enamel>9.5){
        vec2 p=vein*2.-1.;
        float dist=length(p);
        float strand=sin(26.*atan(p.y,p.x+.0001)+1.94*sin(17.*dist));
        float wet=1.-smoothstep(.78,.96,dist);
        float ring=1.-smoothstep(.025,.128,abs(dist-.58));
        float slit=abs(p.x)*1.48+abs(p.y)*.432;
        float iris=1.-smoothstep(.32-.19*charge,.452-.177*charge,slit);
        // Mirror the lens coordinates back into face space. A catchlight
        // should reflect the same side of the sky in both eyes.
        vec2 lens=vec2(p.x*sign(crystal.x),p.y);
        float gleam=1.-smoothstep(.087,.217,length(lens-vec2(-.264,.33)));
        vec3 light=mix(pow(diffuseColor.rgb,vec3(1.74))*1.11,vec3(2.52,.394,.022),charge);
        outgoingLight=mix(vec3(.007,.013,.024),light*(.68-.31*p.y+.21*shell*strand+.486*ring),wet*(1.-iris));
        outgoingLight+=vec3(2.23,2.47,3.41)*gleam+.18*rim*light;
        #ifdef VALE_FINE
        float lid=smoothstep(.02,.78,p.y);
        outgoingLight*=1.-.36*lid;
        outgoingLight+=wet*(.65*sky+.18*light*ring*max(0.,-p.y));
        #endif
      } else if (enamel>4.5) {
        // Texture the raised geometry in rest space. Fade the secondary
        // frequency before it aliases on distant or undersampled feathers.
        float lateral=abs(vein.x-.5)*2.;
        float grain=vein.y*19.-lateral*3.8;
        if(enamel>5.5) grain=vein.y*14.+lateral*.31;
        if(enamel>6.5 && enamel<8.5) {
          vec2 tile=vein*vec2(18.,12.);
          grain=tile.y-.29*cos(tile.x*3.14159+3.14159*floor(tile.y));
        }
        float fade=1.-smoothstep(.14,.65,fwidth(grain));
        float stripe=.5+.5*cos(grain*6.283);
        float ridge=1.-smoothstep(.024,.11,lateral);
        outgoingLight*=.98+fade*(.16*stripe-.138);
        if(enamel<5.5) {
          outgoingLight+=diffuseColor.rgb*ridge*fade*.23;
          // Fine amber current traces the long outer shafts on the upstroke.
          float flash=smoothstep(.55,.99,vein.y)*smoothstep(1.5,3.7,abs(crystal.x));
          outgoingLight+=vec3(.69,.32,.043)*flash*ridge*(.33+charge);
          outgoingLight*=.68+.32*smoothstep(.05,.89,vein.y);
          float cut=smoothstep(.73,.978,cos(vein.y*29.-lateral*3.));
          outgoingLight*=1.-.29*cut*smoothstep(.53,.91,lateral)*shell;
          #ifdef VALE_FINE
          // Asymmetric vane, with a curved shaft tapering towards its tip.
          float quill=1.-smoothstep(.015,.109,abs(vein.x-.5+.06*vein.y*(1.-vein.y)));
          float tip=smoothstep(.38,.94,vein.y);
          outgoingLight*=.82+.19*vein.x+.13*tip;
          outgoingLight+=vec3(.23,.19,.13)*quill*fade*(1.-tip)*(.47+key);
          float band=smoothstep(.57,.65,vein.y)*(1.-smoothstep(.66,.7,vein.y));
          outgoingLight+=vec3(.13,.126,.118)*band*(1.-lateral)*(.44+key);
          outgoingLight+=sky*tip*rim*.45;
          #endif
        }
        if(enamel>8.5){
          float marrow=1.-smoothstep(.13,.69,abs(vein.y-.53));
          float vessel=1.-smoothstep(.0,.077,abs(vein.x-.25-.24*vein.y-.019*sin(vein.y*41.)));
          outgoingLight+=diffuseColor.rgb*marrow*(.34+.07*stripe*fade)+hot*.139*charge;
          outgoingLight*=1.-vessel*fade*.19;
          #ifdef VALE_FINE
          // Thin leather transmits amber light between the ribs. A dark
          // trailing hem and fine tension lines follow the flexing sail.
          float clear=1.-smoothstep(.37,.94,lateral);
          float hem=1.-smoothstep(.014,.098,1.-vein.y);
          float tension=cos((vein.x+.12*vein.y*(1.-vein.y))*41.);
          float crease=abs(vein.y-.965+.059*lateral*lateral);
          float trim=1.-smoothstep(.004,.021,crease);
          float through=clear*smoothstep(.09,.71,vein.y)*(1.-hem);
          outgoingLight*=.84+.17*clear-.28*hem+.034*tension*shell;
          outgoingLight+=vec3(.34,.049,.014)*through*(.53+.82*rim+.51*charge);
          outgoingLight+=vec3(.32,.085,.024)*trim*shell*(1.-lateral);
          #endif
        } else if(enamel>7.5) {
          outgoingLight+=vec3(.12,.38,.55)*rim+.17*key;
        }
      } else if(enamel>3.5) {
        outgoingLight=mix(diffuseColor.rgb*(1.52+.2*sin(clock*3.+crystal.y*3.)),hot,status.x*.94);
      } else if(enamel>1.5) {
        outgoingLight=diffuseColor.rgb*(enamel>2.5?2.15:.74)+hue*(.25+.78*status.x);
      }
      float wave=smoothstep(.14,.84,1.-abs(2.*fract(crystal.y*.34+charge-.12)-1.));
      outgoingLight+=hot*(.068+.22*wave)*(fury+.6*charge)*(.06+rim);
      outgoingLight=mix(outgoingLight,outgoingLight*.4+ice*(rim+.29),status.y);
      // A hit catches the silhouette without bleaching the entire creature.
      outgoingLight+=status.z*(.11+.96*rim)*vec3(1.78,1.32,.71);
      #include <opaque_fragment>
    `,
        )
  }
  return material
}

// Lean into pursuit, then square up to the player before a volley. The
// transform is visual only. Physics and projectile origins stay at e.xyz.
function orient(pose, e, rig, dt, dx, dy, dz, motion) {
  const width = Math.hypot(dx, dz)
  const yaw = Math.atan2(dx, dz)
  const pitch = Math.atan2(dy, width)
  const id = e.gate.id
  const stride = (e.x - rig.x) * Math.cos(yaw) - (e.z - rig.z) * Math.sin(yaw)
  const lateral = dt > 0 && Math.abs(stride) < 4 ? Math.tanh(stride / (4 * dt)) : 0
  const gain = 1 - Math.exp(-dt * 5)
  rig.bank += (lateral - rig.bank) * gain
  rig.x = e.x
  rig.z = e.z
  // A volley resets the attack clock in one tick. Ease the return to a
  // banking pose without delaying the warning or a new attack.
  const freedom = motion ? (1 - e.charge) * (1 - Math.min(1, e.frozen * 4)) : 0
  const glide = Math.min(freedom, rig.glide + (1 - rig.glide) * (1 - Math.exp(-dt * 7)))
  rig.glide = glide
  const fourFeet = id === 'briar' || id === 'frost'
  const stagger = e.index === 1 ? -1 : 1
  const rest = fourFeet ? 0.41 : id === 'crown' ? 0 : 0.16
  const lean = sin(rig.t * 1.65)
  const turn = glide * (rig.bank * 0.43 + (rest + 0.079 * lean) * stagger)
  const roll = glide * ((fourFeet ? -0.083 : -0.28) * rig.bank + 0.046 * lean)
  const idle = Number.isFinite(e.idleYaw)
  const aim = idle
    ? e.idleYaw
    : e.returning && e.home
      ? Math.atan2(e.home.x - e.x, e.home.z - e.z)
      : yaw + turn
  if (motion && (idle || e.returning || rig.returning) && dt > 0) {
    const gap = aim - rig.heading
    rig.heading += Math.atan2(Math.sin(gap), Math.cos(gap)) * (1 - Math.exp(-dt * 8))
    rig.returning = e.returning || Math.abs(Math.sin(gap / 2)) > 0.012
  } else {
    rig.heading = aim
    rig.returning = false
  }
  pose.position.set(e.x, e.y, e.z)
  pose.rotation.set(idle || e.returning ? 0 : -pitch, rig.heading, roll, 'YXZ')
  pose.scale.setScalar((e.boss ? 1.59 : 1) * (1 - 0.08 * e.hit))
  pose.updateMatrix()
}

export function wardens(root, low, boss, motion = true) {
  const wildlife = !boss && groundArt(root, low, motion)
  const material = enamel(boss, low)
  const max = boss ? 1 : 2
  const phase = new WeakMap()
  const reach = skyRange(low)
  const batches = new Map()
  let previous = 0
  // Share one shader across all regions. Hidden batches do not submit draws.
  for (const { id } of gates) {
    const g = beast(id, boss, low)
    g.setAttribute(
      'drake',
      new T.InstancedBufferAttribute(new Uint8Array(max).fill(isDrake(id)), 1),
    )
    const mesh = new T.InstancedMesh(g, material, max)
    const state = new T.InstancedBufferAttribute(new Float32Array(4 * max), 4)
    g.setAttribute('state', state.setUsage(T.DynamicDrawUsage))
    // Two normalized bytes hold fury and wing fold in one attribute.
    const rage = new T.InstancedBufferAttribute(new Uint8Array(max * 2), 2, true)
    g.setAttribute('rage', rage.setUsage(T.DynamicDrawUsage))
    mesh.name = id + (boss ? ' boss' : ' wardens')
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.visible = false
    root.add(mesh)
    batches.set(id, mesh)
  }
  const pose = new T.Object3D()
  return (time, battle, p) => {
    const elapsed = time - previous
    previous = time
    if (wildlife) wildlife(time, battle, p)
    for (const mesh of batches.values()) mesh.count = 0
    const sky = battle.patrols?.sky ?? battle.enemies
    for (let i = 0; i < sky.length; i++) {
      const e = sky[i]
      if (!e.alive || e.ground || !!e.boss !== boss) continue
      const dx = p.x - e.x,
        dy = p.y + 1.6 - e.y,
        dz = p.z - e.z
      const range2 = dx * dx + dy * dy + dz * dz
      if (range2 > reach * reach) continue
      const mesh = batches.get(e.gate.id)
      if (!mesh || mesh.count === max) continue
      const state = mesh.geometry.attributes.state
      let rig = phase.get(e)
      if (!rig) {
        rig = {
          x: e.x,
          z: e.z,
          heading: Math.atan2(dx, dz),
          returning: false,
          bank: 0,
          glide: 1,
          t: (e.index ?? i) * 1.86,
        }
        phase.set(e, rig)
      }
      const resting = e.roost && !e.returning && !e.charge && Number.isFinite(e.idleYaw) ? 1 : 0
      if (!motion || rig.fold == null || elapsed < 0 || elapsed > 0.33 || e.charge)
        rig.fold = resting
      else if (rig.fold !== resting) {
        rig.fold += (resting - rig.fold) * (1 - Math.exp(-elapsed * (resting ? 4 : 10)))
        if (Math.abs(rig.fold - resting) < 1 / 510) rig.fold = resting
      }
      if (motion) rig.t += elapsed * (e.frozen > 0 ? 0.077 : 1 - 0.6 * rig.fold)
      orient(pose, e, rig, elapsed, dx, dy, dz, motion)
      if (range2 > (reach - 12) ** 2) {
        const fade = (reach - Math.sqrt(range2)) / 12
        pose.scale.multiplyScalar(Math.max(.001, fade * fade * (3 - 2 * fade)))
        pose.updateMatrix()
      }
      mesh.setMatrixAt(mesh.count, pose.matrix)
      const rage = mesh.geometry.attributes.rage
      const fury = e.enraged ? 1 : 0
      const fold = Math.round(255 * rig.fold) / 255
      if (rage.getX(mesh.count) !== fury || rage.getY(mesh.count) !== fold) {
        rage.setXY(mesh.count, fury, fold)
        rage.needsUpdate = true
      }
      state.setXYZW(mesh.count++, e.charge, Math.min(1, e.frozen * 5), e.hit, rig.t)
    }

    for (const mesh of batches.values()) {
      mesh.visible = mesh.count > 0
      if (mesh.visible) {
        // Keep both the main view and the reflection pass eligible for culling.
        mesh.computeBoundingSphere()
        mesh.boundingSphere.radius += 1.6 // leave room for shader-driven wings
        mesh.instanceMatrix.needsUpdate = mesh.geometry.attributes.state.needsUpdate = true
      }
    }
  }
}
