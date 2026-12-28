// Bram's warm linen and dark watch stripes read across the orchard.
// All his tools and even the fruit ride the same skin as the grower.
const iris = 1, gloss = 2, fur = 4, metal = 5, cloth = 6, wicker = 7
const soot = 0x261e2a, charcoal = 0x40313b, smoke = 0x67505a, cocoa = 0x6a3931
const honey = 0xf7b757, cream = 0xffe4b0, ivory = 0xfff7dd, sand = 0xd79c65
const rust = 0xbd4725, leather = 0x81432a, umber = 0x492531, gold = 0xffc662
const leaf = 0x5b9548, spruce = 0x1b5c55
const sides = [-1, 1]
const { PI, sin, cos } = Math

function badger({ bind, form, lens, cord, gem, low }, b) {
  bind(b.head)
  form(cream, fur, 0, 1.265, -0.014, 0.326, 0.299, 0.284)
  for (const s of sides) {
    // Round ears edged with winter down. The dark stripe runs from the
    // inner eye to the base of each ear, leaving the blaze uninterrupted.
    form(charcoal, fur, s * 0.271, 1.447, -0.059, 0.099, 0.111, 0.075, -s * 0.54)
    form(sand, fur, s * 0.276, 1.452, -0.016, 0.081, 0.088, 0.044, -s * 0.54)
    form(0x8d4f41, fur, s * 0.28, 1.46, 0.007, 0.063, 0.066, 0.037)
    form(charcoal, fur, s * 0.172, 1.332, 0.128, 0.09, 0.151, 0.18, -s * 0.7, 0.31, s * 0.42)
    form(soot, fur, s * 0.132, 1.259, 0.205, 0.107, 0.151, 0.103, -s * 0.56, 0, s * 0.45)
    form(cream, fur, s * 0.195, 1.161, 0.125, 0.124, 0.095, 0.136, s * 0.31)
    for (let i = 0; i < 3; i++)
      gem(
        i === 2 ? sand : cream, fur,
        s * (0.273 - i * 0.015), 1.204 - i * 0.041, 0.069,
        0.096, 0.047, 0.061, -s * (0.08 + i * 0.18), 0, s * 0.34,
      )
    // A raised inner brow keeps a soft, attentive expression.
    form(cream, fur, s * 0.14, 1.371, 0.252, 0.062, 0.017, 0.025, -s * 0.12, 0, s * 0.5)
  }
  form(ivory, fur, 0, 1.316, 0.198, 0.081, 0.218, 0.102, 0, -0.54)
  form(cream, fur, 0, 1.529, -0.017, 0.101, 0.057, 0.14, 0.06, 0.25)
  form(ivory, fur, -0.025, 1.555, -0.064, 0.062, 0.043, 0.136, 0.27, 0.41)
  // Split muzzle, a lower lip and a visible smile from either three-quarter view.
  form(sand, fur, 0, 1.074, 0.23, 0.128, 0.062, 0.118)
  form(umber, 0, 0, 1.089, 0.264, 0.097, 0.045, 0.098)
  form(0xea8174, 0, 0, 1.077, 0.329, 0.051, 0.013, 0.035)
  for (const s of sides) {
    form(ivory, fur, s * 0.066, 1.151, 0.25, 0.099, 0.074, 0.131, s * 0.12, 0, -s * 0.31)
    cord(umber, 0, [
      [s * 0.059, 1.077, 0.33],
      [s * 0.108, 1.1, 0.292],
      [s * 0.14, 1.117, 0.249],
    ], 0.008)
    if (!low) {
      for (let i = 0; i < 3; i++)
        form(cocoa, 0, s * (0.077 + 0.018 * i), 1.134 + (i % 2) * 0.015,
          0.37 - i * 0.009, 0.005, 0.005, 0.005)
    }
  }
  form(soot, gloss, 0, 1.188, 0.363, 0.074, 0.048, 0.052)
  form(0x956c61, 0, -0.015, 1.214, 0.401, 0.025, 0.006, 0.009)
  bind(b.eyes)
  for (const s of sides) {
    const x = s * 0.141
    lens(0x150f1d, gloss, x, 1.26, 0.289, 0.072, 0.093, 0.041, 0, 0, s * 0.34)
    lens(0x329779, iris, x + s * 0.004, 1.255, 0.301, 0.061, 0.078, 0.039, 0, 0, s * 0.34)
    lens(0x160e1a, gloss, x + s * 0.006, 1.264, 0.33, 0.047, 0.058, 0.026, 0, 0, s * 0.34)
    form(0xffffff, 0, x - 0.012, 1.293, 0.351 + s * 0.004, 0.017, 0.018, 0.008)
    form(0xbeffda, 0, x + 0.019, 1.249, 0.354 - s * 0.003, 0.008, 0.009, 0.005)
  }
}

