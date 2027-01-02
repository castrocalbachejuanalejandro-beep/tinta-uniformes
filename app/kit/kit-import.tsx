import {Zoom} from './zoom'
import {floorMask} from './poster'
import {continueArt,adaptViews,type Scene} from './completion'
import {useState,useEffect,useRef,type PointerEvent} from 'react'
import {Box as Cube,Layers,ArrowLeftRight,Upload,X,Undo2,Printer} from 'lucide-react'
import {clamp,type Kit} from './model'
import {canvas} from '../design'
import {fetchImage,flatKit} from './draw'
import {slots} from './sheet-layout'
import {viewMask,startingBoxes,type ViewLayout as Layout} from './views'
import {flatCards} from './flat-cards'
import {missingView} from './extend'
import {ScanPanels} from './scan-panels'
import {scanSheet,finishSheet,type Selection} from './sheet-scan'
import type {Pixels,Box} from './recognition'
import {download} from './io'
import {DeepVision} from './deep'
import type {Source} from './scanner'

type Props={initialLong?:boolean,initialPants?:boolean,source:Source,info:Layout,close:()=>void,single:()=>void,another:()=>void,apply:(k:Kit,three:boolean,taller:boolean)=>void}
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
export function KitImport({initialLong=false,initialPants=false,source,info,close,single,another,apply}:Props){
 const {p,src,title}=source
 const initial=source.present?'files':info.kind==='poster'?'poster':info.kind==='cards'?'cards':info.kind==='single'?(initialPants?'leg':'front'):info.shorts?'kit':initialPants?'shorts':'pair'
 const [format,formatAs]=useState(initial),[extend,expand]=useState(true),[match,propose]=useState(true),[panels,display]=useState(false)
 const [ai,setScene]=useState<Scene>()
 const cards=format==='cards'

 const [present,assign]=useState(source.present||info.present||(initial==='shorts'?[false,false,true,true]:undefined)),[original,sizes]=useState(source.original)
 const [shorts,bottom]=useState(info.shorts||initial==='shorts'),[boxes,crop]=useState(()=>initial==='shorts'?[...info.boxes.slice(0,2),...info.boxes.slice(0,2)]:startingBoxes(info,info.shorts)),[long,length]=useState(initialLong)
 const [k,preview]=useState<Kit>(),[busy,work]=useState(true),[error,say]=useState(''),[active,pick]=useState(initial==='shorts'||initial==='leg'||source.present&&!source.present[0]&&!source.present[1]?2:0),[solo,focus]=useState('')
 const [zones,mark]=useState<Selection[]>([]),[draft,draw]=useState<Box>(),[name,label]=useState(''),[all,include]=useState(false)
 const [mirror,flag]=useState(false)
 const [clean,clearData]=useState(true),[detail,zoom]=useState<number>()
 const [patterns,distinguish]=useState(true)
 const [tones,setTones]=useState(30),[bg,setBg]=useState(32)
 const start=useRef<number[]|undefined>(undefined),front=useRef<HTMLCanvasElement>(null),back=useRef<HTMLCanvasElement>(null)
 useEffect(()=>{
 let live=true
 work(true);say('');focus('')
 const id=setTimeout(async()=>{
 try{
 if(cards){
 const next=flatCards(p,boxes.slice(0,3),title,long,png)
 if(live){preview(next);flag(false)}
 return
 }
 const shapes=await Promise.all([template(long?'./larga.png':'./corta.png'),template('./shorts.png')])
 if(!live)return
 const scene=ai||(format==='poster'&&info.textured?{poster:true,views:boxes.map((box,slot)=>({slot,box})).filter(v=>present?.[v.slot])}:undefined)
 const mask=(info.textured?floorMask(p,bg):undefined)||viewMask(p,info.stop,bg)
 const r=scanSheet(p,mask,boxes.slice(0,shorts?4:2),shapes,long,tones,zones,present,original,patterns,extend,scene,clean)
 const next=finishSheet(r,r.parts.map(png),title)
 if(present){
 if(match)missingView(next,ai?.fills?.some(v=>v.slot<2&&!present[v.slot])?[true,true,!!present[2],!!present[3]]:present)
 continueArt(next,present,ai?.fills,match,extend,scene,r.seam)
 }
 if(live){preview(next);flag(r.mirrored)}
 }catch(e){if(live){preview(undefined);say(e instanceof Error?e.message:'Revisa los recortes de la lámina.')}}
 finally{if(live)work(false)}
 },120)
 return ()=>{clearTimeout(id);live=false}
 },[boxes,shorts,long,zones,bg,tones,patterns,extend,match,present,original,format,ai,clean])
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
 if(ai){
 const flip=(v:number)=>Math.floor(v/2)===offset/2?v^1:v
 setScene({...ai,views:ai.views.map(v=>({...v,slot:flip(v.slot)})),fills:ai.fills?.map(v=>({...v,slot:flip(v.slot)}))})
 }
 if(present&&present[active]&&active>=offset&&active<offset+2&&!present[active^1])pick(active^1)
 if(present)assign(present.map((v,i)=>Math.floor(i/2)===offset/2?present[i^1]:v))
 if(original)sizes(original.map((v,i)=>Math.floor(i/2)===offset/2?original[i^1]:v))
 const n=boxes.slice();n[offset]=boxes[offset+1];n[offset+1]=boxes[offset];crop(n)
 mark(zones.map(z=>Math.floor(z.slot/2)===offset/2?{...z,slot:z.slot^1}:z));draw(undefined)
 }
 function arrange(mode:string){
 setScene(undefined)
 if(mode==='classic'){single();return}
 let pair=startingBoxes(info,false).slice(0,2)
 const whole:Box=[0,0,1000,1000],horizontal:Box[]=[[0,0,500,1000],[500,0,1000,1000]]
 if(info.kind==='single'||mode==='horizontal')pair=horizontal
 if(mode==='vertical')pair=[[0,0,1000,500],[0,500,1000,1000]]
 const one=['front','back','leg','rear'].indexOf(mode)
 const full=['poster','trio','shorts','kit','leg','rear'].includes(mode)||mode==='files'&&info.shorts
 let next:Box[]=[...pair,[0,500,500,1000],[500,500,1000,1000]]
 if(one>=0)next=[whole,whole,whole,whole]
 if(mode==='shorts')next=[...pair,...pair]
 if(mode==='trio')next=[...pair,[0,550,1000,1000],[0,550,1000,1000]]
 if(mode==='cards'||mode==='files'||mode==='poster')next=info.boxes.slice()
 if(mode==='kit')next=info.kind==='kit'?info.boxes.slice():[[0,0,500,550],[500,0,1000,550],[0,550,500,1000],[500,550,1000,1000]]
 const assigned=mode==='poster'?info.present:mode==='trio'?[true,true,true,false]:mode==='files'?source.present:one>=0?[0,1,2,3].map(v=>one===v):mode==='shorts'?[false,false,true,true]:undefined
 assign(assigned);sizes(source.original);bottom(full);formatAs(mode);crop(next);pick(assigned?.findIndex(Boolean)??0);draw(undefined);mark([]);focus('')
 }
 const visible=boxes.slice(0,cards?3:shorts?4:2)
 const noted=present&&[0,2].some(i=>!!present[i]!==!!present[i+1])
 const names=cards?['Frente','Espalda','Mangas']:slots
 const colors=['#6842ff','#009389','#e45925','#bc3895']
 const groups=Array.from(new Map(k?.layers.map(l=>[l.group||l.id,l])||[]))
 const ok=!!k&&!busy&&!error&&!draft
 return <div className="veil scan-veil"><div className="pop scan kit-scan" role="dialog" aria-label="Escanear uniforme completo">
 <div className="row"><div><h2>Revisa las piezas</h2><p>{ai?'Revisa las vistas propuestas por DeepSeek.':format==='poster'?'Separamos las prendas del fondo. Confirma la posición de cada cara.':cards?'Detectamos tres artes rectangulares. Las dos mangas usarán el mismo diseño.':info.kind==='collage'?'Separamos las dos vistas principales de las fotos de detalle.':source.present?'Usamos la cara asignada a cada archivo.':info.kind==='strip'?'Vemos varios perfiles. Confirma cuáles son el frente y la espalda.':'Confirma que cada marco corresponde a la vista indicada.'}</p></div><div className="space"/><button title="Cerrar" onClick={close}><X/></button></div>
 <div className="scan-actions"><button onClick={another}><Upload size={15}/>{source.present?'Cambiar piezas':'Otra imagen'}</button>
 {!source.present&&<select aria-label="Distribución de la lámina" value={format} onChange={e=>arrange(e.target.value)}>
 {info.kind==='poster'&&<option value="poster">Vistas detectadas</option>}
 {format==='ai'&&<option value="ai">Análisis con IA</option>}
 <option value="trio">Dos caras de camiseta y una vista de pantaloneta</option>
 {info.kind==='cards'&&<option value="cards">Paneles planos y mangas</option>}
 <option value="kit">Camiseta y pantaloneta</option><option value="pair">Dos caras de camiseta</option><option value="horizontal">Izquierda y derecha</option><option value="vertical">Arriba y abajo</option><option value="shorts">Dos caras de pantaloneta</option>
 <option value="front">Solo frente</option><option value="back">Solo espalda</option><option value="leg">Pantaloneta · Frente</option><option value="rear">Pantaloneta · Espalda</option><option value="classic">Aislar arte del torso</option></select>}
 <select aria-label="Largo de mangas" value={Number(long)} onChange={e=>length(!!+e.target.value)}><option value={0}>Manga corta</option><option value={1}>Manga larga</option></select>
 <div className="space"/>{(!present||present[0]&&present[1])&&<button onClick={()=>swap(0)}><ArrowLeftRight size={15}/>Cambiar caras</button>}{shorts&&present&&!!present[2]!==!!present[3]&&<button onClick={()=>swap(2)}><ArrowLeftRight size={15}/>Es {present[2]?'espalda':'frente'} de pantaloneta</button>}{shorts&&(!present||present[2]&&present[3])&&<button onClick={()=>swap(2)}><ArrowLeftRight size={15}/>Pantalonetas</button>}</div>
 {info.kind==='strip'&&info.frames&&format==='pair'&&<div className="scan-actions">{[0,1].map(i=><label key={i}>{i?'Espalda':'Frente'} <select value={info.frames!.indexOf(boxes[i])} onChange={e=>{const box=info.frames![+e.target.value];if(box===boxes[i^1])swap(0);else{crop(boxes.map((v,j)=>j===i?box:v));mark([])}}}><option disabled value="-1">Manual</option>{info.frames!.map((_,j)=><option key={j} value={j}>Vista {j+1}</option>)}</select></label>)}</div>}
 {!cards&&<div className="scan-adjust"><label><input type="checkbox" checked={extend} onChange={e=>expand(e.target.checked)}/>Completar los bordes del rectángulo</label>
 {noted&&<label><input type="checkbox" checked={match} onChange={e=>propose(e.target.checked)}/>Generar la cara que falta</label>}</div>}
 {noted&&<p className="sheet-note" role="status">{present?.filter(Boolean).length} vistas detectadas. {slots.map((v,i)=>present?.[i^1]&&!present[i]?v+' '+(match?'· propuesta':'· solo fondo')+'. ':'')}{present?.[2]!==present?.[3]?'Cada panel de pierna reúne el frente y la espalda.':''}</p>}
 {(ai?.views.some(v=>v.cut?.length)||format==='poster'&&info.textured)&&<p className="sheet-note">Hay zonas recortadas o superpuestas. Comprueba los bordes estimados y las mangas.</p>}
 <div className="sheet-stage"><div><b>Lámina original</b>
 <div className="scan-stage"><div className="scan-source" style={{aspectRatio:p.width+'/'+p.height,width:100*Math.min(1,p.width/p.height)+'%'}}>
 <img src={src} draggable={false} alt="Lámina original del uniforme"/>
 <svg viewBox="0 0 1000 1000" preserveAspectRatio="none" onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);draw(undefined);start.current=point(e)}} onPointerMove={move} onPointerCancel={()=>{start.current=undefined}} onPointerUp={e=>{move(e);start.current=undefined}}>
 {visible.map(([x,y,r,b],i)=>present&&!present[i]?null:<g key={i} onClick={()=>pick(i)}><rect x={x} y={y} width={r-x} height={b-y} fill="transparent" stroke={colors[i]} strokeWidth={i===active?8:4}/>{ai?.views.find(v=>v.slot===i)?.outline&&<polygon points={ai.views.find(v=>v.slot===i)!.outline!.map(p=>p.join(',')).join(' ')} fill={colors[i]} fillOpacity=".12" stroke={colors[i]} strokeWidth="3"/>}<circle cx={x+35} cy={y+35} r="30" fill={colors[i]}/><text x={x+35} y={y+48} fontSize={37} textAnchor="middle" fontWeight={700} fill="white">{i+1}</text></g>)}
 {draft&&<rect x={draft[0]} y={draft[1]} width={draft[2]-draft[0]} height={draft[3]-draft[1]} stroke="#ffb300" fill="#feba1522" strokeWidth="6"/>}
 </svg></div></div>
 <div className="sheet-slots">{visible.map((_,i)=>present&&!present[i]?null:<button key={i} style={{color:colors[i]}} className={i===active?'picked':''} onClick={()=>pick(i)}>{i+1} · {names[i]}</button>)}</div>
 </div>
 <div><div className="row"><b>{busy?'Reconociendo piezas…':solo?'Grupo aislado':'Resultado en el molde'}</b><div className="space"/><span>{k?.layers.length||0} capas</span></div>
 {detail!==undefined&&k&&<Zoom k={k} initial={detail} close={()=>zoom(undefined)}/>}<div className="sheet-preview">{[front,back].map((ref,i)=><div key={i}><canvas ref={ref} role="button" tabIndex={0} onClick={()=>zoom(i?-2:-1)} onKeyDown={e=>{if(e.key==='Enter')zoom(i?-2:-1)}} aria-label={i?'Espalda del uniforme':'Frente del uniforme'}/><span>{i?'Espalda':'Frente'}</span></div>)}</div>
 {!cards&&<><p>Elige una tinta o un texto para verlo por separado.</p>
 <div className="sheet-swatches"><button className={solo?'':'on'} onClick={()=>focus('')}>Todo</button>
 {groups.map(([id,l])=><button key={id} className={solo===id?'on':''} onClick={()=>focus(solo===id?'':id)}><i style={{background:l.color}}/>{l.transcript||l.label}</button>)}</div></>}
 </div></div>
 <details className="scan-proof" onToggle={e=>display(e.currentTarget.open)}><summary>Ver paneles rectangulares · 65 × 80 cm</summary>{panels&&k&&!busy&&<ScanPanels k={k}/>}<p>Así quedará el arte sin los datos de jugador reconocidos. Revisa contornos, mangas y uniones antes de confirmar.</p></details>
 <p>{cards?'Elige una pieza y dibuja un nuevo marco si hace falta incluir más arte.':'Elige una vista y arrastra sobre el original para ajustar el recorte, separar un motivo o quitar un nombre o dorsal.'}</p>
 {draft&&<div className="scan-actions"><button onClick={()=>{if(ai)setScene({...ai,views:ai.views.map(v=>v.slot===active?{slot:active,box:draft}:v)})
 crop(boxes.map((v,i)=>active===i?draft:v));draw(undefined)}}>Ajustar marco {active+1}</button>
 {!cards&&<><input aria-label="Nombre del motivo" placeholder="Escudo, marca…" maxLength={35} value={name} onChange={e=>label(e.target.value)}/>
 <label><input type="checkbox" checked={all} onChange={e=>include(e.target.checked)}/>Incluir fondo</label>
 <button disabled={zones.length>=8} onClick={()=>{mark([...zones,{slot:active,label:name.trim()||'Motivo '+(zones.length+1),box:draft,all}]);label('');draw(undefined)}}>Separar motivo</button><button disabled={zones.length>=8} onClick={()=>{mark([...zones,{slot:active,label:'Quitar dato '+(zones.length+1),box:draft,all:true,erase:true}]);draw(undefined)}}>Quitar nombre o número</button></>}
 <button onClick={()=>draw(undefined)}>Cancelar</button></div>}
 {!!zones.length&&<div className="scan-actions">{zones.map((z,i)=><button key={i} onClick={()=>mark(zones.filter(a=>z!==a))}>{z.label}<X size={14}/></button>)}</div>}
 {!cards&&<><DeepVision separate src={src} context={{slots,boxes:visible,present,asignados:!!source.present}} accept={r=>{
 if(!r.views?.length)throw Error('No se reconocieron vistas. Ajusta los marcos manualmente.')
 const result=adaptViews(r.views,source.present)
 const corrected=source.present?boxes:result.boxes
 const assigned=source.present||result.present
 const proposed:Selection[]=r.regions.filter(v=>{
 const b=corrected[v.slot]
 return assigned[v.slot]&&v.box.every((q,j)=>j<2?q>=b[j]-8:q<=b[j]+8)
 }).map(v=>({slot:v.slot,box:v.box,label:v.label,text:v.text,auto:true,all:!!v.text&&/^(nombre|dorsal|número|numero|jugador)\b/i.test(v.label)}))
 setScene({views:source.present?r.views.map(v=>({slot:v.slot,box:corrected[v.slot]})):r.views,poster:!!info.textured,fills:r.fills})
 assign(assigned);bottom(assigned[2]||assigned[3]);formatAs(source.present?'files':'ai')
 pick(assigned.findIndex(Boolean));draw(undefined);crop(corrected);mark([...proposed,...zones.filter(z=>!z.auto)])
 }}/>
 <details><summary>Contraste, grupos de color y recortes</summary><div className="scan-adjust">
 <label>Fondo exterior<input type="range" min={6} max={110} value={bg} onChange={e=>setBg(+e.target.value)}/></label>
 <label><input type="checkbox" checked={clean} onChange={e=>clearData(e.target.checked)}/>Retirar nombres y dorsales detectados</label>
 <label><input type="checkbox" checked={patterns} onChange={e=>distinguish(e.target.checked)}/>Separar patrones de la misma tinta</label>
 <label>Agrupar tonos<input type="range" min={14} max={70} value={tones} onChange={e=>setTones(+e.target.value)}/></label>
 <button onClick={()=>{arrange(initial);expand(true);propose(true);mark([]);draw(undefined);distinguish(true);setBg(32);setTones(30)}}><Undo2 size={15}/>Restaurar</button></div></details></>}
 <p className="sheet-note">{source.reduced?'Se redujo la imagen para analizarla. ':''}{mirror?'Hay mangas asimétricas. Revisa la estimación de las zonas ocultas.':'Revisa letras y uniones.'} {noted&&match?'La cara ausente es una propuesta. ':''}{!cards&&extend&&!mirror?'Los bordes ocultos son estimados. ':''}Los textos integrados en la imagen pueden requerir revisión.</p>
 {error&&<p className="scan-warning" role="alert">{error}</p>}
 <div className="scan-actions scan-footer"><button disabled={!ok} onClick={()=>k&&download(new Blob([JSON.stringify(k)],{type:'application/json'}),k.title+'.json')}>Guardar JSON</button><div className="space"/>
 <button disabled={!ok} onClick={()=>k&&apply(k,false,false)}><Layers size={15}/>Usar diseño</button><button className="primary" disabled={!ok} onClick={()=>k&&apply(k,true,false)}><Cube size={17}/>Ver en 3D</button></div>
 </div></div>
}
