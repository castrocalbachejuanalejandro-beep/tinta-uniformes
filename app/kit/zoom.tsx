import {useEffect,useMemo,useRef,useState} from 'react'
import {createPortal} from 'react-dom'
import {Move,Maximize2,Minus,Plus,X,RotateCcw,Pause,Play} from 'lucide-react'
import {Three} from './preview'
import {flatKit} from './draw'
import {masters,paint} from './production'
import {prepare} from './master'
import {height,type Kit} from './model'
import {baseArt,splitNames} from './request-data'

export function Zoom({k,initial,close}:{k:Kit,initial:number,close:()=>void}){
 const dialog=useRef<HTMLDialogElement>(null),area=useRef<HTMLDivElement>(null),c=useRef<HTMLCanvasElement>(null)
 const plates=useMemo(()=>baseArt(splitNames(k)),[k])
 const parts=useMemo(()=>masters(plates),[plates])
 const [panMode,panTool]=useState(false)
 const [id,select]=useState(initial),[z,scale]=useState(1),[spin,play]=useState(false)
 const [pan,move]=useState([0,0]),[rev,refresh]=useState(0),[error,say]=useState('')
 const grab=useRef<number[]>([]),model=id===-3
 const p=parts.find(v=>v.id===id)
 const reset=()=>{move([0,0]);scale(1);refresh(r=>r+1)}
 const zoom=(v:number)=>{const f=Math.min(model?4:16,Math.max(1,v));move(a=>a.map(x=>f===1?0:x*f/z));scale(f)}
 useEffect(()=>{
 const d=dialog.current!
 d.showModal()
 const ob=new ResizeObserver(()=>refresh(r=>r+1))
 ob.observe(area.current!)
 const content=area.current!
 const wheel=(e:WheelEvent)=>{e.preventDefault();zoomBy.current(e.deltaY<0?1.24:1/1.24)}
 content.addEventListener('wheel',wheel,{passive:false})
 return ()=>{ob.disconnect();content.removeEventListener('wheel',wheel);d.close()}
 },[])
 const zoomBy=useRef((f:number)=>{})
 zoomBy.current=f=>zoom(z*f)
 const cache=useMemo(()=>new Map<number,Promise<HTMLCanvasElement>>(),[k])
 useEffect(()=>{
 if(model)return
 const ctl=new AbortController(),target=c.current!,view=area.current!
 const t=requestAnimationFrame(async()=>{
 try{
 const d=Math.min(2,devicePixelRatio||1,3300/Math.max(view.clientWidth,view.clientHeight))
 const w=Math.max(1,Math.floor(view.clientWidth*d)),h=Math.max(1,Math.floor(view.clientHeight*d))
 const out=document.createElement('canvas');out.width=w;out.height=h
 const g=out.getContext('2d')!,aspect=p?650/800:1000/height(k.mode)
 const W=Math.min(w-8,(h-8)*aspect)*z,H=W/aspect
 const offset=(a:number,b:number,x:number)=>{const max=Math.max(0,(b-a)/2);return (a-b)/2+Math.max(-max,Math.min(max,x*d))}
 g.translate(offset(w,W,pan[0]),offset(h,H,pan[1]))
 g.imageSmoothingQuality='high'
 if(p){
 g.scale(W/1000,H/1000)
 await paint(g,p,plates,await prepare(plates,ctl.signal,()=>{}))
 }else{
 if(!cache.has(id))cache.set(id,flatKit(k,id===-2,2100))
 g.drawImage(await cache.get(id)!,0,0,W,H)
 }
 if(ctl.signal.aborted)return
 target.width=w;target.height=h;target.getContext('2d')!.drawImage(out,0,0);out.width=1
 }catch{if(!ctl.signal.aborted)say('No se pudo ampliar la pieza.')}
 })
 return ()=>{ctl.abort();cancelAnimationFrame(t)}
 },[k,id,z,pan,rev])
 return createPortal(<dialog ref={dialog} className="tinta-loupe" onCancel={close} aria-label="Detalle del diseño">
 <div className="lens-top"><select aria-label="Vista ampliada" value={id} onChange={e=>{select(+e.target.value);say('');reset()}}>
 <option value="-1">Frente · 2D</option><option value="-2">Espalda · 2D</option><option value="-3">Modelo 3D</option>
 <optgroup label="Paneles sin datos · 65 × 80 cm">{parts.map(v=><option key={v.id} value={v.id}>{v.name} · Plano</option>)}</optgroup></select>
 <button type="button" aria-label="Cerrar vista ampliada" autoFocus onClick={close}><X/></button></div>
 <div ref={area} className="lens-art">
 {model?<Three pan={panMode} k={k} face={0} zoom={z} spin={spin} revision={rev} c={c} stop={()=>play(false)} fail={()=>{select(-1);say('3D no disponible en este dispositivo.')}}/>:
 <canvas key={id} ref={c} onDoubleClick={()=>zoom(z===1?2:1)} onPointerDown={e=>{grab.current=[e.clientX-pan[0],e.clientY-pan[1]];e.currentTarget.setPointerCapture(e.pointerId)}} onPointerMove={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId))move([e.clientX-grab.current[0],e.clientY-grab.current[1]])}}/>}
 </div>
 <small>{error||(model?'Ctrl + arrastrar para desplazar · Activa las flechas en el móvil':p?'Panel sin datos · Arrastra para recorrer':'Arrastra para recorrer · Doble clic para acercar')}</small>
 <div className="lens-tools">
 {model&&<button aria-pressed={panMode} aria-label="Desplazar cámara" title="Desplazar cámara" onClick={()=>{panTool(!panMode);play(false)}}><Move/></button>}
 {model&&<button aria-label={spin?'Pausar':'Girar'} onClick={()=>play(!spin)}>{spin?<Pause/>:<Play/>}</button>}
 <button aria-label="Alejar" onClick={()=>zoom(z/1.4)}><Minus/></button>
 <input type="range" aria-label="Aumento" min="1" max={model?4:16} step=".05" value={z} onChange={e=>zoom(+e.target.value)}/>
 <button aria-label="Acercar" onClick={()=>zoom(z*1.4)}><Plus/></button>
 <output>{Math.round(z*100)} %</output><button aria-label="Restablecer vista" onClick={reset}><RotateCcw/></button></div>
 </dialog>,document.body)
}
export function OpenDetail({k,id,label}:{k:Kit,id:number,label:string}){
 const [open,set]=useState(false)
 return <><button className="orbit" type="button" onClick={()=>set(true)}><Maximize2 size={15}/>{label}</button>{open&&<Zoom k={k} initial={id} close={()=>set(false)}/>}</>
}
