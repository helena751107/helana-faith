export async function drawMesh(can,mesh,turn,finish,lost){
const wg=s=>s.replace(/(?:vec[234]|float) (\w+)=/g,'let $1=').replace(/let (result|alpha|q|norma)=/g,'var $1=').replaceAll('vec2(','vec2f(').replaceAll('vec3(','vec3f(').replaceAll('vec4(','vec4f(');

// Reflect the scene on y=0, keeping the same perspective and motion.
const reflectedView=turn.replace('r=moved-cam.xyz','r=vec3(moved.x,-moved.y,moved.z)-cam.xyz')
const reflection=true
const reflectedLight=`
 if(kind>6.5){discard;}
 float hot=step(1.5,kind)*(1.0-step(5.5,kind));
 float alpha=1.0;
 vec3 result=rgb*(.21+hot*.9+.24*abs(n.y));
`
async function webgpu(mesh){
 const adapter=await navigator.gpu.requestAdapter({powerPreference:'high-performance'});
 if(!adapter)throw Error('adapter');
 const d=await adapter.requestDevice(),format=navigator.gpu.getPreferredCanvasFormat();
 async function build(mirror){
  const read=reflection&&!mirror;
  const module=d.createShaderModule({code:
  (read?'@group(0) @binding(1) var shine:texture_2d<f32>;':'')+
  `struct Uniforms{a:vec4f,b:vec4f,c:vec4f,d:vec4f};
  @group(0) @binding(0) var<uniform> u:Uniforms;
  struct V{@builtin(position) pos:vec4f,@location(0) p:vec3f,@location(1) n:vec3f,@location(2) col:vec4f};
  @vertex fn start(@location(0) p:vec3f,@location(1) normal:vec3f,@location(2) col:vec4f)->V{
  let a=u.a;let b=u.b;let cam=u.c;let shift=u.d;`+wg(mirror?reflectedView:turn)+`return V(screen,moved,rotated,col);}
  @fragment fn end(i:V)->@location(0) vec4f{
  let p=i.p;let n=i.n;let a=u.a;let b=u.b;let cam=u.c;let shift=u.d;let rgb=i.col.xyz;let kind=i.col.w;`+
  (read?'let coord=i.pos.xy;':'')+
  wg(mirror?reflectedLight:finish.replace('REFLECTION','textureLoad(shine, vec2i(clamp(coord*.5+offset,vec2(0.0),shift.xy*.5-vec2(1.0))),0)'))+'return vec4f(result*alpha,alpha);}'});
  if(module.getCompilationInfo){
   const info=await module.getCompilationInfo();
   for(const problem of info.messages)if(problem.type==='error')console.warn('GPU',problem.lineNum,problem.linePos,problem.message)
  }
  return d.createRenderPipelineAsync({
   layout:'auto',vertex:{module,entryPoint:'start',buffers:[{arrayStride:40,attributes:[
    {shaderLocation:0,offset:0,format:'float32x3'},{shaderLocation:1,offset:12,format:'float32x3'},{shaderLocation:2,offset:24,format:'float32x4'}]}]},
   fragment:{module,entryPoint:'end',targets:[{format}]},multisample:{count:mirror?1:4},
   depthStencil:{format:'depth24plus',depthCompare:'less',depthWriteEnabled:true}});
 }
 const [pipeline,virtual]=await Promise.all([build(false),reflection?build(true):null]);
 const vb=d.createBuffer({size:mesh.byteLength,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST});
 d.queue.writeBuffer(vb,0,mesh);
 const uni=d.createBuffer({size:64,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});
 function bind(pipe,texture){
  const entries=[{binding:0,resource:{buffer:uni}}];
  if(texture)entries.push({binding:1,resource:texture.createView()});
  return d.createBindGroup({layout:pipe.getBindGroupLayout(0),entries})
 }
 const ctx=can.getContext('webgpu');
 ctx.configure({device:d,format,alphaMode:'premultiplied'});
 can.dataset.backend='WebGPU';
 let target,depth,reflected,mirrorDepth,group;
 const secondary=virtual&&bind(virtual);
 d.lost.then(lost);
 function drawPass(encoder,pipe,bindGroup,color,z,resolveTarget){
  const pass=encoder.beginRenderPass({
   colorAttachments:[{view:color.createView(),resolveTarget,clearValue:[0,0,0,0],loadOp:'clear',storeOp:resolveTarget?'discard':'store'}],
   depthStencilAttachment:{view:z.createView(),depthLoadOp:'clear',depthClearValue:1,depthStoreOp:'discard'}});
  pass.setPipeline(pipe);pass.setBindGroup(0,bindGroup);pass.setVertexBuffer(0,vb);pass.draw(mesh.length/10);pass.end()
 }
 return data=>{
  if(target?.width!==can.width||target?.height!==can.height){
   for(const t of [target,depth,reflected,mirrorDepth])t?.destroy();
   const attachment=(format,half=false,texture=false)=>d.createTexture({
    size:[can.width,can.height].map(n=>half?Math.ceil(n*.5):n),sampleCount:half?1:4,format,
    usage:GPUTextureUsage.RENDER_ATTACHMENT|(texture?GPUTextureUsage.TEXTURE_BINDING:0)});
   target=attachment(format);depth=attachment('depth24plus');
   if(virtual){reflected=attachment(format,true,true);mirrorDepth=attachment('depth24plus',true)}
   group=bind(pipeline,reflected)
  }
  d.queue.writeBuffer(uni,0,data);
  const encoder=d.createCommandEncoder();
  if(virtual)drawPass(encoder,virtual,secondary,reflected,mirrorDepth);
  drawPass(encoder,pipeline,group,target,depth,ctx.getCurrentTexture().createView());
  d.queue.submit([encoder.finish()]);
 };
}
function webgl(mesh){
 const g=can.getContext('webgl2',{antialias:true,alpha:true,powerPreference:'high-performance'});
 if(!g)throw Error('GL');
 function build(mirror){
  const program=g.createProgram();
  function compile(type,code){
   const shader=g.createShader(type);
   g.shaderSource(shader,'#version 300 es\nprecision highp float;uniform vec4 a,b,cam,shift;\n'+code);
   g.compileShader(shader);if(!g.getShaderParameter(shader,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(shader));
   g.attachShader(program,shader);g.deleteShader(shader)
  }
  compile(g.VERTEX_SHADER,'layout(location=0)in vec3 p;layout(location=1)in vec3 normal;layout(location=2)in vec4 col;out vec3 point,n;out vec4 pigment;void main(){'+(mirror?reflectedView:turn)+'gl_Position=screen;point=moved;n=rotated;pigment=col;}');
  compile(g.FRAGMENT_SHADER,'uniform sampler2D shine;in vec3 point,n;in vec4 pigment;out vec4 outColor;void main(){vec3 p=point;float kind=pigment.w;vec3 rgb=pigment.rgb;'+(mirror?reflectedLight:(reflection?'vec2 coord=gl_FragCoord.xy;':'')+finish.replaceAll('atan2(', 'atan(').replace('REFLECTION','texelFetch(shine,ivec2(clamp(coord*.5+offset,vec2(0.0),shift.xy*.5-vec2(1.0))),0)'))+'outColor=vec4(result*alpha,alpha);}');
  g.linkProgram(program);if(!g.getProgramParameter(program,g.LINK_STATUS))throw Error(g.getProgramInfoLog(program));
  return {program,params:['a','b','cam','shift'].map(s=>g.getUniformLocation(program,s))}
 }
 const main=build(false),second=reflection&&build(true);
 g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,mesh,g.STATIC_DRAW);
 for(let i=0;i<3;i++){g.enableVertexAttribArray(i);g.vertexAttribPointer(i,i===2?4:3,g.FLOAT,false,40,12*i)}
 g.enable(g.DEPTH_TEST);
 can.dataset.backend='WebGL2';
 can.addEventListener('webglcontextlost',lost);
 const fb=reflection&&g.createFramebuffer(),tex=reflection&&g.createTexture(),depth=reflection&&g.createRenderbuffer();
 let width=0,height=0;
 function render({program,params},data,w,h){
  g.useProgram(program);
  for(let i=0;i<data.length/4;i++)g.uniform4fv(params[i],data.subarray(i*4,i*4+4));
  g.viewport(0,0,w,h);g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);
  g.drawArrays(g.TRIANGLES,0,mesh.length/10)
 }
 return data=>{
  if(reflection){
   g.bindFramebuffer(g.FRAMEBUFFER,fb);
   const w=Math.ceil(can.width*.5),h=Math.ceil(can.height*.5);
   if(width!==w||height!==h){
    width=w;height=h;
    g.bindTexture(g.TEXTURE_2D,tex);
    g.texImage2D(g.TEXTURE_2D,0,g.RGBA,w,h,0,g.RGBA,g.UNSIGNED_BYTE,null);
    g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR);
    g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,tex,0);
    g.bindRenderbuffer(g.RENDERBUFFER,depth);
    g.renderbufferStorage(g.RENDERBUFFER,g.DEPTH_COMPONENT24,w,h);
    g.framebufferRenderbuffer(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.RENDERBUFFER,depth)
   }
   g.bindTexture(g.TEXTURE_2D,null);
   render(second,data,w,h);
   g.bindFramebuffer(g.FRAMEBUFFER,null);g.bindTexture(g.TEXTURE_2D,tex)
  }
  render(main,data,can.width,can.height);
 };
}
 if(navigator.gpu)try{return await webgpu(mesh)}catch(e){console.warn('Threshold WebGPU',e.message)}
 return webgl(mesh);
}
