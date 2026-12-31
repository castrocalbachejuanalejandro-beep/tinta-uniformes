import KDBush from './vendor/kdbush/index.js'

type Blob={start:number,end:number,x:number,y:number,w:number,h:number,fill:number,key:string}
const titles:Record<string,string>={h:'Horizontales',v:'Verticales',up:'Diagonales ↗',down:'Diagonales ↘',dots:'Puntos',box:'Cuadros',diamond:'Rombos',motif:'Motivos',dash:'Trazos',other:'Detalles'}
export function familyTitle(key:string){
 const [kind,weight]=key.split('-')
 return titles[kind]+(weight==='wide'?' · anchas':weight==='big'?' · grandes':'')
}
// Partition a single pre-classified ink. Reserve 0 (outside) and never rewrite
// other labels. Component spans index one shared queue, even on large scans.
export function families(ids:Uint8Array,w:number,id:number,budget=7,confidence=.07){
 const n=ids.length,h=n/w,scale=Math.min(w,h)
 let total=0
 for(let i=0;i<n;i++)if(ids[i]===id)total++
 if(total<16||budget<1)return
 const order=new Int32Array(total),visited=new Uint8Array(n),shapes:Blob[]=[]
 const tags=new Uint8Array(n),keys=['other']
 const code=(key:string)=>{const i=keys.indexOf(key);return i<0?keys.push(key)-1:i}
 const minRun=Math.max(14,Math.round(scale*.13)),minSize=Math.max(4,Math.floor(scale*scale*.000006))
 let used=0
 for(let i=0;i<n;i++){
 if(ids[i]!==id||visited[i])continue
 const start=used
 order[used++]=i;visited[i]=1
 let a=w,b=h,A=0,B=0,X=0,Y=0,XX=0,XY=0,YY=0
 for(let q=start;q<used;q++){
 const j=order[q],x=j%w,y=Math.floor(j/w)
 a=Math.min(a,x);b=Math.min(b,y);A=Math.max(A,x);B=Math.max(B,y)
 X+=x;Y+=y;XX+=x*x;YY+=y*y;XY+=x*y
 for(let yy=Math.max(0,y-1);yy<=Math.min(h-1,y+1);yy++){
 const last=yy*w+Math.min(w-1,x+1)
 for(let t=yy*w+Math.max(0,x-1);t<=last;t++)if(!visited[t]&&ids[t]===id){visited[t]=1;order[used++]=t}
 }
 }
 const count=used-start
 if(count<minSize)continue
 const dx=A-a+1,dy=B-b+1,x=X/count,y=Y/count
 const xx=XX/count-x*x,yy=YY/count-y*y,xy=XY/count-x*y
 const d=Math.hypot(xx-yy,2*xy),length=Math.sqrt(6*(xx+yy+d)+1),width=Math.sqrt(6*Math.max(0,xx+yy-d)+1)
 const fill=count/(dx*dy)
 if(length>=minRun&&length>=width*5.2&&count/(length*width)>.73){
 const angle=Math.atan2(2*xy,xx-yy)/2
 const key=Math.abs(angle)<.15?'h':Math.abs(angle)>1.42?'v':angle>0?'down':'up'
 const tag=code(key+(width>Math.max(4,.026*scale)?'-wide':''))
 for(let q=start;q<used;q++)tags[order[q]]=tag
 }else if(Math.max(dx,dy)<scale*.39&&shapes.length<24000){
 const aspect=Math.max(dx,dy)/Math.min(dx,dy)
 const key=aspect>2.7?'dash':aspect>1.45?'motif':fill>.955?'box':fill>=.585?'dots':fill>.43?'diamond':'motif'
 shapes.push({start,end:used,x,y,w:dx,h:dy,fill,key})
 }
 }
 // A crossing can make a whole grid one component. Search for long parallel
 // runs supported by thin transverse cuts. The first family owns each junction.
 if(total>=minRun*2){
 for(const [vx,vy,key] of [[1,0,'h'],[0,1,'v'],[1,-1,'up'],[1,1,'down']] as const){
 const step=vx+vy*w
 const inside=(x:number,y:number)=>x>=0&&x<w&&y>=0&&y<h&&ids[y*w+x]===id
 for(let q=0;q<used;q++){
 const j=order[q],x=j%w,y=Math.floor(j/w)
 if(inside(x-vx,y-vy))continue
 let len=1
 while(inside(x+len*vx,y+len*vy))len++
 if(len<minRun)continue
 const widths:number[]=[]
 for(let z=1;z<=9;z++){
 const t=Math.floor(len*z/10),u=x+t*vx,v=y+t*vy
 let span=1
 for(const sign of [-1,1])for(let k=1;k<=len/6&&inside(u+k*vy*sign,v-k*vx*sign);k++)span++
 widths.push(span)
 }
 widths.sort((a,b)=>a-b)
 if(widths[4]>len/6||widths[6]-widths[2]>Math.max(1,.24*widths[4]))continue
 const tag=code(key+(widths[4]*Math.hypot(vx,vy)>Math.max(4,.026*scale)?'-wide':''))
 for(let t=0,u=j;t<len;t++,u+=step)if(!tags[u])tags[u]=tag
 }
 }
 }
 // Require at least three similar neighboring elements. Query a local
 // radius proportional to the motif, capped for noisy and high-res photos.
 if(shapes.length>=3){
 const tree=new KDBush(shapes.length)
 for(const s of shapes)tree.add(s.x,s.y)
 tree.finish()
 for(const [idx,s] of shapes.entries()){
 if(tags[order[s.start]])continue
 let peers=0
 const size=Math.max(s.w,s.h)
 const radius=Math.min(scale*.53,Math.max(size*6,scale*.16),Math.max(size*3,scale*6/Math.sqrt(shapes.length)))
 for(const j of tree.within(s.x,s.y,radius)){
 const t=shapes[j]
 if(idx!==j&&s.key===t.key&&Math.abs(s.fill-t.fill)<.16&&Math.abs(Math.log(s.w/t.w))<.31&&Math.abs(Math.log(s.h/t.h))<.31&&++peers>=2)break
 }
 if(peers<2)continue
 const tag=code(s.key+(size>scale*.075?'-big':''))
 for(let q=s.start;q<s.end;q++)if(!tags[order[q]])tags[order[q]]=tag
 }
 }
 const counts=keys.map(()=>0)
 for(const i of order)counts[tags[i]]++
 const min=Math.max(10,Math.ceil(total*.025),Math.ceil(scale*scale*.00011))
 const groups=keys.map((key,index)=>({index,key,count:counts[index]})).filter(v=>v.index&&v.count>=min).sort((a,b)=>b.count-a.count)
 if(!groups.length||groups[0].count>total-min)return
 const remain=total-groups.reduce((sum,g)=>sum+g.count,0)
 if(remain>total*(1-confidence))return
 const keepOther=remain>=min
 const list=groups.slice(0,budget+(keepOther?0:1))
 if(keepOther)list.push({key:'other',index:0,count:remain})
 if(list.length<2)return
 const map=keys.map((_,i)=>{const j=list.findIndex(v=>v.index===i);return j<0?(keepOther?list.length-1:0):j})
 for(const i of order)tags[i]=map[tags[i]]
 return {keys:list.map(v=>v.key),tags}
}

