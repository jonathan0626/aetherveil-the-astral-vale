import * as T from 'three'
import { ease, noise, prng, radius, farPlane } from './valley.js'

// Height, aggregate and fine grit in one seamless linear tile. Irregular
// flecks have a brighter lip and a dark lower rim even on the mobile tier.
export function mineral() {
  const random = prng(28191)
  const size = 512
  const bytes = new Uint8Array(size * size * 4)
  for (let z = 0; z < size; z++) {
    for (let x = 0; x < size; x++) {
      const k = 4 * (x + size * z)
      const patch = noise(x * 0.25, z * 0.25)
      const fine = noise(x * 0.5 + 34, z * 0.5 + 28)
      bytes[k] = 126 + 35 * patch + 21 * fine + (random() - 0.5) * 53
      bytes[k + 1] = 126 + 41 * patch
      bytes[k + 2] = 106 + 62 * fine + random() * 65
      bytes[k + 3] = 128
    }
  }
  for (let i = 0; i < 2900; i++) {
    const u = Math.floor(random() * size),
      v = Math.floor(random() * size)
    const h = 1.1 + 4.8 * random() ** 3,
      w = h * (0.56 + random())
    const light = random() * 70
    const skew = random() - 0.5
    for (let j = -Math.ceil(h); j <= h; j++)
      for (let k = -Math.ceil(w); k <= w; k++) {
        const y = j / h,
          x = k / w + skew * y
        const radius = x * x + y * y
        if (radius > 1) continue
        const n = 4 * (((u + k) & 511) + size * ((v + j) & 511))
        const raise = 1 - radius
        bytes[n] = Math.min(255, bytes[n] * 0.48 + 44 + 104 * raise)
        bytes[n + 1] = Math.min(255, 51 + (125 + light) * raise - 45 * y)
      }
  }
  // The fourth channel carries flattened tufts. Paint tapered blades in
  // clusters, wrapping both axes before mip generation so a path can
  // cross a tile boundary without a seam or a grass draw call.
  const grass = prng(379)
  for (let i = 0; i < 4900; i++) {
    const cx = grass() * size,
      cy = grass() * size
    const drift = noise(cx / 32, cy / 32) * 2.7
    for (let j = 0; j < 6; j++) {
      const angle = drift + grass() * 2.8 - 1.4
      const dx = Math.sin(angle),
        dy = Math.cos(angle)
      const len = 2 + grass() * 8
      const hue = grass() > 0.38 ? 74 : -72
      for (let k = 0; k < len; k++) {
        const x = Math.floor(cx + dx * k) & 511,
          y = Math.floor(cy + dy * k) & 511
        const n = 4 * (x + y * size) + 3
        bytes[n] = Math.min(255, Math.max(0, 113 + hue * (1 - (0.55 * k) / len) + 2.4 * k))
      }
    }
  }
  const tex = new T.DataTexture(bytes, size, size)
  tex.generateMipmaps = true
  tex.magFilter = T.LinearFilter
  tex.minFilter = T.LinearMipmapLinearFilter
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.anisotropy = 4
  tex.needsUpdate = true
  return tex
}

