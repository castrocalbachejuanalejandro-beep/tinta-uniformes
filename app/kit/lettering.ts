import db from './letters.json'
import type {Panel} from './sheet-layout'
const library=db.map(([c,r,s])=>({c:String(c),ratio:Number(r)/100,b:Array.from(String(s),a=>parseInt(a,16)/15)}))
export type Word={text:string,label:string,indices:number[],color:string,score:number}
type Glyph={left:number,right:number,top:number,bottom:number,width:number,height:number,indices:number[],score:number,c:string}
function recognize(g:Glyph,w:number){
 const shape=new Float32Array(140)
 const {width:W,height:H}=g
 // Area sampling keeps counters and thin strokes visible on small lettering.
 for(const i of g.indices){
 const x=(i%w-g.left)*10/W,y=(Math.floor(i/w)-g.top)*14/H
 for(let xx=Math.floor(x);xx<Math.min(10,x+10/W);xx++)for(let yy=Math.floor(y);yy<Math.min(14,y+14/H);yy++)
 shape[yy*10+xx]+=(Math.min(xx+1,x+10/W)-Math.max(xx,x))*(Math.min(yy+1,y+14/H)-Math.max(yy,y))
 }
 for(const a of library){
 let loss=0
 for(let i=0;i<140;i++)loss+=(shape[i]-a.b[i])**2
 const score=loss/140+Math.min(.15,Math.abs(Math.log(W/H/a.ratio))*.036)
 if(score<g.score){g.c=a.c;g.score=score}
 }
}
function straighten(line:Glyph[],w:number){
 const cy=(g:Glyph)=>(g.bottom+g.top)/2,cx=(g:Glyph)=>(g.left+g.right)/2
 for(let j=0;j<line.length;j++){
 const g=line[j],a=line[Math.max(0,j-1)],b=line[Math.min(line.length-1,j+1)]
 const tilt=Math.atan2(cy(b)-cy(a),cx(b)-cx(a))
 if(Math.abs(tilt)<.025||Math.abs(tilt)>.57)continue
 for(const ratio of [.6,1,1.23]){
 const t=tilt*ratio,cs=Math.cos(t),sn=Math.sin(t),span=4*(g.width+g.height+2)
 const points=new Set<number>()
 let left=Infinity,right=0,top=Infinity,bottom=0
 for(const i of g.indices)for(const dx of [-.25,.25])for(const dy of [-.25,.25]){
 const u=i%w-cx(g)+dx,v=Math.floor(i/w)-cy(g)+dy
 const x=Math.round(span/2+2*(cs*u+sn*v)),y=Math.round(span/2+2*(cs*v-sn*u))
 points.add(y*span+x);left=Math.min(left,x);top=Math.min(top,y);right=Math.max(right,x);bottom=Math.max(bottom,y)
 }
 const rotated={...g,left,right,top,bottom,indices:Array.from(points),width:right-left+1,height:bottom-top+1,score:100}
 recognize(rotated,span)
 if(rotated.score<g.score){g.c=rotated.c;g.score=rotated.score}
 }
 }
}
export function lettering(p:Panel,base:number[],dark:boolean){
 const {width:w,height:h,data:d,inside}=p
 const mark=new Uint8Array(w*h),items:Glyph[]=[]
 const mean=(base[0]+base[1]+base[2])/3
 if(dark?mean<95:mean>178)return []
 for(let i=0;i<mark.length;i++)if(inside[i]){
 const j=i*4
 if(dark?Math.max(d[j],d[j+1],d[j+2])<Math.min(74,mean-90):Math.min(d[j],d[j+1],d[j+2])>Math.max(165,mean+90))mark[i]=1
 }
 for(let i=0;i<mark.length;i++)if(mark[i]){
 const indices=[i];mark[i]=0
 let left=w,right=0,top=h,bottom=0
 for(let k=0;k<indices.length;k++){
 const v=indices[k],x=v%w,y=Math.floor(v/w)
 left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y)
 for(let j=Math.max(0,y-1);j<=Math.min(h-1,y+1);j++)for(let u=Math.max(x-1,0);u<=Math.min(w-1,x+1);u++){
 const a=j*w+u
 if(mark[a]){indices.push(a);mark[a]=0}
 }
 }
 const width=right-left+1,height=bottom-top+1
 if(height<Math.max(6,h*.018)||height>h*.54||width>height*1.6||width<height*.08||indices.length<width*height*.19||left<.04*w||right>.96*w||top<h*.06||bottom>.96*h)continue
 const g={left,right,top,bottom,width,height,indices,score:100,c:''}
 recognize(g,w)
 items.push(g)
 if(items.length>200)return []
 }
 const lines:Glyph[][]=[]
 for(const a of items.sort((a,b)=>a.left-b.left)){
 const group=lines.find(l=>{
 const b=l[l.length-1]
 return a.left>b.right-.1*a.width&&a.left-b.right<Math.max(a.height,b.height)*.85&&Math.abs(a.top+a.height/2-b.top-b.height/2)<.48*b.height&&Math.min(a.height,b.height)/Math.max(a.height,b.height)>.53
 })
 if(group)group.push(a);else lines.push([a])
 }
 const words:Word[]=[]
 for(const line of lines){
 if(line.length>2)straighten(line,w)
 for(const g of line)if(g.c==='O'||g.c==='0'){
 // A straight stem spanning nearly the full height distinguishes a square athletic D.
 const sides=Array.from({length:g.height},()=>[w,0])
 for(const v of g.indices){const a=sides[Math.floor(v/w)-g.top];a[0]=Math.min(a[0],v%w);a[1]=Math.max(a[1],v%w)}
 const errors=[0,1].map(j=>{
 let best=1
 for(let off=-.5;off<=.5;off+=.02){
 const points=sides.map((a,y)=>a[j]-y*off).sort((a,b)=>a-b)
 const span=(points[Math.floor(.84*points.length)]-points[Math.floor(.08*points.length)])/g.width
 best=Math.min(best,span)
 }
 return best
 })
 if(errors[0]<.085&&errors[0]<.72*errors[1]&&line.length>=3)g.c='D'
 }
 const score=line.reduce((n,g)=>n+g.score,0)/line.length
 const big=line[0].height>h*.134
 if((line.length<2&&!big)||score>.207||line.length===1&&score>.14)continue
 const numeric=big&&line.length<4&&line.every(g=>/[0-9OISBZ]/.test(g.c))
 const text=line.map(g=>numeric?({'O':'0','I':'1','S':'5','B':'8','Z':'2'}[g.c]||g.c):g.c==='0'?'O':g.c).join('')
 const label=numeric?'Dorsal':'Texto'
 const indices=line.flatMap(g=>g.indices)
 words.push({text,label,indices,color:dark?'#111111':'#ffffff',score})
 }
 return words.sort((a,b)=>b.indices.length-a.indices.length).slice(0,3)
}
