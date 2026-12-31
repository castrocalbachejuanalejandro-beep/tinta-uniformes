import {identitySheet} from './identity'
import {impose,outline,vectorPass} from './vector-print'
import {canvas} from '../design'
import {restore,shows,type Kit} from './model'
import {fetchImage,loadKitFonts,under} from './draw'
import {enhance} from './detail'
import {labelMM,type SheetLabel,PrintPDF,readEmbedded,cropFragment,type Fragment,type PrintTile} from './pdf'
import {masters,pairedIds,panelOf,tileGrid,pieces,renderTile,span,type Piece} from './production'

type Options={clean?:boolean,master?:boolean,board?:boolean,rectangular?:boolean,size:number,bleed:number,dpi:number,grid:number,boost:string[],detail:number,selected:number[],list:Piece[]}
type Pass={name:string,kind:string,index:number,oc?:number}
export function passes(k:Kit,p:Piece):Pass[]{
 const ids=pairedIds(p)
 if(ids.length>1){
 const union=new Map<string,Pass>()
 for(const id of ids)for(const v of passes(k,{...p,master:false,id}))union.set(v.kind+v.index,v)
 const order=p.id===2?['base','pattern','layer','trim']:['base','pattern','trim','layer','name','number']
 return [...union.values()].sort((a,b)=>order.indexOf(a.kind)-order.indexOf(b.kind)||a.index-b.index)
 }
 const v:Pass[]=[],i=p.id,leg=i>=5,sleeve=i===2||i===3,back=i===1||i>=7
 function add(kind:string,name:string,index=-1){v.push({kind,name,index})}
 add('base','Fondo')
 if(i===4){add('trim','Ribete');return v}
 const fabric=leg?k.pants:sleeve?(i===2?k.left:k.right):back?k.back:k.front
 if(fabric.pattern&&fabric.opacity!==0)add('pattern','Patrón de tela')
 if(leg)add('trim','Laterales y cintura')
 k.layers.forEach((l,j)=>{
 if(l.hidden||l.alpha===0||l.part!==Number(leg))return
 if(!sleeve&&!leg&&l.zone==='sleeves')return
 if(sleeve?(under(l)||l.x-span(l)>=250&&l.x+span(l)<=750):!shows(l.face,back))return
 add('layer',(j+1)+' · '+l.label,j)
 })
 if(sleeve)add('trim','Puño')
 else{
 const name=leg?k.legName:k.player,num=leg?k.legNumber:k.number
 if(name.value&&name.face!==3&&(leg||shows(name.face,back)))add('name','Nombre · '+name.value)
 if(num.value&&num.face!==3&&(leg||shows(num.face,back)))add('number','Dorsal · '+num.value)
 }
 return v
}
// Keep square grid coordinates but sub-tile large pieces to bound canvas memory.
export function blocks(w:number,h:number,grid:number,limit=1536){
 return tileGrid(w,h,grid).tiles.flatMap(t=>{
 const parts=[]
 for(let y=0;y<t.h;y+=limit)for(let x=0;x<t.w;x+=limit)parts.push({x:t.x+x,y:t.y+y,w:Math.min(limit,t.w-x),h:Math.min(limit,t.h-y)})
 return parts
 })
}
// Only sharpen moderate luminance transitions surrounded by opaque pixels.
// Read from the unchanged halo and write to the cropped core, never in place.
export function refine(src:Uint8ClampedArray,w:number,h:number,pad:number,amount:number){
 const out=new Uint8ClampedArray(w*h*4),stride=(w+pad*2)*4
 const light=(i:number)=>(54*src[i]+183*src[i+1]+19*src[i+2])/256
 for(let y=0;y<h;y++){
 const start=(y+pad)*stride+pad*4
 out.set(src.subarray(start,start+w*4),y*w*4)
 if(!amount)continue
 for(let x=0,j=y*w*4,i=start;x<w;x++,j+=4,i+=4){
 if(src[i+3]<250||src[i-1]<250||src[i+7]<250||src[i-stride+3]<250||src[i+stride+3]<250)continue
 const m=light(i),a=light(i-4),b=light(i+4),c=light(i-stride),d=light(i+stride)
 const lo=Math.min(m,a,b,c,d),hi=Math.max(m,a,b,c,d)
 if(hi-lo<4)continue
 const change=Math.min(hi-m,8,Math.max(lo-m,-8,(m-(a+b+c+d)/4)*amount*.01))
 out[j]+=change;out[j+1]+=change;out[j+2]+=change
 }
 }
 return out
}
// All dimensions stay in millimetres. The third column stacks the two sleeves and collar.
export function panelLayout(list:Piece[],bleed:number,heading=0){
 const slots=new Map<number,{x:number,y:number,w:number,h:number}>()
 let w=0,h=0,x=0,y=0
 const place=(p:Piece)=>{
 const a=p.w+2*bleed,b=p.h+2*bleed+heading
 slots.set(p.id,{x,y,w:a,h:b});w=Math.max(w,x+a);h=Math.max(h,y+b)
 }
 for(const p of list.filter(p=>p.id<2)){place(p);x=w+8}
 for(const p of list.filter(p=>p.id>=2&&p.id<=4)){place(p);y+=p.h+2*bleed+heading+8}
 y=h?h+8:0;x=0
 for(const p of list.filter(p=>p.id>=5)){place(p);x+=p.w+2*bleed+8}
 return {w,h,slots}
}
export function sheetLabel(k:Kit,p:Piece,index:number,total:number,dpi=300):SheetLabel{
 const garment=p.id>=5?'Pantaloneta':k.neck===2?'Camisa':'Camiseta'
 const title=p.id===0?'Frente':p.name
 const orientation=!p.master?'':p.id===2?(k.long?'Izquierda y derecha, de izquierda a derecha':'Manga izquierda arriba y derecha abajo'):p.id===6?'De izquierda a derecha: espalda y frente':p.id===5?'De izquierda a derecha: frente y espalda':''
 const detail=[(p.w/10).toLocaleString('es-CO')+' × '+(p.h/10).toLocaleString('es-CO')+' cm',dpi+' ppp',p.id<5?(k.long?'Manga larga':'Manga corta'):'',orientation,'Rótulo fuera del diseño'].filter(Boolean).join('  ·  ')
 return {name:garment+' · '+title,detail,index,total}
}
export async function plates(k:Kit,opt:Options,signal:AbortSignal,progress:(s:string)=>void,proof?:{x:number,y:number,target:HTMLCanvasElement},branding?:import("./order").Team){
 const pdf=new PrintPDF(),assets=new Map<string,HTMLCanvasElement>()
 const {list,dpi,grid,boost,bleed,selected}=opt
 await loadKitFonts(k)
 if(typeof document!=='undefined')await document.fonts.ready
 const check=()=>{if(signal.aborted)throw Error('Exportación cancelada.')}
 for(const l of k.layers)if(l.kind==='image'&&!l.hidden&&boost.includes(l.id)){
 check();progress('Mejora local 2× · '+l.label)
 assets.set(l.id,await enhance(await fetchImage(l.src),signal))
 }
 let count=0,groups=0,vectors=0
 const partsToPrint=(opt.master?masters(k):list).filter(p=>selected.includes(p.id)).map(p=>opt.rectangular?panelOf(p):p)
 const titled=!!opt.rectangular&&!opt.clean,labels:SheetLabel[]=[]
 const board=!opt.master&&opt.rectangular&&opt.board&&!proof?panelLayout(partsToPrint,bleed,titled?labelMM:0):null
 if(board&&Math.max(board.w,board.h)>5050)throw Error('La lámina supera los 5050 mm. Usa una página por pieza.')
 const placed:PrintTile[]=[]
 for(const p of partsToPrint){
 const mmW=p.w+2*bleed,mmH=p.h+2*bleed,width=Math.round(mmW*dpi/25.4),height=Math.round(mmH*dpi/25.4)
 const gridTiles=proof?[{x:proof.x,y:proof.y,w:proof.target.width,h:proof.target.height}]:blocks(width,height,grid),layers=passes(k,p)
 const clip=proof?'':outline(p,bleed)
 const curves=await Promise.all(layers.map(l=>clip?vectorPass(k,p,l.kind,l.index):undefined))
 if(curves.every(v=>v!==undefined))gridTiles.length=0
 const page:Fragment[][]=layers.map(()=>[])
 const pad=3,mask=canvas(1,1),work=canvas(1,1)
 const m=mask.getContext('2d',{willReadFrequently:true})!,g=work.getContext('2d',{willReadFrequently:true})!
 const path=new Path2D()
 path.addPath(new Path2D(p.d),new DOMMatrix().scale(p.w/p.vw,p.h/p.vh))
 const sx=width/mmW,sy=height/mmH
 for(const [pos,t] of gridTiles.entries()){
 check()
 progress(p.name+' · bloque '+(pos+1)+' de '+gridTiles.length)
 const x=t.x-pad,y=t.y-pad,W=t.w+pad*2,H=t.h+pad*2
 if(mask.width!==W||mask.height!==H){work.width=mask.width=W;work.height=mask.height=H}
 m.setTransform(1,0,0,1,0,0);m.clearRect(0,0,W,H)
 m.setTransform(sx,0,0,sy,bleed*sx-x,bleed*sy-y);m.fillStyle=m.strokeStyle='#ffffff';m.lineJoin=p.panel?'miter':'round'
 m.fill(path)
 if(bleed){m.lineWidth=bleed*2;m.stroke(path)}
 if(!new Uint32Array(m.getImageData(pad,pad,t.w,t.h).data.buffer).some(v=>v!==0))continue
 count++
 for(const [j,l] of layers.entries()){
 check()
 if(curves[j]!==undefined)continue
 await renderTile(work,p,k,bleed,width,height,x,y,assets,false,l.kind,l.index,mask)
 const photo=l.kind==='layer'&&k.layers[l.index].kind==='image'
 const data=photo&&opt.detail?refine(g.getImageData(0,0,W,H).data,t.w,t.h,pad,opt.detail):g.getImageData(pad,pad,t.w,t.h).data
 if(!new Uint32Array(data.buffer).some(v=>v!==0))continue
 if(proof){
 const sample=canvas(t.w,t.h),ctx=sample.getContext('2d')!
 const crop=ctx.createImageData(t.w,t.h)
 crop.data.set(data);ctx.putImageData(crop,0,0)
 proof.target.getContext('2d')!.drawImage(sample,0,0);sample.width=1
 continue
 }
 const tile=await cropFragment(data,t.w,t.h,t.x,t.y)
 if(tile)page[j].push(tile)
 }
 await new Promise(resolve=>setTimeout(resolve,0))
 }
 mask.width=work.width=1
 if(proof)return {file:new Blob(),count,groups:0,vectors:0}
 const images:PrintTile[]=[]
 for(const [j,parts] of page.entries()){
 const curve=curves[j]
 if(!curve&&!parts.length)continue
 check()
 progress(p.name+' · uniendo '+layers[j].name)
 const oc=pdf.group(p.name+' · '+layers[j].name)
 if(curve){
 const id=await pdf.form(curve)
 images.push({id,x:0,y:0,w:width,h:height,oc,commands:impose(p,bleed,clip,id)})
 vectors++
 }else images.push(await pdf.plate(parts,oc,signal))
 groups++
 parts.length=0
 }
 if(!images.length)throw Error('El molde de '+p.name+' no contiene arte.')
 const title=sheetLabel(k,p,partsToPrint.indexOf(p)+1,partsToPrint.length,dpi)
 if(!board)pdf.page(mmW,mmH,width,height,images,titled?[title]:[],titled,title.name)
 else{
 const slot=board.slots.get(p.id)!,x=slot.x,y=slot.y+(titled?labelMM:0)
 if(titled)labels.push({...title,x,y:slot.y,width:slot.w})
 for(const t of images){
 const commands=t.commands?'1 0 0 1 '+(x*72/25.4).toFixed(6)+' '+((board.h-y-mmH)*72/25.4).toFixed(6)+' cm\n'+t.commands:undefined
 placed.push({...t,commands,x:x+t.x*mmW/width,y:y+t.y*mmH/height,w:t.w*mmW/width,h:t.h*mmH/height})
 }
 }
 }
 if(board)pdf.page(board.w,board.h,board.w,board.h,placed,labels,false,"Paneles de sublimación")
 check()
 if(branding)await identitySheet(pdf,branding,signal)
 pdf.attach({format:'tinta-press-1',kit:k,press:opt})
 return {file:pdf.finish(),count,groups,vectors}
}