// One repeating tile holds leaf coverage, warm veins, contact shade and
// shale fractures. Reuse the fracture pattern under the litter on slopes.
// All marks wrap at the edge, including the displaced shadow of each leaf.
export function forestFloor(low) {
  const size = low ? 256 : 512
  const scale = size / 512
  const bytes = new Uint8Array(size * size * 4)
  const mask = size - 1
  const index = (x, z) => 4 * ((x & mask) + (z & mask) * size)
  const seed = prng(13407)
  const count = 12
  const points = Array.from({ length: count * count }, () => [
    0.12 + 0.76 * seed(),
    0.11 + 0.78 * seed(),
  ])
  for (let j = 0; j < size; j++) {
    const v = (j * count) / size
    for (let i = 0; i < size; i++) {
      const u = (i * count) / size
      const x = u + 0.19 * Math.sin((v * 2 * Math.PI) / 3) + 0.046 * Math.sin(v * 2 * Math.PI)
      const z = v + 0.046 * Math.sin(u * 2 * Math.PI)
      let first = 9,
        next = 9
      const a = Math.floor(x),
        b = Math.floor(z)
      for (let h = b - 1; h <= b + 1; h++)
        for (let k = a - 1; k <= a + 1; k++) {
          const p = points[((k + count) % count) + ((h + count) % count) * count]
          const d = (p[0] + k - x) ** 2 + 1.57 * (p[1] + h - z) ** 2
          if (d < first) {
            next = first
            first = d
          } else if (d < next) next = d
        }
      bytes[index(i, j) + 3] = Math.min(255, Math.round((Math.sqrt(next) - Math.sqrt(first)) * 840))
    }
  }
  const rand = prng(811)
  for (let c = 0; c < 92; c++) {
    const a = rand() * size,
      b = rand() * size
    const count = 3 + Math.floor(rand() * 13)
    for (let i = 0; i < count; i++) {
      const x = Math.floor(a + (rand() - 0.5) * 0.16 * size),
        z = Math.floor(b + (rand() - 0.5) * 0.16 * size)
      const angle = rand() * Math.PI * 2,
        dx = Math.cos(angle),
        dz = Math.sin(angle)
      const len = (3.1 + rand() * 6.3) * scale
      const width = (0.24 + 0.32 * rand()) * len
      const hue = rand() * 115
      const extent = Math.ceil(len)
      for (let u = -extent; u <= extent; u++)
        for (let v = -extent; v <= extent; v++) {
          const along = (dx * u + dz * v) / len
          const cross = (dz * u - dx * v) / width + 0.25 * (along * along - 0.5)
          if (Math.abs(cross) > 0.92 * (1 - Math.abs(along) ** 1.42)) continue
          const k = index(x + u, z + v)
          bytes[k] = 255
          bytes[k + 1] = Math.min(
            255,
            Math.max(0, 65 + hue + cross * 59 + (Math.abs(cross) < 0.12 ? 85 : 0)),
          )
          bytes[index(x + u - 1, z + v + 1) + 2] = 235
        }
    }
  }
  const tile = new T.DataTexture(bytes, size, size)
  tile.wrapS = tile.wrapT = T.RepeatWrapping
  tile.generateMipmaps = true
  tile.magFilter = T.LinearFilter
  tile.minFilter = T.LinearMipmapLinearFilter
  tile.anisotropy = low ? 2 : 4
  tile.needsUpdate = true
  return tile
}

