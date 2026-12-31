import {useRef,useState} from 'react'
import {ArrowLeft,Upload,Layers,X} from 'lucide-react'
import {canvas,image} from '../design'
import {foreground,slots,type Layout} from './sheet-layout'
import type {Box} from './recognition'
import type {Source} from './scanner'

type PieceFile={file:File,thumb:string,w:number,h:number}
async function read(f:File){
 if(!['image/png','image/webp','image/jpeg'].includes(f.type)||f.size>25000000)throw Error('Elige una imagen PNG, JPG o WebP de hasta 25 MB.')
 const url=URL.createObjectURL(f)
 try{
 const im=await image(url)
 if(Math.min(im.width,im.height)<60)throw Error('La pieza es demasiado pequeña para analizarla.')
 return im
 }finally{URL.revokeObjectURL(url)}
}
export function PieceFiles({files,change,back,done,close}:{files:(PieceFile|null)[],change:(v:(PieceFile|null)[])=>void,back:()=>void,close:()=>void,done:(s:Source,layout:Layout)=>void}){
 const [msg,say]=useState(''),[busy,work]=useState(false)
 const input=useRef<HTMLInputElement>(null),slot=useRef(0)
 const full=!!(files[2]||files[3])
 async function pick(f:File){
 work(true);say('')
 try{
 const im=await read(f),ratio=160/Math.max(im.width,im.height)
 const c=canvas(Math.round(im.width*ratio),Math.round(im.height*ratio))
 c.getContext('2d')!.drawImage(im,0,0,c.width,c.height)
 change(files.map((v,i)=>i===slot.current?{file:f,thumb:c.toDataURL(),w:im.width,h:im.height}:v))
 }catch(e){say(e instanceof Error?e.message:'Revisa la imagen.')}finally{work(false)}
 }
 async function create(){
 work(true);say('')
 try{
 const side=Math.min(full?1720:2380,Math.max(...files.map(v=>v?Math.max(v.w,v.h):0)))
 const c=canvas(2*side,full?2*side:side),g=c.getContext('2d',{willReadFrequently:true})!
 let reduced=false
 const boxes:Box[]=[]
 for(const [i,f] of files.entries()){
 const x=(i%2)*side,y=i<2?0:side
 boxes.push([x/c.width*1000,y/c.height*1000,(x+side)/c.width*1000,Math.min(1000,(y+side)/c.height*1000)])
 if(!f)continue
 const im=await read(f.file),scale=Math.min(1,(side-6)/Math.max(f.w,f.h))
 reduced=reduced||scale<.99
 const w=Math.round(f.w*scale),h=Math.round(f.h*scale)
 const tmp=canvas(w,h),ctx=tmp.getContext('2d')!
 ctx.drawImage(im,0,0,w,h)
 const px=ctx.getImageData(0,0,w,h),m=foreground(px)
 let ink=0
 for(const v of m)ink+=v
 if(ink>w*h*.08)for(let j=0;j<m.length;j++)if(!m[j])px.data[j*4+3]=0
 ctx.putImageData(px,0,0)
 const fit=Math.min((side-6)/w,(side-6)/h)
 g.drawImage(tmp,x+(side-w*fit)/2,y+(side-h*fit)/2,w*fit,h*fit)
 }
 const small=canvas(1200,full?1200:600)
 small.getContext('2d')!.drawImage(c,0,0,small.width,small.height)
 done({title:'Mi uniforme',demo:false,reduced,src:small.toDataURL(),p:g.getImageData(0,0,c.width,c.height),present:files.map(Boolean),original:files.map(f=>f?[f.w,f.h]:[0,0])},{paired:true,shorts:full,boxes})
 }catch(e){say(e instanceof Error?e.message:'No pude reunir las piezas.')}finally{work(false)}
 }
 return <div className="veil scan-veil"><div role="dialog" aria-label="Cargar por piezas" className="pop scan piece-files">
 <div className="row"><button title="Volver" onClick={back}><ArrowLeft/></button><h2>Subir por piezas</h2><div className="space"/><button title="Cerrar" onClick={close}><X/></button></div>
 <p>Elige solo las vistas que tengas. Cada archivo debe mostrar una pieza extendida. Si falta una cara, puedes proponerle un fondo a juego. No se copian los textos reconocidos.</p>
 <input ref={input} type="file" hidden accept="image/png,image/jpeg,image/webp" onChange={e=>{const f=e.target.files?.[0];e.target.value='';if(f)pick(f)}}/>
 <div className="piece-slots">{files.map((v,i)=><div key={i}><button disabled={busy} onClick={()=>{slot.current=i;input.current?.click()}} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();if(!busy&&e.dataTransfer.files[0]){slot.current=i;pick(e.dataTransfer.files[0])}}}>
 {v?<img alt="" src={v.thumb}/>:<Upload/>}<b>{slots[i]}</b><small>{v?v.w+' × '+v.h+' · Cambiar':'Seleccionar imagen'}</small></button>
 {v&&<button disabled={busy} title={'Quitar '+slots[i]} onClick={()=>change(files.map((f,j)=>j===i?null:f))}><X size={15}/></button>}</div>)}</div>
 {msg&&<p role="alert" className="scan-warning">{msg}</p>}
 <button className="primary" disabled={!files.some(Boolean)||busy} onClick={create}><Layers size={16}/>{busy?'Preparando…':'Escanear las piezas'}</button>
 </div></div>
}
export type UploadPiece=PieceFile|null
