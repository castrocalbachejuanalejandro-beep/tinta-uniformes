import * as T from 'three'
import {artwork, canvas, image, type Print} from './design'
function texture(c:HTMLCanvasElement){
 let map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 return map;
}
function material(color:string,c?:HTMLCanvasElement){
 return new T.MeshStandardMaterial({map:c?texture(c):null,color,roughness:.48,side:T.DoubleSide,alphaTest:.48})
}
function mesh(parent:T.Group,geometry:T.BufferGeometry,mat:T.Material|T.Material[]){
 let part=new T.Mesh(geometry,mat);parent.add(part);return part;
}
const shirts=new Map<number,Promise<{geo:T.BufferGeometry,img:HTMLImageElement}>>();
export async function base(p:number,source?:string){
 const img=await image(source||(p?'./long.png':'./short.png')), w=240,h=250;
 const c=canvas(w+1,h+1),g=c.getContext('2d')!;g.drawImage(img,0,0,w+1,h+1);
 const pix=g.getImageData(0,0,w+1,h+1).data;
 // Two passes of a chamfer distance transform measure the fabric depth along each panel.
 const count=(w+1)*(h+1),dist=new Float32Array(count);
 for(let i=0;i<count;i++)dist[i]=pix[i*4+3]>128&&i%(w+1)&&i%(w+1)!==w&&i>w&&i<count-w-1?999:0;
 for(let sign of [1,-1])for(let j=0;j<count;j++){
 let i=sign===1?j:count-1-j;if(dist[i])dist[i]=Math.min(dist[i],dist[i-sign]+1,dist[i-sign*(w+1)]+1,dist[i-sign*w]+1.414,dist[i-sign*(w+2)]+1.414);
 }
 const positions:number[]=[],uv:number[]=[],indices:number[]=[];
 for(let side of [1,-1])for(let iy=0;iy<=h;iy++)for(let ix=0;ix<=w;ix++){
 const x=ix/w-.5,y=iy/h,i=iy*(w+1)+ix;
 const depth=Math.min(.99,Math.max(0,dist[i]-1)/61);
 const scale=1-.23*y;
 const z=scale*.165*Math.sqrt(depth*(2-depth))+.011*Math.sin(x*55+Math.sin(y*8))*Math.min(1,depth*6);
 positions.push(x*2*img.width/img.height,1-y*2,side*z*2);uv.push(source&&side<0?.5-x:x+.5,1-y);
 if(ix<w&&iy<h){
 const a=i+(side===1?0:count),b=a+1,l=a+w+1,r=l+1;
 if(dist[i]+dist[i+1]+dist[i+w+1]+dist[i+w+2]>0)indices.push(a,l,b,l,r,b);
 }
 }
 const geo=new T.BufferGeometry();geo.setIndex(indices);geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.clearGroups();geo.addGroup(0,indices.length/2,0);geo.addGroup(indices.length/2,indices.length/2,1);geo.computeVertexNormals();
 const normals=geo.getAttribute('normal');
 for(let i=0;i<count*2;i++){
 const side=i<count?1:-1;normals.setXYZ(i,normals.getX(i)*.48*side,normals.getY(i)*.48*side,(.52+normals.getZ(i)*.48)*side)
 }
 return {geo,img};
}
export async function shirtMap(d:Print,art:HTMLCanvasElement,back=false){
 if(!shirts.has(d.product))shirts.set(d.product,base(d.product));
 const {geo,img}=await shirts.get(d.product)!;
 const w=img.width,h=img.height,c=canvas(w,h),g=c.getContext('2d')!;
 g.drawImage(img,0,0);g.globalCompositeOperation='source-atop';
 if(back){
 // Extend the knit over the front neck opening to form the back yoke.
 g.save();g.beginPath();g.ellipse(w*.5,h*.036,w*.148,h*.094,0,0,Math.PI*2);g.clip();
 g.drawImage(img,w*.355,h*.19,w*.3,h*.145,w*.35,0,w*.31,h*.14);
 g.strokeStyle='#d6d5db';g.lineWidth=3;g.beginPath();g.ellipse(w*.5,0,w*.118,h*.043,0,0,Math.PI);g.stroke();g.restore();
 }
 if(d.color!=='#ffffff'){
 g.fillStyle=d.color;g.fillRect(0,0,w,h);
 g.globalCompositeOperation='multiply';g.drawImage(img,0,0);g.globalCompositeOperation='destination-in';g.drawImage(img,0,0);
 }
 if((d.zone===3)===back && d.src){
 const arm=d.zone>=4,dir=d.zone===4?1:-1,scale=h/720;
 const cx=arm?.5+dir*(d.product?.344:.33):.5,top=arm?(d.product?.175:.23):back?.055:d.product?.115:.126;
 const a=d.size*scale;
 g.save();g.translate(cx*w,top*h);
 if(back)g.scale(-1,1);
 if(arm)g.rotate(-dir*(d.product?.26:.51));
 g.globalCompositeOperation='source-atop';
 const dx=(d.x+(d.zone===1?110:d.zone===2?-110:0))*scale-a/2,dy=d.y*scale;
 g.drawImage(art,dx,dy,a,a/d.ratio);g.restore();
 }
 return {c,geo};
}
async function makeObject(d:Print){
 const obj=new T.Group(), art=d.src?await artwork(d):canvas(1,1);
 if(d.product<2){
 const front=await shirtMap(d,art),back=await shirtMap(d,art,true);
 const mats=[front,back].map(({c})=>{const mat=material('#ffffff',c);mat.roughness=1;return mat});
 // Double-sided materials receive lighting according to the visible face.
 const geo=front.geo.clone(),idx=geo.index!;
 for(let i=idx.count/2;i<idx.count;i+=3){let a=idx.getX(i);idx.setX(i,idx.getX(i+1));idx.setX(i+1,a)}
 mesh(obj,geo,mats);
 }else if(d.product===2){
 const c=canvas(2500,960),g=c.getContext('2d')!;
 g.fillStyle=d.color;g.fillRect(0,0,2500,960);
 if(d.src)g.drawImage(art,1250+(d.x-d.size/2)*10,d.y*10,d.size*10,d.size/d.ratio*10);
 const body=mesh(obj,new T.CylinderGeometry(.696,.68,1.63,128,1,true),material('#ffffff',c));
 body.rotation.y=Math.PI+(d.zone?Math.PI:0);
 const m=material(d.color);
 mesh(obj,new T.CylinderGeometry(.642,.625,1.58,128,1,true),m);
 mesh(obj,new T.CylinderGeometry(.677,.652,.08,128),m).position.y=-.818;
 mesh(obj,new T.TorusGeometry(.669,.028,12,128),m).rotation.x=Math.PI/2;
 obj.children[3].position.y=.814;
 const curve=new T.CatmullRomCurve3([[.655,.54,0],[1.04,.51,0],[1.155,.25,0],[1.032,-.19,0],[.674,-.493,0]].map(a=>new T.Vector3(...a)));
 mesh(obj,new T.TubeGeometry(curve,64,.084,20,false),m);
 obj.position.x=-.14;
 }else{
 const c=canvas(1600,d.zone===2?1120:1280),g=c.getContext('2d')!;
 g.fillStyle=d.color;g.fillRect(0,0,c.width,c.height);
 if(d.src)g.drawImage(art,800+(d.x-d.size/2)*8,d.y*8,d.size*8,d.size/d.ratio*8);
 const m=material(d.color),print=material('#ffffff',c);
 const mats=[m,m,m,m,m,m];mats[d.zone===1?5:4]=d.zone===2?m:print;
 mesh(obj,new T.BoxGeometry(1.72,1.376,1.204),mats);
 const rim=material(new T.Color(d.color).multiplyScalar(.65).getStyle());
 mesh(obj,new T.BoxGeometry(1.735,.018,1.217),rim).position.y=.595;
 mesh(obj,new T.BoxGeometry(1.755,.102,1.23),[m,m,d.zone===2?print:m,m,m,m]).position.y=.654;
 }
 return obj;
}
function dispose(obj:T.Group){obj.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();for(let m of [o.material].flat()){m.map?.dispose();m.dispose()}}})}
export function studio(el:HTMLCanvasElement){
 const renderer=new T.WebGLRenderer({canvas:el,alpha:true,antialias:true,preserveDrawingBuffer:true});
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.01,30);
 camera.position.z=5;
 const key=new T.DirectionalLight(0xfffaff,1.45);key.position.set(-2,4,5);
 const fill=new T.DirectionalLight(0xf1efff,.55);fill.position.set(4,1,3);
 const ambient=new T.AmbientLight(0xffffff,1.98);
 scene.add(key,fill,ambient);
 let current:T.Group|undefined,token=0,angle=0,tilt=0,product=0,dirty=true,zoom=1,active=false,frame=0,last=0,start=0,orig=0;
 function resize(){
 let w=el.clientWidth,h=el.clientHeight;if(!w||!h)return;
 renderer.setPixelRatio(Math.min(2.5,Math.max(1.6,devicePixelRatio)));renderer.setSize(w,h,false);
 const half=Math.max(1.055,1.14*h/w)/zoom;
 camera.top=half;camera.bottom=-half;camera.left=-half*w/h;camera.right=half*w/h;camera.updateProjectionMatrix();dirty=true;
 }
 const ro=new ResizeObserver(resize);ro.observe(el);resize();
 function render(now:number){
 frame=requestAnimationFrame(render);
 if(active&&current&&now>start&&el.clientWidth){
 const t=(now-start)%13500;
 // Ease into each revolution, with a pause at the printed face.
 const f=Math.min(1,t/10500);angle=orig+Math.PI*2*(f-Math.sin(2*Math.PI*f)*.085);dirty=true;
 }
 if(!current||!dirty||!el.clientWidth||now-last<16)return;
 current.rotation.set(tilt,angle,0,'XYZ');current.position.x=product===2?-.18*Math.cos(angle):0;
 renderer.render(scene,camera);dirty=false;last=now;
 }
 frame=requestAnimationFrame(render);
 return {
 async update(d:Print,reset:boolean){
 let id=++token, obj=await makeObject(d);if(id!==token){dispose(obj);return}
 if(current){dispose(current);scene.remove(current)}current=obj;scene.add(obj);product=d.product;
 ambient.intensity=product<2?2.02:1.58;
 if(reset){angle=(d.zone===3&&product<2||product>=2&&d.zone===1?Math.PI:0)+(product===3?-.46:product===2?-.18:0);
 tilt=product===3?(d.zone===2?.98:.32):product===2?.19:0;}
 start=performance.now()+1800;orig=angle;dirty=true;
 },
 spin(v:boolean){active=v;orig=angle;start=performance.now()+250},
 turn(x:number,y:number){active=false;angle+=x*.012;tilt=Math.max(-.8,Math.min(1.18,tilt+y*.008));dirty=true},
 zoom(v:number){zoom=v;resize()},
 stop(){token++;cancelAnimationFrame(frame);ro.disconnect();if(current)dispose(current);renderer.dispose()}
 }
}