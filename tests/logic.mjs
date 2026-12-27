import { Game } from '../reference/assets/Game.ts'
import assert from 'node:assert/strict'
let total=0,passed=0
function check(name,fn){
 total++
 try{fn();passed++;console.log('ok '+total+' - '+name)}
 catch(e){console.log('not ok '+total+' - '+name);console.error(e.stack)}
}
function input(g,k=[]){
 const prev=history.get(g)||[]
 g.step(k,k.filter(key=>!prev.includes(key)))
 history.set(g,k)
}
const history=new WeakMap()
function run(g,n,k=[]){for(let i=0;i<n;i++)input(g,k)}
function start(){let g=new Game();input(g,['Enter']);return g}
function until(g,cond,limit=25000,keys=()=>g.bot()){
 for(let i=0;i<limit&&!cond();i++)input(g,keys())
 assert.ok(cond(),'timed out '+JSON.stringify(g.snapshot()))
}
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' != '+b)
const right=['ArrowRight']
check('title waits for a new Enter edge',()=>{
 const g=new Game();run(g,20,['Space']);g.step(['Enter'],[])
 assert.equal(g.snapshot().shot,'title');input(g,['Enter']);assert.equal(g.phase,'play')
})
check('right acceleration and 4 px/tick cap',()=>{
 const g=start();run(g,3,right);near(g.vx,1.68);near(g.x,94+.56*6);run(g,15,right);near(g.vx,4)
})
check('neutral braking, keyboard aliases and left wall',()=>{
 let g=start();run(g,12,['KeyD']);run(g,7);near(g.vx,0);run(g,120,['KeyA']);near(g.x,16)
})
check('first jump uses semi-implicit gravity and reaches a 148 px apex',()=>{
 let g=start();run(g,1,['Space']);near(g.vy,-10.42);run(g,27,['Space']);near(g.y,550-28*10.8+.38*28*29/2)
 assert.ok(g.air);assert.equal(g.ground,-1)
})
check('held jump cannot repeat, feet land on top on tick 56',()=>{
 let g=start();run(g,55,['KeyW']);assert.ok(g.y<550);input(g,['KeyW']);near(g.y,550);assert.equal(g.ground,0);near(g.vy,0)
})
check('air jump retriggers, third press denied, landing resets',()=>{
 let g=start();input(g,['ArrowUp']);run(g,26);input(g,['Space']);near(g.vy,-9.77);assert.ok(!g.air)
 input(g);input(g,['Space']);near(g.vy,-9.01);run(g,85);assert.ok(g.air);assert.equal(g.ground,0)
})
function edge(){const g=start();until(g,()=>g.ground<0,100,()=>right);return g}
check('coyote tick 7 still grants both jumps',()=>{let g=edge();run(g,6,right);input(g,['Space']);assert.ok(g.air);near(g.vy,-10.42)})
check('coyote tick 8 uses the one remaining air jump',()=>{let g=edge();run(g,7,right);input(g,['Space']);assert.ok(!g.air);near(g.vy,-9.77)})
// The following isolated fixtures exercise boundaries without a full route.
function descending(y){
 let g=start();g.ground=-1;g.air=false;g.coy=0;g.y=y;g.vy=13
 input(g,['Space']);run(g,8);return g
}
check('eight-tick input buffer includes press, expires before tick nine',()=>{
 const a=descending(550-7*13),b=descending(550-8*13)
 assert.ok(a.vy<0);assert.equal(b.ground,0)
})
check('one-way underside never traps upward motion',()=>{
 const g=start();g.ground=-1;g.y=555;g.vy=-9;input(g);near(g.y,546.38);assert.equal(g.ground,-1)
})
check('terminal fall speed and off-edge miss',()=>{
 let g=start();g.x=460;g.ground=-1;g.vy=12.9;input(g);near(g.vy,13);assert.equal(g.ground,-1)
})
check('ordinary seal is worth 100 once even after backtracking',()=>{
 let g=start();run(g,55,right);run(g,50,['KeyA']);run(g,55,right);assert.equal(g.seals,1);assert.equal(g.score,100)
})
check('pause stops physics, pickups and timer, P resumes',()=>{
 const g=start();input(g,['KeyP']);const a=g.snapshot();run(g,90,right);assert.deepEqual(a,g.snapshot())
 input(g,['KeyP']);input(g,right);assert.equal(g.phase,'play');assert.equal(g.ticks,1)
})
check('fall costs one heart, 23 ticks later respawns at start',()=>{
 let g=edge();until(g,()=>g.hp===4,60,()=>right);run(g,22);assert.ok(g.freeze);input(g)
 assert.equal(g.inv,96);assert.equal(g.x,94);assert.equal(g.hp,4)
})
check('checkpoint awards 200 and preserves collected seals on fall',()=>{
 let g=start();until(g,()=>g.checkpoint>0);let a=g.tiles[g.checkpoint]
 assert.equal(g.score,g.seals*100+g.rare*200+200)
 let n=g.seals;until(g,()=>g.freeze>0,200,()=>right);run(g,23)
 assert.equal(g.x,a.x+130);assert.equal(g.seals,n);assert.equal(g.ground,g.checkpoint)
})
check('every fifth seal restores one heart below cap',()=>{
 let g=start();until(g,()=>g.hp===4,250,()=>right);until(g,()=>g.seals===4)
 assert.equal(g.hp,4);until(g,()=>g.seals===5);assert.equal(g.hp,5)
})
function atHazard(g,k){
 const i=g.tiles.findIndex(a=>a.kind===k),a=g.tiles[i]
 g.x=a.x+a.w/2;g.y=a.y;g.vx=g.vy=0;g.last=g.ground=i
}
check('thorn contact, immunity through 95 subsequent ticks and expiry',()=>{
 const g=start();atHazard(g,'t');input(g);assert.equal(g.hp,4);run(g,23)
 atHazard(g,'t');run(g,95);assert.equal(g.hp,4);input(g);assert.equal(g.hp,3)
})
check('bee hitbox follows moving enemy',()=>{
 const g=start();until(g,()=>g.stage===3);atHazard(g,'b')
 until(g,()=>g.hp<5,180,()=>[]);assert.ok(g.note.includes('蜜蜂'))
})
check('horizontal and vertical carriers keep rider attached while idle',()=>{
 const g=start()
 for(const kind of ['h','v']){
  until(g,()=>g.ground>=0&&g.tiles[g.ground].kind===kind)
  run(g,7);near(g.vx,0)
  const a=g.tiles[g.ground],x=g.x-a.x,base=kind==='h'?a.baseX:a.baseY,arr=[]
  for(let i=0;i<228;i++){input(g);near(g.x-a.x,x);near(g.y,a.y);arr.push((kind==='h'?a.x:a.y)-base)}
  near(Math.max(...arr),kind==='h'?44:48);near(Math.min(...arr),kind==='h'?-44:-48)
 }
})
check('walk only loses, end is stable, R resets all progress',()=>{
 const g=start();until(g,()=>g.phase==='lose',900,()=>right)
 assert.equal(g.hp,0);assert.equal(g.deaths,5);assert.equal(g.snapshot().shot,'lose')
 const s=g.snapshot();run(g,30,['Enter']);assert.deepEqual(g.snapshot(),s)
 input(g,['KeyR']);assert.deepEqual(g.snapshot(),new Game().snapshot())
})
check('bot and draw are observational, no key injection via snapshot',()=>{
 const g=start();run(g,29,right);let a=JSON.stringify(g)
 assert.deepEqual(g.bot(),g.bot());g.draw(new Proxy({},{get:()=>()=>{}}));g.snapshot().hp=0
 assert.equal(JSON.stringify(g),a)
})
const winner=new Game(),shots=new Set(),maps=new Map(),visited=new Set()
let maxShapes=0,maxLabels=0,shapes=0,labels=0
const p={}
for(const k of ['rect','circle','ellipse','line','poly','text'])p[k]=(...args)=>{
 if(k==='text')labels++;else shapes++
 for(const a of args.flat())if(typeof a==='number'&&!Number.isFinite(a))throw Error('non-finite '+k)
 if(k==='poly')assert.ok(args[0].length>=6&&args[0].length%2===0)
}
check('title to five deliveries via key edges only, within 5–15 min',()=>{
 const g=winner
 for(let i=0;i<=54000;i++){
  const s=g.snapshot();shots.add(s.shot)
  if(!maps.has(g.stage))maps.set(g.stage,[g.tiles,g.items])
  if(s.ground>=0)visited.add(s.stage+'-'+s.ground)
  if(i%12===0||s.shot){
   shapes=labels=0;g.draw(p);maxShapes=Math.max(shapes,maxShapes);maxLabels=Math.max(labels,maxLabels)
  }
  if(g.phase==='win'||g.phase==='lose')break
  input(g,g.bot())
 }
 assert.equal(g.phase,'win');assert.equal(g.stage,5);assert.ok(g.ticks>=18000&&g.ticks<=54000)
})
check('five distinct ordered layouts, exits and checkpoint spacing',()=>{
 assert.equal(maps.size,5)
 for(const [level,[tiles,items]] of maps){
  assert.equal(tiles.length,[17,22,26,30,35][level-1]);assert.equal(tiles[0].kind,'s');assert.equal(tiles.at(-1).kind,'f')
  assert.ok(tiles.filter(a=>a.kind==='c').length>=2)
  for(const [i,a] of tiles.entries()){
   assert.ok(a.w>=185&&a.baseY>=320&&a.baseY<=550)
   if(i)assert.ok(a.baseX>tiles[i-1].baseX+tiles[i-1].w)
   assert.ok(visited.has(level+'-'+i))
  }
  assert.ok(items.every(s=>tiles[s.tile]&&s.dy<0))
 }
})
check('all seals reachable, no damage and score reconciles from design',()=>{
 const {seals,rare,deaths,score}=winner
 assert.equal(seals,18+23+32+33+41);assert.equal(rare,4+5+10+8+12)
 assert.equal(deaths,0);assert.equal(score,(seals-rare)*100+rare*300+(2+3+3+4+5)*200+5*(500+5*100))
})
check('all shot tags seen and sampled draws within budgets',()=>{
 for(const tag of ['title','orchard','double','letter','ferry','bees','lift','sunset','win'])assert.ok(shots.has(tag),tag)
 assert.ok(maxShapes>100&&maxShapes<500&&maxLabels>0&&maxLabels<50)
})
check('independent replay matches end snapshot exactly',()=>{
 const g=new Game();until(g,()=>g.phase==='win');assert.deepEqual(g.snapshot(),winner.snapshot())
})
check('win to title to fresh playable route',()=>{
 input(winner,['KeyR']);assert.equal(winner.phase,'title');input(winner,['Enter']);assert.deepEqual(winner.snapshot(),start().snapshot())
})
console.log(JSON.stringify({passed,total}))
if(passed!==total)process.exitCode=1
