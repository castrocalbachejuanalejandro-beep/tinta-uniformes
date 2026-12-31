import {clamp,layer,type Kit} from './model'
import type {Box,Pixels} from './recognition'
import type {Panel} from './sheet-layout'
import {toHex} from './sheet-layout'

export type View={slot:number,box:Box,outline?:number[][],cut?:string[],axis?:number[][]}
export type Fill={slot:number,paths:{d:string,color:string}[],alpha:number}
export type Scene={views:View[],fills?:Fill[],poster?:boolean}

// Per-view silhouette, in the original sheet coordinate space. Overlapping
// garment boxes can therefore keep different pixels, e.g. a sleeve over a bib.
export function outlineMask(p:Pixels,v:View){
 const mask=new Uint8Array(p.width*p.height)
 const points=v.outline!.map(([x,y])=>[x*p.width/1000,y*p.height/1000])
 for(let y=0;y<p.height;y++){
 const xs:number[]=[]
 for(let i=0;i<points.length;i++){
 const [a,b]=points[i],[c,d]=points[(i+1)%points.length]
 if((b<=y&&d>y)||(b>y&&d<=y))xs.push(a+(c-a)*(y-b)/(d-b))
 }
 xs.sort((a,b)=>a-b)
 for(let j=0;j+1<xs.length;j+=2)mask.fill(1,y*p.width+Math.ceil(xs[j]),y*p.width+Math.ceil(xs[j+1]))
 }
 return mask
}

export function adaptViews(views:View[],locked?:boolean[]){
 const boxes:Box[]=Array.from({length:4},()=>[0,0,1000,1000])
 const present=[false,false,false,false]
 for(const v of views){
 const [a,b,c,d]=v.box
 if(!Number.isInteger(v.slot)||v.slot<0||v.slot>3||present[v.slot]||a<0||b<0||c>1000||d>1000||c-a<65||d-b<70)throw Error('Los perfiles propuestos son ambiguos. Conserva el recorte manual.')
 present[v.slot]=true
 boxes[v.slot]=v.box
 }
 if(locked&&locked.some((n,i)=>n!==present[i]))throw Error('El análisis no coincide con los archivos asignados.')
 return {boxes,present}
}

