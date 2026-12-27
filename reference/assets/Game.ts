// Apricot Post • all distances in logical pixels, time in ticks of 1/60 s.
type Tile = {x:number,y:number,w:number,baseX:number,baseY:number,kind:string,offset:number}
type Seal = {tile:number,dx:number,dy:number,rare:boolean,got:boolean}
type Spark = {x:number,y:number,vx:number,vy:number,t:number,c:string}
const ink='#203F45', paper='#FFF6D8', coral='#E45438', gold='#FFBE39', pine='#14635B'
const names=['晴杏坡','风车溪','蜜蜂岭','云梯果园','落日邮局']
const hints=['靠近边缘起跳  ·  空中松开再按可二段跳','蓝色吊篮会带你移动  ·  看准靠岸再跳','从蜜蜂上方飞过  ·  避开红色荆棘','先乘升降篮  ·  到高处再向右起跳','金色邮戳值三倍  ·  把最后一封信送上山']
const letters=['第一篮杏子熟了，一起去溪边吧！','风车转了，山上的花也该开了。','送给看云的人，一罐新酿的花蜜。','日落前，请把这封信送到山顶。','今天的晚霞，寄给一路追风的你。']
// Each hand-authored entry is gap, surface height, feature, optional width.
// c = checkpoint, h/v = carrier, t/b = thorns/bee, * = high-value air seal.
const routes=[
'90/526 102/485 105/536 122/476 110/504/c 155/436/* 145/495 125/518/t 105/450 118/505/c 135/440 155/385/* 145/455 120/503/t 165/458 135/514/f',
'110/506 158/460/h 125/432 148/512/t 105/468/c 188/424/* 163/520/h 136/470 175/402 128/492/c 132/522/t 132/444/v 160/384 174/457/* 135/514/c 145/473/h 158/432/t 122/365 182/458/h 160/516 140/482/f',
'125/488 125/488/b 146/410 180/485/* 148/523/c 160/478/h 160/430/b 140/375 188/460 164/520/t 138/454/c 175/397 200/484/* 132/500/b 140/463/v 147/408 164/456/c 128/512/t 186/445 150/387/h 156/465/b 175/408/* 142/489/t 160/438 180/508/f',
'134/493 150/436/v 138/355 167/428/h 160/512/c 150/480/b 145/412/v 135/336 185/426/* 152/508/h 128/461/c 165/390 192/477/t 155/423/v 135/346 144/440/b 148/510/c 178/482/* 164/426/h 154/398/v 140/324 181/424/t 142/495/c 158/428/v 141/342 202/434/* 164/491/h 144/435/b 155/486/f',
'130/485/b 152/434/h 164/376 194/462/* 154/520/t 180/453/c 168/405/v 137/328 196/417/b 165/498/h 158/452/t 165/508/c 192/440 210/502/* 140/429/v 130/350 170/441/h 158/497/c 159/457/b 154/398/h 182/489/t 144/430/v 144/354 186/427/c 206/510/* 166/456/h 160/410/b 174/493/t 145/445/v 155/396/c 179/474/h 180/418 205/484/* 184/408/f'
]
const clamp=(n:number,a:number,b:number)=>Math.min(b,Math.max(a,n))
const wave=Math.sin
function time(t:number){return Math.floor(t/3600)+':'+('0'+Math.floor(t/60)%60).slice(-2)}
function hazard(a:Tile,t:number){return a.x+a.w/2+(a.kind==='b'?52*wave((t+a.offset)*.036):0)}
function beeY(a:Tile,t:number){return a.y-43+12*wave((t+a.offset)*.074)}
export class Game {
 phase='title'
 sound=''
 stage=1
 hp=5
 score=0
 frame=0
 ticks=0
 clock=0
 x=94
 y=550
 vx=0
 vy=0
 face=1
 ground=0
 last=0
 coy=7
 buffer=0
 air=true
 inv=0
 freeze=0
 jumpFx=0
 fxX=0
 fxY=0
 seals=0
 rare=0
 local=0
 deaths=0
 checkpoint=0
 cam=0
 note=''
 noteT=0
 wait=0
 tiles:Tile[]=[]
 items:Seal[]=[]
 dust:Spark[]=[]
 constructor(){this.load()}
 private load(){
  let x=0
  this.tiles=[];this.items=[]
  const data=['0/550/s/435',...routes[this.stage-1].split(' ')]
  data.forEach((str,i)=>{
   const [g,h,k='',width]=str.split('/')
   const y=Number(h), gap=Number(g), w=Number(width)||(k==='b'||k==='t'?540:k==='c'?345:k==='f'?425:k==='v'||k==='h'?185:270-12*this.stage+((i*7)%4)*19)
   x+=gap
   const a={x,y,w,baseX:x,baseY:y,kind:k,offset:i*47+this.stage*19}
   this.tiles.push(a)
   if(k==='*')this.items.push({tile:i,dx:-gap*.50,dy:this.tiles[i-1].y-y-202,rare:true,got:false})
   if(k!=='f'&&k!=='c')this.items.push({tile:i,dx:i?62:250,dy:-37,rare:false,got:false})
   if(k==='b'||k==='t')this.items.push({tile:i,dx:270,dy:-169,rare:true,got:false})
   x+=w
  })
  this.clock=0;this.local=0;this.cam=0;this.checkpoint=0;this.dust=[]
  this.inv=this.freeze=this.wait=0;this.spawn()
  this.note=hints[this.stage-1];this.noteT=236
 }
 private spawn(){
  const i=this.checkpoint,a=this.tiles[i]
  this.x=a.x+(i?130:94);this.y=a.y;this.vx=this.vy=0
  this.face=1;this.ground=this.last=i;this.coy=7;this.buffer=this.jumpFx=0;this.air=true
  this.cam=clamp(this.x-375,0,this.end()-1280)
 }
 private end(){const a=this.tiles[this.tiles.length-1];return a.x+a.w}
 private burst(x:number,y:number,c:string,n:number){
  for(let i=0;i<n;i++)this.dust.push({x,y,vx:Math.cos(i*2.4)*(1+i%4),vy:-1-i%5,t:18+i%8,c:i%3?c:paper})
  if(this.dust.length>21)this.dust.splice(0,this.dust.length-21)
 }
 private hurt(reason:string){
  if(this.inv>0&&reason!=='失足')return
  this.hp--;this.deaths++;this.sound='hit';this.burst(this.x,this.y-25,coral,16)
  this.note=reason+'  ·  '+(this.checkpoint?'返回风旗':'返回起点');this.noteT=94
  if(!this.hp){this.phase='lose';return}
  this.freeze=23
 }
 step(keys:string[],pressed:string[]):void{
  if(this.phase!=='pause')this.frame++
  const tap=(k:string)=>pressed.includes(k)
  if(this.phase==='title'){
   if(tap('Enter')){this.phase='play';this.sound='coin'}
   return
  }
  if(this.phase==='win'||this.phase==='lose'){
   if(tap('KeyR'))Object.assign(this,new Game())
   return
  }
  if(this.phase==='mail'){
   if(--this.wait<=0||tap('Enter')){this.stage++;this.hp=Math.min(5,this.hp+1);this.load();this.phase='play'}
   return
  }
  if(tap('KeyP')){this.phase=this.phase==='pause'?'play':'pause';return}
  if(this.phase!=='play')return
  this.ticks++
  for(const d of this.dust){d.x+=d.vx;d.y+=d.vy;d.vy+=.21;d.t--}
  this.dust=this.dust.filter(d=>d.t>0)
  if(this.noteT)this.noteT--
  if(this.freeze){
   if(!--this.freeze){this.spawn();this.inv=96}
   return
  }
  if(this.inv)this.inv--
  if(this.jumpFx)this.jumpFx--
  this.clock++
  this.tiles.forEach((a,i)=>{
   if(a.kind!=='h'&&a.kind!=='v')return
   const x=a.x,y=a.y
   const shift=wave((this.clock+a.offset)*Math.PI/114)
   if(a.kind==='h')a.x=a.baseX+shift*44
   else a.y=a.baseY+shift*48
   if(i===this.ground){this.x+=a.x-x;this.y+=a.y-y}
  })
  const dir=Number(keys.includes('ArrowRight')||keys.includes('KeyD'))-Number(keys.includes('ArrowLeft')||keys.includes('KeyA'))
  if(dir)this.face=dir
  const acc=dir?(this.ground>=0?.56:.38):.58
  this.vx+=clamp(dir*4-this.vx,-acc,acc)
  if(tap('Space')||tap('KeyW')||tap('ArrowUp'))this.buffer=8
  if(this.buffer&&(this.coy||this.air)){
   const second=!this.coy
   if(second){this.air=false;this.jumpFx=18;this.fxX=this.x;this.fxY=this.y}
   this.vy=second?-10.15:-10.8
   this.buffer=this.coy=0;this.ground=-1;this.sound='jump'
   this.burst(this.x,this.y,second?gold:paper,second?11:5)
  }
  if(this.buffer)this.buffer--
  this.x=clamp(this.x+this.vx,16,this.end()-16)
  const y0=this.y, old=this.ground
  this.vy=Math.min(13,this.vy+.38)
  this.y+=this.vy
  if(this.y<94){this.y=94;this.vy=0}
  this.ground=-1
  if(this.vy>=0)this.tiles.forEach((a,i)=>{
   if(this.x>=a.x-10&&this.x<=a.x+a.w+10&&y0<=a.y+.001&&this.y>=a.y){
    if(old<0&&this.vy>4)this.burst(this.x,a.y,paper,4)
    this.ground=this.last=i;this.y=a.y;this.vy=0;this.coy=7;this.air=true
    if(a.kind==='c'&&this.checkpoint<i){
     this.checkpoint=i;this.score+=200;this.note='风旗已升起  ·  检查点  +200';this.noteT=99;this.sound='coin'
     this.burst(a.x+130,a.y-84,gold,15)
    }
   }
  })
  if(this.ground<0&&old<0&&this.coy)this.coy--
  this.cam+=.105*(clamp(this.x-375,0,this.end()-1280)-this.cam)
  if(this.y>780){this.hurt('失足');return}
  for(const a of this.tiles){
   if(a.kind==='t'&&Math.abs(this.x-hazard(a,this.clock))<66&&this.y>a.y-31&&this.y<a.y+38&&!this.inv){this.hurt('荆棘划伤');return}
   if(a.kind==='b'&&Math.abs(this.x-hazard(a,this.clock))<38&&Math.abs(this.y-25-beeY(a,this.clock))<40&&!this.inv){this.hurt('惊动蜜蜂');return}
  }
  for(const s of this.items){
   if(s.got)continue
   const a=this.tiles[s.tile],x=a.x+s.dx,y=a.y+s.dy
   if(Math.abs(this.x-x)<35&&Math.abs(this.y-26-y)<46){
    s.got=true;this.local++;this.seals++;this.rare+=Number(s.rare)
    this.score+=s.rare?300:100;this.sound='coin';this.burst(x,y,gold,11)
    if(this.seals%5===0&&this.hp<5){this.hp++;this.note='五枚邮戳  ·  爱心 +1';this.noteT=86}
   }
  }
  if(this.ground===this.tiles.length-1&&this.x>=this.end()-196){
   this.score+=500+this.hp*100
   this.phase=this.stage===5?'win':'mail';this.wait=142;this.sound='win'
  }
 }
 // A feedback controller. Aim for the front seal, then walk to a launch point.
 bot():string[]{
  if(this.phase==='title')return ['Enter']
  if(this.phase!=='play'||this.freeze)return []
  const k:string[]=[],a=this.tiles[this.last],next=this.tiles[this.last+1]
  let target=this.end()-100
  const obstacle=a.kind==='b'||a.kind==='t'
  if(next){
   const crossing=obstacle&&this.x<a.x+380
   if(this.ground>=0){
    target=a.x+a.w+40
    const launch=crossing?a.x+118:a.x+a.w-32
    if(this.x>=launch){
     if(!crossing&&a.kind==='v'&&a.y>a.baseY-5)return []
     k.push('Space')
    }
   }else if(crossing||obstacle&&this.x<a.x+411&&this.vy>0&&!this.air){
    target=a.x+408
   }else{
    target=next.x+60
   }
  }
  if(this.ground<0&&this.air&&this.vy>=-.4)k.push('Space')
  if(target-this.x>Math.max(2,this.vx*3))k.push('ArrowRight')
  if(target-this.x<Math.min(-2,this.vx*3))k.push('ArrowLeft')
  return k
 }
 snapshot():any{
  let shot=''
  if(['win','lose','title'].includes(this.phase))shot=this.phase
  if(this.phase==='mail'&&this.stage===1)shot='letter'
  if(this.phase==='play'&&!this.freeze){
   if(this.stage===1&&this.x>435&&this.x<555)shot='orchard'
   if(this.stage===1&&this.jumpFx>5&&this.last===5)shot='double'
   if(this.stage===2&&this.last===2&&this.ground===2)shot='ferry'
   if(this.stage===3&&this.last===2&&this.x>this.tiles[2].x+145&&this.x<this.tiles[2].x+305)shot='bees'
   if(this.stage===4&&this.last===2&&this.ground===2)shot='lift'
   if(this.stage===5&&this.last===33&&this.ground<0&&this.x>this.tiles[33].x+this.tiles[33].w+35)shot='sunset'
  }
  return {phase:this.phase,shot,stage:this.stage,hp:this.hp,score:this.score,ticks:this.ticks,x:Math.round(this.x),y:Math.round(this.y),vx:+this.vx.toFixed(2),vy:+this.vy.toFixed(2),ground:this.ground,last:this.last,air:this.air,checkpoint:this.checkpoint,seals:this.seals,rare:this.rare,local:this.local,deaths:this.deaths,inv:this.inv,progress:clamp(Math.floor(100*(this.x-94)/(this.end()-290)),0,100)}
 }
 draw(p:any):void{paint(p,this)}
}

