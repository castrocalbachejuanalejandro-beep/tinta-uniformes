import type {Panel} from './sheet-layout'
import type {Box,Pixels} from './recognition'
import type {Selection} from './sheet-scan'

// Detect high contrast outlines at the scale of a jersey number. Pair adjacent
// glyphs by baseline and height. Never infer the characters from a silhouette.
export function candidates(a:Panel,light:boolean,limit=125){
 const {width:w,height:h,inside,data:d}=a
 const ink=new Uint8Array(w*h)
 for(let i=0;i<ink.length;i++){
 const j=i*4
 if(inside[i]&&(light?Math.max(d[j],d[j+1],d[j+2])<86:Math.min(d[j],d[j+1],d[j+2])>limit))ink[i]=1
 }
 const queue=new Int32Array(ink.length),groups:number[][]=[]
 for(let i=0;i<ink.length;i++)if(ink[i]){
 let l=w,t=h,r=0,b=0,end=1
 ink[i]=0;queue[0]=i
 for(let j=0;j<end;j++){
 const k=queue[j],x=k%w,y=Math.floor(k/w)
 l=Math.min(l,x);t=Math.min(t,y);r=Math.max(r,x);b=Math.max(b,y)
 for(let v=Math.max(0,y-1);v<=Math.min(h-1,y+1);v++)for(let u=Math.max(0,x-1);u<=Math.min(w-1,x+1);u++){
 const index=v*w+u
 if(ink[index]){ink[index]=0;queue[end++]=index}
 }
 }
 if(b-t>=h*.036&&r-l>4&&end>15)groups.push([l,t,r,b,end])
 }
 return groups
}
// Only automatic in the scan workflow. Ambiguous regions are left for the
// operator. Coordinates are always in the original sheet, never the preview.
export function fields(a:Panel,p:Pixels,slot:number,base:number[]):Selection[]{
 const {width:w,height:h}=a,light=base[0]+base[1]+base[2]>430
 const result:Selection[]=[]
 function add([l,t,r,b]:number[],name=false){
 const pad=Math.max(2,Math.round(h*.009))
 const box=[l-pad+a.x,t-pad+a.y,r+pad+1+a.x,b+pad+1+a.y].map((v,i)=>Math.min(1000,Math.max(0,Math.round(v*1000/(i%2?p.height:p.width))))) as Box
 result.push({box,slot,label:name?'Nombre':'Dorsal',erase:true,all:true,auto:true})
 }
 const cc=candidates(a,light)
 const pair=(list:number[][],lo:number,hi:number)=>{
 const good=list.filter(([l,t,r,b])=>b-t>=h*lo&&b-t<=h*hi&&(r-l)/(b-t)<.92&&(r-l)/(b-t)>.16)
 for(const x of good)for(const y of good){
 const H=x[3]-x[1]
 if(x[0]>=y[0]||Math.abs(y[0]-x[2])>.17*H||Math.abs(y[1]-x[1])>.21*H||Math.abs(y[3]-x[3])>.21*H)continue
 return [x[0],Math.min(x[1],y[1]),y[2],Math.max(x[3],y[3])]
 }
 }
 if(slot===1){
 const group=cc.filter(([l,t,r,b])=>t>h*.13&&b<h*.85&&r-l<w*.8)
 const digits=pair(group,.226,.57)||group.find(([l,t,r,b])=>b-t>h*.29&&(r-l)/(b-t)>.35&&(r-l)/(b-t)<1.45)
 if(digits){
 add(digits)
 const [L,T,R]=digits
 const names=cc.filter(([l,t,r,b])=>b<=T&&T-b<h*.095&&b-t>.038*h&&b-t<.145*h&&r>L-.08*w&&l<R+.08*w)
 if(names.length){
 const bounds=[Math.min(...names.map(v=>v[0])),Math.min(...names.map(v=>v[1])),Math.max(...names.map(v=>v[2])),Math.max(...names.map(v=>v[3]))]
 if(bounds[2]-bounds[0]>.45*(R-L)&&bounds[2]-bounds[0]>1.7*(bounds[3]-bounds[1]))add(bounds,true)
 }
 }
 }else{
 const leg=slot>=2
 for(const list of [cc,candidates(a,light,98),candidates(a,light,80)]){
 const area=list.filter(([l,t,r,b])=>leg?t>h*.46&&b<h*.92&&Math.abs((l+r)/2-w*.5)>w*.1:t>h*.21&&b<h*.51&&Math.abs((l+r)/2-w*.5)<w*.24)
 const digits=area.find(([l,t,r,b])=>{
 const H=b-t,W=r-l
 if(H<h*(leg?.11:.08)||H>h*(leg?.27:.23)||W/H<.58||W/H>1.26)return false
 // Enclosed counter (0, 6, 8, 9) in one of the two outline glyphs.
 return area.some(([x,y,X,Y])=>x>l&&y>t&&X<r&&Y<b&&Y-y>H*.53&&X-x<W*.44&&X-x>W*.1)
 })||pair(area,leg?.13:.09,leg?.245:.22)
 if(digits){add(digits);break}
 }
 }
 return result
}
import {layer,type Layer} from './model'
import {toHex} from './sheet-layout'
type Node={x:number,y:number,r:number,score:number,prev?:Node}
// Match thin bands using the measured hue, continuity and width. Fit a
// single centreline in garment space, then reflect the curve, not the badges.
export function register(map:Int32Array,n:number,a:Panel,slot:number,hex:string,locked:(i:number)=>boolean){
 const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16))
 const hue=(v:number[])=>[v[0]-v[1],v[1]-v[2],v[2]-v[0]]
 const h=hue(rgb),len=Math.hypot(...h),leg=slot>=2
 if(len<36||n<120)return []
 const d=a.data,out:Layer[]=[]
 function strength(i:number){
 if(i<0||locked(i))return 0
 const j=i*4,u=d[j]-d[j+1],v=d[j+1]-d[j+2],w=-u-v
 const c=(h[0]*u+h[1]*v+h[2]*w)/len
 return c>.86*Math.hypot(u,v,w)?c:0
 }
 const at=(x:number,y:number,flip:number)=>y*n+(flip?n-1-x:x)
 const N=(v:number)=>Math.round(n*v)
 // For cropped shoulders, the longer side also supplies thin secondary
 // branches. Never mirror neutral lettering, logos or broad colour fields.
 if(!leg&&slot===1){
 for(let x=N(.222);x<N(.494);x++){
 const between=(side:number,y:number)=>strength(map[at(x,y,side)]-1)>20
 for(const side of [0,1]){
 for(let y=N(.014);y<N(.215);y++){
 if(!between(side,y))continue
 const start=y
 while(y<N(.22)&&between(side,y))y++
 if(y-start>n*.045)continue
 for(let t=start;t<y;t++){
 const opposite=at(x,t,1-side),i=map[opposite]-1
 if(i>=0&&(locked(i)||Math.max(d[4*i],d[4*i+1],d[4*i+2])>70&&strength(i)<12))continue
 if(strength(i)<strength(map[at(x,t,side)]-1)*.6)map[opposite]=map[at(x,t,side)]
 }
 }
 }
 }
 }
 function line(x0:number,x1:number,y0:number,y1:number,sleeve=false){
 const threshold=Math.max(19,Math.min(38,len*.23)),maxWidth=Math.max(5,n*(sleeve?.06:leg?.079:.032))
 function trace(side:number){
 let recent:Node[]=[],best:Node|undefined
 for(let x=N(x0);x<N(x1);x++){
 const row:Node[]=[]
 for(let y=N(y0);y<N(y1);y++){
 const first=y
 let peak=0
 while(y<N(y1)){
 const v=strength(map[at(x,y,side)]-1)
 if(v<threshold)break
 peak=Math.max(peak,v);y++
 }
 const r=y-first
 if(!r||r>maxWidth)continue
 const point:Node={x,y:(first+y-1)*.5,r,score:0}
 for(const p of recent){
 const dx=x-p.x,dy=Math.abs(p.y-point.y)
 if(dy>dx*3.6+1||!leg&&!sleeve&&point.y-p.y>1+dx*.28)continue
 const score=p.score-.37*(dx-1)-dy*.14
 if(score>point.score){point.score=score;point.prev=p}
 }
 point.score+=Math.min(1,peak/(threshold*2))
 row.push(point)
 if(!best||best.score<point.score)best=point
 }
 recent=recent.filter(v=>x-v.x<Math.max(3,n*(leg?.036:.015))).concat(row)
 }
 const path:Node[]=[]
 for(let v=best;v;v=v.prev)path.unshift(v)
 return path
 }
 const left=trace(0),right=trace(1),pairs=[left,right].sort((a,b)=>b.length-a.length)
 const [full,other]=pairs,span=n*(x1-x0)
 if(full.length<span*(leg?.56:.36)||other.length<span*.13&&leg)return
 if(!leg&&!sleeve&&slot&&full[0].x>n*.278)return
 if(leg&&full.reduce((s,p)=>s+p.y,0)/full.length<n*.68)return
 const points:number[][]=[],colors:number[][]=[]
 const fullSide=full===left?0:1
 const radius=Math.max(1,Math.round(n*.006))
 const median=(v:number[])=>v.sort((a,b)=>a-b)[v.length>>1]
 const size=Math.max(.16,Math.min(sleeve?.52:leg?.37:.26,median(full.map(v=>v.r))*31/n))
 for(let j=0;j<full.length;j++){
 const p=full[j],q=map[at(p.x,Math.round(p.y),fullSide)]-1
 if(q>=0)colors.push(Array.from(d.subarray(q*4,q*4+3)))
 if(j%radius&&j!==full.length-1)continue
 const y=median(full.slice(Math.max(0,j-radius),j+radius+1).map(v=>v.y))
 points.push([(p.x+.5)*100/n,(y+.5)*100/n])
 }
 if(!colors.length||points.length<4)return
 const color=toHex([0,1,2].map(i=>median(colors.map(v=>v[i]))))
 if((leg||sleeve)&&points.at(-1)![0]>x1*87)points.push([sleeve?21.4:50,points.at(-1)![1]])
 if((leg||sleeve)&&points[0][0]<3)points.unshift([0,points[0][1]])
 if(sleeve)for(const v of points)v[1]=Math.min(44.2,v[1])
 const fmt=(v:number)=>v.toFixed(3)
 const list=(side:number)=>{
 const edge=(sign:number)=>points.map(([x,y],i)=>{
 const p=points[Math.max(0,i-1)],q=points[Math.min(points.length-1,i+1)]
 const dx=q[0]-p[0],dy=q[1]-p[1],r=sign*size/Math.max(.001,Math.hypot(dx,dy))
 const u=x-r*dy
 return [side?100-u:u,y+r*dx]
 })
 const chain=(arr:number[][])=>arr.map(([x,y],i)=>i===0?fmt(x)+' '+fmt(y):'Q'+fmt(arr[i-1][0])+' '+fmt(arr[i-1][1])+' '+fmt((x+arr[i-1][0])/2)+' '+fmt((y+arr[i-1][1])/2)).join('')
 return 'M'+chain(edge(-1))+'L'+chain(edge(1).reverse())+'Z'
 }
 // Suppress only the old coloured stroke. Keep surrounding fabric intact.
 for(const [i,path] of pairs.entries())for(const p of path){
 const side=i?1-fullSide:fullSide
 for(let y=Math.max(0,Math.floor(p.y-p.r/2-1));y<=Math.min(n-1,Math.ceil(p.y+p.r/2+1));y++){
 const j=at(p.x,y,side)
 if(strength(map[j]-1)>threshold*.45)map[j]=0
 }
 }
 out.push({...layer('drawing',leg?'Vivo · piernas':sleeve?'Vivo · mangas':'Vivo · hombros',+leg,slot%2),id:'scan-rect-'+crypto.randomUUID(),x:500,y:500,w:1000,h:1000,color,zone:sleeve?'sleeves':leg?'all':'torso',src:JSON.stringify([{d:list(0)+list(1),color}])})
 }
 if(leg)line(.002,.499,.575,.916)
 else{line(.224,slot?.385:.425,.02,.245);line(.003,.212,.29,.454,true)}
 return out
}
