import {fields,register} from './registration'
import {palette as accentOf,outlineMask,seamArt,projectLegs,projectPhoto,type Scene,type View} from './completion'
import {extendCloth,unwrapSleeves} from './extend'
import {partition,familyTitle,attachEdges} from './pattern-analysis'
import {blank,clamp,layer,positioned,type Kit,type Layer} from './model'
import {slicePanel,delta,toHex,colorAt,type Panel} from './sheet-layout'
import {lettering} from './lettering'
import type {Pixels,Box} from './recognition'

type Ink={erase?:boolean,repair?:boolean,label:string,ink:string,transcript?:string,group:string}
type Piece=Ink&Pixels&{x:number,y:number,w:number,h:number,slot:number}
export type Selection={erase?:boolean,box:Box,label:string,slot:number,all?:boolean,text?:string,auto?:boolean}
const peak=(a:number[])=>Math.max(...a)-Math.min(...a)
// Antialiasing creates several shades between each printed ink and the fabric.
// Project them onto the same color ramp before looking for additional families.
function alongRamp(base:number[],ink:number[],sample:number[]){
 const vector=ink.map((c,i)=>c-base[i]),distance=vector.reduce((s,n)=>s+n*n,0)
 const t=vector.reduce((s,v,i)=>s+v*(sample[i]-base[i]),0)/Math.max(1,distance)
 const residual=Math.max(...vector.map((v,i)=>Math.abs((sample[i]-base[i])-t*v)))
 return t>.12&&t<1.2&&residual<13
}
function swatches(a:Panel){
 const bins=new Map<number,number[]>()
 for(let i=0;i<a.inside.length;i++)if(a.inside[i]){
 const j=4*i,r=a.data[j],g=a.data[j+1],b=a.data[j+2]
 const id=(r>>4)*256+(g>>4)*16+(b>>4)
 const v=bins.get(id)||[0,0,0,0]
 v[0]++;v[1]+=r;v[2]+=g;v[3]+=b;bins.set(id,v)
 }
 return Array.from(bins.values()).sort((a,b)=>b[0]-a[0]).map(v=>({n:v[0],rgb:v.slice(1).map(x=>Math.round(x/v[0]))}))
}
function cutRows(width:number,height:number,at:(i:number)=>boolean){
 const edges:number[][]=[]
 for(let y=0;y<height;y++){
 const runs:number[][]=[]
 let start=-1
 for(let x=0;x<=width;x++){
 if(x<width&&at(y*width+x)){if(start===-1)start=x}
 else if(start!==-1){if(x-start>=width*.007)runs.push([start,x-1]);start=-1}
 }
 const center=runs.find(([l,r])=>l<width*.52&&r>width*.48)
 const left=runs[0],right=runs.at(-1)
 edges.push(left&&right?[left[0],right[1],center?.[0]??left[0],center?.[1]??right[1],left[1],right[0]]:(edges.at(-1)||[0,width-1,0,width-1,0,width-1]))
 }
 return edges
}
function form(p:Pixels){
 return cutRows(p.width,p.height,i=>p.data[4*i+3]>110)
}
function mapPiece(p:Panel,slot:number,target:Pixels,edges:number[][],labels:Uint8Array,info:Ink[],original?:number[],extend=false,long=false,sourcePhoto?:Pixels,view?:View,curves?:Layer[],accent?:string){
 const {width:w,height:h}=p,leg=slot>=2
 const source=cutRows(w,h,i=>p.inside[i]===1)
 const sourceCenter=leg?w/2:(source[Math.floor(h*.67)][2]+source[Math.floor(h*.67)][3])/2
 const axis=Math.round(sourceCenter)
 const size=clamp(Math.min(Math.max(w,h),original?Math.max(...original):Infinity),48,2400)
 const map=new Int32Array(size*size),bounds=info.map(()=>[size,size,-1,-1,0])
 // Keep the chest at constant scale so straight letters do not bend along the waist.
 // Map the side panels independently of the chest. Ignore the hem arc when estimating width.
 function profile(rows:number[][],center:number,side:number,leg:boolean){
 const H=rows.length,sign=side?1:-1
 const edge=(y:number)=>(rows[clamp(Math.round(y*H),0,H-1)][side]-center)*sign
 const midWidth=Array.from({length:13},(_,i)=>edge(.58+i*.012)).sort((a,b)=>a-b)[6]
 const radius=Array.from({length:H},(_,i)=>{
 const t=i/H
 if(leg)return edge(clamp(t,.04,.83))
 const start=extend?midWidth:edge(.56)
 if(t<.35)return Math.max(start,center*.54)
 if(t<.56){
 const outer=Math.max(start,center*.54)
 return outer+(start-outer)*((t-.35)/.21)
 }
 return edge(clamp(t,.56,.91))
 })
 const smooth=radius.map((v,j)=>{
 let sum=0,n=0
 for(let i=Math.max(0,j-5);i<=Math.min(j+5,H-1);i++){sum+=radius[i];n++}
 return Math.max(1,sum/n)
 })
 return (v:number)=>smooth[clamp(Math.round(v*H),0,H-1)]
 }
 const body=[profile(source,axis,0,leg),profile(source,axis,1,leg)]
 const shape=[profile(edges,target.width/2,0,leg),profile(edges,target.width/2,1,leg)]
 const outer=(rows:number[][],c:number,side:number)=>Math.max(...rows.slice(0,Math.round(rows.length*.5)).map(v=>Math.abs(v[side]-c)))
 const reach=[outer(source,axis,0),outer(source,axis,1)]
 const mid=target.width/2
 for(let y=0;y<size;y++){
 const v=y/(size-1)
 for(let side=0;side<=1;side++){
 const sign=side?1:-1,R=body[side](v),T=shape[side](v)
 const chest=Math.min(body[0](.43),body[1](.43)),flat=.244*target.width
 const x1=side?Math.floor(size/2):0,x2=side?size:Math.floor(size/2)
 for(let x=x1;x<x2;x++){
 const tx=(x*target.width/size-mid)*sign
 const arm=!leg&&tx>(extend?.286*target.width:T)&&v<(long?1:.495)
 let u=0,sy=v
 if(leg)u=tx/T*R
 else if(arm){
 const boundary=extend?.286*target.width:T
 const dist=clamp((tx-boundary)/(mid-boundary),0,1)
 const max=Math.max(...reach),short=reach[side]<max*.895
 u=R+(max-R)*dist
 sy=v*(1+.13*clamp((v-.18)/.24,0,1)*(1-dist))
 if(short&&dist>.12)u=-u
 }else{
 const breadth=extend?.286*target.width:T
 const z=Math.min(breadth*.67,flat*.64)
 const fixed=z*chest/flat
 u=tx<z?tx*chest/flat:fixed+(R-fixed)*clamp((tx-z)/Math.max(breadth-z,1),0,1)
 if(tx>breadth&&v>(long?1:.49))u=R+tx-breadth
 }
 const Y=clamp(Math.round(sy*(h-1)),0,h-1)
 u=axis+u*sign
 const i=Y*w+clamp(Math.round(u),0,w-1),id=labels[i]
 if(extend){
 const ti=(Math.floor(y*target.height/size)*target.width+Math.floor(x*target.width/size))*4

 if(!p.inside[i]||u<0||u>=w||sy>1||(leg||arm)&&target.data[ti+3]<100)continue
 }else if(!id)continue
 map[y*size+x]=i+1
 }
 }
 }
 if(extend)extendCloth(map,size,leg,long,labels,info.map((v,i)=>i===0||!v.transcript&&(v.group.startsWith('pigment')||v.group==='texture'||v.label==='Detalles')))
 if(extend&&!leg){
 if(!long)unwrapSleeves(map,size,p.inside,w,h,axis,body.map(f=>f(.67)),i=>{const t=info[labels[i]];return !!t.transcript||!!labels[i]&&!t.group&&t.label!=='Detalles'})
 // Remove the photographed collar after rectification, without sampling through
 // the opening or moving a back crest upward. Preserve protected annotations.
 const neck=slot===0?.158:.054
 for(let y=0;y<neck*size;y++){
 const half=Math.floor((.032+.108*Math.sqrt(1-(y/(neck*size))**2))*size)
 for(let x=Math.floor(size/2)-half;x<=Math.floor(size/2)+half;x++){
 const j=y*size+x,t=info[labels[map[j]-1]]
 if(t&&!t.transcript&&(t.group||t.label==='Detalles'))map[j]=0
 }
 }
 }
 if(extend&&leg&&sourcePhoto&&view)projectLegs(p,size,map)
 if(extend&&!leg&&sourcePhoto&&view)projectPhoto(p,sourcePhoto,view,size,map,long,i=>{
 const t=info[labels[i]]
 return !!t.transcript||!!labels[i]&&!t.group&&t.label!=='Detalles'
 })
 if(extend&&view&&curves&&accent)curves.push(...register(map,size,p,slot,accent,i=>!!info[labels[i]].transcript))
 for(let j=0;j<map.length;j++)if(map[j]){
 const id=labels[map[j]-1]
 if(!id){map[j]=0;continue}
 const r=bounds[id],x=j%size,y=Math.floor(j/size)
 r[0]=Math.min(r[0],x);r[1]=Math.min(r[1],y);r[2]=Math.max(r[2],x);r[3]=Math.max(r[3],y);r[4]++
 }
 const pieces=bounds.map(([l,t,r,b,n],id)=>{
 if(n<Math.max(8,size*size*.00008)&&!info[id].transcript)return null
 const width=r-l+1,height=b-t+1
 return {...info[id],slot,width,height,x:(l+width/2)*1000/size,y:(t+height/2)*1000/size,w:width*1000/size,h:height*1000/size,data:new Uint8ClampedArray(width*height*4)}
 })
 for(let j=0;j<map.length;j++)if(map[j]){
 const i=map[j]-1,id=labels[i],piece=pieces[id]
 if(!piece)continue
 const [l,t]=bounds[id],k=4*((Math.floor(j/size)-t)*piece.width+j%size-l)
 piece.data.set(p.data.subarray(4*i,4*i+4),k)
 }
 const result:Piece[]=pieces.filter((v):v is NonNullable<typeof v>=>!!v)
 if(result.some(v=>v.repair)){
 const fill=repairText(p,labels,info,map,size,slot)
 if(fill)result.unshift(fill)
 }
 return result.filter(v=>!v.erase)
}
export function scanSheet(p:Pixels,mask:Uint8Array,boxes:Box[],templates:Pixels[],long=false,sensitivity=30,selections:Selection[]=[],present?:boolean[],original?:number[][],patterns=true,extend=false,scene?:Scene,clean=true){
 const kit=blank(),parts:Piece[]=[],forms=templates.map(form),family:number[][]=[]
 kit.mode=boxes.length===4&&(!present||present[2]||present[3])?(present&&!present[0]&&!present[1]?1:2):0;kit.long=long
 const bases:string[]=[],curves:Layer[]=[]
 let seam:ReturnType<typeof seamArt>
 let mirrored=false
 for(const [slot,box] of boxes.entries()){
 if(present&&!present[slot])continue
 const view=scene?.views.find(v=>v.slot===slot)
 const a=slicePanel(p,view?.outline?.length?outlineMask(p,view):mask,box),{width:w,height:h,inside,data}=a
 if(scene?.poster&&slot>=2&&!view?.outline){
 for(let y=0;y<h*.11;y++)for(let x=0;x<w;x++)if(x<w*.09||x>w*.76||y<h*.045)inside[y*w+x]=0
 }
 if(slot<2){
 const row=cutRows(w,h,i=>!!inside[i])[Math.floor(h*.67)]
 const ratio=(row[2]+row[3])/2/w
 if(ratio<.473||ratio>.527)mirrored=true
 }
 const colors=swatches(a),base=colors[0]?.rgb||[0,0,0],ground=toHex(base),leg=slot>=2
 bases.push(ground)
 const labels=new Uint8Array(inside.length)
 const inks:Ink[]=[{label:'Fondo',ink:ground,group:''},{label:'Textura',ink:ground,group:'texture'}]
 const words=scene?.poster?[]:[...lettering(a,base,false),...lettering(a,base,true)].slice(0,3)
 for(const word of words){
 const id=inks.push({label:word.label+' · '+word.text,transcript:word.text,ink:word.color,group:''})-1
 for(const i of word.indices)labels[i]=id
 }
 // Pick common inks after text removal, preventing white lettering from becoming pattern.
 const counts=new Map<number,number>()
 for(let i=0;i<labels.length;i++)if(inside[i]&&!labels[i]){
 const k=4*i,id=(data[k]>>4)*256+(data[k+1]>>4)*16+(data[k+2]>>4)
 counts.set(id,(counts.get(id)||0)+1)
 }
 const palette:number[][]=[],ids:number[]=[]
 for(const c of colors){
 const rgb=c.rgb,key=(rgb[0]>>4)*256+(rgb[1]>>4)*16+(rgb[2]>>4)
 if((counts.get(key)||0)<w*h*.0015||delta(rgb,base)<sensitivity||palette.some(t=>delta(t,rgb)<Math.max(26,2*sensitivity)||sensitivity>23&&alongRamp(base,t,rgb)))continue
 const neutral=peak(rgb)<35
 let idx=family.findIndex(t=>delta(t,rgb)<37)
 if(idx<0){idx=family.length;family.push(rgb)}
 ids.push(inks.push({label:neutral?'Patrón '+(idx+1):'Gráfica '+(idx+1),ink:toHex(rgb),group:'pigment-'+idx})-1)
 palette.push(rgb)
 if(palette.length>=4)break
 }
 let extras=0
 for(let i=0;i<labels.length;i++)if(inside[i]&&!labels[i]){
 const color=colorAt(a,i),diff=delta(color,base)
 if(diff<sensitivity){if(extend&&scene?.poster||diff>=Math.max(12,sensitivity*.43))labels[i]=1;continue}
 let best=Infinity,id=0
 for(let j=0;j<palette.length;j++){
 const d=delta(color,palette[j]);if(d<best){id=ids[j];best=d}
 }
 if(!id||best>100){
 if(!extras)extras=inks.push({label:'Detalles',group:'',ink:toHex(color)})-1
 id=extras
 }
 labels[i]=id
 }
 // Preserve anti-aliased lettering even after moving or hiding a name.
 for(let q=0;q<words.length;q++)for(const i of words[q].indices){
 const n=4*i
 for(const u of [i-1,i+1,i-w,i+w])if(inside[u]&&labels[u]!==q+2){
 const color=colorAt(a,u),bright=data[n]>127
 if(peak(color)<32&&(bright?color[0]>base[0]+46:color[0]<base[0]-46))labels[u]=q+2
 }
 }
 if(extend&&words.length){
 // In a flattened mockup the outline of a number can be darker than the
 // fabric. Include the narrow outline in the same removable text layer.
 const before=labels.slice()
 for(let i=2*w+2;i<labels.length-2*w-2;i++){
 if(!inside[i]||before[i]>=2&&before[i]<words.length+2)continue
 const color=colorAt(a,i)
 if(peak(color)>24||Math.abs(color[0]-base[0])<8)continue
 for(const step of [-1,1,-w,w,-w-1,-w+1,w-1,w+1]){
 const id=before[i+step]||before[i+step*2]
 if(id>=2&&id<words.length+2){labels[i]=id;break}
 }
 }
 }
 const planned=selections.filter(z=>z.slot===slot)
 const found=clean&&!planned.some(z=>z.all&&z.text)&&!words.length?fields(a,p,slot,base):[]
 for(const z of [...found,...planned]){
 const [l,t,r,b]=z.box.map((v,i)=>Math.round(v*(i%2?p.height:p.width)/1000)-(i%2?a.y:a.x))
 if(z.text){
 const matched=words.findIndex(word=>word.indices.filter(v=>v%w>=l&&v%w<r&&Math.floor(v/w)>=t&&Math.floor(v/w)<b).length>word.indices.length*.64)
 if(matched!==-1&&!z.all){
 inks[matched+2].transcript=z.text;inks[matched+2].label=z.label+' · '+z.text;continue
 }
 }
 const id=inks.push({label:z.label,group:'',ink:'#ffffff',erase:z.erase,transcript:z.erase?' ':z.text,repair:z.erase||!!z.all&&!!z.text&&/^(dorsal|nombre|número|numero|jugador)\b/i.test(z.label)})-1
 for(let y=Math.max(0,t);y<Math.min(h,b);y++)for(let x=Math.max(0,l);x<Math.min(w,r);x++){
 const i=y*w+x
 if(inside[i]&&(z.all||labels[i]>1)&&(!z.auto||z.all||labels[i]>words.length+1))labels[i]=id
 }
 }
 if(slot===0||slot===1){
 const cloth={a:ground,b:scene?accentOf(a,base)||ground:toHex(palette[0]||base),pattern:0}
 kit[slot?'back':'front']=cloth
 if(!slot||present&&!present[0]){
 kit.left={...cloth};kit.right={...cloth};kit.piping=ground;kit.cuffL=kit.cuffR=ground
 const x=(cutRows(w,h,i=>!!inside[i])[Math.floor(h*.7)])
 const cx=(x[0]+x[1])/2
 let hits=0,end=0
 const accent=palette.find(c=>peak(c)>48)
 if(accent)for(let y=0;y<.22*h;y++)for(let u=Math.floor(cx-.032*w);u<=cx+.032*w;u++)if(delta(colorAt(a,y*w+u),accent)<36){hits++;end=Math.max(end,y/h)}
 kit.trim=hits>w*h*.0005?toHex(accent!):ground
 kit.neck=end>.162?1:0
 }
 }else if(slot===2||present&&!present[2]){
 kit.pants={a:ground,b:present&&present[2]!==present[3]?accentOf(a,base)||toHex(palette[0]||base):toHex(palette[0]||base),pattern:0}
 kit.legL=kit.legR=kit.belt=kit.hem=ground
 }
 // The editor adds its own collar. Remove only the matching trim inside the neck field.
 if(!leg&&kit.trim!==ground&&!scene?.poster){
 const row=cutRows(w,h,i=>!!inside[i])[Math.floor(h*.7)],center=(row[0]+row[1])/2
 const trim=[1,3,5].map(i=>parseInt(kit.trim.slice(i,i+2),16))
 for(let y=0;y<h*(slot?.068:.216);y++)for(let x=Math.max(0,Math.round(center-w*.19));x<Math.min(w,center+w*.19);x++){
 const i=y*w+x
 if(labels[i]>1+words.length&&delta(colorAt(a,i),trim)<70)labels[i]=0
 }
 }
 if(patterns){
 attachEdges(labels,data,w,base,ids,[1,...ids,...(extras?[extras]:[])])
 let budget=Math.floor((48-selections.length)/(present?.filter(Boolean).length||boxes.length))-inks.length+1+selections.filter(z=>z.slot===slot).length
 for(const id of [...ids,1]){
 if(budget<=0)break
 const ink=inks[id],group=id===1?'pigment-texture':ink.group
 budget-=partition(labels,w,id,budget,key=>inks.push({...ink,label:familyTitle(key),group:group+'-'+key})-1)
 }
 }
 if(extend&&view?.cut?.length&&scene?.fills?.some(v=>v.slot===slot)){
 // A proposed vector underlay is visible only in the holes. Base-colour
 // pixels from the original photograph must remain opaque as well.
 for(let j=0;j<inside.length;j++)if(inside[j]&&!labels[j])labels[j]=1
 }
 if(leg&&present&&!present[slot^1])seam=seamArt(a,base,slot^1,i=>{
 const ink=inks[labels[i]]
 return !!ink.transcript||!!labels[i]&&!ink.group&&ink.label!=='Detalles'
 })
 const layers=mapPiece(a,slot,templates[+leg],forms[+leg],labels,inks,original?.[slot],extend,long,p,scene?.poster||view?.axis?.length||view?.cut?.length?view:undefined,curves,leg?kit.pants.b:slot?kit.back.b:kit.front.b)
 // Put all text and manually selected artwork on top for easier editing.
 parts.push(...layers.filter(v=>!v.transcript),...layers.filter(v=>v.transcript))
 }
 if(present){
 if(!present[0])kit.front={...kit.back}
 if(!present[1])kit.back={...kit.front}
 }
 return {kit,parts,curves,bases,mirrored,extend,seam}
}
export function finishSheet(result:ReturnType<typeof scanSheet>,images:string[],title:string){
 const k:Kit={...result.kit,title:title.slice(0,48)}
 k.layers=result.parts.map((v,i):Layer=>positioned({
 ...layer('image',v.label,+(v.slot>=2),v.slot%2),id:(result.extend?'scan-rect-':'scan-kit-')+crypto.randomUUID(),zone:'all',src:images[i],
 color:v.ink,nativeInk:v.ink,group:v.group,transcript:v.transcript||'',x:v.x,y:v.y,w:v.w,h:v.h,locked:v.group==='texture'
 }))
 k.layers.push(...result.curves.slice(0,Math.max(0,45-k.layers.length)))
 if(k.layers.length>48)throw Error('Hay demasiadas zonas. Agrupa varias tintas antes de continuar.')
 return k
}

