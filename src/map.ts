import './map.css'
import {media as imageUrl} from './media'
import { directory } from './panels'
import { sites, type Site } from './sites'
import { el, iconBtn, siteRow, svg } from './ui'

const radians = Math.PI / 180
const distance = 1.72 // Camera distance in Earth radii
const focal = Math.sqrt(distance * distance - 1)
const clamp = (n:number,min:number,max:number) => Math.max(min, Math.min(max,n))
const overview = {lat: 1, lon: 114, zoom: 1}
const minZoom=.65, maxZoom=12
type Camera = typeof overview
type Frame = Camera & {w:number; h:number; radius:number}
type Pin = {x:number; y:number; members: Site[]}

// Intersect the camera ray with a unit sphere. project() uses the matching
// perspective projection so the buttons stay anchored even at the limb.
const fragment = `#version 300 es
precision highp float;
uniform vec2 size, center;
uniform float radius, distanceToEarth;
uniform sampler2D surface, clouds;
out vec4 result;
const float pi = 3.14159265;
void main(){
  vec2 p = (gl_FragCoord.xy - size*.5) / radius;
  float r = length(p);
  vec3 light = normalize(vec3(-.78, .68, .76));
  float sun = max(0.,dot(light.xy,p));
  float halo = max(0.,r-1.);
  vec3 sky = vec3(.013,.067,.124);
  sky += (.45+sun)*(
     vec3(.012,.085,.18)*exp(-3.3*halo)
    +vec3(.02,.32,.65)*exp(-22.*halo)
    +vec3(.29,.75,.96)*exp(-130.*halo));
  if(r>=1.){
    vec2 cell=floor(gl_FragCoord.xy/15.);
    vec3 h=fract(cell.xyx * vec3(.1031,.103,.0973));
    h+=dot(h,h.yzx+33.33);
    vec3 star=fract((h.xxy+h.yzz)*h.zyx);
    float delta=length(mod(gl_FragCoord.xy,15.)-star.xy*15.);
    sky+=vec3(.7,.9,1.)*pow(star.z,12.)*exp(-delta*delta*.75)*.52;
    float border=min(gl_FragCoord.x,size.y-gl_FragCoord.y);
    float fade=smoothstep(0.,min(size.x,size.y)*.058,border);
    result=vec4(mix(vec3(.012,.067,.125),sky,fade),1.);
    return;
  }
  float d=distanceToEarth, k=d*d-1., edge=sqrt(1.-r*r);
  float z=(d*r*r+k*edge)/(r*r+k);
  vec3 pt=vec3(p*(d-z)/sqrt(k),z);
  float s=sin(center.y), c=cos(center.y);
  vec2 uv=vec2(.5+(center.x+atan(pt.x,pt.z*c-pt.y*s))/(2.*pi),
               .5-asin(clamp(pt.y*c+pt.z*s,-1.,1.))/pi);
  vec3 tex=texture(surface,uv).rgb;
  float mist=texture(clouds,uv).r, shadow=texture(clouds,uv+vec2(-.0014,-.001)).r;
  float sea=smoothstep(.03,.14,tex.b-tex.r)*(1.-smoothstep(.3,.55,tex.g));
  vec3 ocean=vec3(.01,.145,.27)+tex*vec3(.5,.84,1.05);
  vec3 land=vec3(.04,.085,.087)+tex*vec3(1.19,1.13,1.);
  vec3 ground=mix(land,ocean,sea)*(1.-shadow*.24);
  ground=mix(ground,vec3(.87,.96,1.),pow(mist,1.25)*.76);
  vec3 n=vec3(p,edge);
  float diffuse=dot(n,light);
  vec3 planet=ground*(.3+.81*smoothstep(-.44,.91,diffuse));
  float specular=pow(max(0.,reflect(-light,n).z),22.);
  planet+=vec3(.24,.52,.67)*sea*specular*(1.-mist);
  float rim=1.-edge;
  planet+=(.64+sun)*(
    vec3(.033,.255,.62)*pow(rim,1.7)
    +vec3(.065,.485,.73)*pow(rim,4.)
    +vec3(.56,.81,1.)*pow(rim,17.));
  result=vec4(mix(planet,sky,smoothstep(1.-1.4/radius,1.,r)),1.);
}`

