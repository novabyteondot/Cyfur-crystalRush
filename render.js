import * as T from 'three'
window.createView=(art,canvas)=>{
 const textures=[[100,549],[208,549],[314,549],[419,549],[525,549],[630,549]].map(([x,y])=>{
  const img=document.createElement('canvas');img.width=img.height=100
  const c=img.getContext('2d');c.drawImage(art,x-50,y-50,100,100,0,0,100,100)
  const data=c.getImageData(0,0,100,100),d=data.data
  for(let j=0;j<d.length;j+=4)d[j+3]=Math.min(255,(Math.max(d[j],d[j+1],d[j+2])-90)*6)
  c.putImageData(data,0,0)
  return img
 })
 const gl=canvas.getContext('webgl2',{alpha:true,antialias:true})
 if(!gl){
  canvas.width=canvas.height=850
  const ctx=canvas.getContext('2d')
  return {textures,paint(items){ctx.clearRect(0,0,850,850);ctx.shadowColor='#030819';ctx.shadowBlur=7;ctx.shadowOffsetY=6
   for(const {x,y,s,k} of items.filter(o=>o.k>=0&&o.k<6))ctx.drawImage(textures[k],x-s*50,y-s*50,s*100,s*100)}}
 }
 const renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true})
 renderer.setSize(1024,1024,false)
 const scene=new T.Scene(),camera=new T.OrthographicCamera(0,850,850,0,1,2000);camera.position.z=600
 const forms=textures.map(img=>{
  const tex=new T.CanvasTexture(img);tex.colorSpace=T.SRGBColorSpace
  const mat=new T.MeshBasicMaterial({map:tex,alphaTest:.18})
  const side=new T.MeshPhongMaterial({color:0x334774,shininess:70})
  const d=img.getContext('2d').getImageData(0,0,100,100).data
  const shape=new T.Shape()
  for(let j=0;j<96;j++){
   const a=j*Math.PI/48,c=Math.cos(a),s=Math.sin(a)
   let r=65
   for(;r>8;r--){let x=Math.floor(50+r*c),y=Math.floor(50-r*s);if(x>=0&&x<100&&y>=0&&y<100&&d[4*(100*y+x)+3]>128)break}
   shape[j?'lineTo':'moveTo'](c*r,s*r)
  }
  shape.closePath()
  const g=new T.ExtrudeGeometry(shape,{depth:13,bevelThickness:2,bevelSize:1,bevelSegments:1})
  const uv=g.attributes.uv,pos=g.attributes.position
  for(let i=0;i<uv.count;i++)uv.setXY(i,.5+pos.getX(i)/100,.5+pos.getY(i)/100)
  g.translate(0,0,-7)
  return new T.Mesh(g,[mat,side])
 })
 const light=new T.DirectionalLight(0xa4efff,2);light.position.set(0,1,1);scene.add(light,new T.AmbientLight(0xb2ccff,.5))
 const pool=[]
 canvas.style.filter='drop-shadow(0 6px 3px #030919ab)'
 return {textures,paint(items){
  for(let j=0;j<Math.max(items.length,pool.length);j++){
   const item=items[j];if(!item||item.k<0||item.k>5){if(pool[j])pool[j].visible=false;continue}
   const ref=forms[item.k]
   if(!pool[j]){pool[j]=ref.clone();scene.add(pool[j])}
   const m=pool[j];m.visible=true;m.geometry=ref.geometry;m.material=ref.material
   m.position.set(item.x,850-item.y,item.z||0);m.scale.setScalar(item.s);m.rotation.set(item.rx||0,item.ry||0,0)
  }
  renderer.render(scene,camera)
 }}
}

// Front-view puppet. Project the painted details onto the curved visor,
// muzzle, armor, hands and legs in a single indexed surface.
window.mascot=async canvas=>{
 const gl=canvas.getContext('webgl2',{alpha:true,antialias:true})
 if(!gl){canvas.style.background='url(cyfur.png) center/contain no-repeat';return}
 const r=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true})
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-650,650,650,-650,1,2500)
 cam.position.z=1450;r.setSize(560,560,false)
 const tex=await new T.TextureLoader().loadAsync('cyfur.png')
 tex.colorSpace=T.SRGBColorSpace
 const model=new T.Group();scene.add(model)
 const body=new T.PlaneGeometry(1254,1254,96,104),pos=body.attributes.position
 const bump=(x,y,w,h)=>Math.sqrt(Math.max(0,1-(x/w)**2-(y/h)**2))
 for(let i=0;i<pos.count;i++){
  let x=pos.getX(i),y=pos.getY(i)
  pos.setZ(i,Math.max(240*bump(x,y-295,317,261)+49*bump(x,y-206,115,62),145*bump(x,y+74,275,265),175*bump(Math.abs(x)-156,y+49,181,110),203*bump(x,y-15,88,137),94*bump(Math.abs(x)-123,y+417,114,229)))
 }
 body.computeVertexNormals()
 const surface=new T.MeshBasicMaterial({map:tex,transparent:true,alphaTest:.16})
 surface.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n if(vMapUv.y>0.872 && (abs(vMapUv.x-0.365)<0.071 || abs(vMapUv.x-0.615)<0.07)) discard;')}
 model.add(new T.Mesh(body,surface))
 scene.add(new T.HemisphereLight(0xffffff,0xd5a9ad,2.1))
 const sun=new T.DirectionalLight(0xfff7d8,2);sun.position.set(0,5,4);scene.add(sun)
 const parts=[]
 for(const sign of [-1,1]){
  const root=new T.Group();root.position.set(-10+sign*85,467,79);model.add(root);parts.push(root)
  const end=new T.Vector3(sign*105,85,9)
  const path=new T.CubicBezierCurve3(new T.Vector3(0,-14,0),new T.Vector3(0,138,1),new T.Vector3(sign*86,152,5),end)
  root.add(new T.Mesh(new T.TubeGeometry(path,14,10,7,false),new T.MeshStandardMaterial({color:0xa4542c})))
  const ball=new T.Mesh(new T.SphereGeometry(36,16,12),new T.MeshStandardMaterial({color:0xffbd59,emissive:0x613007}));ball.position.copy(end);root.add(ball)
 }
 const lidMat=new T.MeshStandardMaterial({color:0xf6a349})
 const lids=[-1,1].map(sign=>{
  const lid=new T.Mesh(new T.SphereGeometry(1,18,12),lidMat);lid.position.set(sign*100-9,274,239);model.add(lid);return lid
 })
 let last=0
 function tick(t){
  requestAnimationFrame(tick)
  if(t-last<40||!canvas.offsetWidth||document.hidden)return
  last=t
  const u=t*.001,m=window.reactUntil>t,look=window.lookAt||0
  model.rotation.y=.056*Math.sin(u*1.5)+.09*look
  model.rotation.x=.028*Math.cos(2*u)+(m?.085*Math.sin(u*14):0)
  model.position.y=6*Math.sin(2.7*u)+(m?Math.abs(Math.sin(u*8))*24:0)
  parts.forEach((p,i)=>p.rotation.z=(i?1:-1)*(.11*Math.sin(u*3.4)+(m?.11:0)))
  const blink=Math.max(0,1-Math.abs((u%4)-3.5)*8)
  lids.forEach(l=>{l.visible=blink>.02;l.scale.set(52,46*blink,15);l.position.y=315-blink*41})
  r.render(scene,cam)
 }
 requestAnimationFrame(tick)
}
