import { Parts, rubber, neoprene, steel, panel, silver, brass, webbing, white, type V } from './parts'
import type { Rig } from './index'

function harness(p:Parts,rig:Rig,accent:number) {
  const side=rig==='sidemount'
  p.shape(webbing,[[.116,.149,.113],[.172,.153,.115]],24)
  p.box(steel,[0,-.116,.145],[.082,.015,.055],.004)
  p.box(webbing,[0,-.125,.145],[.051,.005,.039])
  p.box(silver,[0,-.128,.145],[.031,.002,.014])
  p.box(panel,[0,.12,-.016],[.24,.039,.437],.015)
  for(const s of [-1,1]){
    const x=s*.111
    // Paired webbing forms a shoulder loop and continues to the waist.
    for(let k=-1;k<=1;k++)p.path(webbing,.013,[
      [x+s*.019*k,.125,.069],[x+s*.014*k,.122,-.202],[x+s*.014*k,.063,-.263],
      [x+s*.014*k,-.036,-.258],[x+s*.018*k,-.103,-.161],[x+s*.018*k,-.091,-.017],[x+s*.018*k,-.075,.118]
    ],17,6)
    p.box(steel,[x,-.119,-.145],[.064,.009,.017])
    p.path(silver,.004,[[x-.022,-.12,-.141],[x-.018,-.15,-.122],[x+.018,-.15,-.122],[x+.022,-.12,-.141]],8)
    p.path(steel,.005,[[.122*s,.077,.132],[.156*s,.094,.141],[.156*s,.094,.19],[.122*s,.068,.178]],8)
    p.box(rubber,[.153*s,-.025,.128],[.044,.1,.081],.011)
    if(side)continue
    const r=rig==='single'?.137:.17
    p.path(neoprene,.057,[[.05*s,.142,-.229],[r*s,.131,-.168],[(r+.014)*s,.131,.047],[r*s,.129,.169],[.063*s,.123,.19]],15,12)
    p.oval(neoprene,[.05*s,.142,-.229],[.057,.057,.057])
    p.oval(neoprene,[.063*s,.123,.19],[.057,.057,.057])
    p.path(panel,.006,[[.065*s,.188,-.208],[r*s,.192,-.156],[(r+.014)*s,.188,.046],[r*s,.185,.16],[.064*s,.178,.179]])
    p.path(accent,.005,[[r*s,.177,-.12],[(r+.041)*s,.157,-.025],[(r+.044)*s,.156,.056],[r*s,.178,.146]])
  }
}

function bottle(p:Parts,x:number,y:number,z:number,r:number,length:number,accent:number,finish:number) {
  const end=z+length
  const ring=(c:number,offset:number,w:number,a:number)=>{
    p.bar(c,[x,y,offset],[x,y,offset+w],a,24)
  }
  p.shape(finish,[
    [z,r*.29,r*.29,y,x],[z+r*.12,r*.63,r*.63,y,x],
    [z+r*.31,r*.856,r*.856,y,x],[z+r*.54,r*.972,r*.972,y,x],
    [z+r*.78,r,r,y,x],[end-r*.39,r,r,y,x],[end-r*.14,r*.94,r*.94,y,x],
    [end,r*.72,r*.72,y,x],[end,.001,.001,y,x]
  ],24)
  ring(accent,z+r*.52,r*.37,r+.001)
  ring(rubber,z+r*.95,.006,r+.0012)
  ring(rubber,end-.036,.036,r+.003)
  ring(accent,end-.027,.008,r+.004)
  ring(steel,end,.002,r*.68)
  ring(neoprene,end+.002,.002,r*.58)
  ring(steel,z-.022,.025,.024)
  p.box(silver,[x,y,z-.035],[.044,.045,.043],.007)
  for(const [i,f] of [.31,.72].entries()){
    const d=z+length*f
    ring(webbing,d-.015,.033,r+.003)
    ring(panel,d-.009,.021,r+.004)
    p.box(steel,[x,y+r+.005,d],[.048,.011,.037],.003)
    p.box(neoprene,[x,y+r+.012,d],[.035,.005,.024])
    p.box(i?steel:accent,[x,y+r+.015,d],[.016,.003,.015])
  }
  // Cylinder inspection band and small segmented markings on the crown.
  ring(white,z+length*.204,.033,r+.001)
  for(let i=-2;i<=2;i++) {
    const a=i*.135
    p.box(i===0?accent:webbing,[x+r*Math.sin(a),y+r*Math.cos(a)+.002,z+length*.22],[.006,.002,.015],0,[0,0,-a])
  }
}