function globe(canvas: HTMLCanvasElement, refresh:()=>void, fallback:()=>void) {
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false})
  if(!gl)return
  const program=gl.createProgram()!
  const shader=(type:number, code:string)=>{
    const s=gl.createShader(type)!
    gl.shaderSource(s,code)
    gl.compileShader(s)
    gl.attachShader(program,s)
    gl.deleteShader(s)
  }
  shader(gl.VERTEX_SHADER,`#version 300 es
    void main(){
      vec2 p=vec2(gl_VertexID==1?3.:-1., gl_VertexID==2?3.:-1.);
      gl_Position=vec4(p,0.,1.);
    }`)
  shader(gl.FRAGMENT_SHADER,fragment)
  gl.linkProgram(program)
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)){
    gl.deleteProgram(program)
    return
  }
  gl.useProgram(program)
  const uniform=(name:string)=>gl.getUniformLocation(program,name)
  const size=uniform('size'), center=uniform('center'), radius=uniform('radius')
  gl.uniform1f(uniform('distanceToEarth'),distance)
  const media=['day','cloud'].map((name,i)=>{
    const texture=gl.createTexture()
    const bind=()=>{
      gl.activeTexture(gl.TEXTURE0+i)
      gl.bindTexture(gl.TEXTURE_2D,texture)
    }
    bind()
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
    gl.uniform1i(uniform(i?'clouds':'surface'),i)
    const image=new Image()
    image.onload=()=>{
      bind()
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image)
      gl.generateMipmap(gl.TEXTURE_2D)
      refresh()
    }
    image.onerror=fallback
    image.src=imageUrl('/images/'+name+'-hd.webp')
    return {image,texture}
  })
  canvas.addEventListener('webglcontextlost',fallback)
  return {
    draw(f:Frame){
      const ratio=Math.min(2, devicePixelRatio)
      const width=Math.round(ratio*f.w),height=Math.round(ratio*f.h)
      if(canvas.width!==width || canvas.height!==height){
        canvas.width=width
        canvas.height=height
        gl.viewport(0,0,width,height)
      }
      gl.uniform2f(size,width,height)
      gl.uniform2f(center,f.lon*radians,f.lat*radians)
      gl.uniform1f(radius,f.radius*ratio)
      gl.drawArrays(gl.TRIANGLES,0,3)
    },
    dispose(){
      canvas.removeEventListener('webglcontextlost',fallback)
      for(const {image,texture} of media){
        image.onload=image.onerror=null
        gl.deleteTexture(texture)
      }
      gl.deleteProgram(program)
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    }
  }
}

function project(site:Site,f:Frame,flat:boolean): Pin|undefined {
  const {w,h}=f
  if(flat){
    const unit=Math.min(w/360,h/180)
    return {x:w/2+site.lon*unit,y:h/2-site.lat*unit,members:[site]}
  }
  const lon=(site.lon-f.lon)*radians,lat=site.lat*radians,tilt=f.lat*radians
  const depth=Math.cos(lat)*Math.cos(lon)
  const z=Math.cos(tilt)*depth+Math.sin(tilt)*Math.sin(lat)
  if(z<=1/distance)return
  const scale=f.radius*focal/(distance-z)
  const x=w/2+scale*Math.cos(lat)*Math.sin(lon)
  const y=h/2-scale*(Math.cos(tilt)*Math.sin(lat)-Math.sin(tilt)*depth)
  if(x>12 && y>12 && x<w-12 && y<h-12)return {x,y,members:[site]}
}

const order=new Map(sites.map((s,i)=>[s,i]))
function clusters(list: Site[], f:Frame, flat:boolean) {
  const pins: Pin[]=[]
  for(const s of list){
    const p=project(s,f,flat)
    if(!p)continue
    // Merge until the new centroid is clear of all earlier markers.
    for(let i=0;i<pins.length;){
      const q=pins[i]
      if((q.x-p.x)**2+(q.y-p.y)**2>35**2){i++;continue}
      const a=q.members.length/(q.members.length+p.members.length)
      p.x+=(q.x-p.x)*a
      p.y+=(q.y-p.y)*a
      p.members.push(...q.members)
      pins.splice(i,1)
      i=0
    }
    pins.push(p)
  }
  for(const pin of pins)pin.members.sort((a,b)=>order.get(a)!-order.get(b)!)
  return pins
}

