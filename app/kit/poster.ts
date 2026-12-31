import type {Box,Pixels} from './recognition'
import type {ViewLayout} from './views'
import {clamp} from './model'

// Estimate the hue of a textured studio floor from the margins, independently
// of its brightness. Ignore nearly gray pixels (black ink and white lettering).
export function floorMask(p:Pixels,tol=32){
 const {width:w,height:h,data:d}=p
 const bins=new Uint32Array(24)
 const chroma=(i:number)=>{
 const a=d[i]-d[i+1],b=d[i+2]-d[i+1]
 if(Math.max(Math.abs(a),Math.abs(b),Math.abs(a-b))<Math.max(6,.18*(Math.max(d[i],d[i+1],d[i+2]))))return -1
 return Math.round(12+Math.atan2(b,a)*12/Math.PI)%24
 }
 let samples=0
 const step=Math.max(1,Math.ceil(Math.max(w,h)/850))
 for(let y=0;y<h;y+=step)for(let j=0;j<.07*w;j+=step)for(const x of [j,w-1-j]){
 const i=(y*w+x)*4
 if(d[i+3]<160)continue
 const k=chroma(i)
 if(k>=0)bins[k]++
 samples++
 }
 if(samples<100)return
 const scores=bins.map((n,k)=>n+bins[(k+23)%24]+bins[(k+1)%24])
 const peak=scores.indexOf(Math.max(...scores))
 if(scores[peak]<samples*.21)return
 const mask=new Uint8Array(w*h),col=new Int32Array(w)
 const r=Math.max(1,Math.round(Math.min(w,h)*.005)),limit=clamp(.34+(32-tol)/180,.12,.7)
 const inside=(i:number)=>{
 if(d[i+3]<96)return 1
 const k=chroma(i)
 return +(k!==-1&&Math.min(Math.abs(k-peak),24-Math.abs(k-peak))<=2)
 }
 for(let y=-r;y<h;y++){
 const bottom=y+r,top=y-r-1
 for(let x=0;x<w;x++){
 if(bottom<h)col[x]+=inside(4*(bottom*w+x))
 if(top>=0)col[x]-=inside(4*(top*w+x))
 }
 if(y<0)continue
 let count=0
 for(let x=-r;x<w;x++){
 if(x+r<w)count+=col[x+r]
 if(x>r)count-=col[x-r-1]
 if(x>=0)mask[y*w+x]=+(count<limit*(Math.min(h-1,bottom)-Math.max(-1,top))*(Math.min(w-1,x+r)-Math.max(-1,x-r-1)))
 }
 }
 // Enclosed, short background-coloured strokes are often lettering.
 // Preserve a long, narrow gap between two garments.
 for(let x=0;x<w;x++){
 for(let y=0;y<h;){
 if(mask[y*w+x]){y++;continue}
 const a=y
 while(y<h&&!mask[y*w+x])y++
 if(a>0&&y<h&&y-a<.038*Math.min(h,w))for(let j=a;j<y;j++)mask[j*w+x]=1
 }
 }
 return mask
}