export function partition(ids:Uint8Array,w:number,id:number,budget:number,assign:(key:string)=>number,confidence=.30){
 const result=families(ids,w,id,budget,confidence)
 if(!result)return 0
 const target=result.keys.map(k=>k==='other'?id:assign(k))
 for(let i=0;i<ids.length;i++)if(ids[i]===id)ids[i]=target[result.tags[i]]
 return target.length-1
}
// A thin antialiased boundary blends the ink and fabric. Only join samples
// on that segment of RGB space, and only within a single pixel of a core.
// Reading an immutable mask prevents the new edge bleeding into large regions.
export function attachEdges(ids:Uint8Array,data:Uint8ClampedArray,w:number,base:number[],cores:number[],sources:number[]){
 const before=ids.slice(),core=new Uint8Array(256),source=new Uint8Array(256)
 for(const id of cores)core[id]=1
 for(const id of sources)source[id]=1
 const h=ids.length/w
 for(let i=0;i<ids.length;i++){
 if(!source[ids[i]])continue
 const r=data[4*i]-base[0],g=data[4*i+1]-base[1],b=data[4*i+2]-base[2]
 const strength=r*r+g*g+b*b
 if(strength<80)continue
 const x=i%w,y=Math.floor(i/w)
 let best=Math.max(1600,1.65*strength)
 for(let v=Math.max(y-1,0);v<=Math.min(h-1,y+1);v++){
 const right=v*w+Math.min(w-1,x+1)
 for(let j=v*w+Math.max(0,x-1);j<=right;j++){
 if(!core[before[j]]||before[j]===before[i])continue
 const R=data[4*j]-base[0],G=data[4*j+1]-base[1],B=data[4*j+2]-base[2]
 const d=R*R+G*G+B*B
 if(d<=best)continue
 const t=(R*r+G*g+B*b)/d
 if(t<.035||Math.max(Math.abs(r-t*R),Math.abs(g-t*G),Math.abs(b-t*B))>9)continue
 ids[i]=before[j];best=d
 }
 }
 }
}
