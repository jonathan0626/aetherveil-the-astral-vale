import * as T from 'three'
import { frame, masonry } from './citadel-mesh.js'
import { gate, leafAngle } from './threshold.js'

const signs = [-1, 1]
const pi = Math.PI
const gold = 0xe8ab55,
  light = 0xffebbb,
  brass = 0xa86734,
  navy = 0x132344,
  umber = 0x3c2022,
  iron = 0x20212e
const { half, height } = gate

function shop(material) {
  const { panel, block, build } = masonry({ oak: material })
  const p = frame(0, 0, 0)
  function wall(color, x, y, z, w, h, d = 0.045) {
    block(p, 'oak', color, x, y, z, w, h, d)
  }
  const plate = (c, ...points) => panel('oak', c, ...points)
  function oval(tint, x, y, z, rx, ry, inset = 0, n = 24) {
    const pt = (a, s) => [x + rx * s * Math.cos(a), y + ry * s * Math.sin(a), z]
    for (let i = 0; i < n; i++) {
      const a = (i * 2 * pi) / n,
        b = ((i + 1) * 2 * pi) / n
      plate(tint, pt(a, inset), pt(a, 1), pt(b, 1), pt(b, inset))
    }
  }
  function diamond(tint, x, y, z, w, h) {
    plate(tint, [x - w, y, z], [x, y - h, z], [x + w, y, z], [x, y + h, z])
  }
  function ray(color, x, y, z, angle, l, r, w) {
    const polar = (u, v) => [
      x + u * Math.cos(angle) - v * Math.sin(angle),
      y + u * Math.sin(angle) + v * Math.cos(angle),
      z,
    ]
    plate(color, polar(l, 0), polar(0.5 * (l + r), -w), polar(r, 0), polar(0.5 * (l + r), w))
  }
  return { wall, plate, oval, diamond, ray, build }
}

function leaf(material) {
  const moving = new T.Group()
  const { wall, oval, diamond, ray, build } = shop(material)
  // The pivot is the outer stile of each leaf. The back frame and hinges
  // stay attached to its thickness when seen almost edge-on at the lintel.
  wall(umber, half / 2, 0, 0, half, height, 0.19)
  for (let i = 0; i < 12; i++) {
    wall(
      [0x582f27, 0x65332c, 0x593529, 0x542926][i % 4],
      ((i + 0.5) * half) / 12,
      0.08,
      0.107,
      half / 12 - 0.015,
      height - 0.16,
    )
  }
  for (const x of [0.11, half - 0.11]) {
    wall(iron, x, 0.04, 0.157, 0.215, height - 0.08, 0.06)
    wall(gold, x, 0.06, 0.193, 0.051, height - 0.12, 0.029)
  }
  for (const y of [0.19, 3.47, 6.75]) {
    wall(iron, half / 2, y - 0.14, 0.189, half - 0.08, 0.28, 0.086)
    wall(gold, half / 2, y + 0.061, 0.242, half - 0.08, 0.03)
    for (let i = 0; i < 8; i++) diamond(brass, 0.29 + i * 0.421, y - 0.03, 0.269, 0.056, 0.056)
  }
  for (const y of [1.81, 5.11]) {
    wall(brass, 1.77, y - 1.35, 0.141, 2.59, 2.69)
    wall(umber, 1.77, y - 1.27, 0.164, 2.46, 2.53)
    diamond(gold, 1.77, y, 0.19, 1.08, 1.23)
    diamond(navy, 1.77, y, 0.193, 0.98, 1.14)
    oval(gold, 1.77, y, 0.197, 0.47, 0.47, 0.89)
    for (let j = 0; j < 8; j++)
      ray(j % 2 ? brass : gold, 1.77, y, 0.206, (pi * j) / 4, 0.41, j % 2 ? 0.65 : 0.82, 0.035)
    for (const sign of signs) {
      wall(gold, 1.77 + sign * 1.18, y - 1.22, 0.197, 0.028, 2.44)
      wall(gold, 1.77, y + sign * 1.21, 0.197, 2.36, 0.028)
      for (const dy of signs) diamond(gold, 1.77 + sign * 0.94, y + dy * 0.92, 0.204, 0.085, 0.11)
    }
    diamond(light, 1.77, y, 0.205, 0.145, 0.59)
    diamond(gold, 1.77, y, 0.211, 0.41, 0.117)
  }
  oval(iron, 3.01, 2.74, 0.21, 0.365, 0.5)
  oval(gold, 3.01, 2.74, 0.217, 0.39, 0.53, 0.92)
  wall(brass, 3.01, 2.92, 0.303, 0.19, 0.18, 0.22)
  oval(light, 3.01, 2.71, 0.39, 0.265, 0.316, 0.77)
  build(moving)
  moving.children[0].name = 'Oak • gold inlay'
  // Share the relief on both sides. Inset its back by 3 mm to avoid z-fighting.
  const reverse = moving.children[0].clone()
  reverse.scale.z = -1
  reverse.position.z = -0.003
  moving.add(reverse)
  return moving
}