// Detect a lower, single pair of shorts independently from the two jerseys.
// Header marks and contact banners are short runs even on patterned grounds.
export function poster(p:Pixels,mask:Uint8Array,textured:boolean):ViewLayout|undefined{
 const {width:w,height:h}=p
 const rows=new Uint32Array(h)
 for(let i=0;i<mask.length;i++)rows[Math.floor(i/w)]+=mask[i]
 const bands:number[][]=[]
 let end=-1000
 for(let y=0;y<h;y++)if(rows[y]>w*.285){
 if(y-end>Math.max(3,h*.012))bands.push([y,y+1])
 else bands[bands.length-1][1]=y+1
 end=y
 }
 const runs=bands.filter(([a,b])=>b-a>h*.14&&b-a>w*.14)
 if(!runs.length)return
 let [top,base]=runs[0],waist=base,hem=base
 if(runs.length===2){
 waist=runs[1][0];hem=runs[1][1]
 if(hem-waist>(base-top)*1.12||hem-waist<(base-top)*.32)return
 }else if(textured&&runs.length===1&&base-top>w*.89){
 let low=Infinity
 for(let y=Math.round(top+.48*(base-top));y<top+.76*(base-top);y++){
 const n=rows[y]+rows[y+1]+rows[y-1]
 if(n<low){low=n;waist=y}
 }
 if(low>2.2*w)return
 base=waist
 }else return
 const height=base-top
 if(height<w*.28||height>w*1.4)return
 const range=(a:number,b:number,threshold:number)=>{
 const cols=new Uint32Array(w)
 for(let y=Math.max(0,Math.round(a));y<Math.min(h,Math.round(b));y++)for(let x=0;x<w;x++)cols[x]+=mask[y*w+x]
 const cut=(b-a)*threshold
 let l=0,r=w
 while(l<w&&cols[l]<=cut)l++
 while(r>0&&cols[r-1]<=cut)r--
 const gaps:number[][]=[]
 for(let x=l;x<r;){
 if(cols[x]>cut){x++;continue}
 const i=x;while(x<r&&cols[x]<=cut)x++
 if(x-i>w*.012&&i>l+(r-l)*.22&&x<l+(r-l)*.78)gaps.push([i,x])
 }
 return {l,r,gap:gaps.sort(([a,b],[c,d])=>d-c-b+a)[0]}
 }
 const legs=range(waist+.14*(hem-waist),waist+.87*(hem-waist),.05)
 const pantsWidth=legs.r-legs.l
 if(pantsWidth<w*.26||pantsWidth>(hem-waist)*2.35&&!legs.gap)return
 if(!textured&&(legs.gap||pantsWidth>w*.74))return
 const mid=range(top+height*.51,top+height*.75,.56)
 if(!mid.gap||mid.r-mid.l<w*.51)return
 const split=(mid.gap[0]+mid.gap[1])>>1
 const gap=range(top+.16*height,top+.18*height,.25).gap
 const shoulder=gap?(gap[0]+gap[1])>>1:split
 const frame=(l:number,t:number,r:number,b:number):Box=>{
 const cols=new Uint32Array(w),ys=new Uint32Array(h)
 for(let y=Math.max(0,t);y<Math.min(h,b);y++)for(let x=l;x<r;x++)if(mask[y*w+x]){cols[x]++;ys[y]++}
 while(t<b&&ys[t]<(r-l)*.05)t++
 while(b>t&&ys[b-1]<(r-l)*.05)b--
 while(l<r&&cols[l]<(b-t)*.03)l++
 while(r>l&&cols[r-1]<(b-t)*.03)r--
 return [Math.floor(l*1000/w),Math.floor(t*1000/h),Math.ceil(r*1000/w),Math.ceil(b*1000/h)]
 }
 const overlap=hem>base&&waist===base&&runs.length===1
 const sleeves=Math.round(clamp(shoulder-split,0,.13*w))
 const edge=(side:number)=>{
 if(!overlap)return base
 const a=side?split:0,b=side?w:split
 for(let y=base-Math.round(.1*height);y<base+Math.round(.095*height);y++){
 let count=0
 for(let x=a;x<b;x++)count+=mask[y*w+x]
 if(count<(b-a)*.055)return y
 }
 return base+Math.round(.078*height)
 }
 const left=frame(0,Math.max(0,top-Math.round(.05*height)),split+sleeves,edge(0))
 const right=frame(split,top,w,edge(1))
 // Neighbouring shoulders may project into the opposite crop above its collar.
 if(overlap&&sleeves){
 for(let y=top;y<top+.36*height;y++){
 let n=0
 for(let x=shoulder;x<w;x++)n+=mask[y*w+x]
 if(n>(w-shoulder)*.06){right[1]=Math.floor(y*1000/h);break}
 }
 }
 const t=waist+(overlap?Math.round(.04*(hem-waist)):0)
 const bottom=Math.min(h,hem+Math.round((hem-waist)*.025))
 const lower=legs.gap?(legs.gap[0]+legs.gap[1])>>1:w
 const a=frame(0,t,lower,bottom)
 if(overlap){
 a[0]=Math.floor(legs.l*1000/w);a[2]=Math.ceil(legs.r*1000/w)
 }
 const b=legs.gap?frame(lower,t,w,bottom):a
 if([left,right,a,b].some(([x,y,r,d])=>r-x<115||d-y<125))return
 const faces=orderFaces(p,left,right)
 return {paired:true,shorts:true,kind:'poster',boxes:[...faces,a,b],present:[true,true,true,!!legs.gap],textured,frames:[left,right,a,...legs.gap?[b]:[]]}
}

// A large central dorsal has long contrasting upright strokes. A close score
// keeps the conventional order. The user can always exchange the two sides.
function orderFaces(p:Pixels,a:Box,b:Box){
 const score=(box:Box)=>{
 const [l,t,r,d]=box.map((v,i)=>Math.round(v*(i%2?p.height:p.width)/1000))
 const H=d-t,W=r-l
 const light=(x:number,y:number)=>p.data[4*(p.width*y+x)+1]
 const stride=Math.max(1,Math.round(W*.018))
 let best=0
 for(let shift=-.13;shift<=.13;shift+=.065)for(let i=Math.floor(W*.17);i<W*.84;i+=stride){
 let sum=0
 for(let j=Math.round(.29*H);j<.65*H;j++){
 const x=l+i+Math.round((j-H*.45)*shift),y=t+j
 sum+=Math.min(160,Math.abs(light(x,y)-light(x+stride,y)))
 }
 best=Math.max(best,sum/H)
 }
 return best
 }
 return score(a)>score(b)*1.35+5?[b,a]:[a,b]
}
