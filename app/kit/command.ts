import {generate} from './ai'
import {clean,forbidden,roleUse,localPlan,type Ref} from '../intent'
import {palette,localDesign} from '../local'
import {image} from '../design'
import {layer,positioned,blank,patterns,clamp,type Kit,type Layer} from './model'
const swatches:Record<string,string>={negro:'#131423',blanco:'#ffffff',rojo:'#ed233e',azul:'#1658ec',celeste:'#70deff',verde:'#00ad7e',amarillo:'#ffdb26',naranja:'#ff712d',morado:'#753cf5',violeta:'#7836f2',rosa:'#ff8ead',dorado:'#eeb439',gris:'#8790ac',turquesa:'#00e2cd',fucsia:'#e728ac',lima:'#cbff32',marino:'#0c1b42',cian:'#06d8ff',electrico:'#1643ff',rey:'#1545d2',oscuro:'#092550',aguamarina:'#37ffd4',esmeralda:'#00a676',botella:'#064736',vino:'#7c143d',lila:'#b58cff',plateado:'#b5bad2',plata:'#b5bad2',beige:'#e8d8b1',salmon:'#ff8776',marron:'#7c4228',cafe:'#6e3921',rosado:'#ff8ead',purpura:'#8425d2',oro:'#eeb439',neon:'#aaff00',coral:'#fc5368',crema:'#fff2d6'}
const pigment=(s:string)=>{
 if(Object.hasOwn(swatches,s))return swatches[s]
 const token=s.replace(/([aeiou])s$/,'$1').replace(/(negr|blanc|roj|amarill|morad|platead|rosad|dorad|marin)a$/,'$1o')
 return (Object.hasOwn(swatches,token)?swatches[token]:undefined)||(s.endsWith("es")&&Object.hasOwn(swatches,s.slice(0,-2))?swatches[s.slice(0,-2)]:undefined)||(/#[0-9a-f]{6}/.test(token)?token:'')
}
export async function asset(src:string,label:string,part:number,face:number,x=500,y=395,w=230):Promise<Layer>{
 const img=await image(src),h=Math.min(680,w*img.height/img.width)
 return positioned({...layer('image',label,part,face),id:crypto.randomUUID(),src,x,y,w:Math.min(w,h*img.width/img.height),h})
}
const themes=[/lis[oa]|sin (?:patron|estampado)|minimalist/,/degradad|difuminad/,/franjas?|rayas?|lineas?|vertical/,/horizontal/,/diagonal/,/geometri|triangulo|abstract/,/espiga|chevron/,/velocidad|rayos?|relampago/,/banda/,/cuadros|ajedrez|cuadricul/,/montana|cordillera|atardecer|andes|nevado/,/\bolas?\b|\bondas?\b|oceano|marino tropical|playa|surf|ondulad/,/galaxi|cosmi|universo|estrell|espacial|planeta|nebulosa/,/llamas?|fuego|incendio/,/flor|botanic|margarita/,/camufla|militar|camo\b/,/animal print|leopardo|manchas de jaguar/,/circuito|futurist|tecnolog|cyber|ciber/,/puntos|lunares|semitono/,/hexagon|panal/]
function findTheme(t:string){
 const id=patterns.findIndex((name,i)=>i>=20&&new RegExp('\\b'+clean(name)+'\\b').test(t))
 return id>=0?id:themes.findLastIndex(r=>r.test(t))
}
const palettes=[
 ['#172947','#f77049','#ffe780'],['#04194e','#00b4d8','#81ffef'],['#100c3f','#6821b6','#57f4ff'],['#190822','#ed3228','#ffba22'],['#281354','#ff4a98','#ffdb44'],['#172f29','#41735b','#d8ba85'],['#e6b87e','#c37748','#201729'],['#080f2e','#173897','#49ffe6'],['#4106ae','#ff5e58','#ffe1c1'],['#080d28','#303e96','#43e5c2']
]
function normalized(raw:string){
 return clean(raw).replace(/azul(?:es)? (marino|electrico|rey|oscuro)s?|verde(?:s)? (neon|esmeralda|botella|lima)/g,'$1$2').replace(/(?:verde|amarillo|rosa) fluorescente/g,'neon').replace(/\b(?:shorts?|pantalon corto|pantalones cortos|calzoneta)\b/g,'pantaloneta').replace(/\b(?:remera|jersey|camiseta de futbol|playera|casaca|camiseta deportiva)\b/g,'camiseta').replace(/\b(?:parte trasera|posterior|detras|atras)\b/g,'espalda').replace(/\b(?:parte delantera|delantera|frontal|adelante)\b/g,'frente')
}
const pigments=(s:string)=>(s.match(/#[0-9a-f]{6}|[a-z]+/g)||[]).map(pigment).filter(Boolean)
function parse(raw:string,k:Kit,fresh:boolean){
 const t=normalized(raw.replace(/["“«][^"”»]+["”»]/g,'')).replace(/\b(?:sin|quita|elimina) (?:las |los )?(?:franjas|rayas|lineas)\b/g,'liso')
 const theme=findTheme(t)
 if(fresh){
 const [a,b,c]=palettes[theme-10]||['#14235a','#2747b8','#fbba24']
 const primary=pigments(t.split(/[,;]|\b(?:con |mangas?|cuello|dorsal|numero|pantaloneta|franjas?|rayas?)\b/)[0])[0]||a
 for(const panel of [k.front,k.back,k.left,k.right,k.pants]){panel.a=primary;panel.b=b}
 k.legL=k.legR=k.belt=k.trim=primary
 k.piping=k.cuffL=k.cuffR=k.hem=k.stripe=c
 k.title=theme>=0?patterns[theme]:'Mi uniforme'
 }
 if(/manga[s]? larga/.test(t))k.long=true
 if(/manga[s]? corta/.test(t))k.long=false
 if(/(?:uniforme|kit|conjunto) completo|camiseta.*pantaloneta|pantaloneta.*camiseta|uniforme.*pantaloneta/.test(t))k.mode=2
 else if(/pantaloneta/.test(t)&&!/camiseta/.test(t))k.mode=k.mode===0?1:k.mode
 else if(/camiseta|camisa/.test(t)&&k.mode===1)k.mode=0
 const num=t.match(/(?:numero|dorsal|n[°º.]|#)\s*(?:del jugador |es |el |a |por |: *)?(\d{1,3})\b/)
 if(num){k.number.value=k.legNumber.value=num[1];if(k.legNumber.face===3&&/pierna|pantaloneta/.test(t))k.legNumber.face=0;if(k.number.face===3)k.number.face=2}
 const q=normalized(raw)
 const no='(?:sin|quita|elimina|borra|oculta|retira|saca)(?: el| la| los)? '
 if(new RegExp(no+'(?:numero|dorsal)').test(q))k.number.face=k.legNumber.face=3
 if(/(?:dorsal|numero)[^,.]{0,32}(?:ambos|frente y espalda|espalda y frente)/.test(q))k.number.face=2
 else if(/(?:dorsal|numero)[^,.]{0,32}espalda|espalda (?:solo )?(?:el )?(?:dorsal|numero)/.test(q))k.number.face=1
 else if(/(?:dorsal|numero)[^,.]{0,32}frente/.test(q))k.number.face=0
 if(/(?:dorsal|numero)[^,.]{0,24}solo (?:en la |al |en el )?(?:espalda|frente)/.test(q))k.legNumber.face=3
 const name=raw.match(/(?:jugadora?|nombre)\b\s*(?:del jugador\b|de\b|es\b|:|a\b|por\b)?\s*(?:["“«]([^"”»]{1,32})["”»]|([A-Za-zÁÉÍÓÚÜÑáéíóúñ-]{2,24}))/i)
 const value=name?.[1]||name?.[2]
 if(value&&(name?.[1]||(!pigment(clean(value))&&!/^(el|la|mi|un|una|en|de|los|las|con|equipo|escuela|arriba|abajo|al|solo|mas|más|del|sin|oculto|grande|pequeño|y)$/i.test(value)))){k.player.value=value;if(k.player.face===3)k.player.face=1}
 if(/nombre[^,.]{0,20}frente/.test(q))k.player.face=0
 if(/nombre[^,.]{0,20}espalda/.test(q))k.player.face=1
 if(new RegExp(no+'nombre').test(q))k.player.face=k.legName.face=3
 if(new RegExp(no+'(?:ilustracion|grafico|dibujo|arte|imagen|tigre)').test(q))k.layers=k.layers.filter(l=>l.id==='crest'||l.kind!=='image')
 if(/sin (?:logo|escudo)|quita (?:el )?(?:escudo|logo)/.test(t))k.layers=k.layers.filter(l=>l.kind!=='badge'&&l.id!=='crest')
 if(/sin (?:marca|logos)/.test(t))k.layers=k.layers.filter(l=>l.kind!=='speed')
 if(/cuello (?:tipo |en |de )?(?:v\b|pico)/.test(t))k.neck=1
 if(/polo/.test(t))k.neck=2
 if(/redondo/.test(t))k.neck=0
 if(/cuello deportivo/.test(t))k.neck=3
 if(/cuello (?:de )?contraste/.test(t))k.neck=4
 const groups=t.replace(/mangas? (?:largas?|cortas?) con (?=estampado|diseno|patron|ilustracion|estrellas|montanas|olas|llamas|flores|galaxia)/g,',con ').replace(/(?:con |y )?(?:el |la )?(?:dorsal|numero|nombre)\b[^,;.]*/g,m=>m.replace(/\b(?:frente|espalda)\b/g,'' )).split(/[,.;\n]|\b(?:y |con )?(?=(?:mangas?|espalda|frente|cuello|punos?|pantaloneta|dorsal|numero|nombre|cintura|pierna|franjas?|rayas?|lineas?|detalles?|ribetes?)\b)/)
 let body=false,side=0,part='body'
 for(const s of groups){
 if(/espalda/.test(s)){side=1;part='body'}
 if(/frente/.test(s)){side=2;part='body'}
 if(/camiseta|camisa|cuerpo/.test(s)){side=0;part='body'}
 if(/pantaloneta/.test(s))part='pants'
 const colors=pigments(s)
 const [a,b]=colors
 const p=findTheme(s)
 if(/manga/.test(s)&&(a||p>=0)){
 for(const f of [/derecha/.test(s)?null:k.left,/izquierda/.test(s)?null:k.right])if(f){if(a)f.a=a;if(b)f.b=b;if(p>=0)f.pattern=p;else if(a)f.pattern=0}
 }else if(/cuello/.test(s)){if(a)k.trim=a;if(b)k.piping=b}
 else if(/puno/.test(s)&&a){if(!/derecho/.test(s))k.cuffL=a;if(!/izquierdo/.test(s))k.cuffR=a}
 else if(/nombre|numero|dorsal/.test(s)){
 const isNum=!s.includes('nombre'),l=isNum?k.number:k.player
 if(a){l.ink=a;if(isNum)k.legNumber.ink=a}
 if(/grande|agranda|aumenta/.test(s))l.size=Math.min(isNum?320:146,l.size+35)
 if(/pequeno|reduce|chico/.test(s))l.size=Math.max(25,l.size-35)
 if(/arriba|sube/.test(s))l.y=Math.max(148,l.y-55)
 if(/abajo|baja/.test(s))l.y=Math.min(770,l.y+55)
 if(/sombra/.test(s))l.effect=!s.includes('sin sombra')
 if(/borde|contorno/.test(s)){l.outline=!/sin (?:borde|contorno)/.test(s);if(b)l.edge=b}
 }
 else if(/detalle|ribete/.test(s)&&a)k.piping=k.cuffL=k.cuffR=k.stripe=k.hem=a
 else if(/cintura/.test(s)&&a)k.belt=a
 else if(/pierna/.test(s)&&a){if(/izquierda/.test(s))k.legL=a;else k.legR=a}
 else if(part==='pants'||(k.mode===1&&!/camiseta/.test(t))){
 if(a)k.legL=k.legR=k.pants.a=a;if(b)k.pants.b=b;if(p>=0)k.pants.pattern=p
 }else for(const f of side===1?[k.back]:side===2?[k.front]:[k.front,k.back]){
 if(p>=0)f.pattern=p
 if(a){
 if((/franjas?|rayas?|lineas?|banda/.test(s)||p>=10&&body)&&!b)f.b=a
 else if(body&&s.trim().startsWith('y ')&&!b)f.b=a
 else{f.a=a;if(b)f.b=b}
 }
 }
 if(a)body=true
 }
 if(fresh){
 if(!/manga/.test(t)||k.left.a===k.trim&&k.right.a===k.trim){k.left.a=k.right.a=k.front.a}
 if(!/cuello/.test(t)||!pigments(t.split('cuello')[1]?.split(',')[0]||'').length)k.trim=k.front.a
 if(!/pantaloneta/.test(t))k.legL=k.legR=k.belt=k.pants.a=k.front.a
 if(theme<10&&!/punos?|detalles?|ribetes?/.test(t))k.piping=k.cuffL=k.cuffR=k.hem=k.front.pattern?k.front.b:k.front.a
 }
 return k
}
function adjustGraphic(k:Kit,q:string){
 const match=q.match(/(?:logo|escudo|grafico|dibujo|ilustracion|tigre|imagen)/)
 if(!match)return false
 const l=k.layers.find(l=>/logo|escudo/.test(match[0])?l.id==='crest'||l.kind==='badge':l.kind==='image'&&l.id!=='crest')
 if(!l)return false
 const old=JSON.stringify(l)
 const clause=q.split(/[,.]/).find(x=>x.includes(match[0]))||q
 if(/espalda/.test(clause)){l.face=1;l.x=500;l.y=775}
 if(/frente|pecho/.test(clause))l.face=0
 if(/pecho|manga/.test(clause)){
  const sleeve=clause.includes('manga')
  l.x=sleeve?(/derech/.test(clause)?135:865):/derech/.test(clause)?360:/izquierd/.test(clause)?640:500
  l.y=sleeve?287:245
  if(sleeve&&l.w>115){l.h*=105/l.w;l.w=105}
 }
 if(/centro|centra/.test(clause))l.x=500
 if(/arriba|sube/.test(clause))l.y-=55
 if(/abajo|baja/.test(clause))l.y+=55
 const factor=/mas grande|agranda|aumenta/.test(clause)?1.23:/mas pequen|reduce|achica/.test(clause)?.78:1
 Object.assign(l,positioned({...l,w:l.w*factor,h:l.h*factor}))
 return old!==JSON.stringify(l)
}
const clearLimit='Sin IA puedo combinar colores, piezas y los motivos de Ejemplos. Para un dibujo libre, sube una referencia y pide «Cubre el frente con la referencia».'
export async function command(k:Kit,t:string,refs:Ref[],online:boolean,fresh=false,progress:(s:string)=>void=()=>{}){
 const q=normalized(t),logo=refs.find(a=>a.role==='logo'),ref=refs.find(a=>a.role==='referencia')
 const colorsOnly=roleUse(t,'logo',refs.map(r=>r.role))==='paleta'
 const includeLogo=!forbidden(t,'logo')&&/\blogo|mi escudo|escudo adjunto/.test(q)
 const includeRef=!forbidden(t,'referencia')&&/referencia|foto adjunta|imagen adjunta|imagen que subi/.test(q)
 const cover=includeRef&&/(?:cubre|cubrir|en toda|todo el frente|toda la espalda|fondo completo|estampa la referencia|referencia tal cual)/.test(q)
 const style=includeRef&&!cover&&/estilo|inspir|patron de|similar|imit|composicion|igual a|basad|como (?:la |mi )?referencia/.test(q)&&!/solo (?:los colores|la paleta)/.test(q)
 const reuse=includeLogo&&!fresh&&k.layers.some(l=>l.id==='crest'&&l.kind==='image')&&!/adjunto|nuevo logo|subido|paleta|colores/.test(q)
 if(includeLogo&&!reuse&&!logo&&!/un logo|nuevo logo/.test(q))throw Error('Adjunta tu logo para usarlo en el uniforme.')
 if(includeRef&&!ref)throw Error('Adjunta la referencia que quieres usar.')
 let next=fresh?{...blank(),mode:k.mode,long:k.long}:structuredClone(k),msg=''
 const baseline=JSON.stringify(next)
 if(!online){
 const stacked=q.match(/(?:agrega|anade|superpon|pon)\s+(?:otra |una )?(?:capa (?:de |con )?)?(.+)$/)
 const pid=stacked?findTheme(stacked[1]):-1
 if(!fresh&&pid>=0&&/capa|superpon/.test(q)){
 const ink=pigments(q)[0]||next.front.b
 next.layers.push({...layer('pattern',patterns[pid],next.mode===1?1:0,/ambos/.test(q)?2:/espalda/.test(q)?1:0),id:crypto.randomUUID(),pattern:pid,x:500,y:500,w:1000,h:1000,color:ink,accent:next.piping,zone:'torso'})
 }else next=parse(t,next,fresh)
 }
 const paletteFile=includeRef&&!cover&&ref&&(!style||/paleta|colores/.test(q))?ref:colorsOnly&&includeLogo?logo:null
 if(paletteFile){
 const [a,b,c]=await palette(paletteFile.src);for(const f of [next.front,next.back]){f.a=a;f.b=b||a}
 next.left.a=next.right.a=next.legL=next.legR=next.pants.a=b||a;next.cuffL=next.cuffR=next.piping=c||a
 msg+=paletteFile.role==='logo'?' Usé la paleta del logo.':' Usé la paleta de la referencia.'
 }
 let partial=false
 if(online){
 const plan=await generate(next,t,fresh,style&&ref?ref.src:'',progress)
 next=plan.next;msg+=' '+plan.msg
 }else{
 const motif=findTheme(q)>=0
 const wantsAnimal=/\btigre\b/.test(q)&&!/(?:quita|elimina|borra|sin|retira) (?:el )?tigre/.test(q)
 const ball=/\b(?:balon|pelota)\b/.test(q)
 const moving=!fresh&&adjustGraphic(next,q)
 const quote=t.match(/(?:texto|frase|diga|escribe|patrocinador|equipo)\s*:?\s*["“«]([^"”»]{1,52})["”»]/i)
 const face=/espalda/.test(q.split(/(?:dorsal|numero|nombre)/)[0])?1:0
 const part=next.mode===1?1:0
 if(quote){
 const text={...layer('text',quote[1],part,face),id:'sponsor',w:404,h:63,x:500,y:part?545:355}
 next.layers=[...next.layers.filter(l=>l.id!==text.id),text]
 }
 if(!moving&&(wantsAnimal||ball)&&!next.layers.some(l=>l.id==='art-local'&&l.label===(wantsAnimal?'Tigre':'Balón'))){
 const src=wantsAnimal?'./tigre.png':await localDesign('balón',localPlan('balón',[]),[],[], '')
 const f=await asset(src,wantsAnimal?'Tigre':'Balón',part,face,part?255:500,part?502:555,part?310:510)
 next.layers=[...next.layers.filter(l=>l.id!=='art-local'),{...f,id:'art-local'}]
 if(!part&&!face&&next.number.face===2&&!/numero al frente|dorsal al frente/.test(q))next.number.face=1
 }
 if(/(?:con|agrega|pon|incluye) (?:un )?escudo\b/.test(q)&&!includeLogo&&!next.layers.some(l=>l.id==='crest'))next.layers.push({...layer('badge','Escudo'),id:'crest',x:636,y:239,w:100,h:118,color:next.piping})
 const understood=motif||pigments(q).length>0||moving||quote||wantsAnimal||ball||cover||paletteFile||includeLogo||/\b(?:escudo|dorsal|numero|mangas?|cuello|nombre|pantaloneta|uniforme completo|conjunto completo|polo|pierna|jugador|punos?|sin marca|#\d+)\b/.test(q)||/#\d{1,3}\b/.test(q)
 if(!understood||style&&!paletteFile&&!motif&&!pigments(q).length)throw Error(clearLimit)
 partial=style||(!cover&&!quote&&!wantsAnimal&&!ball&&!moving&&(/dragon|lobo|leon\b|aguila|jaguar\b(?! print)|pantera|dinosaurio|ave\b|personaje|mascota|calavera|samurai|mariposa|fenix|robot|caballo|gato\b|perro\b|delfin|tiburon|pajaro/.test(q)||!motif&&/ilustracion|dibujo|silueta|imagen de|inspirad|con (?:un|una) (?!escudo|dorsal|numero|cuello|logo|manga)/.test(q)))
 if(fresh&&!motif&&!pigments(q).length&&!moving&&!quote&&!wantsAnimal&&!ball&&!cover&&!paletteFile&&!includeLogo&&partial)throw Error(clearLimit)
 }
 if(cover&&ref){
 const f=await asset(ref.src,'Diseño integral',next.mode===1?1:0,/ambos|frente y espalda/.test(q)?2:/espalda/.test(q)?1:0,500,500,1000)
 const s=Math.max(1000/f.w,1000/f.h)
 next.layers=[positioned({...f,id:'allover',w:f.w*s,h:f.h*s,x:500,y:500}),...next.layers.filter(l=>l.id!=='allover')]
 msg+=' Apliqué la referencia a toda la prenda.'
 }
 if(includeLogo&&logo&&!colorsOnly&&!reuse){
 const leg=next.mode===1||/logo (?:en )?(?:la )?(?:pierna|pantaloneta)/.test(q)
 const back=/logo (?:en |a )?(?:la )?(?:espalda|atras)/.test(q)
 const l=await asset(logo.src,'Escudo',leg?1:0,back?1:0,leg?255:back?500:/pecho derecho/.test(q)?360:/centro/.test(q)?500:636,leg?650:back?780:240,leg?160:100)
 next.layers=next.layers.filter(v=>v.id!=='crest'&&!(l.x===360&&v.id==='brand'))
 next.layers.push({...l,id:'crest'});if(!online)adjustGraphic(next,q);msg+=' Incorporé tu logo.'
 }
 if(next.layers.length>32)throw Error('Puedes usar hasta 32 elementos.')
 const changed=JSON.stringify(next)
 if(changed===JSON.stringify(k)||changed===baseline)throw Error(online?'No encontré cambios. Especifica la pieza o el dibujo que quieres ajustar.':clearLimit)
 const applied=[]
 if(online)return {next,msg:msg.trim(),partial:false}
 const previous=fresh?blank():k
 const diff=(key:keyof Kit)=>JSON.stringify(previous[key])!==JSON.stringify(next[key])
 if(diff('front')||diff('back'))applied.push((diff('front')?'frente':'espalda')+' ('+patterns[diff('front')?next.front.pattern:next.back.pattern].toLowerCase()+')')
 if(diff('left')||diff('right')||diff('long')||diff('cuffL')||diff('cuffR'))applied.push('mangas')
 if(diff('neck')||diff('trim')||diff('piping'))applied.push('cuello')
 if(diff('player'))applied.push('nombre')
 if(diff('number'))applied.push('dorsal')
 if(diff('layers'))applied.push('gráficos')
 if(next.mode!==0&&(diff('mode')||diff('pants')||diff('legL')||diff('legR')))applied.push('pantaloneta')
 const note=partial?' El dibujo libre requiere IA o una imagen en Referencia.':''
 return {next,msg:(applied.length?'Apliqué '+applied.join(', ')+'.':'Actualicé la prenda.')+msg+note,partial}
}
