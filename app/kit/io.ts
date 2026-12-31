import {image,canvas} from '../design'
import {type Kit,type Letter,modes,faces,patterns,fonts,collars,sides} from './model'
import {sheet} from './draw'
export function blobOf(c:HTMLCanvasElement){
 return new Promise<Blob>((ok,no)=>c.toBlob(b=>b?ok(b):no(Error('No pude exportar esta imagen.')),'image/png'))
}
export function download(blob:Blob,name:string){
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name.replace(/[\\/:*?"<>|]/g,'-');document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
export async function readFile(f:File,max=1600){
 if(!['image/jpeg','image/png','image/webp'].includes(f.type)||f.size>15000000)throw Error('Elige un PNG, JPG o WebP de hasta 15 MB.')
 const url=URL.createObjectURL(f)
 try{
 const img=await image(url),s=Math.min(1,max/Math.max(img.width,img.height))
 const c=canvas(Math.max(1,Math.round(img.width*s)),Math.max(1,Math.round(img.height*s)))
 c.getContext('2d')!.drawImage(img,0,0,c.width,c.height)
 return c.toDataURL('image/png')
 }finally{URL.revokeObjectURL(url)}
}
export type Saved={id:string,k:Kit,updated:number}
export async function projects(value?:Saved){
 const db=await new Promise<IDBDatabase>((ok,no)=>{
 const r=indexedDB.open('tinta-kits',1);r.onupgradeneeded=()=>r.result.createObjectStore('uniformes',{keyPath:'id'});r.onsuccess=()=>ok(r.result);r.onerror=no
 })
 return new Promise<Saved[]>((ok,no)=>{
 const tx=db.transaction('uniformes','readwrite'),s=tx.objectStore('uniformes')
 if(value)s.put(value)
 const list=s.getAll();tx.oncomplete=()=>{db.close();ok(list.result.sort((a,b)=>b.updated-a.updated))};tx.onabort=no
 })
}
export async function linkTo(k:Kit){
 if(location.protocol==='file:')throw Error('Abre la web de Tinta para compartir por enlace. En local puedes descargar el proyecto editable.')
 const r=await fetch('/api/uniforme',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(k)})
 if(!r.ok)throw Error(r.status===413?'El proyecto es grande. Prueba imágenes más pequeñas.':'No se pudo guardar el enlace. Puedes descargar el proyecto editable.')
 return location.origin+'/?uniforme='+((await r.json()) as any).id
}
function esc(s:string){return s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')}
export async function specFile(k:Kit){
 const preview=await sheet(k)
 const rows:string[]=[]
 const row=(key:string,text:string)=>rows.push('<tr><th>'+esc(key)+'</th><td>'+esc(text)+'</td></tr>')
 const letter=(v:Letter,leg=false)=>[v.upper?v.value.toUpperCase():v.value.toLowerCase(),(leg?sides:faces)[v.face]||'Oculto',fonts[v.font],v.ink,v.outline?'Borde '+v.edge:'',v.double?'Segundo borde '+v.second:'',v.effect?'Sombra':'','Tamaño '+v.size+' u','X '+v.x+' · Y '+v.y].filter(Boolean).join(' · ')
 if(k.mode!==1){
 row('Camiseta',k.long?'Manga larga':'Manga corta')
 for(const [key,p] of Object.entries({Frente:k.front,Espalda:k.back,'Manga izquierda':k.left,'Manga derecha':k.right}))row(key,[patterns[p.pattern],p.a,p.b].join(' · '))
 row('Cuello',collars[k.neck]+' · '+k.trim+' · Ribete '+k.piping)
 row('Puños','Izquierdo '+k.cuffL+' · Derecho '+k.cuffR)
 row('Jugador',letter(k.player));row('Dorsal',letter(k.number))
 }
 if(k.mode!==0){
 row('Pantaloneta',patterns[k.pants.pattern]+' · '+k.pants.a+' · '+k.pants.b)
 row('Piernas','Izquierda '+k.legL+' · Derecha '+k.legR)
 row('Acabados','Cintura '+k.belt+' · Borde '+k.hem+(k.stripes?' · Franjas '+k.stripe:''))
 row('Nombre',letter(k.legName,true));row('Número',letter(k.legNumber,true))
 }
 for(const l of k.layers.filter(l=>l.part===k.mode||k.mode===2))row(l.label,[modes[l.part],faces[l.face],'X '+Math.round(l.x),'Y '+Math.round(l.y),'Ancho '+Math.round(l.w)+' u','Alto '+Math.round(l.h)+' u',l.angle+'°',l.kind==='text'?fonts[l.font]+' '+l.color:''].filter(Boolean).join(' · '))
 const html='<!doctype html><html lang="es"><meta charset="utf-8"><title>Ficha de diseño · Tinta</title><style>body{font:15px Arial;color:#16162b;max-width:920px;margin:2rem auto}b{color:#643bdf}img{max-height:465px;max-width:100%;display:block;margin:auto}table{border-collapse:collapse;width:100%;margin:1em 0}td,th{padding:8px;border-bottom:1px solid #ddd;text-align:left}p{line-height:1.55}tr{break-inside:avoid}</style><body><b>TINTA · FICHA DE DISEÑO</b><h1>'+esc(k.title)+'</h1><img alt="Frente y espalda" src="'+preview.toDataURL('image/jpeg',.91)+'"><table>'+rows.join('')+'</table><p>Medidas visuales en unidades de lienzo. Cada prenda ocupa un cuadrado de 1000 × 1000 u. El punto de referencia es el centro del elemento, medido desde la esquina superior izquierda. En las piernas, X indica el desplazamiento desde cada centro. El dorsal trasero tiene una escala adicional de 1,44 y se desplaza 42 u hacia abajo.</p><p><strong>Mockup de referencia.</strong> Para sublimar, el taller debe adaptar el arte al molde de cada talla y comprobar sangrados, uniones, resolución y color.</p></body></html>'
 download(new Blob([html],{type:'text/html;charset=utf-8'}),k.title+' - Ficha.html')
}