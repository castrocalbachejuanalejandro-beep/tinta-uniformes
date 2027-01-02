import {faithful} from './faithful'
import {OpenDetail} from './zoom'
import {ScanPanels} from './scan-panels'
import {rasterJob,packet} from './press-job'
import {useEffect,useMemo,useRef,useState} from 'react'
import {ArrowLeft,ArrowRight,ArrowUp,Check,ChevronRight,ImagePlus,ScanLine,RotateCcw,Sparkles,Upload,Box,Inbox,Pause,Play,X} from 'lucide-react'
import {template,blank,restore,type Kit,type Layer} from './model'
import {Pair} from './team'
import {Three} from './preview'
import {Scanner} from './scanner'
import {asset} from './command'
import {calicanto,fullCalicanto} from './calicanto'
import {brief,directions,localIdea,review} from './ideas'
import {splitNames,baseArt,productOf,description,codeOf} from './request-data'

import {counts,orderKit,teamFor,resize,personalize,type Team} from './order'
import {useDeep,deepDesign,deepCritique} from './deep'
import {readFile} from './io'
import {reopen} from './plates'

type Draft={kit:Kit,idea:string,advice?:string,alt?:Kit,tags:number[],log:string[],before?:Kit}
const accept='image/png,image/jpeg,image/webp'
const draft=(kit:Kit):Draft=>({kit,idea:'',tags:[],log:[]})
const endpoint='https://tinta-estudio-3d-k7m.alightbun2050.chatgpt.site/api/solicitudes'
function Stage({k,label,model=false}:{k:Kit,label:string,model?:boolean}){
 const [three,view]=useState(model),[spin,turn]=useState(true),[failed,error]=useState(false)
 const c=useRef<HTMLCanvasElement>(null)
 return <aside className="stage">
 <div className="stagebar"><strong>{label}</strong><div className="seg">
 <button aria-pressed={!three} onClick={()=>view(false)}>2D</button>
 <button aria-pressed={three} onClick={()=>{view(true);error(false)}}><Box size={16}/> 3D</button></div></div>
 <div className="display">{three?<Three k={k} face={0} zoom={1} spin={spin} revision={0} c={c} stop={()=>turn(false)} fail={()=>{error(true);view(false)}}/>:<Pair k={k}/>}</div>
 {!three&&<div className="sides"><span>Frente</span><span>Espalda</span></div>}<div className="buttons"><OpenDetail k={k} id={three?-3:-1} label={three?"Pantalla completa":"Ampliar"}/>{three?<button className="orbit" onClick={()=>turn(!spin)}>{spin?<Pause size={15}/>:<Play size={15}/>}{spin?'Pausar giro':'Girar'}</button>:failed?<small>Tu navegador no pudo abrir 3D. Mostramos ambas caras.</small>:null}</div>
 </aside>
}
function Product({k,change}:{k:Kit,change:(v:Kit)=>void}){
 return <div className="fields"><label>Prenda<select value={productOf(k)} onChange={e=>{const s=e.target.value;change({...k,mode:s==='Pantaloneta'?1:k.mode===2?2:0,neck:s==='Camisa'?2:0})}}><option>Camiseta</option><option>Camisa</option><option>Pantaloneta</option></select></label>
 {k.mode!==1&&<><label>Manga<select value={+k.long} onChange={e=>change({...k,long:!!+e.target.value})}><option value="0">Corta</option><option value="1">Larga</option></select></label>
 <label className="tick"><input type="checkbox" checked={k.mode===2} onChange={e=>change({...k,mode:e.target.checked?2:0})}/> Con pantaloneta</label></>}</div>
}
function People({k,t,save,add}:{k:Kit,t:Team,save:(t:Team)=>void,add:(f:File,key:'logo'|'brand')=>void}){
 const [count,set]=useState(String(t.people.length))
 const total=Number(count)
 function apply(){if(Number.isInteger(total)&&total>0&&total<=1000)save(resize(t,total))}
 return <>
 <h1>Datos del equipo</h1>
 <p>{description(k)} · Cada fila corresponde a una persona.{k.mode===2?' La pantaloneta usa el mismo número.':''}</p>
 <div className="fields"><label>Unidades<input type="number" required min="1" max="1000" value={count} onChange={e=>{set(e.target.value);const n=+e.target.value;if(n>t.people.length&&n<=1000&&Number.isInteger(n))save(resize(t,n))}} onBlur={apply}/></label>
 <label>Patrocinador (opcional)<input placeholder="Nombre de la marca" maxLength={52} value={t.sponsor} onChange={e=>save({...t,sponsor:e.target.value})}/></label></div>
 <div className="fields">{(['logo','brand'] as const).map(key=><div className="filebox" key={key}>
 <label>{t[key]?<img alt="" src={t[key]?.src}/>:<ImagePlus size={18}/>}{key==='logo'?'Logo del equipo':'Logo del patrocinador'}<input type="file" accept={accept} onChange={e=>{const f=e.target.files?.[0];if(f)add(f,key);e.target.value=''}}/></label>
 {t[key]&&<button type="button" aria-label="Quitar archivo" onClick={()=>save({...t,[key]:undefined})}><X size={16}/></button>}</div>)}</div>
 <small>Ambos logos son opcionales. PNG, JPG o WebP, hasta 15 MB.</small>
 <div className="people">{t.people.map((p,i)=>{
 const patch=(v:object)=>save({...t,people:t.people.map((q,j)=>i===j?{...p,...v}:q)})
 const which=k.mode===2?p.mode??2:k.mode
 return <section key={i}><b>{i+1}. {description({...k,mode:which})}</b>
 {k.mode===2&&<label>Prendas<select value={which} onChange={e=>patch({mode:+e.target.value})}><option value="2">{productOf(k)} con pantaloneta</option><option value="0">Solo {productOf(k).toLowerCase()}</option><option value="1">Solo pantaloneta</option></select></label>}
 <div className="fields"><label>{which===1?'Nombre':'Nombre en la espalda'}<input maxLength={32} placeholder="Ej. Rivera" value={p.name} onChange={e=>patch({name:e.target.value})}/></label><label>Número<input inputMode="numeric" pattern="[0-9]{0,3}" maxLength={3} placeholder="10" value={p.number} onChange={e=>patch({number:e.target.value})}/></label></div>
 <div className="fields"><label>Género<select required value={p.gender||''} onChange={e=>patch({gender:e.target.value})}><option value="">Elegir</option><option>Femenino</option><option>Masculino</option></select></label>
 {which!==1&&<label>Talla {productOf(k).toLowerCase()}<input required maxLength={12} pattern=".*\S.*" value={p.size} onChange={e=>patch({size:e.target.value})}/></label>}
 {which!==0&&<label>Talla pantaloneta<input required maxLength={12} pattern=".*\S.*" value={p.shorts} onChange={e=>patch({shorts:e.target.value})}/></label>}</div>
 </section>
 })}</div>
 <small>Deja el nombre o número vacío si prefieres omitirlo.</small>
 <button type="submit" className="primary wide">Ver muestra del pedido <ArrowRight size={18}/></button>
 </>
}
export function Flow(){
 const panel=false
 const [page,go]=useState(0),[kind,choose]=useState(''),[demo]=useState(()=>template(0)),[start,product]=useState(blank)
 const [cards,set]=useState<Draft[]>([]),[at,pick]=useState(0),[text,type]=useState(''),[tags,tag]=useState<number[]>([])
 const [scan,show]=useState(false),[job,wait]=useState(''),[err,error]=useState(''),[ref,file]=useState('')
 const [team,save]=useState(()=>teamFor(blank())),[client,name]=useState(''),[phone,tel]=useState(''),[sent,done]=useState('')
 const [engine,motor]=useState('local'),deep=useDeep(),online=deep==='owner'&&engine!=='local'
 const screen=useRef<HTMLDivElement>(null)
 const active=cards[at],k=active?.kit||start,chat=kind==='Chat',busy=!!job
 const base=useMemo(()=>baseArt(k),[k])
 const filtered=orderKit(base,team)
 const production=useMemo(()=>restore({...base,mode:filtered.mode,layers:base.layers.filter(l=>(!team.logo||l.id!=='crest')&&(filtered.mode===2||filtered.mode===l.part))}),[base,filtered.mode,!!team.logo])
 const jobRef=useRef<Promise<Awaited<ReturnType<typeof rasterJob>>|null>|null>(null)
 const labelRef=useRef('')
 useEffect(()=>{
 if(page!==1&&page!==2)return
 const ctl=new AbortController()
 jobRef.current=rasterJob(production,ctl.signal,s=>{labelRef.current=s}).catch(()=>null)
 return ()=>{ctl.abort();jobRef.current=null}
 },[production,page===1||page===2])
 const [sample,preview]=useState<Kit>(),[model,three]=useState(false),[started,begin]=useState(false)
 function imported(n:Kit,spin=false){three(spin);choose('Archivo');set([draft(splitNames(n))]);pick(0);show(false);error('')}
 useEffect(()=>{
 const q=new URLSearchParams(location.search),id=q.get('uniforme')
 if(q.get('admin')==='1'||id){location.replace('https://tinta-estudio-3d-k7m.alightbun2050.chatgpt.site/'+location.search);return}
 if(q.get('ejemplo')==='calicanto')imported(q.get('conjunto')==='1'?fullCalicanto():calicanto())

 },[])
 useEffect(()=>{screen.current?.scrollTo(0,0)},[page,kind,at])
 function reset(){
 if(!sent&&(active||text)&&!window.confirm('¿Descartar este pedido y volver al inicio?'))return
 set([]);pick(0);go(0);choose('');tag([]);type('');file('');error('');begin(false);three(false);product(blank());save(teamFor(blank()));preview(undefined);name('');tel('');done('')
 if(location.protocol!=='file:')history.replaceState(null,'',location.pathname)
 }
 function update(d:Draft,i=at){set(old=>{const a=old.slice();a[i]=d;return a})}
 async function task(title:string,fn:()=>Promise<void>){
 if(busy)return
 wait(title);error('')
 try{await fn()}catch(e){const msg=(e as Error).message;error(msg?.includes('motivos de Ejemplos')?'Prueba con colores y formas como ondas, franjas, montañas o rayos. Si tienes un dibujo libre, vuelve al inicio y elige subir tu diseño.':msg||'No se completó la operación. Intenta de nuevo.')}finally{wait('')}
 }
 async function mark(f:File,key:'logo'|'brand'){
 const src=await readFile(f,3200)
 if(src.length>16000000)throw Error('El logo es muy pesado. Prueba un PNG más pequeño.')
 const l=await asset(src,key==='logo'?'Logo del equipo':'Patrocinador',0,0,500,400,key==='logo'?108:k.mode===1?280:310)
 const s=Math.min(1,(key==='logo'?118:155)/l.h)
 save({...team,[key]:{...l,w:l.w*s,h:l.h*s,id:'pedido-'+key}})
 }
 async function upload(f:File){
 if(f.name.endsWith('.json')){const data=JSON.parse(await f.text());return imported(restore(data.kit||data))}
 if(f.name.endsWith('.pdf'))return imported((await reopen(f)).kit)
 const src=await readFile(f,5500),art=await asset(src,'Estampado',+(k.mode===1),0,500,505,k.mode===1?640:530)
 imported({...k,layers:[art]})
 }
 async function assess(d:Draft,i:number){
 wait(online?'Revisión visual con DeepSeek…':'Revisando la composición…')
 if(!online){update({...d,...review(d.kit,d.idea)},i);return}
 try{
 const v=await deepCritique(d.kit,d.idea.slice(-1700),engine,true)
 update({...d,advice:v.text,alt:v.edit?v.local:undefined},i)
 }catch{update({...d,...review(d.kit,d.idea),advice:'Revisión local · '+review(d.kit,d.idea).advice},i)}
 }
 async function create(fresh:boolean){
 const i=fresh?cards.length:at
 if(i>2)return
 const request=text.trim()||(fresh?active?.idea:'')||(fresh&&tags.length?'Estilo '+tags.map(i=>directions[i][0]).join(' y '):'')
 if(!request)throw Error('Describe tu diseño o el cambio que buscas.')
 const applied=fresh||tags.join()!==active.tags.join()?tags:[]
 const guide=brief(k,request,applied,i,fresh?'':active.idea)
 const response=online?await deepDesign(k,fresh,guide,engine,ref||undefined):await localIdea(k,request,applied,i,fresh)
 let n=response.next
 if(k.neck===2&&!/cuello|polo/i.test(request))n={...n,neck:2}
 if(n.layers.some(l=>l.src==='./tigre.png')){
 const res=await fetch('./tigre.png'),f=new File([await res.blob()],'tigre.png',{type:'image/png'})
 const src=await readFile(f,3200);n={...n,layers:n.layers.map(l=>l.src==='./tigre.png'?{...l,src}:l)}
 }
 if(fresh&&cards.some(v=>JSON.stringify(v.kit)===JSON.stringify(n)))throw Error('La propuesta es igual a otra. Prueba otro color o concepto.')
 const d:Draft={kit:n,idea:fresh?request:(active.idea+'\n'+request).slice(-1400),tags,log:[...(fresh?[]:active.log.slice(-6)),request,response.partial?'Apliqué la parte compatible. Para dibujos libres puedes subir el arte.':online?response.msg:'Listo. Revisa ambos lados.'],before:fresh?undefined:k}
 update(d,i);pick(i);type('');file('')
 await assess(d,i)
 }
 async function next(){
 if(active&&k.layers.some(l=>l.kind==='image'&&!l.hidden)){
 wait('Comparando contornos con la imagen original…')
 const next=await faithful(k)
 if(next!==k)update({...active,kit:next})
 }
 if(!started){save(teamFor(k));begin(true)}
 else if(k.mode!==2)save({...team,people:team.people.map(p=>({...p,mode:undefined}))})
 go(1)
 }
 async function send(){
 if(!/^\d{7,16}$/.test(phone.replace(/\D/g,''))||client.trim().length<2)throw Error('Comprueba tu nombre y teléfono con indicativo.')
 const data=JSON.stringify({client,phone,source:kind,kit:restore({...base,layers:base.layers.filter(l=>!team.logo||l.id!=='crest')}),team,product:productOf(k)})
 const timer=setInterval(()=>wait('Preparando imágenes · '+labelRef.current),500)
 let parts
 try{parts=await jobRef.current||await rasterJob(production,new AbortController().signal,s=>{labelRef.current=s})}
 finally{clearInterval(timer)}
 wait('Enviando solicitud y piezas al taller…')
 const body=await packet(data,parts,team)
 const res=await fetch(endpoint,{credentials:location.origin===new URL(endpoint,location.href).origin?'same-origin':'omit',method:'POST',body})
 const result:any=await res.json().catch(()=>null)
 if(!res.ok||!result?.id)throw Error(result?.error||'No pudimos enviar la solicitud. Revisa tu conexión.')
 done(codeOf(result.id));go(3)
 }
 const back=<button className="quiet" disabled={busy} type="button" onClick={()=>{error('');if(page)go(page-1);else reset()}}><ArrowLeft size={16}/> Volver</button>
 const select=<button className="primary wide" onClick={()=>task('Preparando…',async()=>next())}>Elegir este diseño <ArrowRight size={18}/></button>
 return <div ref={screen} className="flow">
 <header><a href="./" className="wordmark"><img src="./favicon.svg" alt=""/>Tinta</a>
 {!panel&&<nav>{['Crear diseño','Datos del equipo','Confirmar'].map((s,i)=><span key={i} aria-current={i===page?'step':undefined} className={i<=page?'lit':''}><i>{i<page?<Check size={15}/>:i+1}</i>{s}</span>)}</nav>}
 <span/></header>
 
 <main className={(kind?'':'welcome ')+(page===1?'details':'')}>
 <div className="action">
 {kind&&page<3&&back}
 <fieldset disabled={busy}>
 {!kind?<><div className="eyebrow"><span/> Estudio de uniformes</div>
 <h1>¿Ya tienes un <em>diseño?</em></h1>
 <p>Crea tu uniforme, pruébalo en 3D y prepara el pedido para tu equipo.</p>
 <button className="option" onClick={()=>choose('Archivo')}><i><Upload/></i><span><strong>Sí, subir mi diseño</strong><small>Desde una imagen o un proyecto Tinta</small></span><ChevronRight/></button>
 <button className="option purple" onClick={()=>choose('Chat')}><i><Sparkles/></i><span><strong>No, quiero crearlo</strong><small>Describe tu idea y compara hasta 3 diseños</small></span><ChevronRight/></button>
 </>:page===0?<><h1>{chat?'Crea tu diseño':active?'Tu diseño':'Sube tu diseño'}</h1>
 <Product k={k} change={kit=>active?update({...active,kit,alt:undefined,advice:undefined}):product(kit)}/>
 {!chat?<>{!active&&<p>Elige cómo está organizado tu archivo. Para separar prendas y completar los bordes, usa el escáner.</p>}
 <button className="option purple" onClick={()=>show(true)}><i><ScanLine/></i><span><strong>Importar uniforme</strong><small>Una lámina con varias vistas o una imagen por cara</small></span><ChevronRight/></button>
 <label className="option"><i><Upload/></i><span><strong>Subir arte o proyecto</strong><small>Estampado frontal, JSON o PDF de Tinta</small></span><input type="file" accept={accept+',.json,.pdf'} onChange={e=>{const f=e.target.files?.[0];if(f)void task('Leyendo diseño…',()=>upload(f));e.target.value=''}}/></label>
 {active&&<><p>Revisa el diseño. Si quedan datos impresos, usa el escáner para marcarlos y quitarlos.</p>{select}</>}</>:<>
 {deep==='owner'?<label>Motor<select value={engine} onChange={e=>motor(e.target.value)}><option value="local">Motor local</option><option value="general">DeepSeek · General</option><option value="reasoning">DeepSeek · Razonamiento</option></select></label>:<small>Motor local · Crea con colores, formas y motivos disponibles.</small>}
 {online&&<small>Crear y revisar usa dos consultas de pago. Se envían tu descripción, la referencia adjunta y ambas caras.</small>}
 <div className="versions"><b>{cards.length} de 3</b>{cards.map((d,i)=><button key={i} aria-pressed={i===at} onClick={()=>{pick(i);tag(d.tags);type('');file('');error('')}}>Diseño {i+1}</button>)}</div>
 {active&&<>{active.log.length>2&&<details><summary>Conversación anterior</summary>{active.log.slice(0,-2).map((line,i)=><p key={i}>{line}</p>)}</details>}
 <div className="bubble">{active.log.at(-2)}</div><p>{active.log.at(-1)}</p>
 {active.advice&&<div className="advice"><strong><Sparkles size={17}/> Recomendación</strong><p>{active.advice}</p>{active.alt&&<details><summary>Ver la mejora antes de aplicarla</summary><Pair k={active.alt}/></details>}{active.alt&&<button onClick={()=>task('Aplicando…',async()=>{
 const d={...active,kit:active.alt!,before:k,alt:undefined,advice:undefined,log:[...active.log,'Aplicar mejora','Apliqué la recomendación.']}
 update(d);await assess(d,at)
 })}>Aplicar mejora</button>}</div>}
 <div className="buttons">{active.before&&<button className="quiet" onClick={()=>update({...active,kit:active.before!,before:undefined,alt:undefined,advice:undefined,log:[...active.log,'Deshacer','Restauré la versión anterior.']})}>Deshacer</button>}
 {!active.advice&&<button onClick={()=>task('Revisando…',()=>assess(active,at))}>Revisar diseño</button>}</div></>}
 <label>{active?'¿Qué quieres cambiar?':'Describe tu idea'}<textarea value={text} maxLength={1000} rows={3} onChange={e=>type(e.target.value)} placeholder={active?'Ej. Pon las mangas en azul oscuro':'Ej. Camiseta azul con montañas y mangas blancas'}/></label>
 <small>Elige uno o varios estilos si quieres.</small><div className="chips">{directions.map(([s],i)=><button key={s} aria-pressed={tags.includes(i)} onClick={()=>tag(tags.includes(i)?tags.filter(v=>v!==i):[...tags,i])}>{s}</button>)}</div>
 {online&&<label className="reference">{ref?'Referencia adjunta · Cambiar':'Adjuntar referencia opcional'}<input type="file" accept={accept} onChange={e=>{const f=e.target.files?.[0];if(f)void task('Cargando…',async()=>file(await readFile(f)))}}/></label>}
 {ref&&<button onClick={()=>file('')}>Quitar referencia</button>}
 <div className="buttons">
 {active&&<button disabled={!text.trim()} onClick={()=>task('Aplicando cambios…',()=>create(false))}>Aplicar mis cambios <ArrowUp size={15}/></button>}
 {cards.length<3&&<button className={active?'':'primary wide'} onClick={()=>task('Creando propuesta…',()=>create(true))}><Sparkles size={17}/>{active?'Nueva propuesta':'Crear diseño'}</button>}</div>
 {active&&<><small>{cards.length===3?'Ya tienes tres propuestas. Puedes seguir ajustando cualquiera.':'Para otra propuesta, escribe una idea nueva o deja el campo vacío para variar la actual.'}</small>{select}</>}
 </>}
 </>:page===1?<form onSubmit={e=>{e.preventDefault();void task('Preparando muestra…',async()=>{preview(personalize(base,team,0));go(2)})}}>
 <People k={k} t={team} save={save} add={(f,key)=>task('Preparando logo…',()=>mark(f,key))}/></form>
 :page===2?<form onSubmit={e=>{e.preventDefault();void task('Enviando solicitud…',send)}}>
 <h1>Revisa tu pedido</h1><p>{counts(k,team)} · {team.sponsor||'Sin texto de patrocinio'}</p>
 <details><summary>Ver datos del equipo</summary>{team.people.map((p,i)=><p key={i}>{[i+1,p.name,p.number,p.gender,(p.mode??k.mode)!==1&&productOf(k)+' '+p.size,(p.mode??k.mode)!==0&&'Pantaloneta '+p.shorts].filter(Boolean).join(' · ')}</p>)}</details>
 <p>La muestra usa los datos de la primera persona. Enviaremos la lista completa al taller.</p>
 <label>Tu nombre<input required autoComplete="name" maxLength={80} value={client} onChange={e=>name(e.target.value)}/></label>
 <label>Teléfono<input required autoComplete="tel" type="tel" maxLength={26} placeholder="+57 300 000 0000" value={phone} onChange={e=>tel(e.target.value)}/></label>
 <button className="primary wide" type="submit">Enviar solicitud <ArrowRight size={17}/></button>
 <button className="quiet wide" onClick={reset} type="button"><RotateCcw size={15}/> Volver a empezar</button>
 </form>:<><Check size={38}/><h1>Solicitud recibida</h1><p>Tu referencia es <b>{sent}</b>. El taller recibió el pedido y está preparando el PDF. Ya puedes salir.</p><button className="primary" onClick={reset}>Crear otro pedido</button></>}
 </fieldset>
 {active&&page<3&&<details className="scan-proof"><summary>Ampliar paneles de impresión</summary><ScanPanels k={page?production:base}/></details>}
 {(err||job)&&<div role="alert" className={err?'warn':'progress'}>{err||job}</div>}
 </div>
 <Stage key={page>=2?'model':model?'scan':'flat'} k={page>=2&&sample?sample:active?k:demo} model={page>=2||model} label={page>=2?'Muestra · 1 de '+team.people.length:active?chat?'Diseño '+(at+1):description(k):'Ejemplo · Voltaje FC'}/>
 </main>
 {scan&&<div className="ku"><Scanner k={k} online={false} sample={false} initialFace={0} idea="" close={()=>show(false)} apply={(n,_f,_t,v)=>imported(n,v)}/></div>}
 </div>
}
