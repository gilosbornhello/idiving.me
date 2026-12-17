import { Color } from 'three'
import type { Site } from '../sites'
import { seedFrom } from './geometry'

// Site-specific forms and colors are art direction for the simulation. The
// stable per-site seed keeps the same geography on desktop and mobile.
const accents:Record<string,number> = {
  'richelieu-rock':0xc98efa, 'hin-muang':0xb377ff, 'hin-daeng':0xf34729,
  'black-forest':0x312f3c, 'chumphon-pinnacle':0xee8b97,
}
const colonies:Record<string,number> = {
  'japanese-gardens':.3, 'turtle-patch':.83, 'roma':.82, 'tiger-reef':.58,
  'black-forest':.1, 'hin-muang':.1, 'hin-daeng':.13,
  'richelieu-rock':.22, 'pulau-hantu':.84, 'redang-bay':.97, 'lekuan':.75,
  'toyapakeh':.16, 'hanging-gardens':.11, 'oil-rig-reef':.16, 'corner-bar':.26
}
export function habitat(site:Site) {
  const {id} = site
  const r=seedFrom('light-'+id)
  const flats=['manta-sandy','karang-makassar','shark-airport','redang-bay'].includes(id)
    || (site.kind==='reef' && /sandbar|lagoon|seagrass/i.test(site.en))
  const wall=['lekuan','koh-bon-west-ridge','south-point','sardine-run'].includes(id)||site.kind==='wall'
  const arch=site.kind==='cave'
  const spires=['richelieu-rock','twin-rocks','batu-bolong','sail-rock','castle-rock','black-rock-mergui','crystal-bay'].includes(id)
    || /pinnacle|spire|tower/i.test(site.en)
  const green=id==='pulau-hantu'||site.temp<20
  const canyon=arch && (id==='western-rocky' || /tunnel/i.test(site.en))
  const sunset=['monad-shoal','kimud-shoal','black-forest'].includes(id)
  const water = green ? 0x096b56 : sunset ? 0x18346b
    : id==='manta-point' ? 0x004481 : site.kind==='wreck' ? 0x065976
    : flats || site.depth<=18 ? 0x007384 : site.visibility<20 ? 0x04637f : 0x004085
  const sand = id==='usat-liberty' ? 0x474855 : flats ? 0xebe0b8 : 0xbbbeaf
  const sky = id==='manta-point' ? [.2,.49] : [(r()-.5)*.88,sunset?.34: .38+.32*r()]
  const accent = accents[id] ? new Color(accents[id]) : null
  return {
    water,sand,sky,accent,flats,wall,spires,arch,canyon,
    growth:colonies[id],
    span:flats?2.75:spires?.85:.0,
    double:id==='boo-windows',
    rig:id==='oil-rig-reef',
  }
}

export type Habitat=ReturnType<typeof habitat>
