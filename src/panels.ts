import {rigs} from './dive/preferences'
import type { Journal } from './storage'
import { sites, type Site } from './sites'
import { cover, disclaimer, duration, el, heartBtn, iconBtn, modal, showModal, siteRow, startBtn, stats, svg } from './ui'
export type Action = (act:string,btn:HTMLButtonElement)=>void
export function details(s:Site, saved:boolean, action:Action) {
  showModal(`
    <div class="detail-cover">
      <img src="${cover(s)}" alt="">
      ${iconBtn('close','X','关闭')}
      <h2 id="dialog-title">${s.name}<small>${s.en}</small></h2>
    </div>
    <div class="detail-copy">
      <button data-act="map" class="place">${svg('MapPin',17)}${s.country} · ${s.region} ${svg('ChevronRight',16)}</button>
      <p>${s.description}</p>
      <div class="tags">${s.wildlife.map(w=>`<span>${w}</span>`).join('')}</div>
      ${stats(s)}
      <div class="buttons">${startBtn}${heartBtn(saved)}</div>
      <small class="footnote">${disclaimer}</small>
    </div>`,'details',action)
}

const normalize=(text:string)=>text.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[\s’'·–-]+/g,'')
const searchIndex=sites.map(s=>normalize([s.en,s.region,s.name,s.country,...s.wildlife].join(' ')))
export function directory(root:HTMLElement, compact=false) {
  const countries=[...new Set(sites.map(s=>s.country))]
  root.innerHTML = `
    <div class="filter-area">
      <label>${svg('Search',19)}<input type="search" aria-label="搜索潜点" placeholder="搜索潜点、海域或海洋生物"></label>
      <div class="filters">
        <select aria-label="国家"><option value="">全部国家</option>${countries.map(c=>`<option>${c}</option>`).join('')}</select>
        <select aria-label="难度"><option value="">全部难度</option><option>初级</option><option>进阶</option><option>高级</option></select>
        <span role="status"></span>
      </div>
    </div><div class="rows"></div>`
  const input=el<HTMLInputElement>('input',root)
  const [country,level]=root.querySelectorAll('select')
  const rows=el('.rows',root)
  const filter=()=>{
    const text=normalize(input.value.trim())
    const found=sites.filter((s,i)=>
      (!country.value||s.country===country.value)&&(!level.value||s.level===level.value)&&
      searchIndex[i].includes(text))
    el('.filters span',root).textContent=found.length+' 个潜点'
    rows.innerHTML = found.map(s=>siteRow(s,compact?s.country+' · '+s.level:undefined)).join('') || '<p class="empty">没有匹配的潜点，请试试其他关键词或筛选条件。</p>'
    rows.scrollTop=0
  }
  input.oninput=country.onchange=level.onchange=filter
  filter()
}

export function allSites(action:Action) {
  showModal(`<div class="panel-title"><h2 id="dialog-title">全部潜点</h2>${iconBtn('close','X','关闭')}</div>
    <div class="directory"></div>`,'library',action)
  directory(el('.directory',modal()))
  if(!matchMedia('(pointer:coarse)').matches) el('input',modal()).focus()
}

export function journal(main:HTMLElement, data:Journal) {
  main.className='journal'
  const {logs,favorites}=data
  const total=logs.reduce((v,s)=>v+s.seconds,0)
  main.innerHTML=`<section class="log-panel">
    <h1>潜水日志</h1>
    <div class="summary">
      <div>潜水次数<b>${logs.length}<small> 次</small></b></div>
      <div>探索潜点<b>${new Set(logs.map(l=>l.id)).size}<small> / ${sites.length}</small></b></div>
      <div>累计时间<b>${Math.floor(total/60)}<small> 分 ${Math.floor(total%60)} 秒</small></b></div>
      <div>最大深度<b>${Math.max(0,...logs.map(l=>l.depth)).toFixed(1)}<small> m</small></b></div>
    </div>
    <div class="log-tabs"><button aria-pressed="true">历史记录</button><button aria-pressed="false">我的收藏 (${favorites.length})</button></div>
    <div class="entries"></div>
    <small class="footnote">日志与收藏保存在此浏览器。 ${disclaimer}</small>
  </section>`
  const tabs=main.querySelectorAll<HTMLButtonElement>('.log-tabs button')
  function list(i:number) {
    tabs.forEach((btn,j)=>btn.setAttribute('aria-pressed',String(i===j)))
    const content = i?
      sites.filter(s=>favorites.includes(s.id)).map(s=>siteRow(s)).join(''):
      logs.map(l=>{
        const s=sites.find(s=>s.id===l.id)
        if(!s)return ''
        const date=new Date(l.date).toLocaleString('zh-CN',{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'})
        return siteRow(s,`${l.rig&&Object.hasOwn(rigs,l.rig)?rigs[l.rig]+" · ":""}${duration(l.seconds)} · ${date}`,l.depth)
      }).join('')
    el('.entries').innerHTML=content||`<div class="empty">${svg(i?'Heart':'BookOpen',36)}
      <p>${i?'点击潜点旁的爱心，将它加入收藏。':'完成第一次潜水后，在这里回顾水下旅程。'}</p>
      <button data-act="home" class="secondary">探索潜点 ${svg('ArrowRight',17)}</button></div>`
  }
  tabs.forEach((btn,i)=>btn.onclick=()=>list(i))
  list(0)
}