export function groundMaterial(tex, low) {
  const material = new T.MeshStandardMaterial({
    map: tex,
    vertexColors: true,
    bumpMap: tex,
    bumpScale: low ? 0.017 : 0.029,
    roughness: 0.94,
  })
  const floor = forestFloor(low)
  material.addEventListener('dispose', () => floor.dispose())
  material.onBeforeCompile = (shader) => {
    shader.uniforms.understory = { value: floor }
    shader.vertexShader =
      'attribute vec3 trail; varying vec4 hill; varying vec4 shelfUv; varying float mistbank, springBank;\n' +
      shader.vertexShader
        .replace(
          '#include <uv_vertex>',
          `
        // Planar coordinates also drift with elevation on the cliff walls.
        vec2 terrainUv = (position.xz + position.y * vec2(.49,.36)) * .25;
        float east=smoothstep(716.,880.,position.x)*(1.-smoothstep(185.,306.,abs(position.z-32.)));
        // Store the northeast road in the unused negative side of the
        // east channel. Its larch banks sit above the usual snowline.
        float postal=smoothstep(538.,691.,position.x)*smoothstep(340.,545.,-position.z);
        float south=1.-smoothstep(.83,1.55,length((position.xz-vec2(58.,1030.))/vec2(190.,126.)));
        // Opposite hemispheres share a signed channel. Match snowCover()
        // on the CPU without a new texture fetch or geometry attribute.
        float distanceXZ=length(position.xz);
        // Share the mail pass's copper litter and shaded limestone.
        // Sunfall ends at z=338, before the orchard canopy starts.
        float harvest=smoothstep(454.,616.,position.x)*smoothstep(340.,525.,position.z)
          *smoothstep(788.,954.,distanceXZ);
        // Use the copper canopy mask for the high eastern road too.
        float loom=smoothstep(1000.,1180.,position.x)*smoothstep(0.,112.,position.z)*
          (1.-smoothstep(388.,650.,position.z));
        east*=1.-loom;
        harvest=max(harvest,loom);
        springBank=smoothstep(790.,1030.,-position.x)*
          (1.-smoothstep(394.,690.,abs(position.z-50.)));
        float frost=(1.-springBank)*smoothstep(724.,933.,distanceXZ)
          *smoothstep(220.,412.,-position.x)*smoothstep(254.,449.,-position.z);
        // The southwest wetlands and the high north are disjoint. A
        // signed mask carries the two biomes without another varying.
        float moon=smoothstep(923.,1092.,-position.z)
          *(1.-smoothstep(255.,435.,abs(position.x-120.)));
        mistbank=smoothstep(520.,695.,-position.x)*smoothstep(662.,809.,position.z)
          *smoothstep(1040.,1144.,distanceXZ)*(1.-smoothstep(53.,58.,position.y))-moon;
        shelfUv=vec4(terrainUv * mat2(.61,.31,-.31,.61),east-postal-harvest,south-frost*(1.-moon));
        #ifdef USE_MAP
          vMapUv = (mapTransform * vec3(terrainUv, 1.)).xy;
        #endif
        #ifdef USE_BUMPMAP
          vBumpMapUv = (bumpMapTransform * vec3(terrainUv, 1.)).xy;
        #endif
        `,
        )
        .replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\n hill=vec4(trail.xy * vec2(6.,2.),position.y,trail.z);',
        )
    shader.fragmentShader =
      'varying vec4 hill; varying vec4 shelfUv; varying float mistbank, springBank; uniform sampler2D understory;\n' +
      shader.fragmentShader
        .replace('#include <map_fragment>', '')
        .replace(
          '#include <color_fragment>',
          `
        #include <color_fragment>
        vec4 layer = texture2D(map,vMapUv);
        vec3 small = layer.rgb;
        vec2 offset = vMapUv * mat2(.79,.37,-.37,.79);
        // Opposite height offsets keep one grain scale readable when the
        // other's projection grazes a near-vertical scarp.
        vec4 flecks = texture2D(map,(offset-hill.z*vec2(.127,.233))*2.31);
        vec3 grit = flecks.rgb;
        vec3 large = texture2D(map, offset*.096).rgb;
        vec4 groundCover=texture2D(understory,shelfUv.xy+large.rg*.008);
        float split=(1.-smoothstep(.015,.38,groundCover.a))*(1.-smoothstep(.1,.35,fwidth(groundCover.a)));
        float gritValue = small.g*.72 + grit.g*.28;
        float pattern = large.r*.53 + small.r*.28 + grit.b*.19;
        float altitude = hill.z + (pattern-.5)*1.6;
        float gradient = hill.y + (pattern-.5)*1.35;
        float face = smoothstep(.21,.83,gradient);
        float edge = hill.x + (small.g-.5)*.63 + (large.b-.5)*2.42;
        float track = 1.-smoothstep(1.37,2.23,edge);
        float waterline = 1.-smoothstep(.65,2.15,altitude);
        float south=max(0.,shelfUv.w);
        float moon=max(0.,-mistbank);
        float reeds=max(0.,mistbank);
        float fen=max(reeds,south*(1.-smoothstep(46.19,47.38,altitude)));
        float damp=max(fen,waterline);
        float marshWet=max(reeds*reeds,fen*(1.-smoothstep(46.,46.72,altitude)));
        float wet=max(1.-smoothstep(.09,1.1,altitude),marshWet);
        float scree = max(face,max(track,waterline));
        float fibers = (layer.a-.5)*.89+(flecks.a-.5)*.38;
        float sod = 1.-smoothstep(1.35,2.25,edge+fibers*.94);
        float moss = (1.-face)*(1.-waterline)*(1.-sod);
        vec3 grass = diffuseColor.rgb * (.58+large.r*.67+grit.g*.32);
        grass *= 1.+fibers*vec3(1.36,1.11,.83);
        // Rushes and sedges break into cool wet silt at the waterline.
        float sedge=smoothstep(.38,.63,large.g+fibers*.36);
        grass=mix(grass,mix(vec3(.039,.117,.092),vec3(.176,.265,.071),sedge)
          *(.55+gritValue*.77+fibers),fen);
        // Iron seams follow the elevation of the rock. Filter out the
        // striations below pixel size on distant and edge-on hills.
        float stratum=hill.z*7.5+(large.g-.5)*10.+offset.x*.9;
        float reveal=1.-smoothstep(.28,2.7,fwidth(stratum));
        float vein=smoothstep(.59,.97,cos(stratum))*reveal;
        vec3 stone = mix(vec3(.042,.041,.063),vec3(.21,.212,.23),large.g);
        stone *= .54+small.b*.71+.48*(large.r-.5)+.37*(large.b-.5);
        stone *= mix(vec3(1.),vec3(.84,.74,.68),vein);
        // Warm sandstone where the eastern steps break through the turf.
        float autumn=abs(shelfUv.z);
        stone *= mix(vec3(1.),vec3(1.53,1.02,.71),autumn);
        float lichen=(1.-smoothstep(.38,.82,gradient))*smoothstep(.54,.68,pattern+split*.083);
        stone=mix(stone,vec3(.107,.154,.054)*(.48+small.g),lichen*.72);
        stone *= 1.-split*.44;
        float rut=1.-smoothstep(.01,.31,abs(edge-.89));
        float gravel=smoothstep(.55,.8,small.g)*smoothstep(.4,1.63,edge);
        vec3 dirt = mix(vec3(.205,.138,.079),vec3(.442,.347,.227),pattern);
        // Exposed shale at the shoulders and damp depressions in the ruts.
        float slab=smoothstep(.62,1.84,edge)*smoothstep(.35,.67,large.g+.26*(small.r-.5));
        float seam=1.-smoothstep(.08,.32,groundCover.a);
        float clay=smoothstep(.31,.57,large.r+.19*(grit.r-.5));
        dirt*=.79+.32*clay-.28*rut;
        dirt=mix(dirt,stone*(1.24+.81*clay-.59*seam),slab*.81);
        float puddle=damp*track*(1.-smoothstep(.36,.47,large.g+.14*gritValue-.11*rut));
        dirt=mix(dirt,dirt*vec3(.54,.68,.79),damp);
        dirt=mix(dirt,vec3(.069,.148,.158)*(.94+.42*small.g),puddle);
        dirt = mix(dirt,vec3(.39,.35,.32)*(.46+grit.g),gravel*.8);
        vec3 sand = mix(vec3(.17,.119,.087),vec3(.51,.425,.277),smoothstep(.16,1.7,altitude));
        float shingle=smoothstep(.42,.72,large.r+.41*(grit.g-.5));
        sand=mix(sand,stone*vec3(1.24,1.1,.97),shingle*.79);
        vec3 soil = mix(mix(grass,stone,face),sand,waterline);
        diffuseColor.rgb = mix(soil,dirt,sod);
        diffuseColor.rgb *= (.57+.38*grit.r+.47*small.r) * (1.+(gritValue-.5)*scree*1.29);
        // Leave wheel ruts readable, with drifts gathering on their edges.
        float drift=(1.-face)*(1.-waterline)*(.15+.85*smoothstep(.97,2.27,edge));
        drift*=smoothstep(.29,.68,large.b+.13*autumn);
        float leaves=smoothstep(.21,.89,groundCover.r)*drift;
        vec3 leaf=mix(vec3(.037,.062,.018),vec3(.45,.36,.076),groundCover.g);
        vec3 copper=mix(vec3(.25,.031,.008),vec3(.97,.49,.058),groundCover.g);
        leaf=mix(leaf,mix(vec3(.36,.063,.133),vec3(.91,.46,.47),groundCover.g),south);
        diffuseColor.rgb*=1.-.49*groundCover.b*drift;
        diffuseColor.rgb=mix(diffuseColor.rgb,mix(leaf,copper,autumn),leaves);
        float shelf=smoothstep(65.,88.,altitude+24.*(pattern-.5)-23.*min(1.,gradient));
        shelf *= (1.+min(0.,shelfUv.z))*(1.-moon)*(1.-springBank);
        diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.59,.65,.72)*(.80+.4*grit.g),shelf);
        if (springBank>0.) {
          // Sunlit moss, limestone with pale veins and polished stone chips
          // on the old towpaths. Reuse all four samples from the valley.
          vec3 turf=mix(grass,vec3(.057,.169,.089),.45) * (.84+.24*sedge);
          vec3 lime=stone*vec3(1.32,1.56,1.42)+vec3(.12,.15,.13)*vein;
          vec3 bank=mix(turf*(.64+gritValue*.76+fibers*.42),lime,face);
          vec3 lane=mix(dirt*vec3(1.12,1.22,1.21),lime*1.85,slab);
          vec3 towpath=mix(bank,lane,sod);
          towpath=mix(towpath,leaf,leaves*.77)*(1.-.42*groundCover.b*drift);
          diffuseColor.rgb=mix(diffuseColor.rgb,towpath,springBank*.88);
        }
        if (moon>0.) {
          // Blue schist interleaved with silver veins. Fallen petals use
          // the existing filtered ground-cover mask at both quality tiers.
          vec3 blue=mix(vec3(.024,.048,.115),vec3(.073,.201,.293),large.g);
          vec3 quartz=stone*vec3(.58,.79,1.29)+vec3(.19,.28,.39)*vein;
          vec3 path=dirt*vec3(.64,.88,1.28)+vec3(.058,.105,.144)*slab;
          vec3 petals=mix(vec3(.086,.208,.685),vec3(.68,.96,1.),groundCover.g);
          vec3 terrace=mix(mix(blue*(.68+gritValue),quartz,face),path,sod);
          terrace=mix(terrace,petals,leaves)*(1.-.37*groundCover.b*drift);
          diffuseColor.rgb=mix(diffuseColor.rgb,terrace,moon*.88);
        }
        // Frostveil. Wind leaves fine granular snow on the lee side of
        // each bank. Glacial slate shows through in cracks and worn ruts.
        float ice=0.;
        if (shelfUv.w<0.) {
          float crust=smoothstep(.31,.67,pattern+.17*gritValue-.23*rut);
          float powder=1.-smoothstep(.32,.91,gradient+.23*split-.21*crust);
          float scour=sod*(.96-.44*crust)+.24*split;
          vec3 slate=stone*vec3(.59,1.02,1.39)+vec3(.035,.096,.151);
          vec3 frost=mix(vec3(.39,.57,.74),vec3(.84,.92,.98),crust)*(.86+.29*small.r);
          vec3 snow=mix(slate,frost,powder*max(0.,1.-scour));
          diffuseColor.rgb=mix(diffuseColor.rgb,snow,-shelfUv.w);
          ice=-shelfUv.w*max(1.-powder,track*(1.-crust));
        }
        diffuseColor.rgb *= (1. - hill.w)*(.99-.13*wet);
        float packedRock=slab*track*split;
        float relief=(small.r + fibers*moss*.56+gravel*track*.27 + leaves*.24 - (vein+split)*face*.22 - packedRock*.29)*(1.-.44*shelf)*(1.-.77*puddle);
      `,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `
        float roughnessFactor = mix(.94-.23*track*rut-.13*face,.19+.31*small.g,max(max(wet,puddle),ice));
      `,
        )
    // All detail comes from the four filtered samples above, on both
    // tiers. Preserve subpixel stability by differentiating the blended height.
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <normal_fragment_maps>',
      'normal = perturbNormalArb(-vViewPosition, normal, bumpScale * vec2(dFdx(relief), dFdy(relief)), faceDirection);',
    )
  }
  return material
}

