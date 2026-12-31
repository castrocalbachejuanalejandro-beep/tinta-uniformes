import type {View,Fill} from './completion'
import {useEffect,useState} from 'react'
import {Sparkles} from 'lucide-react'
import {blank,restore,positioned,type Kit} from './model'
import {canvas,image as readImage} from '../design'
import {flatKit} from './draw'
import {proposal} from './proposal'
import type {Box} from './recognition'

export type Vision={views?:View[],fills?:Fill[],summary:string,boxes?:Box[],regions:{label:string,text?:string,box:Box,slot:number}[]}
export function useDeep():string{return 'local'}
export async function callDeep(data:object){
 const res=await fetch('/api/deepseek',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
 const reply=await res.json().catch(()=>null) as any
 if(!res.ok||!reply)throw Error(reply?.error||'No se pudo conectar con DeepSeek.')
 return reply
}
function contextOf(current:Kit){
 const data=JSON.stringify({...current,layers:current.layers.map(({id,label,part,face,transcript,color,x,y,w,h,zone,hidden})=>({id,label:label.slice(0,40),part,face,transcript,color,x,y,w,h,zone,hidden}))})
 if(data.length>14000)throw Error('Hay demasiadas capas para esta revisión. Oculta o agrupa elementos antes de continuar.')
 return data
}
function changesFor(current:Kit,changes:any,review=false,bold=false){
 if(!changes||typeof changes!=='object')throw Error('La propuesta no contiene cambios válidos.')
 if(review){
 changes={...changes,graphics:bold?(changes.graphics||[]).filter((v:any)=>Array.isArray(v?.paths)&&v.paths.length):[]}
 for(const key of ['title','mode','long','neck'])delete changes[key]
 for(const key of ['player','number','legName','legNumber'])if(changes[key]&&typeof changes[key]==='object'){delete changes[key].value;delete changes[key].face}
 }
 if(changes.graphics&&(!Array.isArray(changes.graphics)||changes.graphics.length>10))throw Error('Revisa las formas propuestas.')
 const next=proposal(current,{...changes,remove:[]})
 if(Array.isArray(changes.edits))for(const e of changes.edits){
 const l=next.layers.find(v=>v.id===e?.id)
 if(!l||review&&(l.locked||l.id.startsWith('pedido-')||l.id==='crest'||l.kind==='badge'||/logo|escudo|patrocin|sponsor/i.test(l.label)))continue
 if(typeof e.color==='string'&&/^#[0-9a-f]{6}$/i.test(e.color)){l.color=e.color;l.tint=true}
 for(const key of ['x','y','w','h'] as const)if(Number.isFinite(e[key]))l[key]=e[key]
 Object.assign(l,positioned(l))
 if(Number.isFinite(e.alpha))l.alpha=Math.min(100,Math.max(1,e.alpha))
 if((!review||bold&&l.kind!=='text'&&l.kind!=='image'&&!l.transcript)&&typeof e.hidden==='boolean')l.hidden=e.hidden
 if(!review&&typeof e.text==='string'&&(l.transcript||l.kind==='text')){
 if(l.kind==='image')l.h*=1.23
 l.kind='text';l.src='';l.label=e.text.slice(0,52)
 }
 }
 return restore(next)
}
export async function reduced(src:string){
 const img=await readImage(src),s=Math.min(1,1152/Math.max(img.width,img.height)),c=canvas(Math.round(img.width*s)||1,Math.round(img.height*s)||1)
 const g=c.getContext('2d')!;g.fillStyle='#ffffff';g.fillRect(0,0,c.width,c.height);g.drawImage(img,0,0,c.width,c.height)
 return c.toDataURL('image/jpeg',.9)
}
export async function deepDesign(k:Kit,fresh:boolean,prompt:string,mode:string,reference?:string){
 const current=fresh?{...blank(),mode:k.mode,long:k.long}:k
 const {summary,changes}=await callDeep({action:'design',mode,context:contextOf(current),prompt,image:reference?await reduced(reference):undefined})
 const next=changesFor(current,changes)
 if(JSON.stringify(next)===JSON.stringify(current))throw Error('No se generó ningún cambio. Prueba a indicar el motivo y la pieza.')
 return {next,msg:summary,partial:false}
}
export async function deepCritique(k:Kit,prompt:string,mode:string,bold=true){
 const [front,back]=await Promise.all([false,true].map(b=>flatKit(k,b,720)))
 const c=canvas(1440,front.height),g=c.getContext('2d')!
 g.fillStyle='#eeeef4';g.fillRect(0,0,1440,c.height);g.drawImage(front,0,0);g.drawImage(back,720,0)
 const {summary,changes}=await callDeep({action:bold?'redesign':'review',mode,prompt,context:contextOf(k),image:c.toDataURL('image/jpeg',.94)})
 const local=changesFor(k,changes,true,bold)
 const changed=JSON.stringify(restore(k))!==JSON.stringify(local)
 return {base:k,text:summary,edit:changed?'visual':'',local}
}
export async function deepStamp(prompt:string,context:object,reference?:string){
 const {summary,paths}=await callDeep({action:'print',prompt,context:JSON.stringify(context),image:reference?await reduced(reference):undefined})
 const c=canvas(4096,4096),g=c.getContext('2d')!
 g.scale(40.96,40.96)
 for(const {color,d} of paths){g.fillStyle=color;g.fill(new Path2D(d))}
 const test=canvas(96,96),t=test.getContext('2d')!;t.drawImage(c,0,0,96,96)
 if(!new Uint32Array(t.getImageData(0,0,96,96).data.buffer).some(Boolean))throw Error('El dibujo quedó vacío. Prueba otra descripción.')
 return {summary,src:c.toDataURL('image/png')}
}
export function AccessLink(){return <a className="deep-login" target="_top" href="/signin-with-chatgpt?return_to=%2F">Iniciar sesión para usar DeepSeek</a>}
export function DeepVision({src,context,accept,separate=false}:{separate?:boolean,src:string,context:object,accept:(r:Vision)=>void}){
 const access=useDeep()
 const [mode,choose]=useState('general'),[busy,work]=useState(false),[result,answer]=useState<Vision>(),[msg,say]=useState('')
 const token=JSON.stringify(context)
 useEffect(()=>{answer(undefined);say('')},[src,token])
 if(access==='signin')return <AccessLink/>
 if(access!=='owner')return null
 async function run(){
 work(true);answer(undefined);say('')
 try{
 const r:Vision=await callDeep({action:separate?'separate':'inspect',mode,image:src,context:token})
 answer(r)
 }catch(e){say(e instanceof Error?e.message:'Error de conexión.')}finally{work(false)}
 }
 return <details className="deep-box"><summary><Sparkles size={15}/> {separate?'Identificar piezas y completar diseño con DeepSeek':'Refinar con DeepSeek'}</summary>
 <p>Al analizar, se envía a DeepSeek una vista reducida con los textos visibles y los marcos. Puede consumir saldo. Revisa las sugerencias antes de usarlas.</p>
 <div className="scan-actions"><select aria-label="Análisis DeepSeek" value={mode} disabled={busy} onChange={e=>choose(e.target.value)}><option value="general">General</option><option value="reasoning">Razonamiento</option></select>
 <button onClick={run} disabled={busy}>{busy?'Analizando…':separate?'Analizar y proponer las partes que faltan':'Analizar imagen'}</button></div>
 {result&&<><p>{result.summary}</p>{result.views&&<p>{result.views.map(v=>['Camiseta · Frente','Camiseta · Espalda','Pantaloneta · Frente','Pantaloneta · Espalda'][v.slot]).join(' / ')}. {result.fills?.length||0} propuestas de continuidad.</p>}<p>{result.regions.map(r=>r.text||r.label).join(' · ')}</p>
 <button onClick={()=>{try{accept(result);answer(undefined);say('Se aplicó la propuesta. Revisa las capas.')}catch(e){say(e instanceof Error?e.message:'Revisa las sugerencias.')}}}>Aplicar propuesta</button></>}
 {msg&&<p role="status">{msg}</p>}</details>
}
