import './style.css'
import './panels.css'
import { sites } from './sites'
import { el, iconBtn, heartBtn, listen, modal, notify, svg } from './ui'
import { readJournal, writeJournal, type LogEntry } from './storage'
import { soundOn, toggleSound } from './audio'
import { explore, updateHero, revealSelection } from './explore'
import { allSites, details, journal } from './panels'

type View='home'|'map'|'log'|'dive'
const app=el('div#app')
const data=readJournal()
let view: View = 'home'
let index=0
let dispose:(()=>void)|undefined
let generation=0
const found = (id?:string|null) => Math.max(0,sites.findIndex(s=>s.id===id))
const saved = ()=> data.favorites.includes(sites[index].id)
const audioBtn = ()=>soundOn()?iconBtn('sound','Volume2','关闭环境音'):iconBtn('sound','VolumeX','开启环境音')
const fullscreenBtn = ()=>document.fullscreenEnabled?(document.fullscreenElement?iconBtn('full','Minimize','退出全屏'):iconBtn('full','Maximize','全屏')):''
function header() {
  return `<header>
    <button class="brand" aria-label="idiving.me 首页" data-act="home"><img src="/mask.svg" alt=""><span>idiving<span>.me</span></span></button>
    <nav aria-label="主导航">
      <button data-act="home">${svg('Compass')}探索潜点</button>
      <button data-act="map">${svg('Earth')}全球地图</button>
      <button data-act="log">${svg('BookOpen')}潜水日志</button>
    </nav>
    <div class="tools">${audioBtn()}${fullscreenBtn()}</div>
  </header>`
}
function address(next:View, replace=false) {
  const url=new URL(location.href)
  const local=location.protocol==='file:'
  const params=local?new URLSearchParams():url.searchParams
  if(next==='home') params.delete('view')
  else params.set('view',next)
  params.set('site',sites[index].id)
  if(local)url.hash=params.toString()
  history[replace?'replaceState':'pushState'](null,'',url)
}
function navigate(next:View) {
  if(view!==next) {
    address(next)
    void render(next)
  }
}
function select(i:number) {
  index=(i+sites.length)%sites.length
  if(view==='home') {
    address('home',true)
    updateHero(sites[index],saved())
    title()
  } else navigate('home')
}
function title(){
  document.title= (view==='map'?'全球地图':view==='log'?'潜水日志':sites[index].name+' · '+sites[index].en)+' | idiving.me'
}
function saveJournal(){
  const written=writeJournal(data)
  if(!written)notify('浏览器未允许保存，记录仅在本次访问中可用')
  return written
}
let savedDive=false
function log(entry:LogEntry){
  data.logs.unshift(entry)
  savedDive=saveJournal()
}
function action(act:string,btn:HTMLButtonElement) {
  if(act==='save'){
    const id=sites[index].id
    data.favorites=saved()?data.favorites.filter(k=>k!==id):[id,...data.favorites]
    document.querySelectorAll('.heart').forEach(b=>b.outerHTML=heartBtn(saved()))
    const parent=modal().open?modal():document
    el('.heart',parent).focus({preventScroll:true})
    if(!modal().open)notify(saved()?'已加入潜水日志的收藏':'已取消收藏')
    saveJournal()
    return
  }
  if(modal().open && modal().contains(btn))modal().close()
  switch(act) {
    case 'home':case 'map':case 'log':case 'dive': navigate(act);break
    case 'prev':select(index-1);break
    case 'next':select(index+1);break
    case 'details':details(sites[index],saved(),action);break
    case 'all':allSites(action);break
    case 'select':select(found(btn.dataset.id));break
    case 'sound':
      try{toggleSound();btn.outerHTML=audioBtn()}catch{notify('当前浏览器无法播放环境音')}
      break
    case 'full':
      void (document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>notify('当前浏览器不支持全屏'))
      break
  }
}
function backFromDive(){
  address('home',true)
  void render('home')
  if(savedDive)notify('本次潜水已保存至潜水日志')
}
async function render(next:View) {
  const serial=++generation
  dispose?.()
  dispose=undefined
  if(modal().open)modal().close()
  view=next
  title()
  app.innerHTML=(view==='dive'?'':header())+'<main></main>'
  const main=el('main')
  app.querySelector(`nav [data-act="${next}"]`)?.setAttribute('aria-current','page')
  if(view==='home')explore(main,index,saved())
  else if(view==='log')journal(main,data)
  else {
    main.innerHTML=`<div class="loading" role="status"><img width="55" src="/mask.svg" alt="">${view==='map'?'正在展开地球':'正在准备水下世界'}…</div>`
    try{
      if(view==='map'){
        const {mountMap}=await import('./map')
        if(serial===generation) dispose=mountMap(main,sites[index])
      }else {
        const {mountDive}=await import('./dive')
        if(serial===generation) dispose=mountDive(main,sites[index], {log, finish:backFromDive, audioBtn, fullscreenBtn})
      }
    }catch(e){
      console.error(e)
      if(serial===generation)main.innerHTML=`<div class="loading">${svg('TriangleAlert',32)}<h1>无法载入 3D 场景</h1><p>请启用 WebGL 2 和浏览器图形加速，再重新进入。</p><button class="secondary" data-act="home">返回探索</button></div>`
    }
  }
}
function route(){
  const p=new URLSearchParams(location.protocol==='file:'?location.hash.slice(1):location.search)
  index=found(p.get('site'))
  const v=p.get('view')
  void render(v==='dive'||v==='map'||v==='log'?v:'home')
}
document.addEventListener('keydown',e=>{
  if(view!=='home'||modal().open||e.metaKey||e.altKey||e.ctrlKey)return
  if(['ArrowLeft','ArrowRight'].includes(e.key)){
    e.preventDefault()
    select(index+(e.key==='ArrowLeft'?-1:1))
  }
  if(e.key==='/'){e.preventDefault();allSites(action)}
})
document.addEventListener('fullscreenchange',()=>{
  const button=app.querySelector('[data-act=full]')
  if(button)button.outerHTML=fullscreenBtn()
})
window.addEventListener('popstate',route)
window.addEventListener('resize',()=>{if(view==='home')revealSelection(true)})
listen(app,action)
route()