function alpineMaterial(tex) {
  const m = new T.MeshLambertMaterial({ map: tex, vertexColors: true, side: T.DoubleSide })
  m.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 ridge;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n ridge = vec3(position.y,normal.y,normal.x);',
      )
    shader.fragmentShader =
      'varying vec3 ridge;\n' +
      shader.fragmentShader
        .replace('#include <map_fragment>', '')
        .replace(
          '#include <color_fragment>',
          `
        #include <color_fragment>
        vec3 grain=texture2D(map,vMapUv).rgb;
        vec3 bands=texture2D(map,vMapUv*.32+grain.rg*.013).rgb;
        float rugged=bands.r*.66+grain.g*.34;
        float snowline=ridge.x+ridge.y*102.-ridge.z*15.+(rugged-.5)*120.;
        float snow=smoothstep(186.,211.,snowline);
        vec3 rock=diffuseColor.rgb*(.29+1.24*rugged);
        diffuseColor.rgb=mix(rock,vec3(.77,.83,.93)*(.78+.42*grain.r),snow);
      `,
        )
        // Thin high air keeps the crowns legible above the valley haze.
        .replace(
          '#include <fog_fragment>',
          `
        #ifdef USE_FOG
          float air=mix(.91,.39,smoothstep(49.,172.,ridge.x));
          float veil=1.-exp(-pow(fogDensity*vFogDepth*air,2.));
          gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,min(.83,veil));
        #endif
      `,
        )
  }
  return m
}

