import { Parts, panel, neoprene, rubber, webbing, silver, type V } from './parts'

export function thigh(s:number,accent:number,sideTanks:boolean) {
  const p=new Parts()
  p.shape(neoprene,[[-.065,.063,.087],[-.024,.083,.109],[.035,.089,.106],[.103,.089,.099],
    [.197,.078,.083],[.27,.068,.076],[.327,.057,.068],[.39,.056,.056],[.424,.032,.044]])
  p.path(panel,.004,[[s*.044,.092,.057],[s*.059,.076,.116],[s*.059,.041,.248],[s*.031,.055,.354]])
  p.path(accent,.002,[[s*.036,.099,.043],[s*.05,.081,.117],[s*.046,.063,.209]])
  // The side cylinders run to the upper thighs. A compact lower pocket
  // leaves the hip clips and the cylinder bottoms clear through the kick.
  if(sideTanks){
    p.box(webbing,[s*.062,0,.267],[.043,.117,.111],.01,[0,-s*.09,0])
    p.box(panel,[s*.083,0,.239],[.012,.12,.047],.004,[0,-s*.09,0])
    p.box(accent,[s*.09,0,.254],[.005,.025,.009])
    return p
  }
  p.box(webbing,[s*.079,0,.188],[.046,.135,.164],.012,[0,-s*.09,0])
  p.box(panel,[s*.1,0,.147],[.012,.136,.064],.004,[0,-s*.09,0])
  p.box(rubber,[s*.109,0,.174],[.015,.043,.042],.005)
  p.box(accent,[s*.118,0,.17],[.003,.025,.009])
  return p
}

export function shin(s:number,accent:number) {
  const p=new Parts()
  p.shape(neoprene,[[-.053,.026,.023],[-.028,.048,.048],[.005,.055,.058],[.064,.053,.059,.005],
    [.117,.055,.065,.011],[.158,.054,.062,.014],[.23,.046,.055,.011],[.316,.032,.04,.006],
    [.38,.033,.038],[.42,.035,.038]])
  p.oval(rubber,[0,-.044,.008],[.052,.021,.072])
  for(let i=0;i<3;i++)p.shape(rubber,[[.03*i+.035,.057,.064,.007],[.03*i+.046,.056,.065,.007]])
  p.path(panel,.008,[[s*.021,.07,.124],[s*.027,.065,.165],[s*.019,.055,.251],[s*.015,.038,.332]])
  p.path(accent,.003,[[s*.01,.077,.121],[s*.016,.075,.164],[s*.011,.062,.251],[s*.009,.045,.309]])
  p.shape(rubber,[[.305,.037,.044,.005],[.34,.037,.042],[.421,.037,.04]])
  p.shape(accent,[[.323,.038,.044,.003],[.333,.038,.044,.002]])
  return p
}

export function fin(accent:number) {
  const p=new Parts()
  p.shape(rubber,[[-.051,.014,.02,.015],[-.026,.037,.04,.01],[.038,.045,.049,-.007],
    [.098,.051,.042,-.013],[.157,.06,.032,-.018],[.204,.06,.011,-.023]])
  p.path(panel,.011,[[-.052,-.016,.076],[-.05,.014,-.018],[0,.029,-.053],[.05,.014,-.018],[.052,-.016,.076]])
  for(const s of [-1,1]){
    p.box(accent,[s*.051,.001,.058],[.013,.027,.044],.005)
    p.bar(silver,[s*.05,.001,.057],[s*.062,.001,.057],.008)
    p.path(panel,.004,[[s*.046,-.004,.058],[s*.043,.008,.108],[s*.016,.007,.172]])
  }
  // Longitudinal ribs partition the flexible blade into three scooped channels.
  const blade=(u:number,v:number):V=>[
    v*(.058+.049*u),
    -.033+.014*v*v-.013*u,
    .149+u*(.41+.037*v*v)
  ]
  p.surface(24,12,(a,j)=>{
    const v=Math.cos(a), [x,y,z]=blade(j/11,v)
    return [x,y+.005*Math.sin(a),z,Math.abs(v)>.89||Math.abs(v)<.15?neoprene:accent]
  })
  for(const s of [-1,1]){
    for(const k of [.39,.86,1])p.path(k===1?rubber:panel,k===1?.009:.004,
      [0,.25,.5,.75,1].map(u=>blade(u,s*k)),6)
    for(let i=0;i<3;i++){
      const [x,y,z]=blade(.19+i*.061,s*.58)
      p.box(rubber,[x,y,z],[.037,.013,.012],.004,[0,.15*s,0])
    }
  }
  p.path(rubber,.006,[-1,-.6,0,.6,1].map(v=>blade(1,v)),9)
  return p
}
