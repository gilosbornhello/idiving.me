import type { Rig } from '../diver'

export const cameras = {
  first: '第一人称',
  follow: '跟随',
  observer: '观察者',
} as const
export type CameraMode = keyof typeof cameras
export const rigs: Record<Rig,string> = {
  single:'单瓶', sidemount:'侧挂', twin:'背飞双瓶', ccr:'CCR'
}
export type Setup = {camera:CameraMode;rig:Rig}
const key='idiving.me/setup-v1'

function options(){
  return new URLSearchParams(location.protocol==='file:'?location.hash.slice(1):location.search)
}
export function getSetup(): Setup {
  const params=options()
  let stored=new URLSearchParams()
  try{stored=new URLSearchParams(localStorage.getItem(key)??'')}catch{/* Private browsing. */}
  const camera=params.get('camera')??stored.get('camera')
  const rig=params.get('rig')??stored.get('rig')
  return {
    camera:camera && Object.hasOwn(cameras,camera)?camera as CameraMode:'follow',
    rig:rig && Object.hasOwn(rigs,rig)?rig as Rig:'single',
  }
}
export function saveSetup({camera,rig}:Setup) {
  try{localStorage.setItem(key,new URLSearchParams({camera,rig}).toString())}catch{/* URL still works. */}
  const params=options()
  params.set('camera',camera)
  params.set('rig',rig)
  const url=new URL(location.href)
  if(location.protocol==='file:')url.hash=params.toString()
  else url.search=params.toString()
  try{history.replaceState(null,'',url)}catch{/* Rapid switches can hit the browser history rate limit. */}
}