function valve(p:Parts,x:number,y:number,z:number,s:number) {
  p.bar(brass,[x,y,z],[x+.047*s,y,z],.01)
  p.bar(rubber,[x+.03*s,y,z],[x+.065*s,y,z],.019,14)
  p.bar(silver,[x+.064*s,y,z],[x+.066*s,y,z],.008)
  p.bar(steel,[x,y,z],[x,y+.035,z],.018)
  p.bar(rubber,[x,y+.03,z],[x,y+.06,z],.023)
  p.bar(silver,[x,y+.056,z],[x,y+.065,z],.017)
}

function sidemount(p:Parts,accent:number) {
  p.shape(neoprene,[[-.22,.071,.028,.12],[-.122,.157,.052,.116],[.071,.18,.059,.11],
    [.174,.159,.064,.11],[.215,.085,.041,.112],[.228,.03,.012,.106]])
  for(const s of [-1,1]){
    const x=.281*s
    bottle(p,x,.033,-.143,.078,.584,accent,0xbfcdd1)
    valve(p,x,.033,-.178,s)
    p.path(panel,.012,[[s*.057,.146,-.19],[s*.132,.157,-.083],[s*.165,.146,.066],[s*.141,.149,.156],[s*.052,.152,.198]])
    p.path(accent,.004,[[s*.048,.151,-.198],[s*.107,.156,-.104],[s*.15,.155,.065],[s*.116,.162,.162],[s*.056,.15,.197]])
    p.path(rubber,.008,[[s*.113,.136,-.094],[s*.187,.093,-.162],[x,.07,-.175]])
    p.bar(steel,[s*.14,.083,.146],[x,.111,.273],.005)
    p.bar(brass,[s*.15,.083,.161],[s*.178,.083,.197],.009)
    for(let i=0;i<3;i++){
      const z=-.105+i*.074
      p.bar(webbing,[s*.097,.163,z],[-s*.097,.169,z+.074],.004)
      p.box(steel,[s*.097,.166,z],[.024,.014,.024],.003)
    }
    p.path(neoprene,.008,[[x,.059,-.166],[x+s*.064,.085,-.026],[x+s*.067,.078,.171],[x+s*.047,.093,.276]])
  }
  p.box(rubber,[0,.17,.145],[.127,.037,.069],.012)
  p.box(accent,[0,.19,.146],[.097,.005,.014])
  p.path(steel,.005,[[-.093,.124,.167],[-.098,.121,.275],[.098,.121,.275],[.093,.124,.167]],12)
}