export function mountMap(main:HTMLElement, selected:Site) {
  main.className='map'
  main.innerHTML=`
    <section class="atlas" aria-label="全球地图">
      <canvas tabindex="0" aria-label="三维地球。方向键旋转，加减号缩放，Home 键还原"></canvas>
      <div class="pins"></div>
      <div class="map-tools">
        ${iconBtn('zoom-in','Plus','放大地图')}
        ${iconBtn('zoom-out','Minus','缩小地图')}
        ${iconBtn('recenter','LocateFixed','回到东南亚')}
      </div>
      <p class="map-tip">${svg('Mouse',16)}拖动旋转 · 滚轮缩放</p>
      <div class="map-popup" hidden></div>
    </section>
    <section class="map-list">
      <h1>东南亚精选<small>${new Set(sites.map(s=>s.country)).size} 个国家</small></h1>
      <div class="directory"></div>
    </section>`
  const atlas=el('.atlas',main), pins=el('.pins',main), popup=el('.map-popup',main)
  const canvas=el<HTMLCanvasElement>('canvas',atlas)
  const tip=el('.map-tip',atlas), dir=el('.directory',main)
  directory(dir,true)
  if(matchMedia('(pointer:coarse)').matches)tip.innerText='拖动旋转 · 双指缩放'
  let camera={...overview}, radius=1, frame=0, active=sites, flat=false
  const zoomIn=el<HTMLButtonElement>('[data-act=zoom-in]',atlas)
  const zoomOut=el<HTMLButtonElement>('[data-act=zoom-out]',atlas)
  const reset=el<HTMLButtonElement>('[data-act=recenter]',atlas)
  const refresh=()=>{if(!frame)frame=requestAnimationFrame(render)}
  function fallback(){
    flat=true
    canvas.tabIndex=-1
    atlas.classList.add('flat')
    tip.innerText='当前设备使用平面地图'
    refresh()
  }
  const renderer=globe(canvas,refresh,fallback)
  if(!renderer)fallback()

  function closePopup(){
    popup.hidden=true
    popup.replaceChildren()
  }
  function openPopup(pin:Pin,button:HTMLButtonElement){
    const focusBack=()=>{
      closePopup()
      button.focus({preventScroll:true})
    }
    const group=pin.members.filter(s=>s!==selected)
    if(group.length!==pin.members.length)group.unshift(selected)
    const sameCountry=group.every(s=>s.code===group[0].code)
    popup.innerHTML=`<div><b>附近的 ${group.length} 个潜点</b>${iconBtn('close','X','关闭附近潜点',16)}</div>
      <div class="rows">${group.map(s=>siteRow(s,sameCountry?s.region:s.country+' · '+s.level)).join('')}</div>`
    popup.hidden=false
    popup.style.left=clamp(pin.x+24,8,atlas.clientWidth-popup.offsetWidth-8)+'px'
    popup.style.top=clamp(pin.y-popup.offsetHeight/2,8,atlas.clientHeight-popup.offsetHeight-8)+'px'
    const close=el('button',popup)
    close.onclick=focusBack
    popup.onkeydown=e=>{if(e.key==='Escape')focusBack()}
    close.focus({preventScroll:true})
  }

  function render(){
    frame=0
    const w=atlas.clientWidth,h=atlas.clientHeight
    radius=Math.min(w,h)*.44*camera.zoom
    const f={...camera,w,h,radius}
    if(!flat)renderer?.draw(f)
    zoomIn.disabled=camera.zoom>=maxZoom
    zoomOut.disabled=camera.zoom<=minZoom
    const visible=clusters(active,f,flat)
    pins.replaceChildren(...visible.map(pin=>{
      const button=document.createElement('button')
      const group=pin.members
      const count=group.length
      const site=group.includes(selected)?selected:group[0]
      button.className='pin'
      button.style.left=pin.x+'px'
      button.style.top=pin.y+'px'
      const label=count===1?site.name:count+' 个潜点'
      button.setAttribute('aria-label',label+'，'+site.country+' · '+site.region+(count>1?'附近':''))
      button.innerHTML=`<b>${count>1?count:''}</b><span>${label}</span>`
      if(site===selected||active.length===1)button.classList.add('active')
      if(count===1){
        button.dataset.act='select'
        button.dataset.id=site.id
      }else {
        button.classList.add('cluster')
        button.onclick=()=>openPopup(pin,button)
      }
      return button
    }))
    const current=active.length===1?active[0]:selected
    const pin=visible.find(p=>p.members.includes(current))
    if(!pin)return
    const width=24+current.name.length*13
    const x=clamp(pin.x,width/2+4,w-width/2-4)
    // Keep the current location clickable without covering another marker.
    const y=[pin.y+42,pin.y-42].find(cy=>cy>16&&cy<h-16&&
      visible.every(other=>Math.abs(other.x-x)>width/2+17||Math.abs(other.y-cy)>34))
    if(y===undefined)return
    const label=document.createElement('button')
    label.className='pin-label'
    label.dataset.act='select'
    label.dataset.id=current.id
    label.textContent=current.name
    label.style.left=x+'px'
    label.style.top=y+'px'
    pins.append(label)
  }

  function apply(lon:number,lat:number,zoom:number){
    if(flat)return
    camera={lon:(lon+540)%360-180,lat:clamp(lat,-89,89),zoom:clamp(zoom,minZoom,maxZoom)}
    closePopup()
    refresh()
  }
  function zoom(factor:number){apply(camera.lon,camera.lat,camera.zoom*factor)}
  function move(x:number, y:number, factor=1){
    const step=(distance-1)/(focal*radius*radians)
    apply(camera.lon-x*step/Math.max(.25,Math.cos(camera.lat*radians)),camera.lat+y*step,camera.zoom*factor)
  }
  zoomIn.onclick=()=>zoom(1.4)
  zoomOut.onclick=()=>zoom(1/1.4)
  reset.onclick=()=>apply(overview.lon,overview.lat,overview.zoom)
  canvas.onkeydown=e=>{
    const delta=radius*.15
    switch(e.key){
      case 'ArrowLeft': move(delta,0); break
      case 'ArrowRight': move(-delta,0); break
      case 'ArrowUp': move(0,delta); break
      case 'ArrowDown': move(0,-delta); break
      case '=': case '+': zoom(1.4); break
      case '-': zoom(1/1.4); break
      case 'Home': reset.click(); break
      default:return
    }
    e.preventDefault()
  }
  atlas.onwheel=e=>{
    if(flat||popup.contains(e.target as Node))return
    e.preventDefault()
    zoom(Math.exp(-clamp(e.deltaY,-200,200)*.0018))
  }
  const contacts=new Map<number,PointerEvent>()
  canvas.onpointerdown=e=>{
    closePopup()
    if(flat)return
    canvas.setPointerCapture(e.pointerId)
    contacts.set(e.pointerId,e)
  }
  canvas.onpointermove=e=>{
    const prev=contacts.get(e.pointerId)
    if(!prev)return
    const other=[...contacts.values()].find(v=>v!==prev)
    contacts.set(e.pointerId,e)
    const span=(v:PointerEvent)=>other?Math.max(1,Math.hypot(other.clientX-v.clientX,other.clientY-v.clientY)):1
    move((e.clientX-prev.clientX)/contacts.size,(e.clientY-prev.clientY)/contacts.size,span(e)/span(prev))
  }
  canvas.onlostpointercapture=e=>{contacts.delete(e.pointerId)}

  const rows=el('.rows',dir)
  function filter(){
    const visible=new Set([...dir.querySelectorAll<HTMLElement>('.site-row')].map(b=>b.dataset.id))
    active=sites.filter(s=>visible.has(s.id))
    const row=dir.querySelector<HTMLElement>(`[data-id="${selected.id}"]`)
    row?.setAttribute('aria-current','location')
    if(active.length){
      const center=active.reduce((v,s)=>({lon:v.lon+s.lon,lat:v.lat+s.lat}),{lon:0,lat:0})
      const lon=center.lon/active.length,lat=center.lat/active.length
      const extent=Math.max(1,...active.map(s=>Math.hypot(s.lon-lon,s.lat-lat)))
      camera=active.length===sites.length?{...overview}:{lon,lat,zoom:clamp(18/extent,1,active.length===1?2:4)}
    }
    closePopup()
    refresh()
  }
  const results=new MutationObserver(filter)
  results.observe(rows,{childList:true})
  filter()
  rows.querySelector('[aria-current]')?.scrollIntoView({block:'nearest'})
  const observer=new ResizeObserver(()=>{closePopup();refresh()})
  observer.observe(atlas)
  return ()=>{
    cancelAnimationFrame(frame)
    observer.disconnect()
    results.disconnect()
    renderer?.dispose()
  }
}
