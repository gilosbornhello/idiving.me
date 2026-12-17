import { createElement, Compass, Earth, BookOpen, VolumeX, Volume2, Maximize, Minimize, MapPin, ChevronLeft, ChevronRight, Heart, WavesArrowDown, Thermometer, Eye, ChartNoAxesColumnIncreasing, Search, ArrowRight, ArrowLeft, Info, X, Pause, Play, LayoutGrid, ArrowUp, ArrowDown, Mouse, Navigation, Minus, Plus, LocateFixed, Clock3, RotateCcw, CircleHelp, Camera, TriangleAlert, Orbit, UserRound, SwitchCamera } from 'lucide'
import type { Site } from './sites'
import {media} from './media'

const glyphs = { Compass, Earth, BookOpen, VolumeX, Volume2, Maximize, Minimize, MapPin, ChevronLeft, ChevronRight, Heart, WavesArrowDown, Thermometer, Eye, ChartNoAxesColumnIncreasing, Search, ArrowRight, ArrowLeft, Info, X, Pause, Play, LayoutGrid, ArrowUp, ArrowDown, Mouse, Navigation, Minus, Plus, LocateFixed, Clock3, RotateCcw, CircleHelp, Camera, TriangleAlert, Orbit, UserRound, SwitchCamera }
export type Glyph = keyof typeof glyphs
const icons=new Map<string,string>()
export function svg(key:Glyph,size=20){
  const id=key+size
  if(!icons.has(id))icons.set(id,createElement(glyphs[key], {width:size, height:size, 'aria-hidden':'true', 'stroke-width':'1.8'}).outerHTML)
  return icons.get(id)!
}
export const iconBtn = (id:string, key:Glyph, label:string, size=20) =>
  `<button class="round" data-act="${id}" aria-label="${label}" title="${label}">${svg(key, size)}</button>`
export const el = <T extends HTMLElement = HTMLElement>(selector:string, root:ParentNode = document) => root.querySelector<T>(selector)!
export function listen(root: HTMLElement, fn: (act:string,button:HTMLButtonElement)=>void) {
  root.onclick = e => {
    const button = (e.target as Element)?.closest<HTMLButtonElement>('button[data-act]')
    if (button) fn(button.dataset.act!, button)
  }
}
let timer = 0
export function notify(text:string) {
  const box = el('#toast')
  box.innerText = text
  box.classList.add('show')
  clearTimeout(timer)
  timer = window.setTimeout(()=>box.classList.remove('show'), 2200)
}
export const pad = (n:number) => String(n).padStart(2,'0')
export const duration = (seconds:number) => pad(Math.floor(seconds/60))+':'+pad(Math.floor(seconds%60))
const artwork: Record<string,string> = {
  'cape-kri':'garden', 'sardine-run':'sardines', 'hin-daeng':'wall',
  'shark-airport':'grey', 'crystal-bay':'mola', 'tiger-reef':'slug',
  'japanese-gardens':'shallow','twin-rocks':'slug','south-point':'grey',
  'roma':'garden','sail-rock':'whale','pelong-rock':'shallow','castle-rock':'grey',
  'hin-muang':'reef','corner-bar':'shallow','cristo-rei-east':'garden',
  'redang-bay':'shallow','moray-beach':'moray','chumphon-pinnacle':'whale',
  'oil-rig-reef':'rig','pulau-hantu':'slug'
}
function theme(site:Site){
  if(artwork[site.id])return artwork[site.id]
  if(site.kind==='shark'&&site.wildlife.includes('鲸鲨'))return 'whale'
  if(site.kind==='shoal'&&site.wildlife.includes('沙丁鱼'))return 'sardines'
  if(site.kind!=='reef')return site.kind
  if(site.wildlife.includes('海蛞蝓'))return 'slug'
  if(site.wildlife.includes('海鳝'))return 'moray'
  if(site.depth<=16)return 'shallow'
  return site.depth<=21?'garden':'reef'
}
export function cover(site:Site, small=false) {
  return media('/images/'+theme(site)+(small?'-sm':'')+'.webp')
}
export const stats = (s:Site) => `<dl class="metrics">
  <div><dt>${svg('WavesArrowDown')}最大深度</dt><dd>${s.depth}<small>m</small></dd></div>
  <div><dt>${svg('Thermometer')}水温</dt><dd>${s.temp}<small>°C</small></dd></div>
  <div><dt>${svg('Eye')}能见度</dt><dd>${s.visibility}<small>m</small></dd></div>
  <div><dt>${svg('ChartNoAxesColumnIncreasing')}难度</dt><dd class="level">${s.level}</dd></div>
</dl>`
export const startBtn = `<button class="primary" data-act="dive">${svg('Play',19)}开始潜水</button>`
export const heartBtn = (saved:boolean) => `<button class="round heart" data-act="save" aria-pressed="${saved}" title="${saved?'取消收藏':'收藏潜点'}" aria-label="${saved?'取消收藏':'收藏潜点'}">${svg('Heart',23)}</button>`
export const siteRow = (s:Site, caption?:string, depth=s.depth) =>
  `<button class="site-row" data-act="select" data-id="${s.id}"><img alt="" loading="lazy" decoding="async" src="${cover(s,true)}"><span><b>${s.name}</b><small>${caption??s.country+' · '+s.region}</small></span><em>${depth} m</em>${svg('ChevronRight',17)}</button>`
export const disclaimer = '场景与仪表数据仅供模拟体验，不能用于实际潜水或导航。'
export const modal = () => el<HTMLDialogElement>('dialog')
export function showModal(html:string, cls:string, action:(act:string,button:HTMLButtonElement)=>void, onClose?:()=>void) {
  const box = modal()
  box.className = cls
  box.innerHTML = html
  listen(box, (act,btn)=>act==='close'?box.close():action(act,btn))
  box.onclose = ()=>{ box.replaceChildren(); onClose?.() }
  box.onpointerdown = e=>{
    if(e.target!==box) return
    const b = box.getBoundingClientRect()
    if(e.clientX<b.left || e.clientX>b.right || e.clientY<b.top || e.clientY>b.bottom) box.close()
  }
  if(!box.open) box.showModal()
}