// Rectify a cropped or inclined jersey about its own axis. In contrast to a
// tight bounding box, the expected fabric width is allowed beyond the photo.
export function projectPhoto(a:Panel,p:Pixels,v:View,n:number,map:Int32Array,long:boolean,protect:(i:number)=>boolean){
 const {width:w,height:h,inside}=a
 const edge=(side:number,t:number)=>{
 const y=Math.round(t*(h-1)),s=side?1:-1
 for(let x=w>>1;x>=0&&x<w;x+=s){
 if(inside[y*w+x])continue
 let run=1
 while(x+s*run>=0&&x+s*run<w&&!inside[y*w+x+s*run])run++
 if(run>w*.019)return x-s
 }
 return side?w-1:0
 }
 const sample=(side:number,t:number)=>{
 const xs=Array.from({length:7},(_,i)=>edge(side,t+(i-3)*.007)).sort((a,b)=>a-b)
 return xs[3]
 }
 const left=v.box[0]<10||v.cut?.includes('left'),right=v.box[2]>990||v.cut?.includes('right')
 const slope=clamp((sample(left?1:0,.7)-sample(left?1:0,.56))/(h*.14),-.155,.155)
 let radius=left||right?h*.312:clamp((sample(1,.625)-sample(0,.625))/2,.305*h,.36*h)
 let mid=left?sample(1,.625)-radius:right?sample(0,.625)+radius:(sample(1,.625)+sample(0,.625))/2
 let start=[mid-slope*.625*h,h*.023],end=[mid+slope*.314*h,h*.965]
 if(v.axis?.length===2){
 const [u,b]=v.axis.map(([x,y])=>[x*p.width/1000-a.x,y*p.height/1000-a.y])
 if(b[1]-u[1]>h*.6&&Math.abs(u[0]-b[0])<h*.4){start=u;end=b;radius=(b[1]-u[1])*.332}
 }
 const skew=clamp((end[0]-start[0])/(end[1]-start[1]),-.22,.22)
 const at=(x:number,y:number)=>{
 const X=Math.round(x),Y=Math.round(y)
 if(X<0||X>=w||Y<0||Y>=h)return -1
 const i=Y*w+X
 return inside[i]?i:-1
 }
 const cx=(t:number)=>start[0]+t*(end[0]-start[0])
 const cy=(t:number)=>start[1]+t*(end[1]-start[1])
 const arms=[cx(.31)-sample(0,.31),sample(1,.31)-cx(.31)]
 if(left)arms[0]=0
 if(right)arms[1]=0
 for(let y=0;y<n;y++){
 const t=y/(n-1)
 for(let x=0;x<n;x++){
 const j=y*n+x,s=x/(n-1),side=+(s>.5),sign=side?1:-1
 const q=Math.abs(s-.5)/.286
 map[j]=0
 if(q>1){
 if(t>(long?1:1/2.2))continue
 // Reuse a visible opposite sleeve only for unmarked fabric.
 const donor=arms[side]<radius*1.2?1-side:side
 if(arms[donor]<radius*1.10)continue
 const u=(q-1)*.286/.214,f=t*(long?1:2.2)
 const dx=(donor?1:-1)*(radius*(.82+u*.1)+f*((arms[donor]-radius)*(.12+u*.84)+.08*radius))
 const z=.085+(1-u)*.105+f*((long?.94:.37)-u*.12-.085-(1-u)*.105)
 const i=at(cx(z)+dx,cy(z)-dx*skew)
 if(i>=0&&(!protect(i)||donor===side))map[j]=i+1
 continue
 }
 const dx=sign*radius*q
 const z=cy(t)-skew*dx
 // Do not carry a neckline or the neighbour's shoulder into the print.
 if(t<(v.slot?.088:.13)&&q<.43||q>.86&&t<.43&&sign*(cx(t)+dx-cx(.65))>radius*.95)continue
 let i=at(cx(t)+dx,z)
 if(i<0&&q>.54){
 const alt=at(cx(t)-dx,cy(t)+skew*dx)
 if(alt!==-1&&!protect(alt)&&Math.max(...a.data.subarray(alt*4,alt*4+3))<65)i=alt
 }
 if(i>=0)map[j]=i+1
 }
 }
}

// Sample small swatches along each outside seam, skipping text bounding
// boxes. Reconstruct a colour ribbon from the median of the textile samples,
// never the pixels of a logo. Back-left is the front-right leg, and vice versa.
export function seamArt(a:Panel,base:number[],slot:number,protectedAt:(i:number)=>boolean):Fill|undefined{
 const {width:w,height:h,inside,data}=a
 const paths:Fill['paths']=[]
 const median=(list:number[])=>list.sort((a,b)=>a-b)[list.length>>1]
 for(const side of [0,1]){
 const sign=side?-1:1
 const bands:{c:number[],width:number}[]=[]
 for(let j=0;j<32;j++){
 const colours:number[][]=[]
 for(let y=Math.floor(j*h/32);y<Math.floor((j+1)*h/32);y+=Math.max(1,Math.floor(h/320))){
 let x=side?w-1:0
 while(x>=0&&x<w&&!inside[y*w+x])x+=sign
 for(let k=0;k<w*.065;k+=Math.max(1,Math.round(w/180))){
 const X=x+k*sign,i=y*w+X
 if(X>=0&&X<w&&inside[i]&&!protectedAt(i))colours.push([data[i*4],data[i*4+1],data[i*4+2]])
 }
 }
 const c=colours.length?[0,1,2].map(i=>median(colours.map(v=>v[i]))):base
 const diff=Math.max(...c.map((v,i)=>Math.abs(v-base[i])))
 bands.push({c,width:diff<14?0:Math.min(11,2+diff/13)})
 }
 for(let j=0;j<bands.length;){
 if(!bands[j].width){j++;continue}
 const start=j
 while(j<bands.length&&bands[j].width&&j-start<6)j++
 if(j-start===1&&bands[start].width<5)continue
 const v=bands.slice(start,j)
 const c=toHex([0,1,2].map(i=>median(v.map(k=>k.c[i]))))
 const x=side?0:100,a=start*3.125,b=j*3.125
 const d=Math.round(median(v.map(k=>k.width)))*sign
 paths.push({color:c,d:'M'+x+' '+a+'L'+(x-d)+' '+Math.max(0,a-2)+'L'+(x-d*.5)+' '+(b-1)+'L'+x+' '+b+'Z'})
 }
 }
 if(!paths.length)return
 return {slot,paths,alpha:96}
}

