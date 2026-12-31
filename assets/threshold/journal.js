import {NODES,LINKS,stats} from '../../ontoviz/ontology.js'
const get=id=>document.getElementById(id)
const cover=get('cover'), menu=get('menu')
get('browse').onclick=()=>menu.showModal()
menu.addEventListener('click',e=>{
 const r=menu.getBoundingClientRect()
 if(e.target.closest('a')||e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)menu.close()
})
let view=0
function next(step){
 view=(view+step+3)%3
 get('viewnumber').textContent='0'+(1+view)
 get('viewname').textContent=['The threshold','Blue vigil','A different perspective'][view]
 cover.style.setProperty('--at',view*100/3+'%')
 cover.dataset.view=view
 cover.dispatchEvent(new CustomEvent('view',{detail:view}))
}
document.querySelector('.previous').onclick=()=>next(-1)
document.querySelector('.next').onclick=()=>next(1)
cover.addEventListener('keydown',e=>{
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();next(e.key==='ArrowLeft'?-1:1)}
})
import('./world.js').then(m=>m.enter(cover,get('scene'),get('mist'))).then(()=>cover.dispatchEvent(new CustomEvent('view',{detail:view}))).catch(e=>console.warn('Using the still edition',e.message))

// Use the atlas records for both the map and the editorial rhythm.
const entries=NODES.filter(n=>n.id.startsWith('m.'))
const pts=new Map(entries.map((n,i)=>{
 const a=(i/entries.length-.25)*2*Math.PI
 return [n.id,[50+36*Math.cos(a),47+34*Math.sin(a)]]
}))
const stars=get('stars'),ns='http://www.w3.org/2000/svg'
const net=document.createElementNS(ns,'svg')
net.setAttribute('viewBox','0 0 134 100')
net.setAttribute('aria-hidden','true')
stars.append(net)
for(const [id,pos] of pts){
 const li=document.createElementNS(ns,'path')
 const path=LINKS.filter(l=>l.source===id&&pts.has(l.target)).map(l=>pts.get(l.target))
 li.setAttribute('d',[[50,47],...path].map(([x,y])=>'M'+(pos[0]*1.34)+' '+pos[1]+' L'+x*1.34+' '+y).join(' '))
 net.append(li)
}
const atlas=document.createElement('a')
atlas.href='atlas.html#map';atlas.textContent='Atlas';atlas.setAttribute('aria-label','Open the full map of '+stats.nodes+' entries')
stars.append(atlas)
function selectable(elements,apply){
 const select=i=>{elements.forEach((e,j)=>e.setAttribute('aria-pressed',String(i===j)));apply(i)}
 elements.forEach((e,i)=>e.onclick=()=>select(i))
 select(0)
}
selectable(entries.map(n=>{
 const btn=document.createElement('button')
 const [x,y]=pts.get(n.id)
 btn.textContent=n.label.split(' · ')[0]
 btn.style.left=x+'%';btn.style.top=y+'%';stars.append(btn);return btn
}),i=>get('detail').textContent=entries[i].quote)
const steps=[get('step').textContent,'I try the sentence in a scene. A draft lets me imagine how it sounds from the other side of the table.',
 'I read it aloud. I cut the words that sound certain where I still have a question, then remove the details that could identify someone.',
 'I choose a place for it. A question can open a conversation on Discord. A longer reflection belongs in the journal.',
 'I set the page aside. The next time I read it, I look for the question that survived the writing.']
selectable([...document.querySelectorAll('.stages button')],i=>get('step').textContent=steps[i])
for(const item of NODES.filter(n=>n.chapter==='rhythm'&&/\d+$/.test(n.label))){
 const [label,weight]=item.label.split(' '),row=document.createElement('p'),mark=document.createElement('span')
 row.textContent=label;mark.textContent=weight+'%';row.style.setProperty('--weight',mark.textContent)
 row.append(mark);get('rhythms').append(row)
}
// Optional wind and water ambience. Generated noise only, no downloads.
let context
const sound=get('sound')
async function toggleSound(){
 if(!context){
   const c=context=new AudioContext()
   const buf=c.createBuffer(2,9*c.sampleRate,c.sampleRate)
   for(let j=0;j<2;j++){
     const data=buf.getChannelData(j)
     let noise=0
     for(let i=0;i<data.length;i++){noise=.99*noise+.024*(Math.random()-.5);data[i]=noise*Math.min(1,i/4000,(data.length-i)/4000)}
   }
   const src=c.createBufferSource(),wind=c.createBiquadFilter(),wave=c.createOscillator(),gain=c.createGain()
   wind.type='lowpass';wind.frequency.value=950;wave.frequency.value=.097;gain.gain.value=540
   wave.connect(gain).connect(wind.frequency);wave.start()
   src.buffer=buf;src.loop=true;src.connect(wind).connect(c.destination);src.start()
 }
 const on=sound.getAttribute('aria-pressed')!=='true'
 if(on)await context.resume();else await context.suspend()
 sound.setAttribute('aria-pressed',String(on));sound.querySelector('span').textContent=on?'Sound on':'Sound off'
}
sound.onclick=()=>toggleSound().catch(()=>{sound.disabled=true;sound.querySelector('span').textContent='Unavailable'})
document.addEventListener('visibilitychange',()=>{
 if(context&&sound.getAttribute('aria-pressed')==='true'){if(document.hidden)context.suspend();else context.resume()}
})