// The valley is drawn from back to front. World-space props have no label
// nodes, so they can safely pass behind the opaque postcard screens.
const skies=[
 ['#58C7DF','#FFF4BA','#ABD5BF','#68BDA2','#409884','#89C757','#266E58','#FFD452'],
 ['#66B9F0','#FFF5D6','#A1CEDD','#62B5B4','#378A96','#85C889','#20745F','#FFBA4E'],
 ['#6EC9CE','#FFE9AC','#D7C991','#9DBC82','#70985B','#CFCA48','#507A42','#FFAE34'],
 ['#839FE7','#FFDED0','#B0B6D9','#868FBD','#5D80AB','#93CEA0','#347D77','#FF9666'],
 ['#FA8271','#FFE598','#F6AE77','#D58065','#9E5862','#EE9A48','#845057','#FFE16B']
]
function mix(a:string,b:string,t:number){
 let c='#'
 for(let i=1;i<7;i+=2)c+=('0'+Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16)).slice(-2)
 return c
}
function star(p:any,x:number,y:number,s:number,c=paper){
 p.poly([x,y-s,x+s*.24,y-s*.24,x+s*.78,y,x+s*.24,y+s*.24,x,y+s,x-s*.24,y+s*.24,x-s*.78,y,x-s*.24,y-s*.24],c)
}
function mail(p:any,x:number,y:number,s:number,c=coral){
 p.rect(x-20*s,y-13*s,40*s,28*s,ink,3*s)
 p.rect(x-18*s,y-11*s,36*s,24*s,paper,2*s)
 p.poly([x-18*s,y-9*s,x+18*s,y-9*s,x,y+6*s],c)
 p.poly([x-18*s,y-11*s,x+18*s,y-11*s,x,y+2*s],'#FFFFFF')
 p.circle(x,y+3*s,3.5*s,c)
}
function fruit(p:any,x:number,y:number,r:number){
 p.circle(x,y,r,'#E86628');p.circle(x-r*.1,y-r*.15,r*.88,'#FFA329')
 p.ellipse(x-r*.35,y-r*.46,r*.26,r*.17,'#FFE282')
 p.poly([x,y-r*.72,x+r*.32,y-r*1.37,x+r*1.12,y-r*1.44,x+r*.61,y-r*.81],pine)
}
function tree(p:any,x:number,y:number,s:number,c:string[],rich:boolean){
 p.poly([x-s*.1,y,x-s*.04,y-s*1.6,x+s*.1,y-s*1.48,x+s*.14,y],'#855137')
 p.line(x,y-s*.65,x-s*.47,y-s*1.33,'#855137',s*.12)
 for(let j=0;j<3;j++){
  const xx=x+(j-1)*s*.52,yy=y-s*(j===1?1.95:1.5-j*.06)
  p.circle(xx,yy,s*.69,c[6]);p.circle(xx-s*.06,yy-s*.16,s*.58,rich?'#479956':c[5])
  if(rich){
   p.ellipse(xx-s*.15,yy-s*.42,s*.34,s*.23,'#81B840')
   fruit(p,xx-s*.27,yy,s*.18);fruit(p,xx+s*.2,yy+s*.26,s*.14)
  }
 }
}
function mill(p:any,x:number,y:number,t:number){
 p.poly([x-42,y,x-24,y-122,x+24,y-122,x+42,y],'#FFF3C7')
 p.poly([x+16,y,x+8,y-119,x+24,y-119,x+42,y],'#F1BA75')
 p.poly([x-36,y-115,x,y-161,x+36,y-115],'#D96346')
 p.rect(x-8,y-49,16,23,pine,7)
 for(let i=0;i<4;i++){
  const u=Math.cos(t*.009+i*Math.PI/2),v=wave(t*.009+i*Math.PI/2),b=y-110
  p.line(x,b,x+u*96,b+v*96,'#915639',5)
  p.poly([x+u*28,b+v*28,x+u*94,b+v*94,x+u*94-v*19,b+v*94+u*19,x+u*31-v*10,b+v*31+u*10],'#FFF7DD')
 }
 p.circle(x,y-110,10,'#BC5A38');p.circle(x,y-110,5,gold)
}
function sky(p:any,g:Game,cam:number){
 const c=skies[g.stage-1],t=g.frame
 for(let i=0;i<18;i++)p.rect(0,i*24,1280,i===17?312:25,mix(c[0],c[1],i/17))
 const sx=993-70*wave(cam*.00035),sy=152+g.stage*17
 p.circle(sx,sy,122,'#FFF6C138');p.circle(sx,sy,96,'#FFF9CA54');p.circle(sx,sy,71,'#FFF8C5')
 for(let i=0;i<5;i++){
  const x=(i*345+2260-(cam*.095+t*.12)%1750)%1750-210, y=119+i%3*55+(i%2)*31
  p.rect(x-112,y-16,231,24,'#FFFAE2',12)
  p.ellipse(x-46,y-22,43,24,'#FFFAE2');p.circle(x+1,y-32,39,'#FFFAE2')
  p.ellipse(x+51,y-17,41,21,'#FFFAE2');p.rect(x+74,y+18,71,6,'#FFF6D5',3)
 }
 for(let j=0;j<3;j++){
  const x=462+47*j+115*wave(t*.007), y=149+(j%2)*23-16*j+8*wave(t*.032+j)
  p.line(x-11,y-4,x,y,ink,2);p.line(x,y,x+9,y-6,ink,2)
 }
 for(let l=0;l<2;l++){
  const offset=(cam*(.12+.11*l)+l*137)%710
  for(let i=-1;i<4;i++){
   const x=i*355-offset,y=224+63*l+((i+2)%2)*49
   if(x>1540||x< -280)continue
   p.poly([x-280,485,x-100,y+86,x-31,y+26,x,y,x+38,y+17,x+142,y+122,x+264,485],c[2+l])
   if(!l)p.poly([x-105,y+90,x-31,y+26,x,y,x+38,y+17,x+78,y+58,x+8,y+34,x-31,y+64,x-37,y+50],'#FFF3CD')
  }
 }
 p.rect(0,439,1280,281,c[3])
 for(let i=0;i<8;i++){
  const x=i*234-(cam*.29)%234
  p.ellipse(x,467,179,90+28*wave((i+Math.floor(cam*.29/234))*2),c[4])
  p.ellipse(x,459,166,67+28*wave((i+Math.floor(cam*.29/234))*2),c[5])
 }
 const village=1015-((cam*.38+165)%1560)
 mill(p,village,430,t)
 for(let i=0;i<3;i++){
  const x=village-220+i*69,y=416+18*wave(i*2)
  p.rect(x,y-39,57,42,'#FFE8B5');p.poly([x-8,y-39,x+15,y-65,x+47,y-65,x+64,y-39],'#CB6244')
  p.rect(x+17,y-28,14,29,'#996346',6)
 }
 p.rect(0,476,1280,246,g.stage===5?'#E79975':'#62C6C3')
 for(let i=0;i<10;i++)p.rect((i*311+t*.2)%1350-60,486+i*16,49+i*6,4,'#FFF5BC99',2)
 for(let j=0;j<6;j++){
  const x=j*325-(cam*.56)%325,y=628+((j+Math.floor(cam*.56/325))%2)*53
  p.ellipse(x,y,237,113,c[6]);p.ellipse(x-12,y-21,226,86,c[4])
  p.ellipse(x+35,y-115,20,64,c[6]);p.ellipse(x+67,y-99,16,45,c[6])
 }
 // Two nearby apricot trees scroll more quickly than the mill.
 for(let i=0;i<3;i++){
  const x=i*830+120-((cam*.77)%830)
  if(x> -125&&x<1410)tree(p,x,585,78,c,true)
 }
}
function fox(p:any,x:number,y:number,s:number,f:number,run:number,fly:boolean,t:number){
 const bob=fly?0:Math.abs(run)*3+wave(t*.062)*1.25
 const X=(u:number)=>x+u*s*f,Y=(v:number)=>y+(v-bob)*s
 const shape=(a:number[],c:string)=>p.poly(a.map((v,i)=>i%2?Y(v):X(v)),c)
 const dot=(u:number,v:number,r:number,c:string)=>p.circle(X(u),Y(v),r*s,c)
 const stroke=(u:number,v:number,w:number,z:number,c:string,d:number)=>p.line(X(u),Y(v),X(w),Y(z),c,s*d)
 const fur='#F8792C',brown='#713831',blue='#16677A',light='#2CA7A5'
 // White tipped brush, scarf and the two independently swinging boots.
 const q=wave(t*.09)*3+(fly?-8:0)
 shape([-9,-12,-29,-7,-48,-12,-57,-31+q,-37,-23+q,-22,-25,-8,-20],brown)
 shape([-11,-14,-29,-9,-46,-14,-54,-28+q,-37,-21+q,-22,-23,-8,-19],fur)
 shape([-54,-28+q,-37,-21+q,-40,-18+q,-34,-16,-46,-14],paper)
 for(const side of [-1,1]){
  const a=fly?side*13:run*side*10,b=fly?(side===1?-9:-5):Math.min(0,-side*run*5)
  stroke(side*6,-16,side*6+a,b-5,ink,8)
  stroke(side*6+a-2,b-4,side*6+a+9,b-4,brown,8)
  stroke(side*6+a-5,b,side*6+a+12,b,'#FAC164',2)
 }
 shape([-13,-40,-8,-46,12,-41,18,-15,3,-10,-18,-13],ink)
 shape([-12,-39,9,-42,15,-17,4,-14,-15,-16],blue)
 shape([5,-38,10,-40,15,-17,6,-15],light)
 stroke(-10,-37,13,-19,'#E1983B',4)
 shape([-12,-39,-28,-44+q,-46,-40+q,-40,-35+q,-45,-30+q,-27,-35+q,-12,-31],coral)
 shape([-13,-38,-10,-47,12,-43,17,-34,4,-30],gold)
 shape([-20,-73,-24,-99,-2,-83,15,-98,22,-69,31,-57,23,-45,5,-38,-13,-41,-26,-52],brown)
 shape([-17,-74,-21,-94,0,-78,14,-93,19,-68,28,-57,21,-47,4,-41,-11,-43,-23,-53],fur)
 shape([-17,-89,-7,-80,-15,-77],'#FFCC91');shape([12,-87,14,-77,6,-80],'#FFCC91')
 shape([-23,-54,-11,-57,2,-49,11,-54,27,-58,21,-47,5,-41,-10,-43],paper)
 dot(-5,-61,3.2,ink);dot(14,-62,2.8,ink);dot(10,-53,3,ink)
 dot(-6,-62,1,'#FFFFFF');dot(13,-63,.9,'#FFFFFF')
 stroke(9,-50,6,-48,brown,1.2);stroke(6,-48,2,-50,brown,1.2)
 stroke(-14,-55,-9,-54,'#F99975',3)
 shape([-24,-73,-25,-81,-15,-87,10,-87,21,-80,21,-72,-6,-69],ink)
 shape([-22,-75,-22,-80,-14,-85,9,-85,19,-79,18,-75],light)
 shape([-19,-73,20,-77,33,-73,25,-69,-6,-68],blue)
 stroke(-20,-75,18,-79,gold,2)
 dot(3,-80,5,gold);dot(3,-80,2,paper)
 shape([-26,-35,-8,-32,-10,-14,-29,-17],brown)
 shape([-25,-33,-10,-31,-12,-17,-27,-19],'#BC622F')
 mail(p,X(-19),Y(-29),s*.4)
 const hand=fly?-45:-25-run*7
 stroke(9,-33,21,hand,blue,8);dot(22,hand,5.3,paper)
}
function seal(p:any,x:number,y:number,r:number,rare:boolean){
 p.circle(x,y,r+5,rare?'#FFFCAB66':'#FFFFFF44')
 p.circle(x,y+2,r+1,rare?'#B06121':pine)
 p.circle(x,y,r,paper);p.circle(x,y,r-3,rare?'#F8AD1B':'#21A79D')
 if(rare)star(p,x,y,r*.75,'#FFFFE0')
 else{p.circle(x,y+2,r*.42,'#FFB438');p.ellipse(x+3,y-r*.35,r*.28,r*.14,paper)}
}

