const $=s=>document.querySelector(s),main=$('main'),board=$('#board'),cover=$('#cover'),fx=$('#effects').getContext('2d')
let view,moves,targets,stock,selected=-1,tool=-1,busy=false,paused=false,drag=null,timer,hintTimer,energy=0
const cells=all.map(()=>$('#cells').appendChild(document.createElement('i')))
const names=['Hammer','Rocket','Prism','Shuffle'],descriptions=['Tap a crystal to break it','Tap to clear a row and column','Tap a color to clear it','Shuffle']
const tools=names.map((name,i)=>{
 const b=document.createElement('button'),x=[66,268,473,677][i]
 b.className='tool';b.style.left=x+'px';b.style.backgroundPosition=-x+'px -1410px';b.title=name;b.setAttribute('aria-label',name);b.innerHTML='<span></span>';$('#game').insertBefore(b,$('#toast'))
 b.onclick=()=>{
  if(busy||paused||drag||!stock[i])return
  clearHint();selected=-1
  if(i===3){stock[i]--;tool=-1;shuffle();return}
  tool=tool===i?-1:i;hud();if(tool<0)hint();message(tool<0?'Cancelled':descriptions[i]);paint()
 }
 return b
})
function message(s,ms=1450){const t=$('#toast');clearTimeout(timer);t.textContent=s;t.style.display='block';timer=setTimeout(()=>t.style.display='none',ms)}
function hud(){
 $('#guardian').hidden=level!==10
 $('#charge span').textContent=energy>=36?'READY':energy+'/36'
 $('#charge').style.setProperty('--power',(energy/36*100)+'%')
 $('#charge').classList.toggle('ready',energy>=36)
 cells.forEach((c,i)=>{c.classList.toggle('hole',grid[i].k===-2);c.classList.toggle('exit',row(i)===7&&free(i)&&targets.some(t=>t[0]==='cargo'&&t[1]))})
 $('#points').textContent='★ '+score
 $('#boss').style.display=level===10?'block':'none'
 $('#boss b').style.width=(targets[0][1]/115*100)+'%'
 $('#boss span').textContent='Guardian  '+targets[0][1]+' HP'
 $('#moves').textContent=moves;$('#moves').style.color=moves<=4?'#ff9579':''
 $('#level').textContent='LEVEL '+level
 document.querySelectorAll('.goal').forEach((el,i)=>{
  const [k,v]=targets[i];el.replaceChildren(view.textures[k]||document.createTextNode(symbols[k]),document.createTextNode(v||'✓'))
 })
 tools.forEach((b,i)=>{b.firstChild.textContent=stock[i];b.disabled=!stock[i];b.classList.toggle('on',i===tool)})
 cells.forEach((c,i)=>c.classList.toggle('pick',i===selected))
}
function clearHint(){clearTimeout(hintTimer);cells.forEach(c=>c.classList.remove('hint'))}
function hint(){clearHint();hintTimer=setTimeout(()=>{if(save.hints&&!busy&&!paused&&tool<0&&selected<0)possible()?.forEach(i=>cells[i].classList.add('hint'))},5500)}
function paint(mod=()=>{}){
 fx.clearRect(0,0,850,850)
 const items=grid.map(({k,power},i)=>{
  const o={k,x:X(i),y:Y(i),s:i===selected?1.09:1,z:i===selected?35:0,ry:i===selected?.24:0};mod(o,i)
  overlay(o,i,power)
  if(power){
   fx.save();fx.translate(o.x,o.y);fx.scale(o.s,o.s);fx.rotate(power==='column'?Math.PI/2:power==='rainbow'?-.57:0)
   fx.strokeStyle='#fffbe2';fx.shadowColor='#ffae00';fx.shadowBlur=9;fx.lineWidth=4
   fx.beginPath();fx.ellipse(0,0,50,15,0,0,Math.PI*2);fx.stroke()
   if(power==='bomb'){fx.strokeStyle='#ff5438';fx.lineWidth=7;fx.beginPath();fx.arc(0,0,46,0,7);fx.stroke()}
   if(power==='rainbow'){fx.strokeStyle='#ff64e7';fx.rotate(1.2);fx.stroke()}
   fx.restore()
  }
  return o
 })
 view.paint(items)
}
const tween=(ms,draw)=>new Promise(resolve=>{
 if(quiet?.matches)ms*=.28;else if(save.fast)ms*=.42
 const start=performance.now()
 function frame(now){let t=Math.max(0,Math.min(1,(now-start)/ms));draw(t);if(t<1)requestAnimationFrame(frame);else resolve()}
 requestAnimationFrame(frame)
})
function exchange(a,b){return tween(160,t=>paint((o,i)=>{
 if(i!==a&&i!==b)return
 let j=i===a?b:a,u=t*t*(3-2*t);o.x+=(X(j)-o.x)*u;o.y+=(Y(j)-o.y)*u;const arc=Math.sin(t*Math.PI);o.ry=.55*arc;o.z=i===a?40:0;o.s+=arc*(i===a?.12:-.14);if(row(a)===row(b))o.y+=arc*(i===a?-17:17);else o.x+=arc*(i===a?17:-17)
}))}
function count(k,n=1){for(const target of targets)if(target[0]===k)target[1]=Math.max(0,target[1]-n)}
const quiet=window.matchMedia?.('(prefers-reduced-motion: reduce)')
const hues=['#ff4860','#55edff','#94ff39','#ffe141','#ff9d31','#df7dff']
function bounce(el,delay=0){
 if(!el?.animate||quiet?.matches)return
 el.animate([{scale:'1'},{scale:'1.13',offset:.36},{scale:'.97',offset:.76},{scale:'1'}],{duration:230,delay})
}
function feedback(hit,points,chain,before){
 if(!board.animate||quiet?.matches||!hit.size)return
 const pace=save.fast?.45:1
 const fly=(el,frames,time,delay=0)=>{
  el.classList.add('flight');$('#game').append(el)
  const a=el.animate(frames,{duration:time*pace,delay:delay*pace,fill:'both'})
  a.onfinish=a.oncancel=()=>el.remove()
 }
 const cellsHit=[...hit]
 const x=46+X(cellsHit[0]),y=494+Y(cellsHit[0])
 const label=document.createElement('b')
 label.textContent=(chain>1?'×'+chain+'  ':'')+'+'+points
 label.style.left=Math.max(190,Math.min(750,x))+'px';label.style.top=y+'px'
 fly(label,[{opacity:0,transform:'translate(-50%,-30%) scale(.55)'},{opacity:1,transform:'translate(-50%,-90%) scale(1.12)',offset:.26},{opacity:1,transform:'translate(-50%,-120%)',offset:.62},{opacity:0,transform:'translate(-50%,-170%) scale(.9)'}],510)
 bounce($('#points'))
 document.querySelectorAll('.goal').forEach((el,j)=>{
  const [kind,left]=targets[j],diff=before[j]-left
  if(diff<=0)return
  const gems=cellsHit.filter(i=>grid[i].k===kind).slice(0,Math.min(3,diff))
  gems.forEach((i,n)=>{
   const c=document.createElement('canvas');c.width=c.height=100
   c.getContext('2d').drawImage(view.textures[kind],0,0)
   const dx=781-(46+X(i)),dy=293+j*70-(494+Y(i))
   c.style.left=X(i)-4+'px';c.style.top=444+Y(i)+'px'
   const frames=Array.from({length:13},(_,s)=>{
    const t=s/12,u=t*t,arc=4*t*(1-t)
    return {transform:'translate('+(dx*u+arc*dx*.33)+'px,'+(dy*u-arc*106)+'px) scale('+(1-.49*u)+') rotate('+(arc*20)+'deg)',opacity:s===12?0:1}
   })
   fly(c,frames,365,55+n*32)
  })
  bounce(el,gems.length?367*pace:90)
 })
}
function burst(particles,lines,t){
 if(quiet?.matches)return
 fx.save()
 fx.globalAlpha=Math.min(1,(1-t)*2)
 for(const [x,y,p] of lines){
  fx.save();fx.translate(x,y);fx.strokeStyle='#fff4ad';fx.lineWidth=14*(1-t)+2;fx.shadowColor='#ff8716';fx.shadowBlur=12
  if(p==='column')fx.rotate(Math.PI/2)
  fx.beginPath()
  if(p==='bomb'||p==='rainbow')fx.arc(0,0,30+150*t,0,Math.PI*2)
  else{fx.moveTo(-820*t,0);fx.lineTo(820*t,0)}
  fx.stroke();fx.restore()
 }
 for(const [x,y,a,r,color] of particles){
  const d=r*(1-(1-t)**2),cx=x+d*Math.cos(a),cy=y+d*Math.sin(a)+22*t*t
  const w=10*(1-t*t)
  fx.fillStyle=color;fx.beginPath()
  for(let k=0;k<8;k++){
   const rad=k%2?w*.3:w,theta=a+k*Math.PI/4+t*2
   fx.lineTo(cx+Math.cos(theta)*rad,cy+Math.sin(theta)*rad)
  }
  fx.closePath();fx.fill()
 }
 fx.restore()
}

