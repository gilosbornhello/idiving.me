import type { Site } from '../sites'
import { duration, el, iconBtn, svg, disclaimer, showModal } from '../ui'
import type { Swimmer } from './swimmer'

export function instruments(root:HTMLElement, site:Site, tools:string) {
  root.innerHTML=`
    <canvas class="viewport" aria-label="三维水肺潜水，拖动环顾"></canvas>
    <div class="mask-shade"></div>
    <div class="dive-top">
      <div class="location">${iconBtn('exit','ArrowLeft','结束潜水')}<div><h1>${site.name}</h1><small>${site.region}</small></div></div>
      <div class="tools">${tools}${iconBtn('switch','SwitchCamera','切换视角',22)}${iconBtn('help','CircleHelp','操作指南')}${iconBtn('pause','Pause','暂停潜水')}</div>
    </div>
    <div class="heading" aria-label="罗盘">
      <div class="ticks"></div>
      <span></span>
    </div>
    <div class="console">
      <div><span>${svg('WavesArrowDown',16)}深度</span><b><output id="depth">6.0</output> m</b></div>
      <div><span>${svg('Clock3',16)}潜水时间</span><b><output id="time">00:00</output></b></div>
      <div class="gas"><span><i><i></i></i><span class="gas-label">气瓶压力</span></span><b><output id="pressure">200</output> <span class="gas-unit">bar</span></b></div>
    </div>
    <button data-act="center" class="orbit-center" hidden aria-label="恢复观察视角">${svg('LocateFixed',16)}镜头复位</button>
    <div class="stick" aria-hidden="true"><div class="knob"></div></div>
    <div class="vertical">
      <button data-move="rise" title="按住上浮">${svg('ArrowUp')}上浮</button>
      <button data-move="sink" title="按住下潜">${svg('ArrowDown')}下潜</button>
    </div>
    <div class="dive-bottom">
      <div class="key-help"><kbd>W A S D</kbd> 移动 <kbd>Q</kbd> 上浮 <kbd>E</kbd> 下潜 ${svg('Mouse',16)} 拖动环顾</div>
      <div class="tools">
        <button class="setup-trigger" data-act="setup" aria-haspopup="dialog"></button>
        ${iconBtn('photo','Camera','拍照保存')}
        <button class="cruise" data-act="auto" aria-pressed="false">${svg('Navigation',17)}<span>自动巡游</span></button>
      </div>
    </div>
    <div role="status" class="dive-alert"></div>
    <small class="sim-label">3D 水肺模拟</small>`
  const depth=el('output#depth',root), time=el('output#time',root), pressure=el('output#pressure',root)
  const compass=el('.heading span',root),ticks=el('.ticks',root), warning=el('.dive-alert',root)
  const tank=el('.gas i i',root)
  const directions=['北','东北','东','东南','南','西南','西','西北']
  const put=(node:HTMLElement,text:string)=>{if(node.textContent!==text)node.textContent=text}
  let lastAngle=-1, lastFill=-1
  return function refresh(s:Swimmer){
    const ccr=root.dataset.rig==='ccr'

    put(depth,(-s.y).toFixed(1))
    put(time,duration(s.time))
    const fill=Math.ceil(s.pressure/2)
    put(pressure,String(ccr?fill:Math.ceil(s.pressure)))
    if(lastFill!==fill){
      tank.style.width=fill+'%'
      lastFill=fill
    }
    const a=(Math.round(s.yaw*180/Math.PI)%360+360)%360
    if(a!==lastAngle){
      compass.textContent=directions[Math.round(a/45)%8]+'  '+a+'°'
      ticks.style.backgroundPositionX=-a*2+'px'
      lastAngle=a
    }
    put(warning,s.pressure<30?'模拟供气余量不足':s.blocked?'已到潜区边缘，请转向':'')
  }
}

export function pauseMenu(s:Swimmer, site:Site, reason:string, onResume:()=>void,onFinish:()=>void,onReset:()=>void){
  const over=reason==='depleted'
  const text=over?'模拟供气已用尽':reason==='help'?'操作指南':reason==='exit'?'结束本次潜水？':'潜水暂停'
  const help=reason==='help'||reason==='pause'
  let result=''
  showModal(`<div class="pause-content">
    <h2 id="dialog-title">${text}</h2>
    <p>${site.name} · ${duration(s.time)} · 最大深度 ${s.depth.toFixed(1)} m</p>
    ${help?`<dl class="guide">
      <div><dt>前后左右</dt><dd>W A S D / 左侧摇杆</dd></div>
      <div><dt>转动视角</dt><dd>拖动画面 / ← →</dd></div>
      <div><dt>上浮 / 下潜</dt><dd>Q / E 或按住升降按钮</dd></div>
      <div><dt>切换视角 / 装备</dt><dd>右上角切镜 · V / G</dd></div>
      <div><dt>观察者</dt><dd>拖动环绕，双指或滚轮缩放</dd></div>
      <div><dt>向前巡游</dt><dd>P / 自动巡游</dd></div>
      <div><dt>暂停</dt><dd>Esc / 暂停按钮</dd></div>
    </dl>`:'<p>结束后可在潜水日志中查看记录。</p>'}
    <small class="footnote">${disclaimer}</small>
    <div class="finish-options">
      ${over?'':`<button class="primary" data-act="resume">${svg('Play',16)}继续潜水</button>`}
      ${help?`<button class="secondary" data-act="reset">${svg('RotateCcw',16)}回到入水点</button>`:''}
      <button class="${over?'primary':'secondary'}" data-act="finish">结束并保存</button>
    </div></div>`,'pause-dialog',(act,b)=>{
      result=act
      b.closest('dialog')!.close()
    },()=>{
      if(over||result==='finish')onFinish()
      else{
        if(result==='reset')onReset()
        onResume()
      }
    })
}
