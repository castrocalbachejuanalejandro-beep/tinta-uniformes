import * as T from 'three'
import {surface} from './draw'
import {type Kit} from './model'

// One garment shell. Front and rear share the exact edge loop, including
// underarms and the gap between the legs. UVs on the back run in reverse.
export function shell(alpha:Uint8ClampedArray,n:number,leg:boolean,long:boolean){
 const verts:number[]=[],uv:number[]=[],faces:number[][]=[[],[],[]],lip:number[]=[]
 const stride=n+1,indices=new Int32Array(stride*stride).fill(-1)
 const on=(x:number,y:number)=>x>=0&&x<n&&y>=0&&y<n&&alpha[4*(y*n+x)+3]>=128
 const widths=new Float32Array(stride*stride)
 const smooth=(t:number)=>t<=0?0:t>=1?1:t*t*(3-2*t)
 for(let y=0;y<n;y++)for(let x=0;x<n;){
 if(!on(x,y)){x++;continue}
 const start=x
 while(on(x,y))x++
 for(let j=start;j<=x;j++)widths[y*stride+j]=Math.sqrt(Math.max(0,1-((j-start)*2/(x-start)-1)**2))
 }
 function vertex(x:number,y:number){
 const i=y*stride+x
 if(indices[i]>=0)return indices[i]
 const id=indices[i]=verts.length/3
 const u=x/n,v=y/n,a=Math.abs(2*u-1),edge=Math.max(widths[i],widths[i-stride]||0)
 const oval=(q:number)=>Math.sqrt(Math.max(0,1-q*q))
 let depth=0
 if(leg){
 const waist=.33+.099*smooth(v/.15)+.085*Math.sin(Math.PI*v)
 const legs=.395*oval((a-(.405+.11*v))/(.432+.012*v))
 const t=smooth((v-.34)/.34)
 depth=(1-t)*waist*edge+t*legs
 }else{
 const chest=.254+.056*Math.exp(-(((v-.29)/.18)**2))+.022*smooth((v-.66)*3)
 const trunk=chest*oval(a/(.578-.078*smooth((v-.3)*4)))
 const arm=.148*oval((a-(long?.50+v*.35:.45+v*.87))/(long?.196:.235))
 const side=smooth((v-.28)/.15)
 depth=(1-side)*Math.max(trunk,arm,.12*edge)+side*(a<.58?chest:.145)*edge
 depth*=.68+.32*smooth(v/.14)
 }
 const fold=(.004*Math.sin(u*94+4*v)+.003*Math.sin(u*63-6*v))*smooth(v*3)
 depth=Math.max(.004,depth+fold)
 const X=(2*u-1)*(leg?1+.042*Math.sin(Math.PI*v):1+.045*smooth((v-.71)/.28)),Y=1-2*v
 for(let b=0;b<2;b++){
 verts.push(X,Y,(b?-1:1)*depth+(leg?-.033*Math.sin(Math.PI*v):.016*Math.sin(6*v)))
 uv.push(b?1-u:u,1-v)
 }
 return id
 }
 function edge(a:number,b:number){lip.push(a,b)}
 // Opening depth follows the oval cross-section of each limb. No end caps.
 // The first and last points of each oval converge at a side seam.
 function opening(x:number,y:number){
 const a=Math.abs(x)
 const oval=(v:number)=>Math.sqrt(Math.max(0,1-v*v))
 if(leg){
 if(y<.06)return .33*oval(a/.755)
 if(y>.941)return .382*oval((a-.52)/.42)
 }else{
 if(y<.07&&a<.214)return .153*oval(a/.214)
 if(y>.946&&a<.64)return .285*oval(a/.55)
 if(!long&&a>.705&&y>.336&&y+.33*(a-.73)>.432)return .155*oval((a-.847)/.125)
 if(long&&a>.745&&y>.925)return .123*oval((a-.882)/.112)
 }
 return -1
 }
 for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(on(x,y)){
 const a=vertex(x,y),b=vertex(x+1,y),c=vertex(x+1,y+1),d=vertex(x,y+1)
 faces[0].push(a,d,b,d,c,b);faces[1].push(a+1,b+1,d+1,d+1,b+1,c+1)
 if(!on(x,y-1))edge(a,b)
 if(!on(x+1,y))edge(b,c)
 if(!on(x,y+1))edge(c,d)
 if(!on(x-1,y))edge(d,a)
 }
 // Fit a rounded boundary to the pixel silhouette, sharing both copies
 // of the contour. Keep the hem extended instead of pinching it shut.
 const rim=new Map<number,number[]>()
 for(let j=0;j<lip.length;j+=2){
 const a=lip[j],b=lip[j+1]
 const x=(verts[3*a]+verts[3*b])/2,y=1-(uv[2*a+1]+uv[2*b+1])/2
 if(opening(x,y)<0)faces[2].push(a,b,b+1,a,b+1,a+1)
 for(const [i,k] of [[a,b],[b,a]]){
 if(!rim.has(i))rim.set(i,[])
 rim.get(i)!.push(k)
 }
 }
 for(const [i] of rim){
 const j=i*3,v=1-uv[2*i+1]
 const cut=opening(verts[j],v)
 const depth=Math.max(.00001,cut)
 const mid=(verts[j+2]+verts[j+5])*.5
 if(!leg&&v<.07&&cut>0)verts[j+1]-=cut*.50
  verts[j+2]=mid+depth;verts[j+5]=mid-depth
 }
 const temp=new Float32Array(verts.length)
 for(let r=0;r<14;r++){
 for(const [id,neighbours] of rim){
 const j=id*3
 for(let a=0;a<3;a++)temp[j+a]=.34*verts[j+a]+.66*neighbours.reduce((s,i)=>s+verts[i*3+a],0)/neighbours.length
 }
 for(const [i] of rim){
 const j=i*3
 verts[j]=verts[j+3]=temp[j];verts[j+1]=temp[j+1];verts[j+4]=temp[j+1]+(!leg&&1-uv[2*i+1]<.07?Math.max(0,opening(verts[j],1-uv[2*i+1]))*.50:0)
 verts[j+5]+=temp[j+2]-verts[j+2];verts[j+2]=temp[j+2]
 }
 for(let i=stride+1;i<indices.length-stride-1;i++){
 const id=indices[i]
 if(id<0||rim.has(id))continue
 const a=indices[i-1],b=indices[i+1],u=indices[i-stride],d=indices[i+stride]
 if(Math.min(a,b,u,d)<0)continue
 const j=id*3
 for(let v=0;v<3;v++)temp[j+v]=.2*(verts[j+v]+verts[a*3+v]+verts[b*3+v]+verts[u*3+v]+verts[d*3+v])
 }
 for(let i=stride+1;i<indices.length-stride-1;i++){
 const id=indices[i],j=id*3
 if(id<0||rim.has(id)||!temp[j+2])continue
 verts[j]=verts[j+3]=temp[j];verts[j+1]=verts[j+4]=temp[j+1]
 verts[j+5]-=temp[j+2]-verts[j+2];verts[j+2]=temp[j+2]
 }
 }
 // Prevent the texture footprint from reaching transparent pixels outside
 // the cut, even for the mip level visible at a grazing angle.
 for(const [id] of rim){
 const j=id*2
 const x=Math.round(uv[j]*n),y=Math.round((1-uv[j+1])*n)
 let dx=0,dy=0,count=0
 for(let v=-3;v<=3;v++)for(let u=-3;u<=3;u++)if(on(x+u,y+v)){dx+=u+.5;dy+=v+.5;count++}
 uv[j]+=dx/(count*n)*.48;uv[j+2]=1-uv[j]
 uv[j+1]-=dy/(count*n)*.48;uv[j+3]=uv[j+1]
 }
 // Ambient occlusion for the inside only. Light falls off with distance
 // along the fabric from an open cuff, neckline, waistband or hem.
 const dist=new Int32Array(indices.length).fill(-1),queue=new Int32Array(indices.length)
 let tail=0
 for(let i=0;i<indices.length;i++){
 const id=indices[i]
 if(id>=0&&rim.has(id)&&opening(verts[id*3],1-uv[id*2+1])>0){
 dist[i]=0;queue[tail++]=i
 }
 }
 const colors=new Float32Array(verts.length)
 for(let head=0;head<tail;head++){
 const i=queue[head],steps=dist[i],id=indices[i]
 const value=(steps<2?.98:.62)*Math.exp(-steps/(n*.028))+.046
 colors.fill(value,id*3,id*3+6)
 for(const j of [i-1,i+1,i-stride,i+stride]){
 if(j<0||j>=indices.length||indices[j]<0||dist[j]!==-1||Math.abs(j%stride-i%stride)>1)continue
 dist[j]=steps+1;queue[tail++]=j
 }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geo.setAttribute('position',new T.Float32BufferAttribute(verts,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setIndex(faces.flat())
 let at=0
 faces.forEach((ids,i)=>{geo.addGroup(at,ids.length,i);at+=ids.length})
 geo.computeVertexNormals()
 // Expose a darker textile lining when looking through an opening.
 geo.addGroup(0,faces[0].length+faces[1].length,3)
 return geo
}
// Adult M sports reference: 75 cm shirt, 45 cm shorts. Allow 5 cm of
// drape over the waist and correct for the transparent texture margins.
// Uniform XYZ scaling is essential: print coordinates are unchanged.
export function fitKit(full:boolean,leg:boolean){
 if(!full)return {center:0,scale:1}
 const shirt=75-5,shorts=45,overlap=1.5,span=shirt+shorts-overlap
 return leg?{scale:shorts/(.96*span),center:-1+shorts/span}:{scale:shirt/(.966*span),center:1-shirt/span}
}
async function panel(k:Kit,p:number){
 const [a,b]=await Promise.all([surface(k,p,false,1600),surface(k,p,true,1600)])
 const sample=document.createElement('canvas'),n=240
 sample.width=sample.height=n
 const ctx=sample.getContext('2d')!
 ctx.drawImage(a,0,0,n,n)
 const geom=shell(ctx.getImageData(0,0,n,n).data,n,!!p,k.long)
 const base=p?k.pants.a:k.front.a
 const mats=[a,b].map((c,i)=>{
 const g=c.getContext('2d')!
 g.globalCompositeOperation='destination-over';g.fillStyle=i&&!p?k.back.a:base
 g.fillRect(0,0,c.width,c.height)
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8
 return new T.MeshStandardMaterial({map:tex,roughness:.92,side:T.FrontSide})
 })
 mats.push(new T.MeshStandardMaterial({color:base,roughness:.98,side:T.DoubleSide}))
 mats.push(new T.MeshStandardMaterial({color:new T.Color(base).lerp(new T.Color(0x24212b),.34).multiplyScalar(.54),vertexColors:true,roughness:1,side:T.BackSide}))
 const part=new T.Mesh(geom,mats)
 const fit=fitKit(k.mode===2,!!p)
 part.scale.setScalar(fit.scale)
 part.position.y=fit.center
 return part
}
function release(obj:T.Group){for(const p of obj.children)if(p instanceof T.Mesh){p.geometry.dispose();for(const m of p.material){m.map?.dispose();m.dispose()}}}
export function viewer(c:HTMLCanvasElement){
 const renderer=new T.WebGLRenderer({canvas:c,alpha:true,antialias:true,preserveDrawingBuffer:true})
 const cam=new T.OrthographicCamera(-1,1,1,-1,.1,50)
 cam.position.z=4
 const scene=new T.Scene(),key=new T.DirectionalLight(0xffffff,1.52),second=new T.DirectionalLight(0xf4f2ff,.58)
 key.position.set(-3,4,5);second.position.set(3,1,2);scene.add(key,second,new T.AmbientLight(0xffffff,2.37))
 let group=new T.Group(),nonce=0,last=0,frame=0,dirty=true,angle=0,tilt=0,spin=false,zoom=1,ratio=1
 function resize(){
 const w=c.clientWidth,h=c.clientHeight;if(!w||!h)return
 renderer.setPixelRatio(Math.min(3,Math.max(2,2100/Math.max(w,h))))
 renderer.setSize(w,h,false)
 const hh=Math.max(1.045,ratio*1.055*h/w)/zoom
 cam.top=hh;cam.bottom=-hh;cam.left=-hh*w/h;cam.right=-cam.left;cam.updateProjectionMatrix();dirty=true
 }
 const observer=new ResizeObserver(resize);observer.observe(c);resize()
 function draw(now:number){
 frame=requestAnimationFrame(draw)
 if(!c.clientWidth)return
 if(spin){angle+=.00048*Math.min(60,now-last);dirty=true}
 last=now
 if(!dirty)return
 group.rotation.set(tilt,angle,0,'XYZ');renderer.render(scene,cam);dirty=false
 }
 frame=requestAnimationFrame(draw)
 return {
 async change(k:Kit){const id=++nonce,parts=k.mode===2?[0,1]:[k.mode]
 const set=new T.Group();set.add(...await Promise.all(parts.map(p=>panel(k,p))))
 if(nonce!==id){release(set);return}
 scene.remove(group);release(group);group=set;scene.add(group);ratio=fitKit(k.mode===2,false).scale;resize()
 },
 pan(dx:number,dy:number){cam.position.x-=dx*(cam.right-cam.left)/c.clientWidth;cam.position.y+=dy*(cam.top-cam.bottom)/c.clientHeight;dirty=true},
 face(back:boolean){cam.position.x=cam.position.y=0;angle=back?Math.PI:0;tilt=0;dirty=true},
 toggle(v:boolean){spin=v},
 magnify(f:number){zoom=f;if(f<=1)cam.position.x=cam.position.y=0;resize()},
 turn(dx:number,dy:number){angle+=.012*dx;tilt=Math.max(-.82,Math.min(.82,tilt+.006*dy));dirty=true},
 stop(){nonce++;observer.disconnect();cancelAnimationFrame(frame);release(group);renderer.dispose()}
 }
}