function rebreather(p:Parts,accent:number) {
  p.box(0x182227,[0,.214,0],[.248,.186,.489],.036)
  p.box(panel,[0,.287,0],[.219,.048,.45],.021)
  p.box(neoprene,[0,.311,0],[.193,.013,.42],.006)
  p.box(rubber,[0,.319,-.121],[.159,.012,.128],.005)
  for(let i=0;i<6;i++)p.box(panel,[0,.326,-.162+.016*i],[.132,.004,.008])
  for(const s of [-1,1]){
    const x=s*.17
    bottle(p,x,.195,-.166,.052,.399,s>0?0x19dc84:0x34adf0,0x919aa1)
    valve(p,x,.195,-.201,s)
    p.box(steel,[s*.103,.291,0],[.012,.014,.366],.005)
    for(const z of [-.132,.127])p.box(silver,[s*.108,.267,z],[.032,.043,.052],.005)
    // Counterlungs on the shoulders and twin breathing hoses to the DSV.
    p.path(neoprene,.053,[[s*.113,.116,-.229],[s*.141,.037,-.273],[s*.131,-.108,-.211],[s*.133,-.098,-.071],[s*.123,-.089,.049]],14,12)
    p.oval(neoprene,[s*.123,-.089,.049],[.053,.053,.045])
    p.bar(panel,[s*.123,-.089,.024],[s*.123,-.089,.043],.055)
    p.hose([[s*.059,-.016,-.534],[s*.128,-.006,-.486],[s*.17,.052,-.372],[s*.153,.139,-.281],[s*.076,.232,-.24]],.024,39)
    p.bar(steel,[s*.076,.232,-.222],[s*.076,.232,-.267],.028)
    p.bar(rubber,[s*.039,-.016,-.534],[s*.071,-.016,-.534],.029)
    p.bar(accent,[s*.053,-.016,-.534],[s*.058,-.016,-.534],.03)
    for(let i=0;i<3;i++){
      const z=.003+.042*i
      p.box(accent,[s*.038,.32,z],[.084,.005,.018],.002,[0,-s*.41,0])
    }
  }
  p.bar(steel,[0,.209,.224],[0,.209,.259],.067,20)
  p.bar(rubber,[0,.209,.259],[0,.209,.264],.06,20)
  p.bar(accent,[0,.209,.264],[0,.209,.267],.042,20)
}

export function equipment(p:Parts,rig:Rig,accent:number){
  harness(p,rig,accent)
  if(rig==='ccr'){
    rebreather(p,accent)
    return
  }
  const side=rig==='sidemount'
  if(side)sidemount(p,accent)
  else if(rig==='single'){
    bottle(p,0,.241,-.214,.091,.593,accent,0xffc130)
    valve(p,0,.241,-.249,1)
    for(const s of [-1,1])p.box(panel,[s*.162,-.056,.054],[.08,.126,.161],.021)
  }else{
    for(const s of [-1,1]){
      bottle(p,s*.088,.219,-.231,.079,.613,accent,0xc0cdd2)
      valve(p,s*.088,.219,-.266,s)
    }
    p.bar(steel,[-.087,.219,-.266],[.087,.219,-.266],.013)
    p.bar(rubber,[0,.219,-.266],[0,.266,-.266],.019)
    p.bar(accent,[0,.263,-.266],[0,.271,-.266],.016)
    for(const z of [-.04,.21])p.box(steel,[0,.227,z],[.054,.032,.026],.004)
  }
  const x=side?.281:rig==='single'?0:.088
  const y=side?.071:.262, z=side?-.178:-.267
  const mouth:V=[.019,-.014,-.538]
  p.path(rubber,.008,[mouth,[.137,-.037,-.512],[.219,.032,-.393],[.215,.127,-.244],[x,y,z]],23)
  p.hose([[-x,y,z],[-.165,.13,-.27],[-.19,-.012,-.287],[-.149,-.126,-.21],[-.115,-.144,-.056]],.015,36)
  p.box(neoprene,[-.115,-.144,-.031],[.036,.033,.066],.008)
  p.box(accent,[-.115,-.161,-.02],[.016,.006,.022])
  const alternate:V[] = side
    ? [[.294,.12,-.123],[.349,.112,.056],[.335,-.032,.264],[.172,-.123,.219]]
    : [[.17,.147,-.201],[.251,.087,-.062],[.24,-.093,.121],[.181,-.137,.179]]
  p.path(0xffca25,.006,[[x,y,z],...alternate,[.131,-.129,.135]],26)
  p.oval(rubber,[.114,-.122,.119],[.036,.022,.043])
  p.oval(0xf6cb21,[.114,-.141,.119],[.028,.008,.034])
}
