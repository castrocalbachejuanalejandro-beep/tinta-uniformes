import {command} from './command'
import {patterns,type Kit} from './model'
import {productOf} from './request-data'
import {clean} from '../intent'

export const directions=[
 ['Audaz','bloques de alto contraste y silueta gráfica',5,128,100],
 ['Dinámico','ritmo diagonal y líneas de velocidad',7,96,92],
 ['Sobrio','espacio negativo y degradado sutil',1,150,36],
 ['Orgánico','ondas fluidas en distintas escalas',11,142,76],
 ['Retro','bandas deportivas de repetición ancha',3,175,84],
 ['Futurista','geometría de circuitos y acentos nítidos',17,78,87],
 ['Urbano','cortes en diagonal y masas asimétricas',4,115,90],
 ['Clásico','franjas verticales de ritmo regular',2,100,100]
] as const
export function brief(k:Kit,text:string,tags:number[],slot:number,previous:string){
 return [
 'Encargo prioritario: '+text,
 previous?'Ajusta solo lo solicitado sobre la propuesta actual. Encargo anterior: '+previous.slice(-390):'Propuesta '+(slot+1)+' de 3. '+['Composición clara y memorable.','Explora una distribución inesperada.','Busca un contraste de escalas singular.'][slot],
 productOf(k)+(k.mode===2?' con pantaloneta':'')+(k.mode===1?'':k.long?', manga larga':', manga corta'),
 tags.length?'Dirección opcional si es compatible: '+tags.map(i=>directions[i][1]).join(', '):'',
 'Refina el encargo internamente. Respeta colores y motivos explícitos. Coordina las caras y las mangas. Deja zonas legibles para datos posteriores, no inventes logos ni nombres o dorsales. Usa curvas y superposiciones de color cuando aporten detalle.'
 ].filter(Boolean).join('\n').slice(0,1800)
}
export async function localIdea(k:Kit,text:string,tags:number[],slot:number,fresh:boolean){
 const q=clean(text),simple=/minimalist|sin (?:patron|estampado|textura)|\blis[oa]\b/.test(q)
 const result=await command(k,text,[],false,fresh).catch(e=>{
 if(!tags.length)throw e
 return {next:structuredClone(k),partial:true,msg:''}
 })
 const n=result.next,leg=n.mode===1
 if(fresh||tags.length){
 const front=leg?n.pants:n.front
 const styles=tags.map(i=>directions[i])
 if(!simple&&styles.length){
 const main=styles[0],aux=styles[1]||main
 if(!front.pattern)front.pattern=main[2]
 front.zoom=main[3];front.opacity=main[4]
 if(!leg){
 if(!n.back.pattern)n.back.pattern=aux[2]
 n.back.zoom=aux[3];n.back.opacity=Math.min(65,aux[4])
 if(!/manga/.test(q))for(const [i,f] of [n.left,n.right].entries()){
 const d=styles[2+i]||aux
 f.pattern=d[2];f.b=front.b;f.opacity=d[4];f.zoom=d[3]
 }
 }
 }
 if(fresh&&slot&&!simple){
 if(!front.pattern)front.pattern=slot===1?4:6
 front.rotation=slot===1?-18:28;front.zoom=slot===1?148:72
 if(!leg&&!/manga/.test(q))for(const f of [n.left,n.right]){f.a=front.b;f.b=front.a;f.pattern=slot===1?0:front.pattern}
 }
 }
 if(n.mode===1&&fresh&&!/pierna/.test(q))n.legL=n.legR=n.pants.a
 return result
}
export function review(k:Kit,text:string){
 const n=structuredClone(k),leg=n.mode===1
 const f=leg?n.pants:n.front,b=leg?n.pants:n.back
 const rgb=(s:string)=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16))
 const light=rgb(f.a).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0)>140
 const similar=rgb(f.a).reduce((s,v,i)=>s+Math.abs(v-rgb(f.b)[i]),0)<95
 const plain=/minimalist|sin (?:patron|estampado|textura)|\blis[oa]\b/.test(clean(text))
 let advice=''
 if(plain||similar||!f.pattern){
 if(similar)f.b=light?'#14183e':'#f7fbff'
 if(!plain){f.pattern=f.pattern===6?7:6;f.zoom=140;f.opacity=84}
 const edge=f.b===f.a?(light?'#14183e':'#f7fbff'):f.b
 if(leg)n.belt=n.hem=edge
 else n.trim=n.cuffL=n.cuffR=edge
 advice=plain?'Mantendría la superficie lisa y marcaría los bordes para definir la silueta.':'El motivo se pierde en el fondo. Propongo un contraste más fuerte y una trama amplia para dar dirección al diseño.'
 }else if(!leg&&b.pattern&&(b.opacity??100)>50){
 b.opacity=38;f.zoom=(f.zoom||100)>120?88:144
 n.left.a=n.right.a=f.b;n.cuffL=n.cuffR=f.a
 advice='La espalda compite con el dorsal. Bajaría la intensidad de la trama, cambiaría la escala del frente y contrastaría las mangas.'
 }else{
 f.pattern=f.pattern===7?5:7;f.opacity=88;f.zoom=125
 if(!leg){n.left.a=n.right.a=f.b;n.piping=f.a;n.left.pattern=n.right.pattern=0}
 else n.hem=f.b
 advice='Probaría una composición más atrevida con '+patterns[f.pattern].toLowerCase()+' a gran escala y bordes definidos. Conservaría los colores principales.'
 }
 return {advice,alt:n}
}