function fan(material, inside) {
  const top = new T.Group()
  const { wall, oval, ray, plate, build } = shop(material)
  // A fixed stained-glass fan remains within the pointed stone surround.
  const contour = (sign, t, d) => {
    const a = t * pi * 0.5
    return inside
      ? [
          sign * half * (Math.cos(a) - 0.17 * Math.sin(a) * (1 - Math.sin(a))),
          height + 3.18 * (Math.sin(a) + 0.14 * (1 - Math.cos(a))),
          d,
        ]
      : [sign * half * (1 - t * t), height + 4.15 * t - 0.54 * t * t, d]
  }
  for (const side of signs) {
    for (let i = 0; i < 12; i++) {
      const t = i / 12,
        b = (i + 1) / 12
      plate(
        i % 2 ? 0x17507f : 0x26699b,
        [0, height, 0.01],
        contour(side, t, 0.01),
        contour(side, b, 0.01),
      )
      if (i % 2 === 0)
        plate(gold, [0, height, 0.02], contour(side, t, 0.02), contour(side, t + 0.012, 0.02))
    }
  }
  wall(iron, 0, height, -0.07, 7.17, 0.27, 0.38)
  wall(gold, 0, height + 0.09, 0.14, 7.15, 0.069)
  oval(navy, 0, height + 0.68, 0.11, 0.61, 0.61)
  oval(gold, 0, height + 0.68, 0.13, 0.63, 0.63, 0.89)
  for (let i = 0; i < 8; i++)
    ray(i % 2 ? brass : light, 0, height + 0.68, 0.15, (pi * i) / 4, 0, i % 2 ? 0.34 : 0.49, 0.077)
  build(top)
  return top
}

// Keep wood fibres in leaf-local coordinates as the hinges turn. The
// brass relief picks up a narrow, view-dependent glint along the bevels.
function carvedOak() {
  const material = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })
  material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 board;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      board=position;
    `,
      )
    shader.fragmentShader =
      'varying vec3 board;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      float amber=smoothstep(.26,.61,diffuseColor.r);
      float grain=board.x*131.+2.6*sin(board.y*1.7+board.x*11.);
      float strength=1.-smoothstep(1.3,4.9,fwidth(grain));
      float knot=sin(grain+1.2*sin(grain*.32-board.y));
      float glow=.5+.5*cos(board.x*1.7+board.y*1.14+cameraPosition.x*.85+cameraPosition.z*.47);
      float luster=glow*glow*glow*glow;
      diffuseColor.rgb *= mix(.94+.17*knot*strength+.1*sin(grain*.14)*strength,.71+.55*luster,amber);
      diffuseColor.rgb += amber*vec3(.28,.21,.10)*luster;
    `,
      )
  }
  return material
}

// The two scenes share the same physical leaves. Only a closed door needs
// a local copy inside the hall, when the valley is completely culled.
export function courtDoors(inside = false) {
  const group = new T.Group()
  group.name = 'Starclock • passage'
  group.position.z = inside ? gate.south : gate.north
  const finish = carvedOak()
  const transom = fan(finish, inside)
  if (inside) {
    transom.rotation.y = pi
    transom.position.z = -0.44
  }
  const left = leaf(finish),
    right = left.clone()
  left.position.set(-half, 0, 0.12)
  right.position.set(half, 0, 0.12)
  right.scale.x = -1
  left.name = 'Left leaf'
  right.name = 'Right leaf'
  group.add(transom, left, right)
  function update(p) {
    const angle = leafAngle(p)
    const z = (p?.z ?? 0) - (p?.court ? gate.south : gate.north)
    group.visible = inside || (p?.x ?? 0) ** 2 + z * z < 220 * 220
    left.visible = right.visible = !inside || angle === 0
    left.rotation.y = -angle
    right.rotation.y = -left.rotation.y
  }
  update()
  return { group, update }
}