// Order triangles by bearing instead of radius. A doubled index buffer
// lets any sector, including one crossing north, use one draw call. Only
// the longest fully clipped arc is skipped. Recompute for the actual
// camera because a lake reflection has its own oblique projection.
function sectorCulling(mesh, columns, rows, pass) {
  const geom = mesh.geometry
  const old = geom.index.array
  // The rippled reflection has a fraction of the display resolution.
  // Reuse the same vertices with a second index range at half grid density.
  const coarse = old.length / 4
  const ordered = new old.constructor((old.length + coarse) * 2)
  // Narrow the two ends of the visible arc without dropping vertices from
  // the silhouette. Round boundaries to full pairs for the reflection grid.
  const sectors = Math.ceil(columns / 8)
  const bounds = []
  const point = new T.Vector3()
  let cursor = 0
  const at = (i) => 2 * Math.floor((i * columns) / (2 * sectors))
  for (let k = 0; k < sectors; k++) {
    const box = new T.Box3()
    for (let i = at(k); i <= at(k + 1); i++) {
      for (let j = 0; j <= rows; j++) {
        box.expandByPoint(
          point.fromBufferAttribute(geom.attributes.position, j * (columns + 1) + i),
        )
        if (j === rows || i === at(k + 1)) continue
        const from = (j * columns + i) * 6
        for (let q = 0; q < 6; q++) ordered[cursor++] = old[from + q]
      }
    }
    bounds.push(box)
  }
  ordered.set(ordered.subarray(0, cursor), cursor)
  const offset = 2 * cursor
  let index = offset
  for (let i = 0; i < columns; i += 2) {
    for (let j = 0; j < rows; j += 2) {
      const a = i + j * (columns + 1),
        b = a + 2 * (columns + 1)
      ordered[index++] = a
      ordered[index++] = b
      ordered[index++] = a + 2
      ordered[index++] = b
      ordered[index++] = b + 2
      ordered[index++] = a + 2
    }
  }
  ordered.set(ordered.subarray(offset, index), index)
  geom.setIndex(new T.BufferAttribute(ordered, 1))
  geom.setDrawRange(0, cursor)
  const clip = new T.Frustum()
  const matrix = new T.Matrix4()
  mesh.onBeforeRender = (renderer, scene, camera) => {
    matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    clip.setFromProjectionMatrix(matrix.multiply(mesh.matrixWorld))
    let first = -1,
      last = -1,
      begin = 0,
      skip = 0
    for (let i = 0; i < sectors; i++) {
      if (!clip.intersectsBox(bounds[i])) continue
      if (first < 0) first = i
      else if (i - last - 1 > skip) {
        skip = i - last - 1
        begin = i
      }
      last = i
    }
    if (first < 0) return geom.setDrawRange(0, 0)
    if (first + sectors - last - 1 >= skip) {
      begin = first
      skip = first + sectors - last - 1
    }
    if (pass.mirror) {
      const start = Math.floor(at(begin) / 2) * rows * 3
      const end = Math.ceil(at(begin + sectors - skip) / 2) * rows * 3
      return geom.setDrawRange(offset + start, Math.min(coarse, end - start))
    }
    const start = at(begin) * rows * 6
    geom.setDrawRange(start, at(begin + sectors - skip) * rows * 6 - start)
  }
}