function waistcoat({ bind, form, gem, vessel, cord, box, ring, low }, b) {
  bind(b.body)
  form(charcoal, fur, 0, 1.01, 0.009, 0.173, 0.137, 0.146)
  vessel(rust, cloth, 0, 0, 0, [
    [0.409, 0], [0.411, 0.251], [0.53, 0.279], [0.689, 0.283],
    [0.856, 0.259], [0.945, 0.205], [0.975, 0.138],
  ], 0.91)
  form(cream, cloth, 0, 0.85, 0.148, 0.132, 0.161, 0.101)
  // The rolled collar sits over the woven lapels. Fitted apron straps
  // run around the shoulders to an actual knot on the back.
  for (const s of sides) {
    form(umber, cloth, s * 0.111, 0.804, 0.199, 0.051, 0.169, 0.046, -s * 0.62)
    form(0xe17335, cloth, s * 0.107, 0.812, 0.21, 0.044, 0.15, 0.046, -s * 0.62)
    gem(ivory, cloth, s * 0.074, 0.908, 0.19, 0.071, 0.103, 0.055, s * 0.39)
    cord(leather, cloth, [
      [s * 0.15, 0.66, 0.229], [s * 0.19, 0.887, 0.168],
      [s * 0.176, 0.945, 0.002], [s * 0.138, 0.849, -0.206], [0, 0.605, -0.252],
    ], 0.018)
    form(gold, metal, s * 0.166, 0.739, 0.223, 0.02, 0.023, 0.012)
    gem(spruce, cloth, s * 0.054, 0.885, 0.247, 0.067, 0.044, 0.022, s * 0.28)
    if (!low)
      for (let j = 0; j < 4; j++)
        gem(honey, cloth, s * (0.046 + 0.023 * j), 0.723 + j * 0.033, 0.26 - j * 0.006,
          0.005, 0.011, 0.007, -s * 0.57)
  }
  form(gold, metal, 0, 0.88, 0.25, 0.029, 0.03, 0.024)
  form(leaf, cloth, 0, 0.883, 0.27, 0.017, 0.017, 0.008)
  for (const y of [0.722, 0.784]) form(gold, metal, 0, y, 0.251, 0.018, 0.018, 0.014)
  vessel(umber, cloth, 0, 0.564, 0, [[0, 0.286], [0.073, 0.289]], 0.94)
  for (const y of [0.562, 0.631]) vessel(sand, cloth, 0, y, 0, [[0, 0.288], [0.009, 0.289]], 0.94)
  // Follow the belt's arc around each hip. The overlapping leather panels
  // taper at the sides so the hem clears the thighs during a stride.
  for (let i = -2; i <= 2; i++) {
    const a = i * 0.27
    box(leather, cloth, 0.278 * sin(a), 0.485 + i * i * 0.004, 0.267 * cos(a),
      0.083, 0.24 - i * i * 0.008, 0.021, 0, 0, a)
    if (!low) {
      for (const side of sides) {
        const angle = a + 0.064 * side
        box(honey, cloth, 0.291 * sin(angle), 0.378 + i * i * 0.008, 0.28 * cos(angle),
          0.02, 0.005, 0.006, 0, 0, angle)
      }
    }
  }
  box(cocoa, cloth, 0, 0.51, 0.278, 0.218, 0.129, 0.033)
  box(sand, cloth, 0, 0.569, 0.279, 0.224, 0.012, 0.041)
  for (const s of sides) {
    gem(gold, metal, s * 0.091, 0.548, 0.297, 0.009, 0.009, 0.004)
    // Copper secateurs tucked blades-down into the pocket.
    ring(gold, metal, s * 0.034, 0.63, 0.287, 0.025, 0.034, 0.053, -s * 0.32)
    box(smoke, metal, s * 0.018, 0.584, 0.286, 0.013, 0.062, 0.012, -s * 0.47)
    gem(leather, cloth, s * 0.039, 0.579, -0.264, 0.032, 0.091, 0.02, s * 0.51)
  }
  form(gold, metal, 0, 0.58, 0.293, 0.014, 0.014, 0.009)
  bind(b.tail)
  form(charcoal, fur, 0, 0.43, -0.378, 0.111, 0.105, 0.242, 0, -0.43)
  form(cream, fur, 0, 0.49, -0.415, 0.067, 0.056, 0.19, 0, -0.43)
}

