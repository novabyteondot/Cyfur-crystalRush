const fs=require('fs'),assert=require('node:assert')
let seed=42
Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const noop=()=>{},node=()=>({style:{setProperty:noop},setAttribute:noop,appendChild:e=>e,addEventListener:noop,append:noop,replaceChildren:noop,classList:{toggle:noop,remove:noop,add:noop},getContext:()=>({}),insertBefore:noop,firstChild:{append:noop},decode:()=>new Promise(noop),querySelector:node})
const document={querySelector:node,createElement:node,querySelectorAll:()=>[],addEventListener:noop},localStorage={getItem:()=>null,setItem:noop},window={},innerHeight=900,innerWidth=500,mascot=noop,Audio=function(){}
let source=fs.readFileSync('docs/engine.js','utf8')+'\n'+fs.readFileSync('docs/game.js','utf8')
source=source.replace('const tween=','let tween=')
eval(source+`
;(async()=>{
 tween=async()=>{};paint=beam=pop=celebrate=()=>{}
 let results=[]
 for(let n=1;n<=10;n++){
  let won=false
  for(let t=0;t<40&&!won;t++){
   start(n)
   for(let turns=0;turns<55&&!paused;turns++){
    let pair,best=-1
    for(const i of all)for(const j of near(i))if(i<j&&legal(i,j)){
     swap(i,j)
     let weight=runs().flat().reduce((s,z)=>s+1+4*(ice[z]+chains[z])+near(z).filter(x=>grid[x].k===-1).length*4+4*Number(targets.some(([k,v])=>k===grid[z].k&&v))+Number(!!grid[z].power)*6+all.filter(x=>grid[x].k===6&&col(x)===col(z)&&x<z).length*7,0)
     if(grid[j].power&&grid[i].power||grid[i].power==='rainbow'||grid[j].power==='rainbow')weight+=20
     swap(i,j);if(weight>best){best=weight;pair=[i,j]}
    }
    assert(pair)
    const pearl=grid.findIndex(g=>g.k===6)
    if(pearl>=0&&stock[1]){tool=1;await play(pearl)}
    else if(energy===36){tool=4;await play(all.find(i=>chains[i]||ice[i]||grid[i].k===-1)??27)}
    else await play(...pair)
    assert(!runs().length);assert.equal(new Set(grid).size,64)
   }
   won=!!save.stars[n]
  }
  assert(won,'level '+n);results.push(n)
 }
 console.log('Won actual game logic for stages',results)
 for(const p of ['row','bomb','rainbow','column'])for(const q of ['row','bomb','rainbow','column']){
  start(1);grid[18].power=p;grid[19].power=q;await play(18,19);assert(score>=400)
 }
 start(1);const m=moves
 for(let i=0;i<3;i++){tool=i;await play(5);assert.equal(moves,m)}
 await shuffle();assert(possible())
 console.log('16 combos plus boosters passed')
 clearHint();clearTimeout(timer)
})().catch(e=>{console.error(e);process.exit(1)})
`)