export async function reopen(file:Blob){
 const raw=await readEmbedded(file)
 if(raw?.format!=='tinta-press-1')throw Error('Proyecto de impresión desconocido.')
 const kit=restore(raw.kit)
 const {size,bleed,dpi,grid,boost,detail,selected,list}=raw.press as Options
 const fail=()=>{throw Error('Medidas o ajustes del PDF no válidos.')}
 if(![0,1,2,3,4,5].includes(size)||![0,2,3,5,8,10,15,20].includes(bleed)||![100,150,200,240,300].includes(dpi)||![0,1,2].includes(grid)||!Number.isFinite(detail)||detail<0||detail>100)fail()
 const base=pieces(kit,size)
 if(!Array.isArray(list)||list.length!==base.length||!Array.isArray(boost)||!Array.isArray(selected)||!selected.length||!selected.every(id=>base.some(p=>p.id===id)))fail()
 if(raw.press.master&&(raw.press.master!==true||raw.press.rectangular!==true||raw.press.board||bleed!==0||dpi!==300||!selected.every(id=>masters(kit).some(p=>p.id===id))))fail()
 const clean=base.map((p,i)=>{
 const {id,w,h,vw,vh,d,custom}=list[i]
 if(id!==p.id||![w,h].every(v=>Number.isFinite(v)&&v>=20&&v<=1500)||![vw,vh].every(v=>Number.isFinite(v)&&v>0&&v<1e8)||typeof d!=='string'||d.length>300000||!/^[Mm][MmLlHhVvCcSsQqTtAaEe0-9., +\s-]*[zZ]\s*$/.test(d))fail()
 return {...p,w,h,vw,vh,d,custom:!!custom}
 })
 return {kit,...(raw.press.master===true?{master:true}:{}),...(raw.press.board===undefined?{}:{board:raw.press.board===true}),...(raw.press.rectangular===undefined?{}:{rectangular:raw.press.rectangular===true}),size,bleed,dpi,grid,detail,selected,list:clean,boost:kit.layers.filter(l=>boost.includes(l.id)).map(l=>l.id)}
}