function sleeves({ bind, form, gem }, b) {
  for (const s of sides) {
    bind(s < 0 ? b.wave : b.carry)
    form(cream, cloth, s * 0.283, 0.792, 0.013, 0.104, 0.153, 0.112, s * 0.25, -0.29)
    form(sand, cloth, s * 0.304, 0.719, 0.035, 0.106, 0.064, 0.108, s * 0.25, -0.35)
    form(ivory, cloth, s * 0.309, 0.717, 0.048, 0.109, 0.051, 0.115, s * 0.25, -0.4)
    gem(gold, metal, s * 0.405, 0.738, 0.062, 0.015, 0.019, 0.021)
  }
  bind(b.elbow)
  form(charcoal, fur, -0.327, 0.609, 0.088, 0.074, 0.14, 0.08, -0.18, -0.38)
  form(soot, fur, -0.346, 0.517, 0.131, 0.079, 0.084, 0.068)
  for (let i = -1; i <= 1; i++)
    form(smoke, fur, -0.36 + i * 0.032, 0.481, 0.153, 0.026, 0.048, 0.034, i * 0.13)
  form(charcoal, fur, -0.292, 0.52, 0.177, 0.032, 0.055, 0.03, -0.12)
  bind(b.carry)
  form(charcoal, fur, 0.343, 0.687, 0.141, 0.078, 0.072, 0.146, 0, 0.041, 0.19)
  form(soot, fur, 0.366, 0.693, 0.262, 0.081, 0.065, 0.079)
  for (let i = -1; i <= 1; i++)
    form(smoke, fur, 0.37 + i * 0.039, 0.681, 0.312, 0.024, 0.038, 0.025)
}

function pannier({ bind, vessel, form, cord, gem, low }, b) {
  bind(b.wrist)
  const x = 0.37, z = 0.267
  // A split willow arch swings with the wrist. Its grip stays inside
  // the paw while the grower pours windfalls into the feeding trough.
  vessel(0xc27b3c, wicker, x, 0.361, z, [
    [0, 0], [0, 0.111], [0.019, 0.125], [0.126, 0.166], [0.142, 0.169],
    [0.149, 0.16], [0.12, 0.144], [0.073, 0.114], [0.071, 0],
  ])
  for (const [y, r] of [[0.37, 0.123], [0.433, 0.151], [0.494, 0.172]])
    vessel(honey, wicker, x, y, z, [[0, r], [0.009, r + 0.002], [0.014, r - 0.006]])
  cord(leather, wicker, [
    [x - 0.162, 0.465, z], [x - 0.139, 0.625, z], [x, 0.687, z],
    [x + 0.139, 0.625, z], [x + 0.162, 0.465, z],
  ], 0.015)
  for (const s of sides)
    form(gold, metal, x + s * 0.159, 0.474, z, 0.018, 0.023, 0.023)
  const colors = [0xe74e20, 0xff9b20, 0xa72d1e, 0xe4881b, 0xc5431c, 0xff7525]
  for (let i = 0; i < colors.length; i++) {
    const a = i * PI * 0.4, r = i === 5 ? 0 : 0.093
    const px = x + r * sin(a), pz = z + r * cos(a), y = i === 5 ? 0.554 : 0.496
    form(colors[i], gloss, px, y, pz, 0.054, 0.05, 0.055)
    gem(cocoa, 0, px, y + 0.056, pz, 0.006, 0.021, 0.006, 0.26)
    gem(leaf, cloth, px + 0.014, y + 0.056, pz, 0.029, 0.014, 0.011, 0.6)
    if (!low)
      form(0xffdc90, 0, px - 0.016, y + 0.031, pz + 0.038, 0.006, 0.009, 0.005)
  }
}

export function bram(a, b) {
  badger(a, b)
  waistcoat(a, b)
  sleeves(a, b)
  pannier(a, b)
}
