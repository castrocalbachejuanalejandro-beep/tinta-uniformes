import {clamp,layer,positioned,restore,type Kit,type Layer} from './model'
type Art={label:string,description:string,area:'detalle'|'tejido'|'prenda'|'texto'|'patron'|'franja',h?:number,color?:string,accent?:string,pattern?:number,angle?:number,alpha?:number,part:number,face:number,x:number,y:number,w:number,editId?:string}
async function request(data:unknown){
 const resp=await fetch('/api/estudio',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
 const value:any=await resp.json().catch(()=>null)
 if(!resp.ok||!value)throw Error(value?.error||'Se perdió la conexión. Tu diseño se conservó. Inténtalo otra vez.')
 return value
}
export type Research={ideas:{title:string,summary:string,brief:string}[],links:string[]}
export async function explore(prompt:string){
 return await request({action:'research',prompt,images:[],brief:{}}) as Research
}
export async function critique(k:Kit,prompt:string){
 const {layers,...uniform}=k
 const {flatKit}=await import('./draw')
 const images=await Promise.all([false,true].map(async back=>(await flatKit(k,back,800)).toDataURL('image/png')))
 return await request({action:'critique',prompt,uniform,images,brief:{capas:JSON.stringify(layers.map(({src,...rest})=>rest)).slice(0,11500)}}) as {text:string,edit:string}
}
export async function generate(k:Kit,prompt:string,fresh:boolean,guide:string,progress:(s:string)=>void){
 const {layers,...uniform}=k
 const brief={operacion:fresh?'nuevo':'ajustar',capas:JSON.stringify(layers.map(({src,...rest})=>rest)).slice(0,11500)}
 progress('Interpretando el diseño…')
 const data=await request({action:'uniform',brief,prompt,images:guide?[guide]:[],uniform})
 if(data.art.filter((item:Art)=>item.description&&!['texto','franja','patron'].includes(item.area)).length>3)throw Error('Se necesitan más de tres imágenes. Prueba primero el fondo y la figura central.')
 const merged:any={...uniform}
 for(const [key,base] of Object.entries(uniform)){
  const change=data.uniform[key]
  if(change==null||typeof change!==typeof base)continue
  if(typeof base==='object'){
   merged[key]={...base}
   for(const field of Object.keys(base))if(typeof change[field]===typeof merged[key][field])merged[key][field]=change[field]
  }else merged[key]=change
 }
 const next=restore({...merged,layers:layers.filter(l=>l.locked||!data.remove?.includes(l.id))})
 for(const [index,a] of (data.art as Art[]).entries()){
  const old=layers.find(l=>l.id===a.editId)
  if(old?.locked)continue
  const id=old?.id||((a.area==='tejido'?'fabric-':'art-')+crypto.randomUUID())
  const full=a.area==='tejido'||a.area==='prenda'
  let item:Layer
  if(a.area==='patron')item={...layer('pattern',a.label),pattern:a.pattern??2,zone:'torso',accent:a.accent||next.piping}
  else if(a.area==='franja')item=layer('shape',a.label)
  else if(a.area==='texto')item={...layer('text',a.label),h:58,color:next.number.ink}
  else if(!a.description&&old)item=old
  else{
   if(!a.description)throw Error('Faltó la descripción de la ilustración. Prueba con más detalles.')
   progress('Dibujando '+a.label+' ('+(index+1)+' de '+data.art.length+')…')
   const edit=old?.kind==='image'&&old.src
   const images=[...(edit?[edit]:[]),...(guide?[guide]:[])]
   const graphic=await request({action:edit?'edit':'create',brief:{integral:full,producto:'Textil',zona:a.face===1?'Espalda':a.face===0?'Frente':'Ambas caras'},prompt:a.description,images,guides:guide?['referencia-estilo']:[]})
   item={...layer('image',a.label),src:graphic.src}
  }
  const w=full?1000:clamp(a.w,25,1000)
  const h=full?1000:a.h??(a.area==='texto'?item.h:w*item.h/item.w)
  const placed=positioned({...item,id,angle:a.angle??item.angle,alpha:a.alpha??item.alpha??100,color:a.color||item.color,part:a.part,face:a.face,w,h,x:full?500:a.x,y:full?500:a.y})
  const other=next.layers.filter(l=>l.id!==id)
  if(old&&next.layers.some(l=>l.id===id))next.layers=next.layers.map(l=>l.id===id?placed:l)
  else next.layers=full?[...other.filter(l=>l.w>=1000),placed,...other.filter(l=>l.w<1000)]:[...other,placed]
 }
 return {next:restore(next),msg:data.text as string}
}
