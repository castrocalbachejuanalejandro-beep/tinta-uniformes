import {type Kit,shows} from './model'
import {loadKitFonts,cloth,fetchImage,graphic,shorts,text,under} from './draw'
import {canvas} from '../design'
import {PrintPDF} from './pdf'
import {enhance} from './detail'
export type Piece={master?:boolean,panel?:boolean,id:number,name:string,w:number,h:number,d:string,vw:number,vh:number,custom:boolean}
export function panelOf(p:Piece):Piece{
 return {...p,panel:true,vw:1000,vh:1000,d:'M0 0H1000V1000H0Z'}
}
export const masters=(k:Kit)=>pieces(k).filter(p=>[0,1,2,5,6].includes(p.id)).map(p=>({...panelOf(p),master:true,w:650,h:800,name:({0:'Frente',1:'Espalda',2:'Mangas',5:'Pierna izquierda',6:'Pierna derecha'} as Record<number,string>)[p.id]})).sort((a,b)=>a.id>=5&&b.id>=5?b.id-a.id:a.id-b.id)
export function pairedIds(p:Piece){
 if(!p.master)return [p.id]
 // Both panels meet at the outside of the leg. The inside seams stay at the edges.
 return p.id===2?[2,3]:p.id===5?[5,7]:p.id===6?[8,6]:[p.id]
}
export const sizes=['XS','S','M','L','XL','2XL']
export function pieces(k:Kit,size=2):Piece[]{
 const n=size-2,sw=530+25*n,sh=715+19*n
 const body='M0 290Q130 200 112 58L350 0'
 const torso='L888 58Q870 200 1000 290L977 1000H23Z'
 const sleeve='M0 225Q240 0 500 0T1000 225L'+(k.long?'735 1000H265':'912 1000H88')+'Z'
 const leg='M90 0H883L1000 470L947 1000H0L60 480Z'
 const list:Piece[]=[]
 function add(id:number,name:string,w:number,h:number,d:string){list.push({id,name,w,h,d,custom:false,vw:1000,vh:1000})}
 if(k.mode!==1){
 add(0,'Delantero',sw,sh,body+(k.neck===1?'L500 137L650 0':'Q500 190 650 0')+torso)
 add(1,'Espalda',sw,sh,body+'Q500 65 650 0'+torso)
 for(const i of [2,3])add(i,'Manga '+(i===2?'izquierda':'derecha'),400+16*n,(k.long?640:270)+n*10,sleeve)
 add(4,'Banda de cuello',465+10*n,52,'M0 0H1000V1000H0Z')
 }
 if(k.mode!==0)for(let i=5;i<=8;i++)add(i,(i<7?'Delantera':'Trasera')+(i%2?' izq.':' der.'),328+14*n,465+12*n,leg)
 return list
}
export function parseMold(source:string,p:Piece){
 const doc=new DOMParser().parseFromString(source,'image/svg+xml'),root=doc.documentElement
 const paths=doc.querySelectorAll('path')
 const view=(root.getAttribute('viewBox')||'').trim().split(/[ ,]+/).map(Number)
 const d=paths[0]?.getAttribute('d')||''
 const mm=(attr:string)=>{const v=root.getAttribute(attr)||'';return /^\d+(\.\d+)?mm$/.test(v)?parseFloat(v):NaN}
 const w=mm('width'),h=mm('height')
 if(root.localName!=='svg'||doc.querySelector('[transform],style,use,script,[style*="transform"]')||paths.length!==1||view.length!==4||view[0]!==0||view[1]!==0||!view.every(Number.isFinite)||view[2]<=0||view[3]<=0||!/^[Mm][MmLlHhVvCcSsQqTtAaEe0-9., +\s-]*[zZ]\s*$/.test(d)||![w,h].every(x=>x>=20&&x<=1500))throw Error('Usa un SVG de 20 a 1500 mm con un único trazado cerrado sin transformaciones y viewBox desde 0 0.')
 return {...p,w,h,vw:view[2],vh:view[3],d,custom:true}
}
export function tileGrid(w:number,h:number,grid:number){
 const [cols,rows]=[[4,6],[6,10],[6,12]][grid]
 const side=Math.ceil(Math.max(w/cols,h/rows)),tiles=[]
 const ox=Math.floor((cols*side-w)/2),oy=Math.floor((rows*side-h)/2)
 for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
 const x=Math.max(0,i*side-ox),y=Math.max(0,j*side-oy)
 const endX=Math.min(w,(i+1)*side-ox),endY=Math.min(h,(j+1)*side-oy)
 if(endX>x&&endY>y)tiles.push({x,y,w:endX-x,h:endY-y})
 }
 return {tiles,side,ox,oy,cols,rows}
}
type G=CanvasRenderingContext2D
type Assets=Map<string,HTMLCanvasElement>
// Test the artwork's extent, not just its centre. A large or rotated layer
// can straddle the armhole and remain visible on both cut pieces.
export function span(l:Kit['layers'][number]){
 const a=l.angle*Math.PI/180
 return (Math.abs(Math.cos(a))*l.w+Math.abs(Math.sin(a))*l.h)/2+(l.kind==='text'?l.h*.45:0)
}
export async function paint(g:G,p:Piece,k:Kit,assets:Assets,pass='all',index=-1){
 const pair=pairedIds(p)
 if(pair.length===2){
 const sleeves=p.id===2,vertical=sleeves&&!k.long
 for(const [j,id] of pair.entries()){
 g.save()
 // Keep the join on a pixel boundary for odd pixel counts in raster exports.
 const m=typeof g.getTransform==='function'?g.getTransform():null
 const scale=vertical?m?.d:m?.a,origin=vertical?m?.f:m?.e
 const split=scale&&origin!==undefined?(Math.round(origin+500*scale)-origin)/scale:500
 const offset=j?split:0,ratio=(j?1000-split:split)/1000
 if(vertical){g.translate(0,offset);g.scale(1,ratio)}
 else{g.translate(offset,0);g.scale(ratio,1)}
 g.beginPath();g.rect(0,0,1000,1000);g.clip()
 await paint(g,{...p,id,master:false,w:vertical?650:325,h:vertical?400:800},k,assets,pass,index)
 g.restore()
 }
 return
 }
 const all=pass==='all',base=all||pass==='base',trimPass=all||pass==='trim'
 const art=all?k.layers:pass==='layer'?[k.layers[index]]:[]
 function fabric(f:Kit['front'],trim:string,sleeve=false){
 if(all)cloth(g,f,trim,sleeve)
 else if(base)cloth(g,{...f,pattern:0},trim,sleeve)
 else if(pass==='pattern')cloth(g,f,trim,sleeve,true)
 }
 const i=p.id,back=i===1||i>=7,leg=i>=5
 const layers=art.filter(l=>!l.hidden&&l.part===Number(leg)&&shows(l.face,back))
 if(i===4){
 if(base){g.fillStyle=k.trim;g.fillRect(0,0,1000,1000)}
 if(trimPass){g.fillStyle=k.piping;g.fillRect(0,0,1000,125)}
 return
 }
 if(i===2||i===3){
 const flat=art.find(l=>!l.hidden&&l.id.startsWith('scan-flat-sleeve'))
 if(flat){await graphic(g,flat,assets);return}
 if(k.layers.some(l=>!l.hidden&&l.id.startsWith('scan-flat-sleeve'))&&pass!=='base')return
 const left=i===2,trim=left?k.cuffL:k.cuffR
 if(pass==='base'){g.fillStyle=left?k.left.a:k.right.a;g.fillRect(0,0,1000,1000);return}
 for(const reverse of [false,true]){
 g.save();g.beginPath();g.rect(reverse?500:0,0,500,1000);g.clip()
 if(reverse){g.translate(1000,0);g.scale(-1,1)}
 g.scale(2,k.long?1:2.2)
 fabric(left?k.left:k.right,trim,true)
 const mirror=left!==reverse
 if(mirror){g.translate(1000,0);g.scale(-1,1)}
 for(const l of art)if(!l.hidden&&!l.part&&!under(l)&&shows(l.face,reverse)&&((l.x-span(l)<250&&!mirror)||(l.x+span(l)>750&&mirror))){
 g.save()
 // The expanded atlas reserves exactly 214/1000 of each side for a sleeve.
 if(l.id.startsWith('scan-rect-')){
 if(mirror)g.translate(1000,0)
 g.scale(250/214,1)
 if(mirror)g.translate(-1000,0)
 }
 await graphic(g,l,assets,p.w*2/(p.h*(k.long?1:2.2)))
 g.restore()
 }
 g.restore()
 }
 if(trimPass&&!k.layers.some(l=>!l.hidden&&l.label==='Vivo · mangas')){g.fillStyle=trim;g.fillRect(0,k.long?932:898,1000,110)}
 return
 }
 if(leg){
 const right=(i%2===1)!==back
 g.scale(2,1);if(right)g.translate(-500,0);if(all||base||trimPass||pass==='pattern')shorts(g,k,back,pass)
 }else{
 g.scale(1000/572,1);g.translate(-214,0)
 fabric(back?k.back:k.front,k.piping)
 }
 const aspect=p.w*1000/((leg?500:572)*p.h)
 for(const l of layers)if(leg||l.zone!=='sleeves'&&(under(l)||(l.x+span(l)>=210&&l.x-span(l)<=790)))await graphic(g,l,assets,aspect)
 if(all||pass==='name')text(g,leg?k.legName:k.player,back,leg,false,aspect)
 if(all||pass==='number')text(g,leg?k.legNumber:k.number,back,leg,true,aspect)
}
export function legBase(p:Piece,k:Kit){return p.id<2?(p.id?k.back:k.front).a:p.id===2?k.left.a:p.id===3?k.right.a:p.id===4?k.trim:p.id%2?k.legL:k.legR}
export async function renderTile(c:HTMLCanvasElement,p:Piece,k:Kit,bleed:number,width:number,height:number,x=0,y=0,assets:Assets=new Map(),guide=false,pass="all",index=-1,stencil?:HTMLCanvasElement){
 if(!stencil)await loadKitFonts(k)
 const g=c.getContext('2d',{willReadFrequently:true})!
 g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,c.width,c.height)
 const sx=width/(p.w+2*bleed),sy=height/(p.h+2*bleed)
 g.setTransform(sx,0,0,sy,-x+bleed*sx,-y+bleed*sy)
 const path=new Path2D()
 path.addPath(new Path2D(p.d),new DOMMatrix().scale(p.w/p.vw,p.h/p.vh))
 let mat=stencil
 if(!mat){
 g.fillStyle='#ffffff';g.strokeStyle='#ffffff';g.lineJoin=p.panel?'miter':'round';g.fill(path)
 if(bleed>0){g.lineWidth=2*bleed;g.stroke(path)}
 const mask=g.getImageData(0,0,c.width,c.height)
 if(!new Uint32Array(mask.data.buffer).some(v=>v!==0))return false
 mat=canvas(c.width,c.height)
 mat.getContext('2d')!.putImageData(mask,0,0)
 }
 if(pass==='all'||pass==='base'){
 g.save();g.setTransform(1,0,0,1,0,0);g.fillStyle=legBase(p,k);g.fillRect(0,0,c.width,c.height);g.restore()
 }
 g.save()
 g.scale(p.w/1000,p.h/1000)
 g.imageSmoothingQuality='high'
 const top=y<bleed*sy,bottom=y+c.height>height-bleed*sy,left=x<bleed*sx,right=x+c.width>width-bleed*sx
 // Extensión reflejada solo fuera del rectángulo de corte. No cambia la escala del arte.
 for(const u of [0,...(left?[-1]:[]),...(right?[1]:[])])for(const v of [0,...(top?[-1]:[]),...(bottom?[1]:[])]){
 g.save();g.translate(u>0?2000:0,v>0?2000:0);g.scale(u?-1:1,v?-1:1)
 g.beginPath();g.rect(0,0,1000,1000);g.clip()
 await paint(g,p,k,assets,pass,index);g.restore()
 }
 g.restore()
 g.save();g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='destination-in';g.drawImage(mat,0,0);g.restore()
 if(!stencil){mat.width=1;mat.height=1}
 if(guide){g.strokeStyle='#fe567b';g.lineWidth=1.3/sx;g.setLineDash([5/sx,4/sx]);g.stroke(path)}
 return true
}
export async function output(k:Kit,list:Piece[],bleed:number,dpi:number,grid:number,boost:string[],signal:AbortSignal,progress:(s:string)=>void){
 const pdf=new PrintPDF(),assets:Assets=new Map()
 await loadKitFonts(k)
 await document.fonts.ready
 for(const l of k.layers)if(boost.includes(l.id)&&l.kind==='image'&&!l.hidden){
 progress('Mejorando '+l.label)
 assets.set(l.id,await enhance(await fetchImage(l.src),signal))
 }
 let count=0
 for(const p of list){
 const mmW=p.w+2*bleed,mmH=p.h+2*bleed
 const width=Math.round(mmW*dpi/25.4),height=Math.round(mmH*dpi/25.4)
 const {tiles}=tileGrid(width,height,grid),done=[]
 for(const [i,t] of tiles.entries()){
 if(signal.aborted)throw Error('Cancelado')
 progress(p.name+' · '+(i+1)+' de '+tiles.length)
 const w=Math.min(t.w+1,width-t.x),h=Math.min(t.h+1,height-t.y)
 const c=canvas(w,h)
 if(await renderTile(c,p,k,bleed,width,height,t.x,t.y,assets)){
 const id=await pdf.tile(c)
 done.push({...t,w,h,id});count++
 }
 c.width=c.height=1
 await new Promise(r=>setTimeout(r,0))
 }
 if(!done.length)throw Error('El molde de '+p.name+' está vacío.')
 pdf.page(mmW,mmH,width,height,done)
 }
 if(signal.aborted)throw Error('Cancelado')
 return {file:pdf.finish(),count}
}
