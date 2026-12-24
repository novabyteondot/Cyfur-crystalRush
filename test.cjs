const fs=require('fs'),assert=require('node:assert')
eval(fs.readFileSync('docs/engine.js','utf8')+`
let seed=4
Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
for(let n=1;n<=10;n++){
 let wins=0
 for(let game=0;game<40;game++){
 fresh(n);assert(!runs().length);assert(possible())
 let [,m,a,v,b,w]=stages[n-1]
 function count(k,t=1){if(k===a)v-=t;if(k===b)w-=t}
 for(let move=0;move<m+4;move++){
 let best=-1,pair
 for(const i of all)for(const j of near(i))if(i<j&&legal(i,j)){
  swap(i,j)
  const r=runs().flat()
  let score=r.reduce((t,z)=>t+1+5*(ice[z]+chains[z])+near(z).filter(x=>grid[x].k===-1).length*4+4*Number(grid[z].k===a&&v>0||grid[z].k===b&&w>0)+Number(!!grid[z].power)*5+all.filter(x=>grid[x].k===6&&col(x)===col(z)&&x<z).length*6,0)
  if(grid[i].power&&grid[j].power||grid[i].power==='rainbow'||grid[j].power==='rainbow')score+=20
  swap(i,j);if(score>best){best=score;pair=[i,j]}
 }
 let first=[],preferred=[],combo=false
 if(move>=m){
  const target=all.find(i=>ice[i]||chains[i]||grid[i].k===-1||grid[i].k===a&&v>0||grid[i].k===b&&w>0)??20
  first=all.filter(j=>move===m?normal(target)&&grid[j].k===grid[target].k:move===m+1?row(j)===row(target)||col(j)===col(target):target===j)
 }else{
 const [i,j]=pair;swap(i,j);preferred=[j,i];const p=grid[i].power,q=grid[j].power;combo=p&&q||p==='rainbow'||q==='rainbow';if(combo)first=[i,j]
 }
 let chain=0
 while(first.length||runs().length){
  assert(++chain<100);let hit=resolve(runs(),first,preferred,combo);first=[];preferred=[];combo=false
  let cleared=damage(hit,count);count('score',cleared.size*50*chain);fall(cleared,count)
  assert.equal(new Set(grid).size,64)
 }
 if(v<=0&&w<=0){wins++;break}
 if(!possible())remix()
 }
 }
 console.log(n,wins);assert(wins)
}
`)