// Describe fabric only. Measure ground, dominant accent and neutral shading
// from the real piece. No disconnected logos or individual glyphs are copied.
export function palette(a:Panel,base:number[]){
 const colors=new Map<number,number[]>()
 for(let i=0;i<a.inside.length;i+=2)if(a.inside[i]){
 const [r,g,b]=a.data.subarray(i*4,i*4+3)
 if(Math.max(r,g,b)-Math.min(r,g,b)<40||Math.max(Math.abs(r-base[0]),Math.abs(g-base[1]),Math.abs(b-base[2]))<42)continue
 const id=(r>>5)*64+(g>>5)*8+(b>>5)
 const group=colors.get(id)||[0,0,0,0]
 group[0]++;group[1]+=r;group[2]+=g;group[3]+=b;colors.set(id,group)
 }
 const weight=(g:number[])=>Math.sqrt(g[0])*(Math.max(...g.slice(1))-Math.min(...g.slice(1)))/g[0]
 const best=Array.from(colors.values()).sort((a,b)=>weight(b)-weight(a))[0]
 if(!best||best[0]<a.width*a.height*.0009)return
 return toHex(best.slice(1).map(v=>v/best[0]))
}

function drawing(slot:number,paths:Fill['paths'],alpha:number,label:string){
 const part=+(slot>1)
 return {...layer('drawing',label,part,slot%2),id:'propuesta-'+crypto.randomUUID(),x:500,y:500,w:part?1000:572,h:1000,zone:part?'all':'torso',color:paths[0].color,src:JSON.stringify(paths),alpha}
}
export function continueArt(k:Kit,present:boolean[],fills:Fill[]=[],match=true,extend=true,scene?:Scene,seam?:Fill){
 const proposed=[]
 if(extend&&!k.long&&scene?.poster&&present.slice(0,2).some(Boolean)){
 const ref=present[0]?k.front:k.back
 if(ref.a!==ref.b){
 // A continuous cuff on the two halves, behind the actual scan.
 const paths=[{color:ref.b,d:'M0 39L9 38L21.4 32V32.6L9 38.6L0 39.6ZM100 39L91 38L78.6 32V32.6L91 38.6L100 39.6Z'},{color:ref.b,d:'M0 43H21.4V43.4H0ZM100 43H78.6V43.4H100Z'}]
 proposed.push({...drawing(0,paths,85,'Puños propuestos'),id:'scan-rect-'+crypto.randomUUID(),zone:'sleeves',face:2,w:1000})
 }
 }
 for(const slot of [0,1,2,3]){
 if(!present[slot^1]&&!present[slot])continue
 const missing=!present[slot]
 if(missing?!match:!extend)continue
 const art=fills.find(f=>f.slot===slot&&f.paths.length>0)
 if(art&&(missing||scene?.views.find(v=>v.slot===slot)?.cut?.length)){
 proposed.push(drawing(slot,art.paths,art.alpha,'Continuación · IA'))
 continue
 }
 if(!missing||slot<2)continue
 const {a,b}=k.pants
 if(seam&&seam.slot===slot)proposed.push(drawing(slot,seam.paths,seam.alpha,'Continuidad de color · costados'))
 if(a===b)continue
 // Draw the halves in back-view order. The outer seams are x=0 and x=100.
 const light=parseInt(a.slice(1,3),16)*.3+parseInt(a.slice(3,5),16)*.59+parseInt(a.slice(5),16)*.11>140
 const shade=light?'#161616':'#ffffff'
 const lines=Array.from({length:9},(_,i)=>{
 const t=i*4
 return 'M0 '+t+'L29 '+(t+18)+'L50 '+(t+4)+'V'+(t+5.4)+'L29 '+(t+19.4)+'L0 '+(t+1.4)+'ZM100 '+t+'L71 '+(t+18)+'L50 '+(t+4)+'V'+(t+5.4)+'L71 '+(t+19.4)+'L100 '+(t+1.4)+'Z'
 }).join('')
 if(scene?.poster)proposed.push(drawing(slot,[{color:shade,d:lines}],8,'Trama propuesta · pantaloneta'))
 if(scene?.poster||!seam)proposed.push(drawing(slot,[{color:b,d:'M0 0H5L0 46ZM100 0H95L100 46ZM0 91L27 87L50 65V66L27 88L0 92ZM100 91L73 87L50 65V66L73 88L100 92Z'}],92,'Costados propuestos · pantaloneta'))
 }
 k.layers=[...proposed.slice(0,Math.max(0,45-k.layers.length)),...k.layers]
 return k
}

