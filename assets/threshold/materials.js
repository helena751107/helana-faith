// Shared WGSL / GLSL body. a carries time, yaw and aspect; b holds the
// principal point and focal length. The two clock scales rotate independently.
export const project=`
 vec3 q=p;
 float sel=col.w;
 if(sel>3.5&&sel<5.5){
   float speed=.028-.066*step(4.5,sel);
   float theta=a.x*speed;
   float tip=.06+.19*sin(a.x*.29+sel*2.0);
   float dx=p.x*cos(theta)-(p.y-5.18)*sin(theta);
   q=vec3(dx*cos(tip),p.x*sin(theta)+(p.y-5.18)*cos(theta)+5.18,p.z-1.05+dx*sin(tip));
 }
 vec3 moved=vec3(q.x*a.y-q.z*a.z,q.y,q.x*a.z+q.z*a.y);
 vec3 rotated=vec3(normal.x*a.y-normal.z*a.z,normal.y,normal.x*a.z+normal.z*a.y);
 vec3 r=moved-cam.xyz;
 float w=-r.z;
 vec4 screen=vec4(w*b.x+r.x*b.z/a.w,w*b.y+r.y*b.z,w*.999-.2,w);
`
export const surface=`
 float alpha=1.0;
 vec3 result=rgb;
 vec3 sun=vec3(1.0,.66,.29);
 vec3 hue=mix(sun,vec3(.44,.86,1.0),cam.w);
 vec3 eye=normalize(cam.xyz-p);
 if(kind>6.5){
   float wave=p.z*26.0+sin(p.x*5.0+a.x)+sin(p.z*5.7-p.x*2.5-a.x);
   float chop=sin(wave*2.31+a.x)*cos(wave*1.85-a.x*.45);
   vec2 offset=vec2(sin(wave+a.x)*1.2+chop*1.1,4.7*chop+sin(wave-a.x)*1.8);
   vec4 bounce=REFLECTION;
   float beam=exp(-abs(p.x+.32*sin(wave))*(.73+chop*.16));
   result=vec3(.018,.061,.097)+bounce.rgb*.48+hue*(beam*(.24+.16*chop)+.012)*(.8+chop*.55);
   alpha=smoothstep(-33.0,-2.0,p.z)*(.26+bounce.a*.52);
 }else if(kind<1.5){
   vec3 norma=n*(step(0.0,dot(n,eye))*2.0-1.0);
   vec3 light=normalize(vec3(0.0,3.4,0.0)-p);
   float x=p.x*a.y+p.z*a.z;
   float z=p.z*a.y-p.x*a.z;
   float grit=fract(sin(dot(floor(p*160.0),vec3(13.25,78.12,39.75)))*4375.7);
   float vein=sin(z*61.0+2.0*sin(x*34.0+p.y*16.0)+1.7*sin(p.z*22.0)+grit*1.2);
   float metal=step(.5,kind);
   float edge=pow(1.0-clamp(dot(norma,eye),0.0,1.0),3.0);
   float top=max(0.0,norma.y);
   float lambert=max(0.0,dot(norma,light));
   float glint=pow(max(0.0,dot(norma,normalize(eye+light))),6.0+metal*5.0);
   float bell=.5+.5*sin(9.0*atan2(norma.x,norma.z)+p.y*1.7+cos(5.0*p.x));
   float ray=exp(-abs(p.x)*1.1)*smoothstep(.1,1.5,z)*top;
   vec3 lamp=hue*(.4+lambert*1.55+glint*1.9+edge*.6);
   vec3 marble=rgb*(vec3(.24,.35,.54)*(.58+top*1.2)+lamp*.34)+hue*ray*(.62+.35*vein+grit*.15);
   vec3 gilt=rgb*(.24+.97*lambert+.31*edge+.34*bell)+vec3(1.0,.87,.62)*(.51*pow(bell,12.0)+glint*.41);
   result=mix(marble,gilt,metal)*(.87+grit*.19+.052*vein);
 }else if(kind>2.5&&kind<3.5){
   float x=abs(p.x*a.y+p.z*a.z);
   float y=p.y;
   float away=abs(y-5.14);
   float signedX=p.x*a.y+p.z*a.z;
   float wind=signedX*7.0+.22*sin(y+a.x*.3);
   float rays=.5+.5*cos(2.4*wind+.71*sin(wind*4.3+a.x*.34)+1.42*sin(2.3*wind+y*.31+a.x*.17));
   float slope=.16*sin(wind*1.6)+.053*sin(wind*4.2)+.026*sin(wind*7.6)+.012*sin(wind*12.2);
   float peaks=1.0-smoothstep(2.25,2.31,y-x*.76+slope);
   float shore=1.0-smoothstep(1.56,1.61,y-x*.85-.09*sin(wind)-slope*.71);
   float starry=fract(sin(dot(floor(p.xy*32.0),vec2(7.43,38.31)))*31637.8);
   float field=1.0-smoothstep(1.75,6.35,y);
   float shaft=exp(-x*13.0)*.45+exp(-x*3.8)*.26;
   float star=.24*exp(-away*10.0-x*1.1)+.9*exp(-length(vec2(x,away))*2.7);
   float flux=.11+field*.88+.055*rays+.073*pow(rays,4.0)+.19*pow(abs(x)*.56,5.0)+shaft+star+.36*step(.997,starry);
   float glow=exp(-x*.85-abs(y-2.85)*1.65);
   vec3 inside=vec3(.035,.10,.187)+hue*flux+vec3(.21,.23,.26)*flux*flux*.79;
   result=inside*(1.0-.29*peaks-.29*shore)+hue*glow*.95;
 }else if(kind>3.5&&kind<5.5){
   result=rgb*(.89+.24*sin(p.x*4.0+a.x*.69))+.105;
 }else if(kind>5.5){
   result=rgb+hue*.14*pow(1.0-min(abs(dot(eye,n)),1.0),4.0);
 }
`