async function drop(hit,chain){
 const before=targets.map(t=>t[1])
 hit=damage(hit,count)
 const points=hit.size*50*chain;score+=points;count('score',points)
 energy=Math.min(36,energy+hit.size);pop();window.reactUntil=performance.now()+750
 const particles=[],lines=[]
 for(const i of hit){
  const {power,k}=grid[i]
  if(power&&lines.length<6)lines.push([X(i),Y(i),power])
  for(let n=0;n<(hit.size>20?4:8);n++)particles.push([X(i),Y(i),n*2.4+i,44+(i*13+n*37)%63,n%2?hues[k]||'#ffe8ac':'#fffbe0'])
 }
 hud();feedback(hit,points,chain,before)
 await tween(215,t=>{
  paint((o,i)=>{if(hit.has(i)){o.s=Math.max(.001,1+.24*Math.sin(t*5)-t*t);o.rx=t*1.4}})
  burst(particles,lines,t)
 })
 const from=fall(hit,count)
 await tween(310,t=>paint((o,i)=>{
  if(!from[i])return
  const delay=quiet?.matches?0:(col(i)%3)*.035+(7-row(i))*.009
  const u=Math.max(0,(t-delay)/(1-delay))
  const spring=quiet?.matches?0:Math.sin(Math.PI*Math.max(0,(u-.69)/.31))
  o.y+=step*from[i]*Math.max(0,1-(u/.69)**2)-13*spring
  o.rx=.38*(1-u);o.s=1+.065*spring
 }))
}
async function play(a,b){
 if(busy||paused)return
 busy=true;clearHint();selected=-1;let initial=[],priority=[],combo=false
 if(tool>=0){
  if(grid[a].k===-2||tool===2&&!normal(a)||tool===0&&grid[a].k===6){busy=false;message('Choose a gem');return}
  const power=tool;beam(a);if(tool===4)energy=0;else stock[tool]--;tool=-1;$('#toast').style.display='none'
  initial=all.filter(i=>power===4?Math.abs(row(i)-row(a))<=1&&Math.abs(col(i)-col(a))<=1:power===0?i===a:power===1?row(i)===row(a)||col(i)===col(a):grid[i].k===grid[a].k)
 }else{
  hud();await exchange(a,b);swap(a,b);priority=[b,a]
  const p=grid[a].power,q=grid[b].power
  combo=!!((p&&q)||(p==='rainbow'&&normal(b))||(q==='rainbow'&&normal(a)))
  if(combo)initial=[a,b]
  if(!combo&&!runs().length){await exchange(a,b);swap(a,b);busy=false;paint();hint();return}
  moves--
 }
 let chain=0
 while(initial.length||runs().length){
  const hit=resolve(runs(),initial,priority,combo);combo=false;initial=[];priority=[]
  if(chain>0||hit.size>=4)celebrate();if(++chain>1)message('Cascade ×'+chain,790)
  await drop(hit,chain)
 }
 if(level===10&&b!==undefined&&moves%4===2&&targets[0][1]>0){
  const candidates=all.filter(i=>normal(i)&&!grid[i].power&&!chains[i])
  for(let j=0;j<2&&candidates.length;j++){
   const i=candidates.splice(Math.floor(Math.random()*candidates.length),1)[0]
   chains[i]=1
   if(!possible())chains[i]=0
  }
  message('Guardian cast chains!')
 }
 busy=false;paint();hud();checkpoint()
 if(targets.every(t=>!t[1]))return finish(true)
 if(!moves)return finish(false)
 if(!possible()){message('New crystals!');return shuffle()}
 hint()
}
async function shuffle(){
 busy=true;hud();clearHint()
 await tween(160,t=>paint(o=>o.s=1-t*.98))
 remix();checkpoint()
 await tween(230,t=>paint(o=>{o.s=t;o.ry=1-t}))
 busy=false;hint()
}
function modal(title,body,actions){
 paused=true;drag=null;clearHint();$('#toast').style.display='none'
 for(const id of ['game','home','atlas','options'])$('#'+id).inert=true;cover.style.display='flex';cover.innerHTML='<article><small>CYFUR · CRYSTAL RUSH</small><h1>'+title+'</h1>'+body+'</article>'
 for(const [label,fn] of actions){const b=document.createElement('button');b.textContent=label;b.onclick=fn;cover.firstChild.append(b)}
}
function resume(){$('#game').inert=false;paused=false;cover.style.display='none';hint()}
function cell(e){
 const r=board.getBoundingClientRect(),x=Math.floor(8*(e.clientX-r.left)/r.width),y=Math.floor(8*(e.clientY-r.top)/r.height)
 return Math.min(x,y)<0||Math.max(x,y)>7?-1:y*8+x
}
board.onpointerdown=e=>{
 if(busy||paused||drag||cell(e)<0)return
 if(tool<0&&!free(cell(e)))return
 window.lookAt=(col(cell(e))-3.5)/3.5;clearHint();board.setPointerCapture(e.pointerId);drag={id:e.pointerId,a:cell(e),x:e.clientX,y:e.clientY}
}
function gesture(e,end){
 if(!drag||drag.id!==e.pointerId)return
 const {a,x,y}=drag,dx=e.clientX-x,dy=e.clientY-y
 if(Math.max(Math.abs(dx),Math.abs(dy))>board.getBoundingClientRect().width*.04&&tool<0){
  drag=null;let b=a+(Math.abs(dx)>Math.abs(dy)?Math.sign(dx):8*Math.sign(dy))
  if(b>=0&&b<64&&free(b)&&Math.abs(col(a)-col(b))<=1)play(a,b);else hint()
 }else if(end){
  drag=null
  if(tool>=0)return play(a)
  if(selected>=0&&Math.abs(col(a)-col(selected))+Math.abs(row(a)-row(selected))===1)return play(selected,a)
  selected=selected===a?-1:a;hud();paint();hint()
 }
}
board.onpointermove=e=>gesture(e,false);board.onpointerup=e=>gesture(e,true);board.onpointercancel=()=>{drag=null;hint()}
$('#pause').onclick=pause;$('#level').onclick=()=>{if(!paused&&!busy&&!drag)map()}
// Keep the full playfield inside the visible, unobstructed part of a phone.
const screenBox=$('#screen'),safeBox=$('#safe')
function resize(){
 const v=window.visualViewport
 const w=Math.min(innerWidth,v?.width||innerWidth),h=Math.min(innerHeight,v?.height||innerHeight)
 if(!w||!h)return
 Object.assign(screenBox.style,{width:w+'px',height:h+'px',left:(v?.offsetLeft||0)+'px',top:(v?.offsetTop||0)+'px'})
 const usableW=safeBox.clientWidth||w,usableH=safeBox.clientHeight||h
 const margin=Math.min(w,h)<=600?.045:.012
 const fit=Math.min(usableW/941,usableH/1672)*(1-2*margin)
 main.style.setProperty('--scale',fit)
}
window.onresize=resize
window.visualViewport?.addEventListener('resize',resize)
window.visualViewport?.addEventListener('scroll',resize)
window.addEventListener?.('pageshow',resize)
if(window.ResizeObserver)new ResizeObserver(resize).observe(safeBox)
resize()
function celebrate(win=false){
 if(quiet?.matches)return
 const colors=['#ffdb43','#8ffaff','#ff88ca','#fff']
 for(let i=0;i<(win?55:7);i++){
  const p=document.createElement('span');p.className='spark';p.textContent=win?'◆':'✦'
  p.style.left=(win?Math.random()*890:485+Math.random()*95)+'px'
  p.style.top=(win?-60:275+Math.random()*86)+'px'
  p.style.color=colors[i%4];if(win)p.style.zIndex=10;main.append(p)
  p.animate([{opacity:0,transform:'scale(.3)'},{opacity:1,offset:.22},{opacity:0,transform:'translate('+((Math.random()-.5)*190)+'px,'+(win?1780:-155)+'px) rotate(360deg)'}],{duration:win?1900:800,delay:i*(win?15:60)}).onfinish=()=>p.remove()
 }
}
function beam(a){
 const bolt=document.createElement('div'),x=46+X(a)-741,y=494+Y(a)-138
 bolt.style.cssText='pointer-events:none;left:741px;top:138px;background:#e0ffff;box-shadow:0 0 16px 7px #00eaff;width:'+Math.hypot(x,y)+'px;height:6px;transform-origin:left;rotate:'+Math.atan2(y,x)+'rad'
 main.append(bolt)
 bolt.animate([{transform:'scaleX(0)'},{transform:'scaleX(1)',offset:.55},{opacity:0}],300).onfinish=()=>bolt.remove()
}
const symbols={hp:'♥',ice:'❄',chain:'⛓',rock:'◆',cargo:'◉',score:'★'}
function overlay(o,i,power){
 const {x,y,k,s}=o
 fx.save();fx.translate(x,y);fx.scale(s,s);fx.textAlign='center';fx.textBaseline='middle'
 if(k===6||k===-1){
  let g=fx.createRadialGradient(-14,-18,5,0,0,45)
  g.addColorStop(0,'white');g.addColorStop(.42,k===6?'#ffdeff':'#8b98b0');g.addColorStop(1,k===6?'#a95ce6':'#303951')
  fx.fillStyle=g;fx.beginPath()
  if(k===6)fx.arc(0,0,38,0,7)
  else fx.roundRect(-42,-42,84,84,14)
  fx.fill();fx.strokeStyle=k===6?'#ffe485':'#a6b6cb';fx.lineWidth=6;fx.stroke()
  if(k===-1&&grid[i].dur<2){fx.strokeStyle='#22283d';fx.beginPath();fx.moveTo(0,-42);fx.lineTo(-15,4);fx.lineTo(9,4);fx.lineTo(-6,42);fx.stroke()}
  if(k===6){fx.fillStyle='#6c3598';fx.font='bold 56px sans-serif';fx.fillText('↓',0,3)}
 }
 fx.restore()
 if(ice[i]){
  fx.save();fx.fillStyle=ice[i]===2?'#75f4ff70':'#9cdcff42';fx.strokeStyle='#afffff';fx.lineWidth=5
  fx.beginPath();fx.roundRect(X(i)-48,Y(i)-48,96,96,13);fx.fill();fx.stroke()
  fx.fillStyle='white';fx.font='34px sans-serif';fx.fillText('❄',X(i)-44,Y(i)-13);fx.restore()
 }
 if(chains[i]){
  fx.save();fx.translate(X(i),Y(i));fx.rotate(.785)
  for(let j=0;j<2;j++){
   fx.rotate(Math.PI/2)
   for(let x=-54;x<=54;x+=18){fx.beginPath();fx.ellipse(x,0,13,7,0,0,7);fx.lineWidth=8;fx.strokeStyle='#182239';fx.stroke();fx.lineWidth=4;fx.strokeStyle='#dde4ee';fx.stroke()}
  }
  fx.restore()
 }
}
let score=0,save={coins:60,stars:[],max:1,fast:false,hints:true,music:true,sound:true,chests:[],bonus:0}
try{
 let old=JSON.parse(localStorage.getItem('cyfur-rush'))
 if(old){save.stars=old.stars.slice(0,11);save.max=Math.min(10,old.max)}
 Object.assign(save,JSON.parse(localStorage.getItem('rush2')))
}catch{}
const persist=()=>{try{localStorage.setItem('rush2',JSON.stringify(save))}catch{}}
function checkpoint(){
 save.run={energy,level,moves,targets,score,stock,grid,ice,chains};persist()
}
const music=new Audio('theme.mp3');music.loop=true;music.volume=.24
function sound(){if(save.music&&document.visibilityState==='visible')music.play().catch(()=>{});else music.pause()}
document.addEventListener('visibilitychange',sound)
document.addEventListener('pointerdown',sound,{once:true})
function pop(){if(save.sound){const a=new Audio('pop.mp3');a.volume=.5;a.play().catch(()=>{})}}
const portrait=document.createElement('canvas');portrait.id='portrait';portrait.width=portrait.height=560
const show=id=>{for(const key of ['game','home','atlas','options'])$('#'+key).inert=false;
 for(const name of ['home','atlas','game'])$('#'+name).style.display=id===name?'block':'none'
 $('#options').style.display=id==='home'?'grid':'none';cover.style.display='none';paused=id!=='game';clearHint()
}
function home(){
 show('home');$('#go').textContent=save.run?'RESUME':'PLAY'
 $('#daily').textContent=save.day===new Date().toDateString()?'Gift claimed':'Daily gift'
}
$('#go').onclick=()=>save.run?restore():map()
$('#daily').onclick=()=>{
 if(save.day===new Date().toDateString())return modal('Daily gift','<p>Come back tomorrow for 30 coins.</p>',[['Back',home]])
 save.coins+=30;save.day=new Date().toDateString();persist();celebrate(true);modal('Daily gift','<h1>+30 coins</h1><p>Save coins for extra moves or boosters.</p>',[['Collect',home]])
}
function settings(back){
 let actions=[['Music','music'],['Effects','sound'],['Hints','hints'],['Fast mode','fast']].map(([label,k])=>[label+' · '+(save[k]?'On':'Off'),()=>{save[k]=!save[k];persist();sound();settings(back)}])
 modal('Settings','',[...actions,['Back',back]])
}
$('#charge').onclick=()=>{
 if(paused||busy||drag)return
 if(energy<36)return message('Clear '+(36-energy)+' more gems to charge Flux')
 tool=tool===4?-1:4;selected=-1;clearHint();hud();paint()
 message(tool===4?'Tap a tile for a 3 × 3 blast':'Cancelled')
}
$('#options').onclick=()=>settings(home)
$('#gear').onclick=()=>settings(map)
$('#back').onclick=home
const points=[[356,2160],[606,1930],[350,1710],[216,1485],[514,1290],[693,1070],[423,890],[220,680],[499,475],[615,250]].map(([x,y])=>[x,y+200])
// Screen-space anchors in the map's own coordinates. The feet line up
// with the lip of each platform, leaving the number tappable.
const sideOf=n=>[1,4,5,8,9].includes(n)?-1:1
function placeExplorer(land,cur,from){
 const anchor=n=>[Math.max(116,Math.min(825,points[n-1][0]+165*sideOf(n))),points[n-1][1]+54]
 const actor=document.createElement('div'),figure=document.createElement('div')
 actor.id='explorer';figure.id='jumper';actor.append(figure);land.append(actor)
 const [x,y]=anchor(cur)
 actor.style.left=x+'px';actor.style.top=y+'px';figure.style.transform='scaleX('+sideOf(cur)+')'
 if(!from||quiet?.matches)return
 const [sx,sy]=anchor(from)
 const final=from===cur
 const duration=save.fast?680:1170
 const scroll=$('#scroll'),top=scroll.scrollTop
 const end=Math.min(scroll.scrollHeight-scroll.clientHeight,Math.max(0,y-924))
 const button=land.querySelectorAll('.node')[cur-1]
 button.classList.remove('current')
 const t0=performance.now()
 return new Promise(done=>{
  let landed=false
  function frame(now){
   const t=Math.min(1,Math.max(0,(now-t0)/duration))
   const u=Math.max(0,Math.min(1,(t-.22)/.59)),lift=4*u*(1-u)
   const high=final?180:Math.min(180,94+Math.abs(x-sx)*.16)
   actor.style.left=(sx+(x-sx)*u)+'px'
   actor.style.top=(sy+(y-sy)*u)+'px'
   figure.style.transform='translateY('+(-high*lift)+'px) scaleX('+(t<.81&&!final?(x>sx?-1:1):sideOf(cur))+')'
   figure.dataset.pose=t<.09?'rest':t<.22?'crouch':t<.81?'air':t<.94?'land':'rest'
   actor.style.setProperty('--shadow',1-lift*.65)
   scroll.scrollTop=top+(end-top)*u*u*(3-2*u)
   if(!landed&&u===1){
    landed=true;button.classList.add('current');pop()
    for(let i=0;i<8;i++){
     const star=document.createElement('span');star.textContent='✦';star.className='spark'
     star.style.left=(x-15)+'px';star.style.top=(y-45)+'px';land.append(star)
     const angle=Math.PI*(.12+.76*i/7)
     star.animate([{transform:'scale(.5)'},{opacity:1,offset:.45},{transform:'translate('+Math.cos(angle)*105+'px,'+(-Math.sin(angle)*130)+'px) scale(.2)',opacity:0}],400).onfinish=()=>star.remove()
    }
   }
   if(t<1)requestAnimationFrame(frame);else done()
  }
  requestAnimationFrame(frame)
 })
}

