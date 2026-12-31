import {patternSample} from './pattern-sample'
import {useEffect,useRef,useState,type PointerEvent} from 'react'
import {Upload,X,Printer,Layers,Copy,Sparkles,Check} from 'lucide-react'
import {detect,separate,crop,regions,toucanMap,type Pixels,type Settings,type Box,type Region} from './recognition'
import {assemble} from './assemble'
import {type Kit,clamp} from './model'
import {canvas,image} from '../design'
import {flatKit} from './draw'
import {PieceFiles,type UploadPiece} from './piece-files'
import {DeepVision} from './deep'
import {KitImport} from './kit-import'
import {discover,type ViewLayout as Layout} from './views'
import {director} from './director'
import {download} from './io'

export type Source={present?:boolean[],original?:number[][],p:Pixels,src:string,title:string,reduced:boolean,demo:boolean}
const fail=(e:unknown)=>e instanceof Error?e.message:'No pude leer la imagen.'
const accepted=['image/png','image/jpeg','image/webp']
function encode(a:Pixels){
 const c=canvas(a.width,a.height),g=c.getContext('2d')!
 const pixels=g.createImageData(a.width,a.height)
 pixels.data.set(a.data);g.putImageData(pixels,0,0)
 return c.toDataURL('image/png')
}
export function Scanner({k,online,sample,mixed,initialFace,idea,close,apply}:{k:Kit,online:boolean,sample:boolean,mixed?:boolean,initialFace:number,idea:string,close:()=>void,apply:(n:Kit,f:number,t:boolean,three?:boolean)=>void}){
 const [files,change]=useState<UploadPiece[]>([null,null,null,null]),[pieces,setPieces]=useState(false)
 const [info,found]=useState<Layout>(),[paired,multi]=useState(false)
 const [source,load]=useState<Source>(),[s,set]=useState<Settings>(),[face,side]=useState(initialFace),[keep,retain]=useState(k.layers.some(l=>l.id.startsWith('scan-')))
 const [patterns,distinguish]=useState(true)
 const [zones,mark]=useState<Region[]>([]),[threshold,level]=useState(77),[result,preview]=useState<Kit>(),[solo,focus]=useState('')
 const [mode,tool]=useState('ink'),[draft,rect]=useState<Box>(),[name,rename]=useState(''),[msg,say]=useState(''),[busy,work]=useState(false),[waiting,wait]=useState(false),[map,write]=useState('')
 const [copied,copy]=useState(false),[paste,reveal]=useState(false)
 const input=useRef<HTMLInputElement>(null),start=useRef<number[]|undefined>(undefined),output=useRef<HTMLCanvasElement>(null)
 const task=director+' '+idea
 async function open(file?:File,personal?:string){
 work(true);say('')
 let url=''
 try{
 if(file&&(!accepted.includes(file.type)||file.size>25000000))throw Error('Selecciona un PNG, JPG o WebP de hasta 25 MB.')
 url=file?URL.createObjectURL(file):personal||'./tucan.png'
 const img=await image(url)
 const ratio=Math.min(1,Math.sqrt(12500000/(img.width*img.height)),5600/Math.max(img.width,img.height))
 const w=Math.round(img.width*ratio),h=Math.round(img.height*ratio)
 if(w<60||h<60)throw Error('La imagen es demasiado pequeña para reconocer el uniforme.')
 const c=canvas(w,h),g=c.getContext('2d')!
 g.drawImage(img,0,0,w,h)
 const p=g.getImageData(0,0,w,h),small=canvas(Math.max(1,Math.round(1000*w/Math.max(w,h))),Math.max(1,Math.round(1000*h/Math.max(w,h))))
 small.getContext('2d')!.drawImage(c,0,0,small.width,small.height)
 const meta=discover(p)
 if(file&&meta.kind==='single'){
 meta.present=k.mode===1?[false,false,true,false]:[true,false,false,false]
 meta.shorts=k.mode===1
 meta.boxes=Array.from({length:4},()=>[0,0,1000,1000])
 }
 found(meta);multi(meta.paired||!!file)
 load({p,src:small.toDataURL(),title:file?.name.replace(/\.[^.]+$/,'')||(personal?'Mi uniforme':'Tucán tropical'),reduced:ratio<1,demo:!file&&!personal})
 set(detect(p));preview(undefined);level(77);focus('');mark([]);rect(undefined);write('');rename('')
 }catch(e){say(fail(e))}finally{work(false);if(file&&url)URL.revokeObjectURL(url)}
 }
 async function mix(){try{work(true);await open(await patternSample())}catch(e){say(fail(e));work(false)}}
 useEffect(()=>{if(mixed)void mix();else if(sample)void open(undefined,(window as any).tintaExample)},[])
 useEffect(()=>{
 if(!source||!s||paired)return
 wait(true);focus('');say('')
 const id=setTimeout(()=>{
 try{
 const r=separate(source.p,s,threshold,zones,patterns)
 preview(assemble(k,s,face,keep,source.title,r,r.parts.map(encode)))
 }catch(e){preview(undefined);say(fail(e))}finally{wait(false)}
 },140)
 return ()=>clearTimeout(id)
 },[source,s,face,threshold,zones,keep,k,paired,patterns])
 useEffect(()=>{
 if(!result)return
 let live=true
 const design={...result,mode:0,layers:solo?result.layers.filter(l=>l.id===solo):result.layers}
 flatKit(design,!!face,740).then(c=>{
 if(!live||!output.current)return
 const g=output.current.getContext('2d')!
 g.clearRect(0,0,740,740);g.drawImage(c,0,0)
 }).catch(e=>say(fail(e)))
 return ()=>{live=false}
 },[result,solo,face])
 function useMap(v:any){
 if(v?.regions?.length===0)throw Error('No se encontraron motivos adicionales. Puedes marcar una zona a mano.')
 const next=regions(v)
 mark(next);write(JSON.stringify({regions:next}));rect(undefined);say('')
 }
 useEffect(()=>{
 const registry=(document as any).modelContext
 if(!source||paired||!registry?.registerTool)return
 const control=new AbortController()
 try{Promise.resolve(registry.registerTool({name:'proponer_zonas_tinta',description:'Propone capas para la imagen visible en el importador de Tinta. Observa la imagen Original en la ventana, usa milésimas del archivo completo, origen superior izquierdo. Envía mapa como texto JSON con regions de label, box [izquierda,arriba,derecha,abajo], mode ink. Reemplaza las zonas sugeridas. El usuario revisa antes de aplicar.',inputSchema:{type:'object',properties:{mapa:{type:'string',maxLength:5000}},required:['mapa'],additionalProperties:false},execute:({mapa}:{mapa:string})=>{try{useMap(JSON.parse(mapa));return {ok:true}}catch(e){return {error:fail(e)}}}},{signal:control.signal})).catch(()=>{})}catch{}
 return ()=>control.abort()
 },[source,paired])
 async function analyze(){
 if(!source)return
 work(true);say('')
 try{
 const res=await fetch('/api/estudio',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'inspect',prompt:'',brief:{},images:[source.src]})})
 const data=await res.json() as any
 if(!res.ok)throw Error(data.error||'No pude consultar la IA.')
 useMap(data)
 }catch(e){say(fail(e))}finally{work(false)}
 }
 function point(e:PointerEvent<SVGSVGElement>){
 const b=e.currentTarget.getBoundingClientRect()
 return [Math.round(clamp((e.clientX-b.left)*1000/b.width,0,1000)),Math.round(clamp((e.clientY-b.top)*1000/b.height,0,1000))]
 }
 function move(e:PointerEvent<SVGSVGElement>){
 if(!start.current)return
 const [x,y]=point(e),[a,b]=start.current
 rect([Math.min(x,a),Math.min(y,b),Math.max(x,a),Math.max(y,b)])
 }
 function commit(){
 if(!s||!draft||draft[2]-draft[0]<4||draft[3]-draft[1]<4){say('Arrastra sobre el original para dibujar un rectángulo.');return}
 if(mode==='crop'){set({...s,box:draft});tool('ink')}
 else if(zones.length<10)mark([...zones,{label:name.trim()||'Zona '+(zones.length+1),mode:mode as Region['mode'],box:draft}])
 else{say('Elimina una zona antes de añadir otra.');return}
 rect(undefined);rename('')
 }
 const layers=result?.layers.filter(l=>!l.part&&l.face===face)??[]
 const bounds=s&&source&&crop(source.p,s.box)
 const ppi=bounds?Math.floor(Math.min(bounds.w*25.4/530,bounds.h*25.4/715)):0
 const ready=result&&!waiting&&!busy
 if(pieces)return <PieceFiles files={files} change={change} close={close} back={()=>{setPieces(false);load(undefined);multi(false)}} done={(s,meta)=>{setPieces(false);load(s);found(meta);multi(true)}}/>
 if(paired&&info&&source)return <KitImport initialLong={k.long} initialPants={k.mode===1} source={source} info={info} close={close} single={()=>multi(false)} another={()=>{if(source.present){setPieces(true);return}multi(false);load(undefined);set(undefined)}} apply={(k,three,taller)=>apply(k,three?0:2,taller,three)}/>
 return <div className="veil scan-veil"><div role="dialog" aria-label="Importar uniforme" className="pop scan">
 <div className="row"><div><h2>Importar uniforme</h2><p>Una lámina con varias vistas o archivos separados por cara</p></div><div className="space"/><button title="Cerrar" onClick={close}><X/></button></div>
 <input ref={input} hidden type="file" accept={accepted.join(',')} onChange={e=>{const f=e.target.files?.[0];e.target.value='';if(f)void open(f)}}/>
 {!source?<><button className="scan-drop" disabled={busy} onClick={()=>input.current?.click()} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();if(!busy&&e.dataTransfer.files[0])void open(e.dataTransfer.files[0])}}>
 <Upload size={30}/><b>{busy?'Leyendo imagen…':'Subir una imagen o lámina'}</b><span>PNG, JPG o WebP · Máx. 25 MB</span></button>
 <button className="primary" disabled={busy} onClick={()=>setPieces(true)}><Layers size={17}/>Subir por caras · Hasta 4 archivos</button>
 <button className="scan-sample" disabled={busy} onClick={mix}><span style={{width:48,height:48,borderRadius:10,background:'repeating-linear-gradient(135deg,#21164d 0 7px,#2ce0d0 7px 11px)'}}/><span>Probar patrones combinados<small>Una tinta, varios dibujos editables</small></span><div className="space"/><Layers/></button>
 <button className="scan-sample" disabled={busy} onClick={()=>open()}><img src="./tucan.png" alt=""/><span>Probar con el tucán<small>Separa una imagen creada en ChatGPT</small></span><div className="space"/><Layers/></button>
 <p>Buscamos el frente, la espalda y las pantalonetas. Puedes corregir los recortes y revisar los paneles completos antes de continuar.</p>
 <button className="scan-soft" onClick={async()=>{try{await navigator.clipboard.writeText(task);copy(true)}catch{reveal(true)}}}>{copied?<Check/>:<Copy/>}{copied?'Prompt copiado para ChatGPT':'Copiar prompt para crear en ChatGPT'}</button>
 {paste&&<textarea readOnly onFocus={e=>e.currentTarget.select()} value={task}/>}</>:s&&<>
 <div className="scan-actions"><button disabled={busy} onClick={()=>input.current?.click()}><Upload size={16}/>Otra imagen</button>
 <button onClick={()=>multi(true)}>Escanear dos caras</button>
 <select aria-label="Tipo de original" value={Number(s.flat)} onChange={e=>{set(detect(source.p,!!+e.target.value));rect(undefined)}}><option value={0}>Camiseta</option><option value={1}>Arte plano del torso</option></select>
 <select aria-label="Cara a importar" value={face} onChange={e=>side(+e.target.value)}><option value={0}>Frente</option><option value={1}>Espalda</option></select>
 <select aria-label="Modelo de manga" value={+s.long} onChange={e=>set({...s,long:!!+e.target.value})}><option value={0}>Manga corta</option><option value={1}>Manga larga</option></select></div>
 <div className="scan-main"><div>
 <div className="scan-pair">
 <div><b>Original</b><div className="scan-stage"><div className="scan-source" style={{aspectRatio:source.p.width+'/'+source.p.height,width:100*Math.min(1,source.p.width/source.p.height)+'%'}}>
 <img draggable={false} src={source.src} alt="Uniforme original"/>
 <svg viewBox="0 0 1000 1000" preserveAspectRatio="none" onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);start.current=point(e);rect(undefined)}} onPointerMove={move} onPointerUp={e=>{move(e);start.current=undefined}} onPointerCancel={()=>{start.current=undefined}}>
 {[s.box,...zones.map(z=>z.box),draft].map((b,i)=>b&&<rect key={i} x={b[0]} y={b[1]} width={b[2]-b[0]} height={b[3]-b[1]} stroke={b===draft?'#ff724c':i?'#ffc547':'#885cff'} strokeWidth="6" strokeDasharray={i?'':'20 10'} fill={b===draft?'#ff70452a':'none'}/>)}
 </svg></div></div></div>
 <div><b>{waiting?'Separando…':solo?'Capa aislada':'En el molde'}</b><div className="scan-stage"><canvas width="740" height="740" ref={output}/></div></div></div>
 <p className="scan-help">El marco violeta delimita el cuerpo. Arrastra sobre el original para ajustar el marco o separar un motivo.</p>
 {(draft||!!zones.length)&&<div className="scan-actions">
 {draft&&<><select aria-label="Acción de la zona" value={mode} onChange={e=>tool(e.target.value)}><option value="ink">Separar motivo</option><option value="all">Recortar con fondo</option><option value="texture">Asignar a textura</option><option value="erase">Borrar zona</option><option value="crop">Ajustar marco</option></select>
 {['ink','all'].includes(mode)&&<input placeholder="Nombre de capa" maxLength={40} value={name} onChange={e=>rename(e.target.value)}/>}
 <button onClick={commit}>Confirmar</button><button onClick={()=>rect(undefined)}>Cancelar</button></>}
 {zones.map((z,i)=><button key={i} aria-label={'Quitar zona '+z.label} onClick={()=>mark(zones.filter(a=>a!==z))}>{z.label}<X size={13}/></button>)}</div>}
 <div className="scan-adjust"><label><input type="checkbox" checked={patterns} onChange={e=>distinguish(e.target.checked)}/>Separar patrones</label><label>Contraste de separación <input aria-label="Contraste de separación" type="range" min={18} max={180} value={threshold} onChange={e=>level(+e.target.value)}/></label>
 <label>Fondo<input type="color" value={s.base} onChange={e=>set({...s,base:e.target.value})}/></label></div>
 </div>
 <div className="scan-results"><b>Capas del cuerpo</b>
 <p>Selecciona una para verla sola.</p>
 <div className="scan-layers"><button className={!solo?'on':''} onClick={()=>focus('')}><Layers size={18}/>Todas las capas</button>
 <button className={solo==='base'?'on':''} onClick={()=>focus('base')}><i style={{background:s.base}}/>Fondo</button>
 {layers.map(l=><button key={l.id} className={solo===l.id?'on':''} onClick={()=>focus(solo===l.id?'':l.id)}><img src={l.src} style={{background:s.base}} alt=""/>{l.label}</button>)}</div>
 <p>Cuello, mangas y puños se adaptan por color. Los dibujos de las mangas se añaden aparte.</p>
 </div></div>
 {source.demo&&<div className="scan-actions"><button onClick={()=>{if(zones.length){mark([]);write('')}else useMap(toucanMap)}}><Sparkles size={16}/>{zones.length?'Volver a separación automática':'Probar mapa del chat'}</button><p>El mapa de ejemplo separa también el pico del tucán.</p></div>}
 <DeepVision src={source.src} context={{slots:[0],boxes:[s.box],asignados:true}} accept={r=>useMap({regions:r.regions.slice(0,10).map(v=>({...v,label:v.text||v.label,mode:'ink'}))})}/>
 <details><summary><Sparkles size={15}/> Mapa del chat {online?'y análisis con IA':'· Opcional'}</summary>
 <p>{online?'Analizar envía una vista reducida a OpenAI y puede tener coste.':'Puedes usar el mapa JSON de otro chat.'} El mapa reemplaza las zonas marcadas. Revisa el resultado antes de aplicar.</p>
 <textarea placeholder='{"regions":[…]}' aria-label="Mapa del chat" value={map} maxLength={5000} onChange={e=>write(e.target.value)}/>
 <div className="scan-actions"><button onClick={()=>{try{useMap(JSON.parse(map.replace(/^```(json)?|```$/gi,'')))}catch(e){say(e instanceof SyntaxError?'Pega el JSON completo del mapa.':fail(e))}}}>Usar mapa</button>
 {online&&<button disabled={busy} onClick={analyze}>{busy?'Analizando…':'Analizar con IA'}</button>}</div></details>
 <label className="scan-keep"><input type="checkbox" checked={keep} onChange={e=>retain(e.target.checked)}/>Conservar la otra cara y la pantaloneta</label>
 <p className={ppi<150?'scan-warning':''}>{source.reduced?'Imagen reducida para procesarla. ':''}Cuerpo de {bounds?.w} × {bounds?.h} px · {ppi} ppp efectivos en talla M de ejemplo. {ppi<150?'Por debajo de 150 ppp. Usa un original mayor o prueba la mejora 2× y verifica una muestra.':'Comprueba el molde y el sangrado con el taller.'}</p>
 <div className="scan-actions scan-footer"><button disabled={!ready} onClick={()=>result&&download(new Blob([JSON.stringify(result)],{type:'application/json'}),result.title+'.json')}>Guardar JSON</button><div className="space"/>
 <button disabled={!ready} className="primary" onClick={()=>result&&apply(result,face,false)}><Layers size={16}/>Usar diseño</button></div>
 </>}
 {msg&&<p className="scan-warning" role="alert">{msg}</p>}
 </div></div>
}
