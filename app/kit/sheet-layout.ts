import type {Pixels, Box} from './recognition'
export type Layout={boxes:Box[],paired:boolean,shorts:boolean}
export const slots=['Camiseta · Frente','Camiseta · Espalda','Pantaloneta · Frente','Pantaloneta · Espalda']
export const toHex=(c:number[])=>'#'+c.map(v=>Math.round(v).toString(16).padStart(2,'0')).join('')
export const colorAt=(p:Pixels,i:number)=>[p.data[4*i],p.data[4*i+1],p.data[4*i+2]]
export const delta=(a:number[],b:number[])=>Math.max(Math.abs(a[0]-b[0]),Math.abs(a[1]-b[1]),Math.abs(a[2]-b[2]))
export function bounds(values:number[],fallback:number){
 const a=values.findIndex(Boolean),b=values.length-1-values.slice().reverse().findIndex(Boolean)
 return a<0?[0,fallback]:[a,b+1]
}
// Only exterior pixels connected to a border are background. White printing stays intact.
export function foreground(p:Pixels,tolerance=32){
 const {width:w,height:h,data:d}=p,n=w*h
 const mask=new Uint8Array(n),queue=new Int32Array(n),corners=[0,w-1,n-w,n-1].filter(i=>d[4*i+3]>120).map(i=>colorAt(p,i))
 const bg=corners.length?[0,1,2].map(i=>corners.reduce((a,c)=>a+c[i],0)/corners.length):null
 let last=0
 for(let i=0;i<n;i++){
 const k=i*4
 if(d[k+3]<50||bg&&Math.max(Math.abs(d[k]-bg[0]),Math.abs(d[k+1]-bg[1]),Math.abs(d[k+2]-bg[2]))<tolerance){
 if(i<w||i>=n-w||i%w===0||i%w===w-1)queue[last++]=i
 else mask[i]=2
 }else mask[i]=1
 }
 function visit(i:number){if(mask[i]===2){mask[i]=0;queue[last++]=i}}
 for(let j=0;j<last;j++){
 const i=queue[j]
 if(i%w)visit(i-1)
 if(i%w<w-1)visit(i+1)
 visit(i+w);visit(i-w)
 }
 for(let i=0;i<n;i++)if(mask[i]===2)mask[i]=d[4*i+3]>=50?1:0
 return mask
}
export function layout(p:Pixels,m:Uint8Array):Layout{
 const {width:w,height:h}=p
 const rows=new Uint32Array(h)
 for(let i=0;i<m.length;i++)if(m[i])rows[Math.floor(i/w)]++
 const active=Array.from(rows,n=>+(n>w*.035)),[top,bottom]=bounds(active,h)
 let end=top,start=top,run=0
 for(let i=top;i<bottom;i++){
 run=active[i]?0:run+1
 if(run>end-start&&i>top+.32*(bottom-top)&&i<bottom-.18*(bottom-top)){end=i+1;start=end-run}
 }
 const shorts=end-start>=Math.max(2,h*.006)
 const divide=shorts?(end+start)/2:top+(bottom-top)*.58
 function pair(y0:number,y1:number){
 const counts=new Uint32Array(w)
 for(let y=y0;y<y1;y++)for(let x=0;x<w;x++)counts[x]+=m[y*w+x]
 const [a,b]=bounds(Array.from(counts,n=>+(n>(y1-y0)*.014)),w)
 let best=Infinity,split=Math.floor((a+b)/2)
 const size=b-a
 for(let x=Math.floor(a+.37*size);x<a+.63*size;x++){
 const score=counts[x]/(y1-y0)+.77*Math.abs((x-a)/size-.5)
 if(score<best){split=x;best=score}
 }
 const at=(f:number)=>counts[Math.floor(a+size*f)]/(y1-y0)
 const paired=best<.46&&Math.min(at(.26),at(.74))>.52
 return {paired,boxes:[[a,y0,split,y1],[split,y0,b,y1]].map(v=>v.map((n,i)=>Math.round(n*1000/(i%2?h:w))) as Box)}
 }
 const upper=pair(top,shorts?start:bottom),lower=pair(shorts?end:Math.round(divide),bottom)
 return {paired:upper.paired,shorts,boxes:[...(shorts?upper:pair(top,Math.round(divide))).boxes,...lower.boxes]}
}
export function sheetBoxes(info:Layout,shorts:boolean){
 return info.boxes.map((b,i)=>[i===0&&!shorts?Math.min(b[0],info.boxes[2][0]):b[0],b[1],i===1&&!shorts?Math.max(b[2],info.boxes[3][2]):b[2],!shorts&&i<2?info.boxes[i+2][3]:b[3]] as Box)
}
export function slicePanel(p:Pixels,mask:Uint8Array,box:Box){
 const [x,y,r,b]=box.map((v,j)=>Math.round(v*(j%2?p.height:p.width)/1000))
 const w=r-x,h=b-y
 if(w<24||h<24)throw Error('Traza un marco mayor alrededor de la pieza.')
 const pixels=new Uint8ClampedArray(w*h*4),ink=new Uint8Array(w*h)
 for(let j=0;j<h;j++){
 const start=(j+y)*p.width+x
 pixels.set(p.data.subarray(start*4,(start+w)*4),4*w*j)
 ink.set(mask.subarray(start,start+w),j*w)
 }
 const cols=new Uint32Array(w),rows=new Uint32Array(h)
 for(let i=0;i<ink.length;i++)if(ink[i]){cols[i%w]++;rows[Math.floor(i/w)]++}
 const [t,B]=bounds(Array.from(rows,n=>+(n>w*.045)),h)
 const [l,R]=bounds(Array.from(cols,n=>+(n>h*.012)),w)
 const width=R-l,height=B-t
 const data=new Uint8ClampedArray(width*height*4),inside=new Uint8Array(width*height)
 for(let j=0;j<height;j++){
 const start=(j+t)*w+l
 data.set(pixels.subarray(start*4,(start+width)*4),4*width*j)
 inside.set(ink.subarray(start,start+width),j*width)
 }
 if(width<20||height<20||!inside.some(Boolean))throw Error('No distingo la pieza del fondo. Ajusta el marco o el contraste exterior.')
 return {width,height,data,inside,x:x+l,y:y+t}
}
export type Panel=ReturnType<typeof slicePanel>
