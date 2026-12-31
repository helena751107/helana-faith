import {gate} from './gate.js'
import {project,surface} from './materials.js'
import {drawMesh} from './gpu.js'

export async function enter(cover,scene,fx){
 const {mesh,beacons}=gate()
 const ctx=fx.getContext('2d'),motion=matchMedia('(prefers-reduced-motion: reduce)')
 const toggle=document.getElementById('motion')
 let running=!motion.matches,shown=true,broken=false,id=0,w,h,aspect,scale,cx,cy,drag
 let angle=.19,goal=angle,target=.19,offset=0,travel=0,look=0,zoom=1,distance=1,tone=0,light=0,clock=0,prev=0,y=2.56
 const draw=await drawMesh(scene,mesh,project,surface,()=>{broken=true;cover.classList.remove('ready')})
 const moods=[[.19,1,0],[-.405,1.084,.94],[.55,.90,.28]]
 const params=new Float32Array(16)
 const points=Array.from({length:260},()=>[Math.random()*19-9.5,Math.random()*9,Math.random()*16-7,Math.random()])
 function flare(x,y,r,color){
   const brush=ctx.createRadialGradient(x,y,0,x,y,r)
   for(const [at,a] of [[0,.94],[.09,.5],[.35,.12],[1,0]])brush.addColorStop(at,'rgba('+color+','+a+')')
   ctx.fillStyle=brush;ctx.fillRect(x-r,y-r,r*2,r*2)
 }
 function drawLight(c,s,unit){
   ctx.clearRect(0,0,w,h);ctx.globalCompositeOperation='lighter'
   const pixel=(x,y0,z)=>{
     const k=unit*24/(24-x*s-z*c)
     return [w*cx+(x*c-z*s)*k,h*cy-(y0-y)*k,k]
   }
   const [a,b,r]=pixel(0,5.14,0)
   const color=tone>.6?'105,192,255':'255,178,74'
   ctx.globalAlpha=.46;flare(a,b,r*2.55,color)
   ctx.globalAlpha=.94;flare(a,b,r*.82,color)
   const ray=(x,y,r)=>{
     ctx.beginPath()
     for(let i=0;i<8;i++){
       const t=i*Math.PI/4,amount=i%2?.055:i%4?1.55:1
       ctx.lineTo(x+Math.cos(t)*amount*r,y+Math.sin(t)*amount*r)
     }
     ctx.closePath();ctx.fillStyle='#fff4d4';ctx.fill()
   }
   ray(a,b,r*.46)
   ctx.globalAlpha=.20
   const [u,v]=pixel(0,2.4,0)
   flare(u,v,r*3.35,color)
   for(const [x,y,z,m] of beacons){
     const [a,b,k]=pixel(x,y,z)
     ctx.globalAlpha=.79+.08*Math.cos(clock*4+z)
     flare(a,b,k*m*1.32,'255,121,16');flare(a,b,k*m*.55,'255,155,43')
     ray(a,b,k*m*.128)
   }
   for(const [x,y,z,m] of points){
     const [a,b,k]=pixel(x+Math.sin(clock*.28+m*5)*.3,(y+clock*(.08+.11*m))%9,z)
     ctx.globalAlpha=(.51+.48*Math.sin(clock*(.71+m)+m*50))*Math.min(1,y*2)
     const rad=.008*k*(.56+2.75*m)
     ctx.fillStyle='#ffe09d'
     ctx.beginPath();ctx.arc(a,b,rad,0,2*Math.PI);ctx.fill()
     if(m>.92){ray(a,b,rad*2.77);flare(a,b,rad*5,color)}
   }
   ctx.globalAlpha=1
 }
 function request(){
   if(!id&&!broken&&shown&&!document.hidden)id=requestAnimationFrame(frame)
 }
 function frame(now){
   id=0
   if(!shown||broken||document.hidden)return
   if(running&&prev&&now-prev<30){request();return}
   const dt=Math.min(.07,(now-prev)/1000),ease=running?1-Math.exp(-6*dt):1
   prev=now
   if(running)clock+=dt
   angle+=(goal-angle)*ease;zoom+=(distance-zoom)*ease;tone+=(light-tone)*ease
   const theta=angle+(running?.022*Math.sin(clock*.3):0),c=Math.cos(theta),s=Math.sin(theta)
   const f=zoom*scale
   params.set([clock,c,s,aspect,cx*2-1,1-cy*2,48*f,0,0,y,24,tone,scene.width,scene.height,0,0])
   draw(params);drawLight(c,s,f*h)
   cover.style.setProperty('--sway',(angle-.19)*-3+'%')
   cover.style.setProperty('--tint',tone)
   cover.classList.add('ready')
   if(running)request()
 }
 function resize(){
   const box=cover.getBoundingClientRect()
   w=Math.max(box.width,1);h=Math.max(box.height,1);aspect=w/h
   const style=getComputedStyle(cover)
   cx=parseFloat(style.getPropertyValue('--cx'))/100;cy=parseFloat(style.getPropertyValue('--cy'))/100
   scale=Math.min(parseFloat(style.getPropertyValue('--size')),aspect*.097)
   const dpr=Math.min(devicePixelRatio,2,Math.sqrt(1850000/(w*h)))
   for(const layer of [scene,fx]){layer.width=Math.round(w*dpr);layer.height=Math.round(h*dpr)}
   ctx.setTransform(dpr,0,0,dpr,0,0);request()
 }
 new ResizeObserver(resize).observe(cover)
 new IntersectionObserver(([e])=>{shown=e.isIntersecting;request()}).observe(cover)
 document.addEventListener('visibilitychange',request)
 const aim=()=>{goal=Math.min(.83,Math.max(-.83,target+offset+look+travel));request()}
 window.addEventListener("scroll",()=>{if(shown&&running){travel=Math.min(1,scrollY/h)*.17;aim()}},{passive:true})
 scene.addEventListener('pointerdown',e=>{
   drag={id:e.pointerId,x:e.clientX,origin:offset};scene.setPointerCapture(e.pointerId)
 })
 scene.addEventListener('pointermove',e=>{
   if(!drag)return
   offset=Math.max(-1.1,Math.min(1.1,drag.origin+(e.clientX-drag.x)*2.2/w));aim()
 })
 for(const type of ['pointerup','pointercancel','lostpointercapture'])scene.addEventListener(type,()=>drag=null)
 cover.addEventListener('pointermove',e=>{
   if(e.pointerType==='mouse'&&!drag&&running){look=(e.clientX/w-.5)*.18;aim()}
 })
 cover.addEventListener('pointerleave',()=>{look=0;aim()})
 cover.addEventListener('view',e=>{
   ;[target,distance,light]=moods[e.detail]
   offset=look=0;aim()
 })
 function motionState(){
   toggle.setAttribute('aria-pressed',String(!running))
   toggle.setAttribute('aria-label',running?'Pause motion':'Resume motion')
   toggle.title=toggle.getAttribute('aria-label');request()
 }
 toggle.addEventListener('click',()=>{running=!running;motionState()})
 motion.addEventListener('change',()=>{running=!motion.matches;motionState()})
 toggle.hidden=false;resize();motionState()
}