// Deskew each short leg as a tapered quadrilateral. Estimate one top
// and bottom per leg instead of pulling every row to the template width.
export function projectLegs(a:Panel,n:number,map:Int32Array){
 const {width:w,height:h,inside}=a
 const row=(side:number,t:number)=>{
 const sample:number[]=[]
 for(let j=-4;j<=4;j++){
 const y=Math.round((t+j*.006)*h)
 let x=side?w-1:0
 while(x>=0&&x<w&&!inside[y*w+x])x+=side?-1:1
 sample.push(x)
 }
 return sample.sort((a,b)=>a-b)[4]
 }
 const div=Math.floor(w*.5)
 let crotch=div
 for(let y=Math.round(h*.65);y<h*.9;y++){
 let count=0,total=0
 for(let x=Math.floor(w*.33);x<w*.67;x++)if(!inside[y*w+x]){count++;total+=x}
 if(count>w*.018){crotch=Math.round(total/count);break}
 }
 const mid=(row(0,.26)+row(1,.26))*.5
 for(let side=0;side<2;side++){
 const high=row(side,.235),low=row(side,.746)
 const slope=clamp((low-high)/.511,-w*.33,w*.33)
 const bottom:number[]=[]
 const top:number[]=[]
 for(let j=0;j<24;j++){
 const x=Math.round(crotch+(low-crotch)*(.15+.028*j))
 let b=h-1,t=0
 while(b>=0&&!inside[b*w+x])b--
 while(t<h&&!inside[t*w+x])t++
 bottom.push(b);top.push(t)
 }
 const median=(a:number[])=>a.sort((a,b)=>a-b)[12]
 const stop=clamp(median(bottom),h*.76,h-1)
 const start=clamp(median(top),0,h*.16)
 const half=Math.floor(n/2)
 for(let y=0;y<n;y++){
 const t=y/(n-1)
 const outer=high+slope*(t-.235)+(side?-1:1)*.002*w
 const inner=mid+(crotch-mid)*t+(side?1:-1)*Math.max(0,t-.66)*w*.126
 for(let x=side?half:0;x<(side?n:half);x++){
 const q=Math.abs((x/(n-1)-.5)*2)
 const X=clamp(Math.round(inner+(outer-inner)*q),0,w-1)
 const Y=clamp(Math.round(start+t*(stop-start)),0,h-1)
 const i=Y*w+X
 map[y*n+x]=inside[i]?i+1:0
 }
 }
 }
}
