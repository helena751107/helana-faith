// Coordinates are in the gate's local frame. The lake lies at y=0.
// Vertex format shared by WebGPU and WebGL2: position, normal, linear tint and surface ID.
const pi=Math.PI, tau=pi*2, {sin,cos,hypot,sqrt}=Math
export function gate(){
 const vertices=[],beacons=[]
 let seed=307
 const rnd=()=> (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296
 const brass=[.87,.57,.23,1],pale=[1,.84,.52,1],ivory=[1,.93,.69,2],light=[1,.72,.31,2]
 const bronze=[.44,.29,.16,1],slate=[.22,.23,.25,0],ink=[.06,.09,.12,0]
 function face(a,b,c,color,d){
   const u=b[0]-a[0],v=b[1]-a[1],w=b[2]-a[2],x=c[0]-a[0],y=c[1]-a[1],z=c[2]-a[2]
   const i=v*z-w*y,j=w*x-u*z,k=u*y-v*x,l=hypot(i,j,k)||1
   function push(p){vertices.push(p[0],p[1],p[2],i/l,j/l,k/l,...color)}
   push(a);push(b);push(c)
   if(d){push(c);push(d);push(a)}
 }
 function box(x,y,z,w,h,d,col){
   const p=(i,j,k)=>[x+i*w/2,y+j*h/2,z+k*d/2]
   const a=p(-1,1,1),b=p(1,1,1),c=p(1,-1,1),e=p(-1,-1,1)
   const f=p(-1,1,-1),g=p(1,1,-1),k=p(1,-1,-1),m=p(-1,-1,-1)
   face(e,c,b,col,a);face(a,b,g,col,f);face(m,e,a,col,f)
   face(c,k,g,col,b);face(k,m,f,col,g);face(m,k,c,col,e)
 }
 function lathe(x,y,z,profile,col,sides=12,pleat=0){
   let prev
   for(const [r,h,tint] of profile){
     const ring=[]
     for(let j=0;j<=sides;j++){
       const a=j/sides*tau, s=r*(1+pleat*cos(8*a))
       ring.push([x+s*cos(a),y+h,z+s*sin(a)])
       if(prev&&j)face(prev[j-1],ring[j-1],ring[j],tint||col,prev[j])
     }
     prev=ring
   }
 }
 // Repeated pointed archivolts. Each half has its own centre of curvature.
 const spring=5.02
 const half=(side,r,t,z)=>[side*r*(1.87*cos(t)-.87),spring+1.87*r*sin(t),z]
 const arc=Math.acos(.87/1.87)
 function rib(r,s,z,d,col){
   for(const sign of [-1,1]){
     let prev
     for(let i=-1;i<=44;i++){
       const slice=[[r-s,z],[r,z+d],[r+s,z],[r,z-d],[r-s,z]].map(([R,Z])=>i<0?[R*sign,1.34,Z]:half(sign,R,i*arc/44,Z))
       if(prev)for(let j=1;j<slice.length;j++)face(prev[j-1],slice[j-1],slice[j],col,prev[j])
       prev=slice
     }
   }
 }
 const R=1.74, sill=1.44
 for(const side of [-1,1]){
   const col=[1,.9,.5,3]
   face([0,sill,0],[side*R,sill,0],[side*R,spring,0],col,[0,spring,0])
   for(let i=0;i<44;i++)face([0,spring,0],half(side,R,i*arc/44,0),half(side,R,(i+1)*arc/44,0),col)
 }
 rib(2.04,.325,-.08,.43,ink)
 ;[[1.742,.027,.23,.05,ivory],[1.79,.03,.24,.05,brass],[1.857,.047,.27,.12,bronze],
 [1.91,.018,.31,.09,pale],[1.982,.05,.34,.17,brass],[2.07,.042,.35,.06,bronze],
 [2.142,.018,.28,.08,brass],[2.205,.05,.225,.13,brass],[2.285,.03,.18,.07,pale],
 [2.337,.014,.16,.04,light]].forEach(args=>rib(...args))
 function diamond(x,y,z,w,h,col){
   const p=[x,y,z+w*.8],q=[[x-w,y,z],[x,y+h,z],[x+w,y,z],[x,y-h,z]]
   for(let i=0;i<4;i++)face(q[i],q[(i+1)%4],p,col)
 }
 function pinnacle(x,y,z,s){
   lathe(x,y,z,[[.28,0],[.28,.14],[.22,.19],[.18,.32],[.21,.34],[.12,.47],[0,1.32]].map(([r,h])=>[r*s,h*s]),brass,8)
   diamond(x,y+1.23*s,z,.042*s,.24*s,ivory)
 }
 for(const side of [-1,1]){
   for(let i=0;i<38;i++){
     const [x,y,z]=half(side,2.08,i*arc/38,.46)
     diamond(x,y,z,.037,.063,i%4?brass:pale)
   }
   for(let j=0;j<4;j++){
     const x=side*(1.84+.19*j),z=.37+(1-Math.abs(j-1.5)/2)*.22,r=.092+(j===2?.028:0)
     lathe(x,sill,z,[[.15,0],[.15,.24],[.11,.32],[.14,.39],[.14,.435],[r,.5],[r,3.14,j%2?brass:slate],[.14,3.22],[.12,3.26],[.17,3.45],[.17,3.58]],brass)
     for(const y of [2.06,4.45,4.63])lathe(x,y,z,[[r+.014,0],[r+.02,.032]],pale)
   }
   const x=side*2.19
   for(const y of [1.49,1.72,4.87,4.98,5.1]){
     box(x,y,.11,1.02,.142,1.32,slate)
     box(x,y+.07,.11,1.04,.028,1.34,brass)
   }
   for(let j=0;j<3;j++)pinnacle(side*(2.22+j*.24),5.14,-.06,1.69-.46*j)
   for(let i=1;i<15;i++){
     const [x,y,z]=half(side,2.37,i*arc/15,.1)
     diamond(x,y,z,.048,i%3?.091:.17,brass)
   }
 }
 pinnacle(0,8.6,0,.86)
 // Gilded orrery, revolving scales, eight elongated compass points.
 const Y=5.18
 function polar(a,r,z){return [cos(a)*r,Y+sin(a)*r,z]}
 function circle(r,w,z,color,id){
   const c=[...color.slice(0,3),id]
   for(let i=0;i<224;i++){
     const a=tau*i/224,b=tau*(i+1)/224
     face(polar(a,r,z),polar(a,r+w,z),polar(b,r+w,z),c,polar(b,r,z))
   }
 }
 circle(3.94,.019,-.63,pale,4);circle(4.03,.009,-.63,pale,4)
 circle(3.66,.011,-.66,light,4);circle(3.59,.025,-.64,pale,4)
 circle(3.01,.013,-.8,pale,5);circle(3.12,.009,-.8,pale,5)
 for(let i=0;i<240;i++){
   const a=i*tau/240,w=i%5?.0016:.003,r=i%5?3.85:i%15?3.77:3.69
   face(polar(a-w,3.93,-.63),polar(a+w,3.93,-.63),polar(a+w,r,-.63),[1,.81,.48,4],polar(a-w,r,-.63))
 }
 for(let i=0;i<32;i++){
   const a=i*tau/32,h=i%4?.079:.27,z=-.56
   for(const sign of [-1,1])
    face(polar(a,4.02+h,z),polar(a+sign*h*.09,3.92,z),polar(a,3.87-h,z),[1,.84,.5,4])
 }
 // Monument foundation and individual inlaid stair nosings.
 for(let j=0;j<10;j++){
   const z=.21+j*.415,h=1.44-j*.13,w=6.7+.22*j
   box(0,h/2,z,w,h,.43,slate)
   box(0,h-.013,z+.19,w+.032,.036,.07,bronze)
   for(const s of [-1,1])box(s*(1.35+j*.038),h+.006,z,.032,.012,.421,brass)
 }
 box(0,.715,-.74,6.7,1.43,1.5,ink)
 for(let i=0;i<20;i++){
   const z=4.64+i*.874
   let start=-1.63
   for(let j=0;j<3;j++){
     const t=.52+rnd()*.55,x=j===2?1.63:start+.85+rnd()*.43
     box((start+x)*.5,.041+rnd()*.015,z,x-start-.015,.204,.863,[.265*t,.30*t,.34*t,0])
     start=x
   }
   for(const s of [-1,1]){
     box(s*1.703,.072,z,.126,.178,.87,slate)
     box(s*1.57,.18,z,.025,.012,.86,brass)
   }
 }
 for(const s of [-1,1]){
   for(const [z,offset,base,scale] of [[1.85,3.28,.98,1.1],[3.65,3.75,.43,.84],[5.5,1.87,.1,.65],[9.25,1.87,.1,.71],[13,1.87,.1,.74],[16.75,1.87,.1,.75]]){
     const x=s*offset
     box(x,base*.5,z,.65,base,.66,ink)
     lathe(x,base,z,[[.25,0],[.25,.09],[.21,.11],[.21,.17],[.16,.2],[.16,.23,brass],[.135,.26],
       [.105,.56,ink],[.12,.595,brass],[.13,.63],[.10,.65],[.21,.77],[.24,.81,brass],[.24,.84],[.14,.86],
       [.09,.89,light],[.12,1.07,ivory],[.07,1.16,ivory],[0,1.26,light]].map(([r,y,c])=>[r*scale,y*scale,c]),bronze,12)
     for(let k=0;k<6;k++){
       const a=k*tau/6,dx=x+.186*scale*cos(a),dz=z+.186*scale*sin(a)
       lathe(dx,base+.83*scale,dz,[[.022,0],[.012,.37*scale],[0,.44*scale]],brass,4)
     }
     beacons.push([x,base+1.04*scale,z,scale])
   }
   for(let i=0;i<100;i++){
     const x=s*(3.58+rnd()**1.5*7),z=-2+rnd()*4.8,h=rnd()**2*.64+.04,r=rnd()*.66+.1
     const top=[x+r*(rnd()-.5),h,z+r*(rnd()-.5)]
     const ring=Array.from({length:7},(_,i)=>[x+r*cos(i*tau/7),h*(.14+rnd()*.62),z+r*sin(i*tau/7)])
     for(let j=0;j<7;j++){
       const a=ring[j],b=ring[(j+1)%7],col=[.093,.135,.17,0]
       face(a,b,top,col);face([a[0],-.05,a[2]],a,b,col,[b[0],-.05,b[2]])
     }
   }
 }
 // Traveler facing into the light, including the folds of the cloak.
 const robe=[.048,.047,.048,6]
 for(const s of [-1,1]){
   lathe(s*.061,1.16,1.18,[[.038,0],[.04,.14],[.057,.27]],robe)
   lathe(s*.14,1.63,1.18,[[.028,0],[.039,.062],[.048,.25],[.04,.32],[0,.35]],robe)
 }
 lathe(0,1.16,1.18,[[.21,.095],[.188,.235],[.124,.54],[.115,.64],[.155,.795],[.146,.84],[.072,.879],[.056,.94]],robe,32,.11)
 lathe(0,2.05,1.18,[[.043,0],[.069,.048],[.079,.116],[.056,.164],[0,.181]],robe,20)
 // Walking staff and a wind-blown edge of the cloak.
 lathe(.187,1.16,1.15,[[.012,0],[.011,.885],[.019,.926],[0,.96]],bronze,8)
 face([-.1,1.92,1.2],[-.17,1.61,1.24],[-.33,1.30,1.26],robe,[-.10,1.36,1.28])
 face([-50,0,-35],[-50,0,22],[50,0,22],[0,0,0,7],[50,0,-35])
 return {mesh:new Float32Array(vertices),beacons}
}
