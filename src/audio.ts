// Filtered procedural noise, with an exhalation envelope in the water.
let engine: AudioContext | undefined
let breath: GainNode
let output: GainNode
let enabled = false
export const soundOn = () => enabled
export function toggleSound() {
  if(!engine) {
    const ctx = engine = new AudioContext()
    const samples = ctx.createBuffer(1, ctx.sampleRate*6, ctx.sampleRate)
    const data = samples.getChannelData(0)
    for(let i=0;i<data.length;i++) data[i]=Math.random()*2-1
    const src=ctx.createBufferSource()
    src.buffer=samples
    src.loop=true
    output=ctx.createGain()
    output.gain.value=0
    output.connect(ctx.destination)
    const bass = ctx.createBiquadFilter()
    bass.frequency.value=330
    bass.Q.value=.25
    const tide=ctx.createOscillator()
    tide.frequency.value=.18
    const swell=ctx.createGain()
    swell.gain.value=120
    tide.connect(swell).connect(bass.frequency)
    tide.start()
    const air=ctx.createBiquadFilter()
    air.type='bandpass'
    air.frequency.value=1250
    air.Q.value=1.6
    breath=ctx.createGain()
    breath.gain.value=0
    src.connect(bass).connect(output)
    src.connect(air).connect(breath).connect(output)
    src.start()
  }
  enabled=!enabled
  if(enabled) void engine.resume()
  output.gain.setTargetAtTime(enabled ? .55 : 0, engine.currentTime, .1)
  return enabled
}
export function breathe(t:number|null) {
  if(!engine) return
  const level=t===null?0:Math.pow(Math.max(0,Math.sin(t*2*Math.PI/5)),2)*.32
  breath.gain.setTargetAtTime(level,engine.currentTime,.07)
}
