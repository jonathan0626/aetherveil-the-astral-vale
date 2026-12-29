import { eclipse } from './sky-eclipse.js'
import { sculpt } from './beast-sculpt.js'
import { manta } from './sky-manta.js'
import { drake } from './sky-drake.js'
import { stag, wolf } from './sky-spirits.js'
import { raptor } from './sky-raptor.js'
import { gale } from './sky-gale.js'

const forms = {
  mirror: manta,
  briar: stag,
  ember: drake,
  frost: wolf,
  storm: raptor,
  crown: eclipse,
  gale,
}

export function beast(species, boss, low) {
  const a = sculpt(low)
  forms[species](a, boss)
  return a.geometry(boss ? species : null)
}
