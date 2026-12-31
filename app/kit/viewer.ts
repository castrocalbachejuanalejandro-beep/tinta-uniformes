import * as T from 'three'
import {base} from '../render'
import {garment,surface} from './draw'
import {geometry,height,type Kit} from './model'
const meshes=new Map<string,ReturnType<typeof base>>()
async function panel(k:Kit,p:number){
 const src=garment(k,p)
 if(!meshes.has(src))meshes.set(src,base(0,src))
 const [{geo},a,b]=await Promise.all([meshes.get(src)!,surface(k,p,false),surface(k,p,true)])
 const mats=[a,b].map(c=>{
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
 return new T.MeshStandardMaterial({map:tex,roughness:.96,side:T.DoubleSide,alphaTest:.46})
 })
 const geom=geo.clone(),idx=geom.index!
 for(let i=idx.count/2;i<idx.count;i+=3){const v=idx.getX(i);idx.setX(i,idx.getX(i+1));idx.setX(i+1,v)}
 const part=new T.Mesh(geom,mats),pos=geometry(k.mode,p)
 part.scale.setScalar(pos.w/height(k.mode))
 part.position.y=1-(2*pos.y+pos.w)/height(k.mode)
 return part
}
function release(obj:T.Group){for(const p of obj.children)if(p instanceof T.Mesh){p.geometry.dispose();for(const m of p.material){m.map.dispose();m.dispose()}}}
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
 scene.remove(group);release(group);group=set;scene.add(group);ratio=1000/height(k.mode);resize()
 },
 face(back:boolean){angle=back?Math.PI:0;tilt=0;dirty=true},
 toggle(v:boolean){spin=v},
 magnify(f:number){zoom=f;resize()},
 turn(dx:number,dy:number){angle+=.012*dx;tilt=Math.max(-.82,Math.min(.82,tilt+.006*dy));dirty=true},
 stop(){nonce++;observer.disconnect();cancelAnimationFrame(frame);release(group);renderer.dispose()}
 }
}