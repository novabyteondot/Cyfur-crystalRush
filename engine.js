const stages=[
 ['Sunny Landing',20,0,9,2,8,'Swap neighboring gems to line up three of a kind. Collect hearts and emeralds.'],
 ['Clover Grove',19,1,12,'ice',8,'Match gems on frozen tiles to melt the ice.'],
 ['Briar Bend',21,3,14,'chain',8,'Chained gems stay put. Match them in place to unlock them.'],
 ['Stone Falls',22,4,15,'rock',6,'Break stones by matching beside them twice.'],
 ['River Run',23,5,13,'cargo',2,'Clear a path below each pearl to drop it through the bottom.'],
 ['Mistwood',21,'ice',12,'chain',10,'Melt the ice twice and free all the chained gems.'],
 ['Glacier Gate',24,'rock',8,'cargo',3,'Break the stone barriers and guide all three pearls down.'],
 ['Frostbite Peak',22,'ice',18,'score',4800,'Clear double ice and build cascades for bonus points.'],
 ['Ember Ridge',22,'rock',10,'chain',10,'Use power combos to smash the volcanic ridge.'],
 ['Temple Guardian',26,'hp',115,0,18,'Clear gems to attack. The guardian locks tiles every four moves. Collect hearts too!']
]
const all=Array.from({length:64},(_,i)=>i),col=i=>i%8,row=i=>i>>3,step=850/8,X=i=>(col(i)+.5)*step,Y=i=>(row(i)+.5)*step
let grid=[],ice=[],chains=[],level,colors
const random=()=>Math.floor(Math.random()*colors),gem=(k=random(),power='')=>({k,power})
const near=i=>[i-1,i+1,i-8,i+8].filter(j=>j>=0&&j<64&&Math.abs(col(i)-col(j))<2)
const free=i=>grid[i].k>=0&&!chains[i],normal=i=>grid[i].k>=0&&grid[i].k<6
function swap(a,b){[grid[a],grid[b]]=[grid[b],grid[a]]}
function runs(){
 let result=[]
 for(const d of [1,8])for(let n=0;n<8;n++){
  let line=[]
  for(let j=0;j<=8;j++){
   let i=(d===1?8*n:n)+j*d
   if(j===8||!normal(i)||line.length&&grid[i].k!==grid[line[0]].k){
    if(line.length>=3)result.push(line)
    line=[]
   }
   if(j<8&&normal(i))line.push(i)
  }
 }
 return result
}
function legal(a,b){
 if(!free(a)||!free(b))return false
 const p=grid[a].power,q=grid[b].power
 if(p&&q||p==='rainbow'&&normal(b)||q==='rainbow'&&normal(a))return true
 swap(a,b);let valid=runs().some(l=>l.includes(a)||l.includes(b));swap(a,b);return valid
}
function possible(){
 for(const i of all)for(const j of near(i))if(i<j&&legal(i,j))return [i,j]
}
function remix(){
 const powers=grid.map(g=>g.power)
 for(let attempt=0;attempt<500;attempt++){
  for(const i of all)if(normal(i)){
   do{grid[i]=gem(random(),powers[i])}
   while(col(i)>1&&grid[i].k===grid[i-1].k&&grid[i].k===grid[i-2].k||i>15&&grid[i].k===grid[i-8].k&&grid[i].k===grid[i-16].k)
  }
  if(possible())return
 }
 throw Error('No available swap')
}
function fresh(n){
 level=n;colors=n<=4?5:6;grid=all.map(()=>gem(0));chains=all.map(()=>0);ice=all.map(()=>0)
 const put=(list,k)=>list.forEach(i=>grid[i]=gem(k))
 if([3,5,8,9].includes(n))put([0,7,56,63],-2)
 if(n===8)put([1,6,8,15,48,55,57,62],-2)
 if(n===10)put([0,1,6,7,8,15],-2)
 if(n===4)put([18,21,27,28,42,45],-1)
 if(n===7)put([24,25,27,30,33,36,38,39],-1)
 if(n===9)put([17,18,21,22,27,28,41,42,45,46],-1)
 if(n===5)put([2,5],6)
 if(n===7)put([1,4,6],6)
 for(const g of grid)if(g.k===-1)g.dur=2
 if(n===2)[18,19,20,21,42,43,44,45].forEach(i=>ice[i]=1)
 if(n===3)[18,19,20,21,42,43,44,45].forEach(i=>chains[i]=1)
 if(n===6||n===9)[10,11,12,13,26,29,50,51,52,53].forEach(i=>chains[i]=1)
 if(n===6)[17,18,21,22,27,28,35,36,41,42,45,46].forEach(i=>ice[i]=2)
 if(n===8)[10,13,17,18,21,22,26,27,28,29,34,35,36,37,42,45,50,53].forEach(i=>ice[i]=2)
 remix();grid[20].power='row'
 if(n>=4)grid[19].power='bomb'
}
function resolve(lines,initial,preferred,combo){
 const hit=new Set([...lines.flat(),...initial]),powers=new Map(),used=new Set()
 const stripe=(i,v)=>all.forEach(j=>{if(v?col(i)===col(j):row(i)===row(j))hit.add(j)})
 const blast=(i,r)=>all.forEach(j=>{if(Math.abs(row(i)-row(j))<=r&&Math.abs(col(i)-col(j))<=r)hit.add(j)})
 if(combo){
  let [a,b]=preferred,p=grid[a].power,q=grid[b].power
  used.add(a);used.add(b);hit.add(a);hit.add(b)
  if(p==='rainbow'||q==='rainbow'){
   const other=p==='rainbow'?b:a,kind=grid[other].power
   for(const i of all)if(kind==='rainbow'||grid[i].k===grid[other].k){
    hit.add(i);if(kind&&kind!=='rainbow'&&!grid[i].power)grid[i].power=kind
   }
  }else if(p==='bomb'&&q==='bomb')blast(a,2)
  else if(p==='bomb'||q==='bomb')all.forEach(i=>{if(Math.abs(col(i)-col(a))<2||Math.abs(row(i)-row(a))<2)hit.add(i)})
  else{stripe(a,true);stripe(a,false)}
 }
 const seen=new Set()
 for(const l of lines){
  const cross=l.find(i=>seen.has(i));l.forEach(i=>seen.add(i))
  const i=cross??preferred.find(j=>l.includes(j))??l[Math.floor(l.length/2)]
  if((l.length>=4||cross!==undefined)&&!grid[i].power&&!chains[i]&&!combo){
   if(powers.get(i)!=='rainbow')powers.set(i,l.length>=5?'rainbow':cross!==undefined?'bomb':l[1]-l[0]===1?'row':'column')
  }
 }
 for(const i of hit){
  if(used.has(i))continue
  const {k,power:p}=grid[i]
  if(p==='bomb')blast(i,1)
  if(p==='column'||p==='row')stripe(i,p==='column')
  if(p==='rainbow')for(const j of all)if(grid[j].k===k)hit.add(j)
 }
 for(const [i,p] of powers){hit.delete(i);grid[i].power=p}
 return hit
}
function damage(hit,count){
 const stones=new Set(),cleared=new Set()
 for(const i of hit){
  if(grid[i].k===-1)stones.add(i)
  if(!normal(i))continue
  for(const j of near(i))if(grid[j].k===-1)stones.add(j)
  if(ice[i]&&!--ice[i])count('ice')
  if(chains[i]){chains[i]=0;count('chain')}
  cleared.add(i);count(grid[i].k);count('hp')
 }
 for(const i of stones)if(--grid[i].dur===0){cleared.add(i);count('rock')}
 return cleared
}
function fall(hit,count){
 const from=all.map(()=>0)
 for(let x=0;x<8;x++){
  let dest=x+56
  for(let i=dest;i>=0;i-=8){
   if(hit.has(i))continue
   if(!free(i)){while(dest>i){grid[dest]=gem();from[dest]=-1;dest-=8}dest=i-8;continue}
   if(grid[i].k===6&&dest>=56){count('cargo');continue}
   grid[dest]=grid[i];from[dest]=(i-dest)/8;dest-=8
  }
  let offset=-row(dest)-1
  for(;dest>=0;dest-=8){grid[dest]=gem();from[dest]=offset}
 }
 return from
}