// Rebuild a separate background underneath explicitly identified player
// fields. Synthesize the cloth from nearby colours along the grain, without
// picking up another field, a crest or high-contrast lettering.
function repairText(a:Panel,ids:Uint8Array,inks:Ink[],map:Int32Array,n:number,slot:number):Piece|undefined{
 const {width:w,height:h,inside,data}=a
 const chosen=inks.map(i=>!!i.repair),allowed=inks.map((v,i)=>!i||!v.transcript&&!!v.group)
 const base=[1,3,5].map(i=>parseInt(inks[0].ink.slice(i,i+2),16))
 const repair=new Uint8ClampedArray(n*n*4)
 const up=new Int32Array(w*h),down=new Int32Array(w*h)
 const left=new Int32Array(w*h),right=new Int32Array(w*h)
 const valid=(i:number)=>{
 if(!inside[i]||!allowed[ids[i]])return false
 const j=i*4,r=data[j],g=data[j+1],b=data[j+2]
 return Math.max(r,g,b)-Math.min(r,g,b)>40||Math.abs(r+g+b-base[0]-base[1]-base[2])<174
 }
 for(let i=0;i<w*h;i++){
 up[i]=valid(i)?i+1:i>=w?up[i-w]:0
 const j=w*h-1-i
 down[j]=valid(j)?j+1:j<w*(h-1)?down[j+w]:0
 left[i]=valid(i)?i+1:i%w?left[i-1]:0
 right[j]=valid(j)?j+1:(j+1)%w?right[j+1]:0
 }
 let hits=0
 for(let j=0;j<map.length;j++){
 const i=map[j]-1
 if(i<0||!chosen[ids[i]])continue
 const y=Math.floor(i/w),x=i%w
 const sum=[0,0,0]
 let weight=0
 // Interpolate neighbouring columns with a soft grain. Adjacent fields
 // share the same clean sampling mask, so digits cannot bleed into a name.
 const radius=Math.max(2,Math.round(w*.018))
 for(let dx=-radius;dx<=radius;dx++){
 const u=clamp(x+dx,0,w-1),at=y*w+u
 const A=up[at]-1,B=down[at]-1
 const t=A>=0&&B>A?(at-A)/(B-A):B>=0?1:0
 const gain=(radius+1-Math.abs(dx))*(chosen[ids[at]]?1:.35)
 weight+=gain
 for(let c=0;c<3;c++){
 const start=A<0?base[c]:data[4*A+c],end=B<0?base[c]:data[4*B+c]
 sum[c]+=gain*(start*(1-t)+end*t)
 }
 }
 // Blend the four valid margins in source coordinates. Reflect short
 // runs of real textile into the edge before fading into the grain model.
 const grain=2.1*Math.sin(17*x+Math.sin(49*y)*8)
 const feather=Math.max(4,Math.min(w,h)*.074)
 let total=1
 for(let c=0;c<3;c++)sum[c]/=weight
 for(const [index,step] of [[left[i]-1,-1],[right[i]-1,1],[up[i]-1,-w],[down[i]-1,w]]){
 if(index<0)continue
 const dist=Math.abs((index-i)/step)
 if(dist>=feather)continue
 const donor=index+step*Math.floor(dist*.7)
 const sample=(Math.abs(step)>1||Math.floor(donor/w)===y)&&valid(donor)?donor:index
 const gain=(feather-dist)**2/(dist*dist+feather)
 for(let c=0;c<3;c++)sum[c]+=gain*data[4*sample+c]
 total+=gain
 }
 for(let c=0;c<3;c++)repair[4*j+c]=sum[c]/total+grain
 repair[4*j+3]=255;hits++
 }
 if(!hits)return
 return {label:'Fondo bajo los datos',ink:inks[0].ink,group:'texture',x:500,y:500,w:1000,h:1000,width:n,height:n,slot,data:repair}
}
