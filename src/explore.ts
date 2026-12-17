import { sites, type Site } from './sites'
import { cover, el, heartBtn, iconBtn, pad, startBtn, stats, svg } from './ui'

const motion = matchMedia('(prefers-reduced-motion: reduce)')
export function explore(main:HTMLElement, index:number, saved:boolean) {
  main.className = 'explore'
  main.innerHTML = `
    <div class="seascape"><img alt="" fetchpriority="high" src="${cover(sites[index])}"></div>
    <section class="hero" aria-live="polite"></section>
    <section class="shelf" aria-label="东南亚精选">
      <div class="shelf-heading">
        <h2>东南亚精选</h2>
        <div class="count"><strong>${pad(index+1)}</strong><span>/</span>${sites.length}</div>
        <div class="shelf-tools">
          <button data-act="all">${svg('LayoutGrid',17)}全部潜点</button>
          ${iconBtn('prev','ChevronLeft','上一个潜点',19)}
          ${iconBtn('next','ChevronRight','下一个潜点',19)}
        </div>
      </div>
      <div class="scroller">${sites.map((s,i)=>`
        <button data-act="select" data-id="${s.id}" class="tile" aria-pressed="${i===index}">
          <img src="${cover(s,true)}" alt="" loading="${i<6?'eager':'lazy'}">
          <span class="tile-title">${s.name}</span>
          <span class="country">${s.country}</span>
        </button>`).join('')}</div>
    </section>`
  updateHero(sites[index],saved,true)
}

export function revealSelection(immediate:boolean) {
  const strip=el('.scroller')
  const tile=el('.tile[aria-pressed=true]',strip)
  const left=tile.offsetLeft-strip.scrollLeft
  if(left>=0 && left+tile.offsetWidth<=strip.clientWidth)return
  const gap=parseFloat(getComputedStyle(strip).columnGap)
  const step=tile.offsetWidth+gap
  const before=Math.max(0,Math.floor((strip.clientWidth+gap)/step)-1)
  strip.scrollTo({
    left:tile.offsetLeft-(left<0?before*step:0)-6,
    behavior:immediate||motion.matches?'instant':'smooth'
  })
}
export function updateHero(s:Site,saved:boolean,initial=false) {
  const bg=el('.seascape')
  if(!initial){
    const previous = bg.querySelector('img:last-child')!
    const image=new Image()
    image.alt=''
    image.src=cover(s)
    image.onload=()=>{
      if(image!==bg.lastChild)return
      if(!motion.matches) image.animate([{opacity:0},{opacity:1}],{duration:420}).finished.then(()=>previous.remove())
      else previous.remove()
    }
    bg.replaceChildren(previous,image)
  }
  const hero=el('.hero')
  hero.innerHTML=`
    <div class="place">${svg('MapPin',18)}${s.country}<i></i>${s.region}</div>
    <h1 class="${s.name.length>6?'long':''}">${s.name}</h1>
    <div class="english" lang="en">${s.en}</div>
    ${stats(s)}
    <div class="buttons">${startBtn}${heartBtn(saved)}${iconBtn('details','Info','潜点详情',23)}</div>`
  if(!initial&&!motion.matches) hero.animate([{opacity:.45,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:300})
  const id=sites.indexOf(s)
  el('.count strong').textContent=pad(id+1)
  const strip=el('.scroller')
  const tile=strip.children[id] as HTMLElement
  el('.tile[aria-pressed=true]').setAttribute('aria-pressed','false')
  tile.setAttribute('aria-pressed','true')
  revealSelection(initial)
}
