import {partition,familyTitle} from './pattern-analysis'
// All boxes refer to the original image, in thousandths, with top-left origin.
export type Box=[number,number,number,number]
export type Region={label:string,box:Box,mode?:'ink'|'all'|'erase'|'texture'}
export type Pixels={width:number,height:number,data:Uint8ClampedArray}
export type Settings={box:Box,base:string,left:string,right:string,trim:string,cuff:string,long:boolean,neck:number,flat:boolean}
export type Cut=Pixels&{label:string,x:number,y:number,family?:string,ink?:string}
// Optional suggestions for the public demonstration image only.
export const toucanMap={regions:[
 {label:'Tucán',box:[218,145,781,751],mode:'ink'},
 {label:'Estrella del pecho',box:[619,154,748,280],mode:'ink'},
 {label:'Pico del tucán',box:[582,355,750,443],mode:'ink'}
]}
const hex=(v:number[])=>'#'+v.map(i=>Math.round(i).toString(16).padStart(2,'0')).join('')
const rgb=(s:string)=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16))
export function regions(input:any):Region[]{
 const list=input?.regions
 if(!Array.isArray(list)||!list.length||list.length>10)throw Error('El mapa debe contener entre 1 y 10 zonas.')
 return list.map(r=>{
 const b=r?.box
 if(typeof r?.label!=='string'||!r.label.trim()||!Array.isArray(b)||b.length!==4||!b.every(n=>Number.isFinite(n)&&n>=0&&n<=1000)||b[0]>=b[2]||b[1]>=b[3])throw Error('Cada zona necesita un nombre y cuatro coordenadas válidas entre 0 y 1000.')
 return {label:r.label.trim().slice(0,40),box:b as Box,mode:['texture','erase','all'].includes(r.mode)?r.mode:'ink'}
 })
}
function samples({width:w,height:h,data:d}:Pixels){
 const distance=(i:number,a:number[])=>Math.max(Math.abs(d[i]-a[0]),Math.abs(d[i+1]-a[1]),Math.abs(d[i+2]-a[2]))
 const bg=[d[0],d[1],d[2]]
 const inside=(i:number)=>d[i+3]>35&&(d[3]<35||distance(i,bg)>31)
 function dominant(x:number,y:number,X:number,Y:number,flat=false,fallback='#ffffff',contrast?:number[]){
 const bins=new Map<number,number[]>()
 let best=[0,0,0,0]
 const stride=Math.max(1,Math.floor(Math.sqrt(w*h)/700))
 for(let v=Math.max(0,Math.round(y));v<Math.min(h,Y);v+=stride)for(let u=Math.max(0,Math.round(x));u<Math.min(w,X);u+=stride){
 const i=4*(v*w+u)
 if(d[i+3]<90||!flat&&!inside(i)||contrast&&distance(i,contrast)<70)continue
 const key=(d[i]>>4)*256+(d[i+1]>>4)*16+(d[i+2]>>4)
 let a=bins.get(key)
 if(!a){a=[0,0,0,0];bins.set(key,a)}
 a[0]++;for(let c=0;c<3;c++)a[c+1]+=d[i+c]
 if(a[0]>best[0])best=a
 }
 return best[0]<4?fallback:hex(best.slice(1).map(n=>n/best[0]))
 }
 return {inside,dominant,distance}
}
export function detect(p:Pixels,flat=false):Settings{
 const {width:w,height:h}=p,{inside,dominant}=samples(p)
 let t=0,b=h,l=0,r=w,long=false
 if(!flat){
 const rows=[]
 for(let y=0;y<h;y++){
 const spans:number[][]=[]
 let start=-1
 for(let x=0;x<=w;x++){
 if(x<w&&inside(4*(y*w+x))){if(start<0)start=x}
 else if(start>=0){if(x-start>w*.012)spans.push([start,x]);start=-1}
 }
 const main=spans.find(([a,b])=>a<=w/2&&b>=w/2)
 if(main&&main[1]-main[0]>w*.09)rows.push({y,main,extra:spans.length>=2})
 }
 if(rows.length>h*.25){
 t=rows[0].y;b=rows[rows.length-1].y+1
 const low=rows.filter(o=>o.y>=t+.57*(b-t)&&o.y<=t+.88*(b-t))
 const mid=(j:number)=>low.map(o=>o.main[j]).sort((a,b)=>a-b)[Math.floor(low.length/2)]
 if(low.length&&mid(1)-mid(0)>w*.22){
 l=mid(0);r=mid(1);long=low.filter(o=>o.extra).length>low.length*.42
 }
 }
 }
 const W=r-l,H=b-t
 const base=dominant(l,t+.14*H,r,b,true)
 const trim=dominant(l+.25*W,t,l+.75*W,t+.124*H,false,base,rgb(base))
 const left=dominant(r+W*.04,t+.2*H,w,t+.34*H,false,base)
 const right=dominant(0,t+.2*H,l-W*.04,t+.34*H,false,base)
 const cuff=dominant(0,t+(long?.77:.34)*H,l-W*.04,t+(long?1:.53)*H,false,right,rgb(right))
 return {box:[l/w,t/h,r/w,b/h].map(n=>Math.round(n*1000)) as Box,base,trim,left,right,cuff,long,neck:0,flat}
}
export function crop(p:Pixels,b:Box){
 const [x,y,X,Y]=b.map((n,i)=>Math.round(n*(i%2?p.height:p.width)/1000))
 return {x,y,w:X-x,h:Y-y}
}
export function separate(p:Pixels,s:Settings,threshold=77,zones:Region[]=[],patterns=true){
 const {x:x0,y:y0,w,h}=crop(p,s.box),{data:d,width:W}=p
 if(w<8||h<8||w*h>13000000)throw Error('Ajusta el marco del cuerpo o usa una imagen de hasta 13 megapíxeles.')
 const {distance,inside}=samples(p),base=rgb(s.base)
 const size=w*h,groups=new Uint8Array(size),queue=new Int32Array(size)
 const names=['','Textura','Patrón','Ilustración','Escudo izquierdo','Escudo derecho','Detalles']
 const offset=(i:number)=>4*((Math.floor(i/w)+y0)*W+i%w+x0)
 for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++){
 const j=offset(i)
 if(d[j+3]<16)continue
 if(!s.flat){
 const u=Math.abs(x/w-.5),v=y/h
 if((v<.16||u>.48||v>.98)&&!inside(j))continue
 if(v<.105&&u>.24&&d[j]+d[j+1]+d[j+2]>245&&d[3]>=35)continue
 if(v>.99&&u>.19&&d[j]+d[j+1]+d[j+2]>270&&d[3]>=35)continue
 if(v<.135&&u<.225&&((u/.225)**2+(v/.135)**2<1))continue
 }
 const gap=distance(j,base)
 groups[i]=gap>=threshold?255:gap>=7?1:0
 }
 // Flood-fill strong inks. Group separated fragments of one chest mark together.
 let bands=0
 const small:number[]=[]
 for(let i=0;i<size;i++)if(groups[i]===255){
 let a=i%w,b=Math.floor(i/w),A=a,B=b,end=1
 queue[0]=i;groups[i]=254
 for(let q=0;q<end;q++){
 const v=queue[q],x=v%w,y=Math.floor(v/w)
 a=Math.min(a,x);b=Math.min(b,y);A=Math.max(A,x);B=Math.max(B,y)
 for(let yy=Math.max(0,y-1);yy<=Math.min(h-1,y+1);yy++)for(let k=yy*w+Math.max(0,x-1),last=yy*w+Math.min(x+1,w-1);k<=last;k++){
 if(groups[k]===255){queue[end++]=k;groups[k]=254}
 }
 }
 const dx=(A-a+1)/w,dy=(B-b+1)/h,cx=(a+A)/(2*w),cy=(b+B)/(2*h)
 let id=3
 if(end<Math.max(6,size*.000012))id=1
 else if((dx>.87&&dy<.42||dy>.78&&dx<.29)&&end>size*.002){
 id=bands<5?names.push('Franja '+(++bands))-1:2
 }else if(cy<.28&&dx<.33&&dy<.2&&dx>.66*dy&&(cx<.28||cx>.66)&&B/h<.315)id=cx<.28?4:5
 else if(dx<.065&&dy<.068&&end>size*.0001){
 id=6;small.push(i)
 }
 for(let q=0;q<end;q++)groups[queue[q]]=id
 }
 const repeated=small.length>=12&&new Set(small.map(i=>Math.floor(i/w/h*5))).size>=3
 for(let i=0;i<size;i++)if(groups[i]===6)groups[i]=repeated?2:3
 // User / vision masks take precedence in order. Only reassign foreground by default.
 for(const z of zones){
 const {x,y,w:zw,h:zh}=crop(p,z.box)
 const id=z.mode==='erase'?0:z.mode==='texture'?1:names.push(z.label)-1
 for(let j=Math.max(0,y-y0);j<Math.min(h,y+zh-y0);j++)for(let u=Math.max(0,x-x0);u<Math.min(w,x+zw-x0);u++){
 const i=j*w+u
 if(groups[i]>1||z.mode!=='ink'&&z.mode!==undefined)groups[i]=id
 }
 }
 const families=new Map<number,string>()
 const textures=new Set([1])
 if(patterns){
 let budget=6
 for(const from of [2,3,1]){
 budget-=partition(groups,w,from,budget,key=>{
 const next=names.push(familyTitle(key))-1
 families.set(next,key)
 if(from===1)textures.add(next)
 return next
 },.48)
 }
 }
 const bounds=names.map(()=>[w,h,-1,-1,0])
 for(let i=0;i<size;i++)if(groups[i]){
 const r=bounds[groups[i]],x=i%w,y=Math.floor(i/w)
 r[0]=Math.min(r[0],x);r[1]=Math.min(r[1],y);r[2]=Math.max(r[2],x);r[3]=Math.max(r[3],y);r[4]++
 }
 const parts=bounds.map(([x,y,X,Y,n],id)=>{
 if(n<4)return null
 const width=X-x+1,height=Y-y+1
 return {label:names[id],x,y,width,height,data:new Uint8ClampedArray(width*height*4)}
 })
 for(let i=0;i<size;i++){
 const id=groups[i],part=parts[id]
 if(!part)continue
 const a=offset(i),k=((Math.floor(i/w)-part.y)*part.width+i%w-part.x)*4
 let opacity=1
 if(textures.has(id)){
 opacity=.01
 for(let c=0;c<3;c++){
 const v=d[a+c]-base[c]
 if(v)opacity=Math.max(opacity,v/(v>0?255-base[c]:-base[c]))
 }
 }
 for(let c=0;c<3;c++)part.data[k+c]=base[c]+(d[a+c]-base[c])/opacity
 part.data[k+3]=opacity*d[a+3]
 }
 return {w,h,parts:parts.map((part,id)=>{
 const family=families.get(id)
 if(!part||!family)return part
 const rgb=[0,0,0]
 let weight=0
 for(let i=0;i<part.data.length;i+=4){
 const a=part.data[i+3]
 for(let c=0;c<3;c++)rgb[c]+=part.data[i+c]*a
 weight+=a
 }
 const ink='#'+rgb.map(v=>Math.round(v/Math.max(1,weight)).toString(16).padStart(2,'0')).join('')
 return {...part,family,ink}
 }).filter(v=>v!==null)}
}
