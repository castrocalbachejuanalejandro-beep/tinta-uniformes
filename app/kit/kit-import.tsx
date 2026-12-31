import {useState,useEffect,useRef,type PointerEvent} from 'react'
import {Box as Cube,Layers,ArrowLeftRight,Upload,X,Undo2,Printer} from 'lucide-react'
import {clamp,type Kit} from './model'
import {canvas} from '../design'
import {fetchImage,flatKit} from './draw'
import {foreground,sheetBoxes,slots,type Layout} from './sheet-layout'
import {scanSheet,finishSheet,type Selection} from './sheet-scan'
import type {Pixels,Box} from './recognition'
import {download} from './io'
import {DeepVision} from './deep'
import type {Source} from './scanner'

type Props={source:Source,info:Layout,close:()=>void,single:()=>void,another:()=>void,apply:(k:Kit,three:boolean,taller:boolean)=>void}
async function template(path:string){
 const img=await fetchImage(path),c=canvas(img.width,img.height),g=c.getContext('2d')!
 g.drawImage(img,0,0)
 return g.getImageData(0,0,c.width,c.height)
}
function png(a:Pixels){
 const c=canvas(a.width,a.height),g=c.getContext('2d')!,img=g.createImageData(c.width,c.height)
 img.data.set(a.data);g.putImageData(img,0,0)
 return c.toDataURL('image/png')
}
export function KitImport({source,info,close,single,another,apply}:Props){
 const {p,src,title}=source
 const [present,assign]=useState(source.present),[original,sizes]=useState(source.original)
 const [shorts,bottom]=useState(info.shorts),[boxes,crop]=useState(sheetBoxes(info,info.shorts)),[long,length]=useState(false)
 const [k,preview]=useState<Kit>(),[busy,work]=useState(true),[error,say]=useState(''),[active,pick]=useState(0),[solo,focus]=useState('')
 const [zones,mark]=useState<Selection[]>([]),[draft,draw]=useState<Box>(),[name,label]=useState(''),[all,include]=useState(false)
 const [mirror,flag]=useState(false)
 const [patterns,distinguish]=useState(true)
 const [tones,setTones]=useState(30),[bg,setBg]=useState(32)
 const start=useRef<number[]|undefined>(undefined),front=useRef<HTMLCanvasElement>(null),back=useRef<HTMLCanvasElement>(null)
 useEffect(()=>{
 let live=true
 work(true);say('');focus('')
 const id=setTimeout(async()=>{
 try{
 const shapes=await Promise.all([template(long?'./larga.png':'./corta.png'),template('./shorts.png')])
 if(!live)return
 const r=scanSheet(p,foreground(p,bg),boxes.slice(0,shorts?4:2),shapes,long,tones,zones,present,original,patterns)
 const next=finishSheet(r,r.parts.map(png),title)
 if(live){preview(next);flag(r.mirrored)}
 }catch(e){if(live){preview(undefined);say(e instanceof Error?e.message:'Revisa los recortes de la lámina.')}}
 finally{if(live)work(false)}
 },120)
 return ()=>{clearTimeout(id);live=false}
 },[boxes,shorts,long,zones,bg,tones,patterns])
 useEffect(()=>{
 if(!k)return
 let live=true
 const copy=solo?{...k,layers:k.layers.filter(l=>l.group===solo||l.id===solo)}:k
 Promise.all([flatKit(copy,false,620),flatKit(copy,true,620)]).then(arr=>{
 if(!live)return
 for(const [i,a] of arr.entries()){
 const c=(i?back:front).current
 if(c){c.width=a.width;c.height=a.height;c.getContext('2d')!.drawImage(a,0,0)}
 }
 }).catch(()=>{if(live)say('No pude dibujar una de las piezas.')})
 return ()=>{live=false}
 },[k,solo])
 const point=(e:PointerEvent<SVGSVGElement>)=>{
 const b=e.currentTarget.getBoundingClientRect()
 return [Math.round(clamp((e.clientX-b.left)*1000/b.width,0,1000)),Math.round(clamp((e.clientY-b.top)*1000/b.height,0,1000))]
 }
 const move=(e:PointerEvent<SVGSVGElement>)=>{
 if(!start.current)return
 const [x,y]=point(e),[u,v]=start.current
 if(Math.abs(x-u)>6&&Math.abs(y-v)>6)draw([Math.min(x,u),Math.min(y,v),Math.max(x,u),Math.max(y,v)])
 }
 function swap(offset:number){
 if(present)assign(present.map((v,i)=>Math.floor(i/2)===offset/2?present[i^1]:v))
 if(original)sizes(original.map((v,i)=>Math.floor(i/2)===offset/2?original[i^1]:v))
 const n=boxes.slice();n[offset]=boxes[offset+1];n[offset+1]=boxes[offset];crop(n)
 mark(zones.map(z=>Math.floor(z.slot/2)===offset/2?{...z,slot:z.slot^1}:z));draw(undefined)
 }
 const visible=boxes.slice(0,shorts?4:2)
 const colors=['#6842ff','#009389','#e45925','#bc3895']
 const groups=Array.from(new Map(k?.layers.map(l=>[l.group||l.id,l])||[]))
 const ok=!!k&&!busy&&!error&&!draft
 return <div className="veil scan-veil"><div className="pop scan kit-scan" role="dialog" aria-label="Escanear uniforme completo">
 <div className="row"><div><h2>Un uniforme, dos caras</h2><p>{info.paired?'Detectamos ambas vistas.':'Comprueba los recortes de cada vista.'} Ajusta las piezas y revisa el resultado antes de crear el mockup.</p></div><div className="space"/><button title="Cerrar" onClick={close}><X/></button></div>
 <div className="scan-actions"><button onClick={another}><Upload size={15}/>{present?'Cambiar piezas':'Otra imagen'}</button>
 {!present&&<select aria-label="Distribución de la lámina" value={shorts?'kit':'pair'} onChange={e=>{
 if(e.target.value==='one'){single();return}
 const full=e.target.value==='kit'
 bottom(full);crop(sheetBoxes(info,full));pick(0);draw(undefined);mark([])
 }}><option value="kit">Camiseta y pantaloneta</option><option value="pair">Dos caras de camiseta</option><option value="one">Solo una cara</option></select>}
 <select aria-label="Largo de mangas" value={Number(long)} onChange={e=>length(!!+e.target.value)}><option value={0}>Manga corta</option><option value={1}>Manga larga</option></select>
 <div className="space"/><button onClick={()=>swap(0)}><ArrowLeftRight size={15}/>Camisetas</button>{shorts&&<button onClick={()=>swap(2)}><ArrowLeftRight size={15}/>Pantalonetas</button>}</div>
 <div className="sheet-stage"><div><b>Lámina original</b>
 <div className="scan-stage"><div className="scan-source" style={{aspectRatio:p.width+'/'+p.height,width:100*Math.min(1,p.width/p.height)+'%'}}>
 <img src={src} draggable={false} alt="Lámina original del uniforme"/>
 <svg viewBox="0 0 1000 1000" preserveAspectRatio="none" onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);draw(undefined);start.current=point(e)}} onPointerMove={move} onPointerCancel={()=>{start.current=undefined}} onPointerUp={e=>{move(e);start.current=undefined}}>
 {visible.map(([x,y,r,b],i)=><g key={i} onClick={()=>pick(i)}><rect x={x} y={y} width={r-x} height={b-y} fill="transparent" stroke={colors[i]} strokeWidth={i===active?8:4}/><circle cx={x+35} cy={y+35} r="30" fill={colors[i]}/><text x={x+35} y={y+48} fontSize={37} textAnchor="middle" fontWeight={700} fill="white">{i+1}</text></g>)}
 {draft&&<rect x={draft[0]} y={draft[1]} width={draft[2]-draft[0]} height={draft[3]-draft[1]} stroke="#ffb300" fill="#feba1522" strokeWidth="6"/>}
 </svg></div></div>
 <div className="sheet-slots">{visible.map((_,i)=><button key={i} style={{color:colors[i]}} className={i===active?'picked':''} onClick={()=>pick(i)}>{i+1} · {slots[i]}{present&&!present[i]?' (vacía)':''}</button>)}</div>
 </div>
 <div><div className="row"><b>{busy?'Reconociendo piezas…':solo?'Grupo aislado':'Resultado en el molde'}</b><div className="space"/><span>{k?.layers.length||0} capas</span></div>
 <div className="sheet-preview">{[front,back].map((ref,i)=><div key={i}><canvas ref={ref} aria-label={i?'Espalda del uniforme':'Frente del uniforme'}/><span>{i?'Espalda':'Frente'}</span></div>)}</div>
 <p>Elige una tinta o un texto para verlo por separado.</p>
 <div className="sheet-swatches"><button className={solo?'':'on'} onClick={()=>focus('')}>Todo</button>
 {groups.map(([id,l])=><button key={id} className={solo===id?'on':''} onClick={()=>focus(solo===id?'':id)}><i style={{background:l.color}}/>{l.transcript||l.label}</button>)}</div>
 </div></div>
 <p>Selecciona una pieza y arrastra sobre el original para cambiar su marco o separar un logo. Los colores similares se agrupan en las dos caras.</p>
 {draft&&<div className="scan-actions"><button onClick={()=>{crop(boxes.map((v,i)=>active===i?draft:v));draw(undefined)}}>Ajustar marco {active+1}</button>
 <input aria-label="Nombre del motivo" placeholder="Escudo, marca…" maxLength={35} value={name} onChange={e=>label(e.target.value)}/>
 <label><input type="checkbox" checked={all} onChange={e=>include(e.target.checked)}/>Incluir fondo</label>
 <button disabled={zones.length>=8} onClick={()=>{mark([...zones,{slot:active,label:name.trim()||'Motivo '+(zones.length+1),box:draft,all}]);label('');draw(undefined)}}>Separar motivo</button>
 <button onClick={()=>draw(undefined)}>Cancelar</button></div>}
 {!!zones.length&&<div className="scan-actions">{zones.map((z,i)=><button key={i} onClick={()=>mark(zones.filter(a=>z!==a))}>{z.label}<X size={14}/></button>)}</div>}
 <DeepVision src={src} context={{slots:visible.map((_,i)=>slots[i]),boxes:visible,present,asignados:!!present}} accept={r=>{
 const corrected=boxes.slice()
 if(!present&&r.boxes?.length===visible.length)r.boxes.forEach((b,i)=>{
 const old=boxes[i]
 if(b.every((v,j)=>Math.abs(old[j]-v)<85))corrected[i]=b
 })
 const proposed:Selection[]=r.regions.filter(v=>{
 const b=corrected[v.slot]
 return v.slot<visible.length&&(!present||present[v.slot])&&v.box.every((q,j)=>j<2?q>=b[j]-8:q<=b[j]+8)
 }).map(v=>({slot:v.slot,box:v.box,label:v.label,text:v.text,auto:true}))
 if(!proposed.length&&!corrected.some((b,i)=>b!==boxes[i]))throw Error('No encontré correcciones seguras.')
 crop(corrected);mark([...proposed,...zones.filter(z=>!z.auto)])
 }}/>
 <details><summary>Contraste, grupos de color y recortes</summary><div className="scan-adjust">
 <label>Fondo exterior<input type="range" min={6} max={110} value={bg} onChange={e=>setBg(+e.target.value)}/></label>
 <label><input type="checkbox" checked={patterns} onChange={e=>distinguish(e.target.checked)}/>Separar patrones de la misma tinta</label>
 <label>Agrupar tonos<input type="range" min={14} max={70} value={tones} onChange={e=>setTones(+e.target.value)}/></label>
 <button onClick={()=>{assign(source.present);sizes(source.original);crop(sheetBoxes(info,shorts));mark([]);draw(undefined);distinguish(true);setBg(32);setTones(30)}}><Undo2 size={15}/>Restaurar</button></div></details>
 <p className="sheet-note">{source.reduced?'Se redujo la imagen para analizarla. ':''}{mirror?'Hay mangas asimétricas. Se estimaron zonas ocultas usando la manga opuesta. Revisa los bordes.':'Revisa letras y uniones.'} En Capas puedes editar el texto reconocido o conservar sus trazos. Para imprimir, verifica la resolución por pieza.</p>
 {error&&<p className="scan-warning" role="alert">{error}</p>}
 <div className="scan-actions scan-footer"><button disabled={!ok} onClick={()=>k&&download(new Blob([JSON.stringify(k)],{type:'application/json'}),k.title+'.json')}>Guardar JSON</button><div className="space"/>
 <button disabled={!ok} onClick={()=>k&&apply(k,false,false)}><Layers size={15}/>Usar diseño</button><button className="primary" disabled={!ok} onClick={()=>k&&apply(k,true,false)}><Cube size={17}/>Ver en 3D</button></div>
 </div></div>
}
