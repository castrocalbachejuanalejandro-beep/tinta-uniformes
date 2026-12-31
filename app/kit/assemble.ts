import {blank,layer,type Kit,type Layer} from './model'
import type {Settings,Cut} from './recognition'
export function assemble(original:Kit,s:Settings,face:number,keep:boolean,title:string,result:{w:number,h:number,parts:Cut[]},images:string[]){
 const k=keep?{...original}:blank()
 const fabric={a:s.base,b:s.trim,pattern:0}
 if(!keep){
 k.title=title.slice(0,48)
 k.front=k.back=fabric
 }
 if(!keep||!face){
 k.left={...fabric,a:face?s.right:s.left}
 k.right={...fabric,a:face?s.left:s.right}
 k.long=s.long;k.neck=s.neck;k.piping=s.base;k.trim=s.trim;k.cuffL=k.cuffR=s.cuff
 }
 k.mode=k.mode===2?2:0
 k[face?'back':'front']=fabric
 for(const field of ['player','number'] as const){
 const t=k[field]
 if(t.face===face||t.face===2)k[field]={...t,face:t.face===2?1-face:3}
 }
 k.layers=k.layers.filter(l=>l.part||l.face!==face).map(l=>!l.part&&l.face===2?{...l,face:1-face}:l)
 const {w,h}=result
 const parts:Layer[]=result.parts.map((a,i)=>({
 ...layer('image',a.label,0,face),id:'scan-'+crypto.randomUUID(),zone:'torso',src:images[i],
 ...(a.family&&a.ink?{group:'pigment-'+face+'s-'+a.family+'-'+i,color:a.ink,nativeInk:a.ink}:{}),
 x:214+572*(a.x+a.width/2)/w,y:1000*(a.y+a.height/2)/h,
 w:a.width*572/w,h:a.height*1000/h,locked:a.label==='Textura'
 }))
 k.layers=k.layers.concat(parts)
 if(k.layers.length>32)throw Error('Superas las 32 capas. Reduce las zonas o empieza una prenda nueva.')
 return k
}