function bee(p:any,x:number,y:number,t:number){
 const h=9+wave(t*.5)*5
 p.ellipse(x-6,y-14,10,h,'#EDFFFE');p.ellipse(x+7,y-14,9,h,'#CBF5FF')
 p.poly([x+13,y-7,x+32,y,x+13,y+6],ink)
 p.ellipse(x,y,24,18,ink);p.ellipse(x,y,21,15,gold)
 p.line(x+6,y-14,x+2,y+15,ink,6);p.line(x+15,y-10,x+13,y+11,ink,4)
 p.circle(x-12,y-1,4,ink);p.line(x-20,y-9,x-8,y-6,ink,3)
 p.ellipse(x-13,y+7,5,2,coral)
}
function platform(p:any,a:Tile,i:number,g:Game){
 const x=a.x-g.cam,y=a.y,w=a.w,k=a.kind,c=skies[g.stage-1],m=x+w/2
 if(x>1320||x+w< -40)return
 if(k==='h'||k==='v'){
  const h=k==='h',ox=a.baseX-g.cam+w*.5,oy=a.baseY+23
  const dx=h?147:0,dy=h?0:71
  p.line(ox-dx,oy-dy,ox+dx,oy+dy,ink,7)
  p.line(ox-dx,oy-dy,ox+dx,oy+dy,paper,2)
  for(const n of [-1,1]){
   p.circle(ox+n*dx,oy+n*dy,9,ink);p.circle(ox+n*dx,oy+n*dy,5,gold)
  }
  p.poly([x,y,x+w,y,x+w-25,y+41,x+25,y+41],ink)
  p.poly([x+4,y,x+w-4,y,x+w-26,y+35,x+26,y+35],'#1684A0')
  p.rect(x-3,y,w+6,11,'#FFF2BC',5);p.rect(x+7,y+6,w-14,6,'#53E1D6',3)
  for(const n of [-1,1]){
   const cx=m+n*51,cy=y+23
   p.poly([cx+(h?n*10:-8),cy+(h?-8:n*10),cx+(h?n*10:8),cy+(h?8:n*10),cx+(h?n*21:0),cy+(h?0:n*21)],paper)
  }
  p.circle(m,y+26,19,ink);mail(p,m,y+24,.65)
  return
 }
 p.rect(x,y+6,w,740-y,'#673E37',8)
 p.rect(x+6,y+17,w-12,740-y,'#A05131',7)
 p.poly([x+7,y+42,x+w-7,y+42,x+w-7,y+123,x+w*.7,y+166,x+w*.41,y+124,x+7,y+186],'#C5723E')
 p.poly([x+7,y+23,x+w-7,y+23,x+w-7,y+67,x+w*.79,y+102,x+w*.6,y+85,x+w*.36,y+110,x+7,y+77],'#DF9050')
 for(let j=0;j<6;j++){
  const u=x+30+((j*91+21*i)%(w-62)),v=y+69+(j*43)%173
  if(v<716)p.rect(u,v,15+j%3*7,9,j%2?'#EDAD64':'#90452D',4)
 }
 p.rect(x-3,y+8,w+6,35,c[6],12)
 for(let j=0;j<Math.floor(w/62);j++)p.ellipse(x+32+j*63,y+35,31,12+(j%3)*6,c[6])
 p.rect(x-6,y,w+12,27,'#65A038',12);p.rect(x-5,y,w+10,15,'#BBD947',7)
 p.rect(x+1,y,w-2,5,'#FFF398',2)
 for(let j=0;j<3;j++){
  const u=x+26+(w-53)*j/2
  p.poly([u-11,y+1,u-18,y-11,u-6,y-6,u,y-17,u+4,y-3,u+15,y-10,u+8,y+1],'#8CBC31')
  if(j===0){p.circle(u-5,y-11,6,paper);p.circle(u-5,y-11,3,gold)}
 }
 if(k==='t'){
  p.rect(m-60,y-6,120,9,'#80332D',4)
  for(let j=-2;j<=2;j++){
   const u=m+j*23
   p.poly([u-13,y,u,y-37,u+13,y],'#913535')
   p.poly([u-10,y-4,u,y-33,u+8,y-4],'#F55038')
   p.poly([u-4,y-21,u,y-33,u+4,y-21],paper)
  }
 }
 if(k==='b')bee(p,hazard(a,g.clock)-g.cam,beeY(a,g.clock),g.frame)
 if(k==='c'||k==='s'){
  const u=x+(k==='c'?130:43),v=y-131,on=i<=g.checkpoint
  p.rect(u-5,v,10,131,'#6A4330',4)
  p.poly([u,v+6,u+88,v+11,u+68,v+32,u+88,v+55,u,v+50],on?coral:pine)
  p.circle(u,v,9,gold);mail(p,u+32,v+29,.77)
  p.rect(u-17,y-11,34,11,'#825136',3)
  if(on)star(p,u+79,v-7+wave(g.frame*.08)*5,10,gold)
 }
 if(k==='f'){
  const u=x+263
  p.rect(u-9,y-99,18,99,'#863C2D');p.rect(u-53,y-151,106,99,ink,26)
  p.rect(u-48,y-147,96,90,coral,24);p.rect(u-48,y-103,96,43,coral,3)
  p.rect(u-35,y-119,70,10,ink,5);mail(p,u,y-84,.81)
  p.line(u+36,y-107,u+36,y-173,ink,6);p.rect(u+34,y-174,38,22,gold,3)
  star(p,u,y-185+wave(g.frame*.08)*6,21,gold)
 }
}
function ribbon(p:any,x:number,y:number,w:number,h:number,c:string){
 p.rect(x,y+5,w,h,'#143C414A',h*.43);p.rect(x,y,w,h,c,h*.43)
}
function heart(p:any,x:number,y:number,c:string){
 p.circle(x-6,y-3,7,c);p.circle(x+6,y-3,7,c);p.poly([x-13,y-1,x+13,y-1,x,y+13],c)
}
function hud(p:any,g:Game){
 ribbon(p,26,22,301,64,ink)
 p.circle(59,54,24,gold);p.text('0'+g.stage,59,54,21,ink)
 p.text(names[g.stage-1],98,53,23,paper,'left')
 p.text(time(g.ticks),304,53,19,'#B3E6D6','right')
 ribbon(p,345,22,499,64,paper)
 for(let i=0;i<5;i++)heart(p,375+i*32,53,i<g.hp?coral:'#D7CEAD')
 p.rect(535,37,2,34,'#DED4AF')
 seal(p,570,53,14,false);p.text(g.local+' / '+g.items.length,598,53,20,ink,'left')
 p.rect(698,37,2,34,'#DED4AF')
 p.text(('00000'+g.score).slice(-5),819,53,26,ink,'right')
 ribbon(p,862,22,390,64,ink)
 p.text('邮路',884,53,18,paper,'left')
 p.rect(937,51,204,6,'#74908A',3)
 const dist=g.tiles[g.tiles.length-1].x+229
 const pos=clamp(g.x/dist,0,1)
 if(pos>.01)p.rect(937,51,204*pos,6,gold,3)
 for(const a of g.tiles)if(a.kind==='c')p.circle(937+204*a.x/dist,54,5,a.x<=g.tiles[g.checkpoint].x?gold:paper)
 mail(p,937+204*pos,54,.65)
 p.text('P 暂停',1230,53,17,paper,'right')
 if(g.noteT){
  ribbon(p,331,632,618,54,ink)
  p.text(g.note,640,658,21,paper)
 }
}
function plaque(p:any,x:number,y:number,w:number,h:number){
 p.rect(x+7,y+12,w,h,'#24373C48',26)
 p.rect(x,y,w,h,ink,26);p.rect(x+5,y+5,w-10,h-10,paper,22)
 for(let i=0;i<Math.floor((w-48)/34);i++){
  p.poly([x+22+i*34,y+21,x+29+i*34,y+11,x+47+i*34,y+11,x+40+i*34,y+21],i%2?coral:pine)
 }
}
function title(p:any,g:Game){
 const t=g.frame
 tree(p,1230,574,146,skies[0],true)
 p.ellipse(982,722,461,193,pine)
 p.ellipse(986,702,462,179,'#76AB37')
 p.ellipse(973,682,459,151,'#AACF43')
 p.ellipse(944,576,145,21,'#57792A88')
 fox(p,950,551+9*wave(t*.042),3.5,1,.7,true,t)
 mail(p,1118,358+16*wave(t*.04),1.87)
 for(let j=0;j<6;j++)star(p,758+j*77,186+(j*83)%275+6*wave(t*.071+j),j%2?14:9)
 for(let j=0;j<11;j++){
  const x=j*131
  p.circle(x,747,78+j%3*12,j%2?'#226B53':'#328449')
  if(j%2===1)fruit(p,x-23,680,20)
 }
 plaque(p,72,95,612,502)
 p.text('A P R I C O T    P O S T',378,166,23,pine)
 p.text('杏风邮路',378,253,91,ink)
 p.rect(144,327,465,2,'#DEC799');fruit(p,379,327,18)
 p.text('小狐邮差，穿过五座果园去送信吧',378,384,26,ink)
 ribbon(p,153,429,448,74,coral);mail(p,205,464,1.03)
 p.text('ENTER    开始投递',403,464,29,'#FFFFFF')
 p.text('每收集 5 枚邮戳，恢复 1 颗爱心',378,548,20,pine)
 ribbon(p,226,624,828,62,ink)
 p.text('A / D  或  ← →  移动       空格  跳跃       空中再按  二段跳       P  暂停',640,654,20,paper)
}
function card(p:any,g:Game){
 const win=g.phase==='win',lose=g.phase==='lose',pause=g.phase==='pause',mailing=g.phase==='mail'
 p.rect(0,0,1280,720,'#102D3866')
 plaque(p,234,94,812,518)
 const hue=lose?'#B84432':pine
 p.circle(412,350,132,lose?'#EED8AD':'#F7D883')
 p.circle(412,350,120,lose?'#F9E6C3':'#FFE9AC')
 p.ellipse(406,467,87,11,'#C6964E66')
 fox(p,414,454,2.24,1,0,!lose&&!pause,g.frame)
 if(!lose)mail(p,505,319+wave(g.frame*.055)*8,1.3)
 for(let i=0;i<5;i++)seal(p,316+i*47,523,15,i<g.stage-(win||mailing?0:1))
 p.text('A P R I C O T   /   0'+g.stage+'    '+names[g.stage-1],770,180,20,hue)
 p.text(win?'五封信都到了':lose?'邮袋落下了':pause?'歇一歇':'本站已送达',770,256,50,ink)
 p.text(pause?'空格起跳，松开后再按可二段跳':lose?'靠近边缘再跳，留一次空中补跳。':letters[g.stage-1],770,324,19,hue)
 p.rect(579,360,381,2,'#D8BB8C')
 p.text('得分  '+g.score+'     用时  '+time(g.ticks),770,396,23,ink)
 p.text('邮戳  '+g.seals+'   /   金色  '+g.rare+'   /   受伤  '+g.deaths,770,440,19,ink)
 ribbon(p,576,487,388,67,lose?pine:coral)
 p.text(mailing?'下一站   '+names[g.stage]+(g.hp<5?'   +1 心':'   满心'):pause?'P    继续投递':'R    返回标题',770,520,23,paper)
}
function paint(p:any,g:Game){
 sky(p,g,g.cam)
 if(g.phase==='title'){title(p,g);return}
 if(g.phase!=='play'){card(p,g);return}
 p.rect(0,295,1280,425,'#FFEFC414')
 g.tiles.forEach((a,i)=>platform(p,a,i,g))
 for(const s of g.items){
  const a=g.tiles[s.tile],x=a.x+s.dx-g.cam,y=a.y+s.dy+wave(g.frame*.07+s.tile)*4
  if(!s.got&&x>=-30&&x<1310){
   seal(p,x,y,s.rare?20:16,s.rare)
   if(s.rare)star(p,x+22,y-17,7+wave(g.frame*.12)*3)
  }
 }
 for(const d of g.dust)p.circle(d.x-g.cam,d.y,Math.min(4,d.t*.55),d.c)
 if(g.jumpFx){
  for(let j=0;j<7;j++)star(p,g.fxX-g.cam+(j-3)*(24-g.jumpFx),g.fxY+wave(j*2)*6,g.jumpFx*.46,j%2?paper:gold)
 }
 const x=g.x-g.cam,y=g.y
 if(g.ground>=0)p.ellipse(x,y+4,28,6,'#4B3F3355')
 if(g.inv||g.freeze)p.circle(x,y-40,47,g.freeze?'#FF663477':g.frame%8<4?'#FFF0A685':'#FFFFFF45')
 fox(p,x,y,.85,g.face,wave(g.clock*.28)*Math.abs(g.vx)/4,g.ground<0,g.frame)
 if(g.ground<0&&g.air)star(p,x-31*g.face,y-56,9,gold)
 for(let j=0;j<9;j++){
  const u=(j*463+g.frame*.82)%1350-35,v=145+j*67+wave(g.frame*.027+j)*18
  p.poly([u-9,v-5,u,v-4,u+10,v+6,u-3,v+3],j%2?'#FFE56A':'#FFF2CF')
 }
 hud(p,g)
}
