// Run in the order root. No state patching, time scaling or external packages.
import { Game } from '../reference/assets/Game.ts'
import { writeFileSync } from 'node:fs'
function trial(strategy,seed){
 let n=seed>>>0
 const random=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296)
 const g=new Game(),shots={},stages=[],edges=[]
 let prev=[],frames=0,change='',landing='',delay=0,second=0
 for(;frames<42000;frames++){
  const s=g.snapshot()
  if(s.shot&&!(s.shot in shots))shots[s.shot]=frames
  if(s.phase==='win'||s.phase==='lose')break
  let k=g.bot()
  if(s.phase==='play'){
   if(strategy==='walk')k=['ArrowRight']
   if(strategy==='single'&&s.ground<0)k=k.filter(x=>x!=='Space')
   if(strategy==='observe'||strategy==='late'){
    const key=s.stage+'-'+s.ground+'-'+s.deaths
    if(s.ground>=0&&landing!==key){
     landing=key
     delay=Math.floor(random()*64)
     second=Math.floor(random()*(strategy==='observe'?5:17))
    }
    if(s.ground>=0&&delay>0){k=[];delay--}
    if(s.ground<0&&k.includes('Space')&&second>0){second--;k=k.filter(x=>x!=='Space')}
   }
  }
  if(!stages.some(row=>row.stage===s.stage))stages.push({stage:s.stage,frame:frames})
  if(s.stage===1&&strategy==='route'&&k.join()!=change){edges.push([frames,...k]);change=k.join()}
  g.step(k,k.filter(x=>!prev.includes(x)));prev=k
 }
 const {phase,stage,score,hp,ticks,seals,rare,deaths}=g.snapshot()
 return {strategy,seed,phase,stage,frames,ticks,score,hp,seals,rare,deaths,...(strategy==='route'?{shots,stages,firstStageInputs:edges}:{})}
}
const rows=['route','walk','single','observe','late'].flatMap(strategy=>
 (['observe','late'].includes(strategy)?[17,42,93,15442,2026,811]:[0]).map(seed=>trial(strategy,seed)))
const output=JSON.stringify({hz:60,cap:42000,rows},null,2)
if(process.argv.includes('--save'))writeFileSync(new URL('./strategy.json',import.meta.url),output+'\n')
for(const {shots,stages,firstStageInputs,...row} of rows)console.log(JSON.stringify(row))
