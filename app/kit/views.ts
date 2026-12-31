import {floorMask,poster} from './poster'
import {foreground,layout,sheetBoxes,type Layout} from './sheet-layout'
import type {Pixels,Box} from './recognition'
export type ViewLayout=Layout&{textured?:boolean,kind?:'poster'|'pair'|'stacked'|'strip'|'cards'|'single'|'collage'|'kit',frames?:Box[],present?:boolean[],stop?:number}
const bands=(counts:Uint32Array,threshold:number,min:number,join:number)=>{
 const runs:number[][]=[]
 let last=-1
 for(let i=0;i<counts.length;i++)if(counts[i]>threshold){
 if(last<0||i-last>join)runs.push([i,i+1]);else runs[runs.length-1][1]=i+1
 last=i
 }
 return runs.filter(([a,b])=>b-a>=min)
}
function projections(m:Uint8Array,w:number,h:number){
 const rows=new Uint32Array(h),cols=new Uint32Array(w)
 for(let i=0;i<m.length;i++)if(m[i]){rows[Math.floor(i/w)]++;cols[i%w]++}
 return {rows,cols}
}
function cards(p:Pixels){
 // A white board with two tall rectangular prints and a shorter sleeve print.
 const {width:w,height:h,data:d}=p
 if(w<h*1.12)return
 const ink=new Uint8Array(w*h)
 for(let i=0;i<ink.length;i++)ink[i]=+(d[4*i+3]>120&&Math.min(d[4*i],d[4*i+1],d[4*i+2])<231)
 const {cols}=projections(ink,w,h)
 const groups=bands(cols,h*.013,w*.13,Math.max(3,w*.006))
 if(groups.length!==3)return
 const result:Box[]=[]
 for(const [a,b] of groups){
 const rows=new Uint32Array(h)
 for(let y=0;y<h;y++)for(let x=a;x<b;x++)rows[y]+=ink[y*w+x]
 const spans=bands(rows,(b-a)*.025,h*.16,Math.max(3,h*.016))
 if(!spans.length)return
 let top=spans[0][0],bottom=spans.at(-1)![1]
 // A white stripe is part of the sleeve, even if the paper is also white.
 // Keep parallel border bands separated by narrow spaces from the main fill.
 const strokes=bands(rows,(b-a)*.48,Math.max(2,h*.002),2)
 for(const [start,end] of strokes)if(start>=bottom&&start-bottom<h*.048)bottom=end
 for(const [start,end] of strokes.reverse())if(end<=top&&top-end<h*.048)top=start
 const filled=(x:number)=>cols[x]/(bottom-top)
 if(Math.max(filled(a+2),filled(b-3))<.72)return
 result.push([Math.round(a*1000/w),Math.round(top*1000/h),Math.round(b*1000/w),Math.round(bottom*1000/h)])
 }
 const [a,b,c]=result.map(b=>b[3]-b[1])
 if(Math.min(a,b)<540||Math.abs(a-b)>140||c>Math.min(a,b)*.75)return
 return result
}
function detailStrip(p:Pixels){
 const {width:w,height:h,data:d}=p
 const gray=(i:number)=>Math.min(d[i],d[i+1],d[i+2])
 if(d[3]<240||gray(0)>230||gray(4*(w-1))>230)return
 for(let y=Math.floor(h*.56);y<h*.89;y++){
 let n=0
 for(let x=0;x<w;x+=3)if(gray(4*(w*y+x))>238)n++
 if(n*3/w>.97)return y
 }
}
// Neutral studio backgrounds often vary across the frame. Reject the backdrop
// by relative chroma, not just luminosity, and preserve enclosed light prints.
export function viewMask(p:Pixels,stop?:number,tol=32){
 if(!stop)return foreground(p,tol)
 const {width:w,height:h,data:d}=p,m=new Uint8Array(w*h)
 const offset=(d[2]-d[0]+d[4*w-2]-d[4*w-4])/2
 for(let y=0;y<stop;y++){
 const left=4*w*y,right=left+4*w-4
 for(let x=0;x<w;x++){
 const i=left+4*x,r=d[i],g=d[i+1],b=d[i+2]
 const background=d[left]+(d[right]-d[left])*x/w
 if(Math.abs(b-r-offset)>tol*.54||Math.abs(g-r)>tol*.56||r>background+tol*1.27||r<background-tol*2.2){
 m[y*w+x]=1
 }
 }
 // Small neutral patches within the cloth are support, not a break between views.
 let a=-1
 for(let x=0;x<w;x++)if(m[y*w+x]){
 if(a>=0&&x-a<w*.045)m.fill(1,y*w+a,y*w+x)
 a=x
 }
 }
 return m
}
export function discover(p:Pixels):ViewLayout{
 const {width:w,height:h}=p
 const boxes=cards(p)
 if(boxes)return {kind:'cards',boxes:[...boxes,boxes[2]],frames:boxes,paired:true,shorts:false}
 const floor=h>w*.68?floorMask(p):undefined
 if(floor){const v=poster(p,floor,true);if(v)return v}
 const stop=detailStrip(p),mask=viewMask(p,stop),info=layout(p,mask)
 if(!stop&&h>w*.68){const v=poster(p,mask,false);if(v)return v}
 const {rows,cols}=projections(mask,w,h)
 const xs=bands(cols,h*.033,w*.105,Math.max(2,w*.009)),ys=bands(rows,w*.04,h*.17,Math.max(2,h*.006))
 function tight(x0:number,y0:number,x1:number,y1:number):Box{
 const cx=new Uint32Array(w),cy=new Uint32Array(h)
 for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++)if(mask[y*w+x]){cx[x]++;cy[y]++}
 const valid=(arr:Uint32Array,t:number)=>[arr.findIndex(v=>v>t),arr.length-arr.slice().reverse().findIndex(v=>v>t)]
 const [l,r]=valid(cx,(y1-y0)*.04),[t,b]=valid(cy,(x1-x0)*.078)
 if(l<0||t<0)return [0,0,1000,1000]
 return [Math.floor(l*1000/w),Math.floor(t*1000/h),Math.ceil(r*1000/w),Math.ceil(b*1000/h)]
 }
 function pair(a:Box,b:Box,kind:ViewLayout['kind'],frames=[a,b]):ViewLayout{
 return {kind,paired:true,shorts:false,boxes:[a,b,...info.boxes.slice(2)],frames,stop}
 }
 if(stop){
 const lower=new Uint32Array(w)
 for(let y=Math.floor(stop*.51);y<stop*.76;y++)for(let x=0;x<w;x++)lower[x]+=mask[y*w+x]
 const centers=bands(lower,.065*stop,.14*w,.018*w)
 if(centers.length===2){
 const seam=Math.floor((centers[0][1]+centers[1][0])/2)
 return pair(tight(0,0,seam,stop),tight(seam,0,w,stop),'collage')
 }
 }
 if(ys.length===2&&!info.paired&&h>w*1.18){
 const frames=ys.map(([a,b])=>tight(0,a,w,b))
 return pair(frames[0],frames[1],'stacked')
 }
 if(xs.length>=3&&xs.length<=5&&ys.length===1){
 const frames=xs.map(([a,b])=>tight(a,0,b,h))
 const heights=frames.map(v=>v[3]-v[1])
 if(xs.length===4&&Math.max(...heights.slice(2))<.85*Math.min(...heights.slice(0,2)))return {kind:'kit',paired:true,shorts:true,boxes:frames,frames}
 const torso=frames.map((b,i)=>({b,i})).sort((a,b)=>(b.b[2]-b.b[0])-(a.b[2]-a.b[0])).slice(0,2).sort((a,b)=>a.i-b.i)
 return pair(torso[0].b,torso[1].b,'strip',frames)
 }
 if(info.paired&&info.shorts)return {...info,kind:'kit',frames:info.boxes}
 if(xs.length===2&&ys.length===1)return pair(tight(xs[0][0],0,xs[0][1],h),tight(xs[1][0],0,xs[1][1],h),'pair')
 if(info.paired){
 const [a,b]=sheetBoxes(info,false)
 return pair(a,b,'pair')
 }
 return {...info,kind:'single'}
}
export function startingBoxes(info:ViewLayout,full:boolean){
 return info.kind&&info.kind!=='single'&&info.kind!=='kit'&&!full?info.boxes.slice():sheetBoxes(info,full)
}