// A folded ridge rises behind the playable foothills. Two warped crests
// share runoff channels, so every height has a continuous face on both sides.
export function peaks(scene, low, texture, pass = { mirror: false }) {
  const columns = low ? 446 : 856,
    rows = low ? 46 : 96
  // Rise through the terrain skirt, outside every playable landing. Keep
  // the opposite rim within the far plane even from the outermost camera.
  const foot = radius + 4
  // Compress the horizontal footprint as the playable circle expands.
  // Keep sampling the entire 420 m profile, including the second summit.
  // Allow 8 m for the chase camera and 180 m for a vertical offset.
  const span = Math.min(420, Math.sqrt(farPlane ** 2 - 180 ** 2) - (radius + 8) - foot)
  const geom = new T.PlaneGeometry(1, 1, columns, rows)
  const { position, uv } = geom.attributes
  const colors = new Float32Array(position.count * 3)
  const slate = new T.Color(0x35384e),
    granite = new T.Color(0x958c8d),
    c = new T.Color()
  for (let i = 0; i <= columns; i++) {
    const angle = ((i % columns) / columns) * Math.PI * 2
    const x = Math.sin(angle),
      z = Math.cos(angle)
    const rise = noise(x * 3.5, z * 3.5)
    const shoulder = foot + 103 + 32 * noise(x * 4, z * 4)
    const distant = foot + 253 + 56 * noise(x * 4 + 43, z * 4)
    const wind = noise(x * 6 + 24, z * 6) * 16
    for (let j = 0; j <= rows; j++) {
      const k = i + j * (columns + 1)
      const offset = (j / rows) * 420
      const d = foot + offset
      const u = x * d,
        v = z * d
      const wobble = noise(u / 79, v / 79) * 8
      const radial = (d - 230) * 0.32
      const a = (u - radial * x + wind + wobble) / 64
      const b = (v - radial * z - wind + wobble * 0.33) / 64
      const strata =
        Math.abs(noise(a, b)) * 0.55 +
        Math.abs(noise(a * 2.1, b * 2.1)) * 0.26 +
        Math.abs(noise(a * 4.38, b * 4.38)) * 0.13 +
        Math.abs(noise(a * 8.8, b * 8.8)) * 0.06
      const lowRidge = 92 + rise * 41 - 0.51 * Math.abs(shoulder - d)
      const highRidge = 184 + rise * 37 - 0.53 * Math.abs(distant - d)
      const h = Math.max(lowRidge, highRidge) * (1.04 - 0.71 * strata)
      const altitude =
        (h + noise(u * 0.17, v * 0.17) * 3) * ease(0, 68, offset) - 26 * (1 - ease(0, 27, offset))
      const projected = foot + (j / rows) * span
      position.setXYZ(k, x * projected, altitude, z * projected)
      uv.setXY(k, (u * 0.89 - v * 0.39) / 420, (altitude * 0.94 + v * 0.31) / 374)
      c.copy(slate)
        .lerp(granite, 0.32 + (1 - strata) * 0.46)
        .multiplyScalar(0.86 + 0.16 * noise(u / 12, v / 12))
      c.toArray(colors, k * 3)
    }
  }
  geom.setAttribute('color', new T.BufferAttribute(colors, 3))
  geom.computeVertexNormals()
  const range = new T.Mesh(geom, alpineMaterial(texture))
  range.renderOrder = 3
  sectorCulling(range, columns, rows, pass)
  scene.add(range)
}
