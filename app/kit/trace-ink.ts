import {canvas} from '../design'
import {fetchImage} from './draw'
import type {Layer,Kit} from './model'
type Point=[number,number]
// Follow the outer edge with the ink on the right. Counterforms therefore
// wind the opposite way from the enclosing shape (non-zero fill rule).
function simplify(points:Point[],tol:number){
 const keep=new Uint8Array(points.length),stack=[[0,points.length-1]]
 keep[0]=keep[points.length-1]=1
 while(stack.length){
 const [a,b]=stack.pop()!,[x,y]=points[a],vx=points[b][0]-x,vy=points[b][1]-y
 const sq=vx*vx+vy*vy
 let best=tol*tol,at=-1
 for(let j=a+1;j<b;j++){
 const dx=points[j][0]-x,dy=points[j][1]-y
 const t=sq?Math.max(0,Math.min(1,(dx*vx+dy*vy)/sq)):0
 const dist=(dx-t*vx)**2+(dy-t*vy)**2
 if(dist>best){best=dist;at=j}
 }
 if(at!==-1){keep[at]=1;stack.push([a,at],[at,b])}
 }
 return points.filter((_,i)=>keep[i]&&i<points.length-1)
}
export function inkPath(data:Uint8ClampedArray,w:number,h:number,threshold=128,strict=false){
 if(w*h>4200000||Math.min(w,h)<3)return
 const n=w+1,edges=new Map<number,number[]>()
 let count=0,uniform=0,core=0,total=0
 const bins=new Map<number,number>()
 function inside(x:number,y:number){return x>=0&&x<w&&y>=0&&y<h&&data[(x+y*w)*4+3]>=threshold}
 function add(a:number,b:number){const list=edges.get(a)||[];list.push(b);edges.set(a,list);count++}
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
 if(!inside(x,y))continue
 if(count>68000)return
 total++
 const a=y*n+x,i=4*(y*w+x)
 const left=inside(x-1,y),right=inside(x+1,y),top=inside(x,y-1),bottom=inside(x,y+1)
 if(!top)add(a,a+1)
 if(!right)add(a+1,a+1+n)
 if(!bottom)add(a+1+n,a+n)
 if(!left)add(a+n,a)
 if(top&&bottom&&left&&right){
 const bin=(data[i]>>4)*256+(data[i+1]>>4)*16+(data[i+2]>>4)
 bins.set(bin,(bins.get(bin)||0)+1);core++
 }
 }
 if(total<18||total>w*h*.985||!core)return
 let key=-1,max=0
 for(const [k,v] of bins)if(v>max){key=k;max=v}
 const rgb=[0,0,0],mode=[key>>8,(key>>4)&15,key&15].map(v=>v*16+8)
 let samples=0
 for(let i=0;i<data.length;i+=4)if(data[i+3]>=threshold){
 if(Math.max(Math.abs(data[i]-mode[0]),Math.abs(data[i+1]-mode[1]),Math.abs(data[i+2]-mode[2]))<27){
 uniform++
 for(let c=0;c<3;c++)rgb[c]+=data[i+c]
 samples++
 }
 }
 if(uniform<total*.78||max<core*.48)return
 if(strict){
 // Preserve subtle second inks, gradients and intentional translucent interiors.
 let suspect=0
 for(let i=0;i<data.length;i+=4)if(data[i+3]>8){
 const p=i/4,x=p%w,y=Math.floor(p/w)
 if(data[i+3]<248&&(!inside(x-1,y)||!inside(x+1,y)||!inside(x,y-1)||!inside(x,y+1)))continue
 if(data[i+3]<248||[0,1,2].some(c=>Math.abs(data[i+c]-rgb[c]/samples)>5))suspect++
 if(suspect>Math.max(3,total*.0005))return
 }
 }
 const color='#'+rgb.map(c=>Math.round(c/samples).toString(16).padStart(2,'0')).join('')
 let d='',rings=0
 const tol=Math.min(1.3,Math.max(.65,Math.min(w,h)*.002))
 while(edges.size){
 const start=edges.keys().next().value!
 let at=start
 const ring:Point[]=[]
 do{
 ring.push([at%n,Math.floor(at/n)])
 const list=edges.get(at)
 if(!list?.length||ring.length>20000)return
 const prev=at
 at=list.pop()!
 if(!list.length)edges.delete(prev)
 }while(at!==start)
 if(ring.length<6)continue
 ring.push(ring[0])
 const nodes=simplify(ring,tol)
 if(nodes.length<3)continue
 const xy=(v:Point)=>[+(100*v[0]/w).toFixed(3),+(100*v[1]/h).toFixed(3)].join(' ')
 d+='M'+nodes.map(xy).join('L')+'Z'
 if(d.length>45500||++rings>450)return
 }
 return d?{d,color}:undefined
}
export async function traceKit(k:Kit,signal:AbortSignal,progress:(s:string)=>void,strict=false){
 const layers:Layer[]=[],copies:Layer[]=[]
 for(const l of k.layers){
 if(signal.aborted)throw Error('Cancelado')
 if(l.kind!=='image'||l.hidden||l.locked||l.group==='texture'||l.hue||l.light||l.chroma||l.contrast||k.layers.length+copies.length>=48){layers.push(l);continue}
 progress('Trazando '+l.label)
 const im=await fetchImage(l.src)
 if(im.width*im.height>4200000){layers.push(l);continue}
 const c=canvas(im.width,im.height),g=c.getContext('2d',{willReadFrequently:true})!
 g.drawImage(im,0,0)
 const ink=inkPath(g.getImageData(0,0,c.width,c.height).data,c.width,c.height,128,strict)
 c.width=1
 if(!ink){layers.push(l);continue}
 const color=l.tint?l.color:ink.color
 copies.push({...l,hidden:true,id:'scan-backup-'+crypto.randomUUID(),label:'Original · '+l.label,group:''})
 layers.push({...l,kind:'drawing',nativeInk:ink.color,color,tint:false,src:JSON.stringify([{d:ink.d,color}])})
 await new Promise(r=>setTimeout(r,0))
 }
 if(!copies.length)throw Error('No encontré tintas planas aptas o faltan capas libres. Prueba Mejorar 2× para capas con textura.')
 return {kit:{...k,layers:[...layers,...copies]},count:copies.length}
}
