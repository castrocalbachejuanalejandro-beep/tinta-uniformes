// Adapt the coordinate output only. No SVG document, markup or script from
// an upload is ever evaluated. The acceptance test uses the original pixels.
import tracer from './vendor/imagetracer_v1.2.6.js'
import {canvas} from '../design'
import {fetchImage} from './draw'
import type {Kit,Layer} from './model'
type Seg={x1:number,y1:number,x2:number,y2:number,x3?:number,y3?:number}
type Contour={segments:Seg[],isholepath:boolean,holechildren:number[]}
type Color={r:number,g:number,b:number,a:number}
type Drawing={d:string,color:string}[]

export function flatPalette(data:Uint8ClampedArray){
 const bins=new Map<number,number>()
 let opaque=0,clear=0,soft=0
 for(let i=0;i<data.length;i+=4){
 const a=data[i+3]
 if(a<5){clear++;continue}
 if(a<250){soft++;continue}
 opaque++
 const key=(data[i]<<16)|(data[i+1]<<8)|data[i+2]
 bins.set(key,1+(bins.get(key)||0))
 if(bins.size>1800)return
 }
 if(opaque<80||soft>opaque*.18)return
 const colors=Array.from(bins).sort((a,b)=>b[1]-a[1]).slice(0,8)
 if(colors.reduce((s,v)=>s+v[1],0)<opaque*.975)return
 const pal=colors.map(([v])=>({r:v>>16,g:v>>8&255,b:v&255,a:255}))
 if(clear||soft)pal.push({r:0,g:0,b:0,a:0})
 return pal
}
export function traceDrawing(input:ImageData):Drawing|undefined{
 const {data,width:w,height:h}=input
 const pal=flatPalette(data)
 if(!pal||w*h>1650000)return
 const result=tracer.imagedataToTracedata(input,{pal,colorquantcycles:1,ltres:.18,qtres:.25,pathomit:0,rightangleenhance:true,layering:0,blurradius:0}) as {layers:Contour[][],palette:Color[]}
 const pair=(x:number,y:number)=>+(100*x/w).toFixed(4)+' '+ +(100*y/h).toFixed(4)
 function path(part:Contour,reverse=false){
 const list=reverse?part.segments.slice().reverse():part.segments
 if(!list.length)return ''
 const start=list[0]
 let d='M'+(reverse?pair(start.x3??start.x2,start.y3??start.y2):pair(start.x1,start.y1))
 for(const s of list){
 const end=reverse?pair(s.x1,s.y1):pair(s.x3??s.x2,s.y3??s.y2)
 d+=s.x3===undefined?'L'+end:'Q'+pair(s.x2,s.y2)+' '+end
 }
 return d+'Z'
 }
 const drawing:Drawing=[]
 for(const [index,layer] of result.layers.entries()){
 const {r,g,b,a}=result.palette[index]
 if(!a)continue
 let d=''
 for(const part of layer)if(!part.isholepath){
 d+=path(part)
 for(const child of part.holechildren)d+=path(layer[child],true)
 if(d.length>45000)return
 }
 if(d)drawing.push({color:'#'+[r,g,b].map(v=>v.toString(16).padStart(2,'0')).join(''),d})
 }
 if(drawing.length&&JSON.stringify(drawing).length<47500)return drawing
}

// Error on premultiplied colour AND coverage. Reject even a small local
// defect inside a logo rather than allowing the background to hide it.
export function agrees(a:Uint8ClampedArray,b:Uint8ClampedArray,w:number){
 if(!a.length||a.length!==b.length)return false
 let area=0,loss=0,bad=0
 const cols=Math.ceil(w/16),cells=new Uint16Array(cols*Math.ceil(a.length/4/w/16))
 for(let j=0;j<a.length;j+=4){
 const x=a[j+3],y=b[j+3]
 if(!x&&!y)continue
 area++
 let diff=Math.abs(x-y)
 for(let i=j;i<j+3;i++)diff=Math.max(diff,Math.abs(a[i]*x-b[i]*y)/255)
 loss+=diff
 if(diff>95){
 const cell=Math.floor(j/4%w/16)+cols*Math.floor(j/4/w/16)
 if(++cells[cell]>7)return false
 bad++
 }
 }
 return area>0&&bad<=area*.0015&&loss/area<=2.4
}
export async function faithful(k:Kit){
 const layers:Layer[]=[],originals:Layer[]=[]
 for(const l of k.layers){
 layers.push(l)
 if(l.kind!=='image'||l.hidden||l.locked||l.tint||l.light||l.hue||l.chroma||l.contrast||l.transcript||l.group==='texture'||l.id.startsWith('scan-flat-')||k.layers.length+originals.length>=44)continue
 const img=await fetchImage(l.src),w=img.width,h=img.height
 if(w*h>1650000||w<16||h<16)continue
 const c=canvas(w,h),g=c.getContext('2d',{willReadFrequently:true})!
 try{
 g.drawImage(img,0,0)
 const input=g.getImageData(0,0,w,h),paths=traceDrawing(input)
 if(!paths)continue
 g.clearRect(0,0,w,h);g.scale(w/100,h/100)
 for(const v of paths){g.fillStyle=v.color;g.fill(new Path2D(v.d))}
 if(!agrees(input.data,g.getImageData(0,0,w,h).data,w))continue
 originals.push({...l,id:'original-'+crypto.randomUUID(),label:'Original · '+l.label,hidden:true})
 layers[layers.length-1]={...l,kind:'drawing',color:paths[0].color,src:JSON.stringify(paths)}
 }catch{/* Any unsupported contour keeps the original layer. */}
 finally{c.width=1}
 }
 return originals.length?{...k,layers:[...layers,...originals]}:k
}
