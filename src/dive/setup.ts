import {el,iconBtn,showModal,svg} from '../ui'
import {cameras,rigs,type Setup,type CameraMode} from './preferences'
import type { Rig } from '../diver'

const cameraHelp: Record<CameraMode,string>={
  first:'从面镜内看海底，拖动改变游向。',
  follow:'从背后跟随潜水员，拖动改变游向。',
  observer:'拖动环绕潜水员，双指或滚轮缩放。摇杆控制游动，镜头不改变游向。'
}
const gearHelp: Record<Rig,string>={
  single:'单瓶水肺 · 髋部带动双腿交替自由踢，蹼面随水流弯曲。',
  sidemount:'侧挂水肺 · 双瓶分置两侧，屈膝收蹼，蛙踢后滑行。',
  twin:'背飞双瓶水肺 · 背部双瓶配翼型气囊，水平蛙踢。',
  ccr:'闭式循环呼吸器 · 蛙踢推进，常规呼吸时无成串气泡。'
}
const glyphs={first:'Eye',follow:'UserRound',observer:'Orbit'} as const
function rigArt(rig:Rig){
  const tank=(x:number,a=0)=>`<g transform="translate(${x} 17) rotate(${a})">
    <rect x="-4.4" y="-10" width="8.8" height="23" rx="3.5" fill="currentColor" fill-opacity=".24"/>
    <path d="M0-10v-3m-2 0h4M-4-4h8M-4 8h8"/></g>`
  const gas=rig==='single'?tank(25):rig==='sidemount'?tank(10,14)+tank(40,-14):
    rig==='twin'?tank(19)+tank(31)+'<path d="M19 4h12"/>':
    '<rect x="18" y="6" width="14" height="23" rx="4" fill="currentColor" fill-opacity=".24"/><path d="M20 7C7-2 7 22 18 18M30 7C43-2 43 22 32 18M22 13h6m-6 4h6m-6 4h6"/>'
  return `<svg aria-hidden="true" viewBox="0 0 50 34" width="45" height="32" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linejoin="round" stroke-linecap="round"><path opacity=".6" d="M18 6C6 7 12 18 13 23l1 4h22l1-4c1-5 7-16-5-17M22 3h6"/>${gas}</svg>`
}
export function setupMenu(current:Setup,finish:(settings:Setup)=>void){
  const pending={...current}
  const cams=(Object.keys(cameras) as CameraMode[]).map(k=>
    `<button data-act="camera" data-value="${k}">${svg(glyphs[k],23)}${cameras[k]}<small>${k==='observer'?'Observer':k==='follow'?'Follow':'POV'}</small></button>`).join('')
  const kit=(Object.keys(rigs) as Rig[]).map(k=>
    `<button data-act="rig" data-value="${k}">${rigArt(k)}${rigs[k]}</button>`).join('')
  let applied=false
  function refresh(){
    for(const b of document.querySelectorAll<HTMLButtonElement>('.setup-grid button')){
      b.setAttribute('aria-pressed',String(b.dataset.value===pending[b.dataset.act as keyof Setup]))
    }
    el('#view-hint').textContent=cameraHelp[pending.camera]
    el('#gear-hint').textContent=gearHelp[pending.rig]
  }
  showModal(`<div class="setup-content">
    <div class="panel-title"><h2 id="dialog-title">视角与装备</h2>${iconBtn('close','X','取消')}</div>
    <div class="setup-grid" role="group" aria-label="视角">${cams}</div>
    <p id="view-hint" aria-live="polite"></p>
    <h3>水肺装备</h3>
    <div class="setup-grid" role="group" aria-label="水肺装备">${kit}</div>
    <p id="gear-hint" aria-live="polite"></p>
    <button class="primary" data-act="apply">${svg('Play',17)}继续潜水</button>
  </div>`,'setup-dialog',(action,b)=>{
    if(action==='apply'){
      applied=true
      b.closest('dialog')!.close()
      return
    }
    if(action==='camera')pending.camera=b.dataset.value as CameraMode
    if(action==='rig')pending.rig=b.dataset.value as Rig
    refresh()
  },()=>finish(applied?pending:current))
  refresh()
}
export function showSetup(root:HTMLElement,{camera,rig}:Setup){
  const quick=el('[data-act=switch]',root)
  const label='切换视角，当前为'+cameras[camera]+'（V）'
  quick.setAttribute('aria-label',label)
  quick.title=label
  const btn=el('[data-act=setup]',root)
  btn.innerHTML=svg(glyphs[camera],18)+`<span>视角与装备<small>${cameras[camera]} · ${rigs[rig]}</small></span>`
  el('.gas-label',root).textContent=rig==='ccr'?'循环余量':'气瓶压力'
  el('.gas-unit',root).textContent=rig==='ccr'?'%':'bar'
  el('[data-act=center]',root).hidden=camera!=='observer'
  root.dataset.camera=camera
  root.dataset.rig=rig
}