function map(from=0){
 if(typeof from!=='number')from=0
 show('atlas')
 const land=$('#land')
 const path=points.map(([x,y],i)=>i?'C '+points[i-1][0]+' '+(y+85)+' '+x+' '+(y+100)+' '+x+' '+y:'M '+x+' '+y).join(' ')
 land.innerHTML='<svg viewBox="0 0 941 2720"><g fill="none" stroke-linecap="round"><path d="'+path+'" stroke="#6b321c88" stroke-width="70"/><path d="'+path+'" stroke="#f8c57a" stroke-width="56"/><path d="'+path+'" stroke="#fff4be" stroke-width="14" stroke-dasharray="12 32"/></g></svg>'
 $('#balance').textContent='★ '+save.stars.reduce((a,b)=>a+(b||0),0)+'/30    •    '+save.coins+' coins'
 const cur=from?Math.min(from+1,10):save.run?.level||save.max
 points.forEach(([x,y],idx)=>{
  const n=idx+1,b=document.createElement('button')
  b.className='node'+(cur===n?' current':'');b.style.left=x+'px';b.style.top=y+'px'
  b.disabled=n>save.max;b.setAttribute('aria-label','Level '+n+' '+stages[idx][0])
  b.innerHTML=n+'<small>'+('★'.repeat(save.stars[n]||0))+'</small><label>'+stages[idx][0]+'</label>'

  b.onclick=()=>brief(n);land.append(b)
 })
 for(const n of [3,6,9,10]){
  if(save.chests.includes(n))continue
  const [x,y]=points[n-1],b=document.createElement('button');b.className='chest';b.textContent='🎁';b.style.top=y+'px';b.style.left=(x-194*sideOf(n))+'px';b.disabled=!save.stars[n]
  b.setAttribute('aria-label','Level '+n+' treasure');b.onclick=()=>{
   save.chests.push(n);save.coins+=45;save.bonus++;persist();celebrate(true)
   modal('Treasure!','<p>45 coins and an extra rocket for your next level.</p>',[['Collect',map]])
  };land.append(b)
 }
 $('#continue').textContent=save.run?'Resume level '+cur:'Play level '+cur
 $('#continue').onclick=()=>brief(cur)
 $('#scroll').scrollTop=points[(from||cur)-1][1]-900
 if(from)$('#atlas').inert=true
 return placeExplorer(land,cur,from)
}
function brief(n){
 if(save.run?.level===n)return restore()
 const [title,m,,,,,help]=stages[n-1]
 modal(title,'<p>Level '+n+'  ·  '+m+' moves</p><p>'+help+'</p><p class="loot">'+save.coins+' coins</p>'+(save.run?'<p>Starting replaces your current board.</p>':''),[['Play',()=>start(n)],...(save.coins>=30?[['+1 prism · 30 coins',()=>{save.coins-=30;start(n,1)}]]:[]),['Map',map]])
}
function enter(){
 show('game');$('#hero').append(portrait);tool=selected=-1;busy=false;drag=null;window.lookAt=0;$('#toast').style.display='none';hud();paint();hint();checkpoint()
}
function start(n,extra=0){
 const [,m,a,v,b,w]=stages[n-1];moves=m;score=0;targets=[[a,v],[b,w]]
 energy=0;stock=[2,1+Number(n===5||n===7)+save.bonus,1+extra,2];save.bonus=0;fresh(n);enter()
}
function restore(){
 ;({energy=0,level,moves,targets,score,stock,grid,ice,chains}=save.run);colors=level<=4?5:6;enter()
 if(!moves||targets.every(t=>!t[1]))finish(targets.every(t=>!t[1]));else if(!possible())shuffle()
}
function pause(){
 if(busy||paused)return
 pauseMenu()
}
function pauseMenu(){
 modal(stages[level-1][0],'<p>'+stages[level-1][6]+'</p><p class="loot">Score '+score+' · '+save.coins+' coins</p>',[['Resume',resume],['How to play',guide],['Restart',()=>start(level)],['Settings',()=>settings(pauseMenu)],['Adventure map',map]])
}
function guide(){
 modal('How to play','<p>Swap neighbors to match 3. Match 4 for a line, 5 for a rainbow, or T and L shapes for a bomb.</p><p>Swap two powered gems for a combo. Swap a rainbow with any color to clear it.</p><p>Hammer breaks one tile. Rocket clears a cross. Prism clears a color. Shuffle refreshes the gems.</p><p>Tap Flux at 36 gems for a free 3 × 3 blast. Boosters cost no moves. Earn 3 stars with 6 moves left, 2 with 2 left.</p>',[['Back',pauseMenu]])
}
async function finish(win){
 const n=moves>=6?3:moves>=2?2:1,actions=[]
 let reward=0
 if(win){
  const prev=save.stars[level]||0;reward=Math.max(0,n-prev)*10
  save.coins+=reward;save.stars[level]=Math.max(prev,n);save.max=Math.max(save.max,Math.min(10,level+1))
  if(level<10)actions.push(['Next level',()=>brief(level+1)])
 }else if(save.coins>=40)actions.push(['+5 moves · 40 coins',()=>{save.coins-=40;moves=5;if(!possible())remix();enter()}])
 save.run=null;persist()
 if(win){
  if(window.requestAnimationFrame&&!quiet?.matches){
   await map(level)
   await new Promise(done=>setTimeout(done,save.fast?130:330))
  }
  celebrate(true)
 }
 actions.push(['Adventure map',map],[win?'Replay':'Try again',()=>start(level)])
 modal(win?level===10?'Guardian defeated!':'Level complete!':'Out of moves',(win?'<h1>'+('<span class="award">★</span>'.repeat(n))+'</h1><p>+'+reward+' coins</p>':'<p>'+save.coins+' coins</p>')+'<p>Score '+score+'</p>',actions)
}
home();main.style.visibility='visible';mascot(portrait)
$('#art').decode().then(()=>{view=createView($('#art'),$('#pieces'));$('#go').disabled=false})
$('#go').disabled=true
