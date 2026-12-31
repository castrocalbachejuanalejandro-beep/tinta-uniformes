export type Role='logo'|'referencia'
export type Ref={role:Role,src:string}
export type Use='ignorar'|'paleta'|'estilo'|'integrar'|'original'|'transformar'
export type Plan={action:'create'|'edit'|'question'|'clarify',logo:Use,referencia:Use,where:'arriba'|'abajo'|'izquierda'|'derecha'|'centro',text:string}
export function clean(t:string){return t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')}
const terms={logo:'(?:logos?|logotipos?|mi escudo|el escudo adjunto)',referencia:'(?:referencias?|foto|ejemplo adjunto|imagen de muestra|imagen de inspiracion)'}
const neg='(?:sin|ignora(?:r)?|omite|excluye|descarta|quita|retira|no(?: quiero)?(?: usar| uses| utilices| incluyas| pongas| agregues| coloques| incluir| usar ni| tomar| tengas en cuenta)?)'
export function forbidden(t:string,r:Role){
 const q=clean(t).replace(/["“«][^"”»]*["”»]/g,'')
 if(r==='logo'&&/\b(?:logo(?:tipo)? nuevo|nuevo logo|un logo(?:tipo)? (?:de|para|con|original)|(?:disena|genera|crea|haz|quiero) (?:un |el )?logo(?:tipo)?\b)/.test(q)&&!/(mi logo|logo adjunto|logo que|logo subido|este logo)/.test(q))return true
 if(new RegExp('\\b(?:ni|excepto|menos|descarta|prescinde de|olvida|elimina|sin incluir|sin poner|sin estampar|no incluyas|no imprimas|no agregues|no incorpores) (?:la |el |mi |los |las )?'+terms[r]+'\\b').test(q)){
 if(new RegExp('(?:los colores|paleta|tonos) (?:de |del )(?:la |mi |el )?'+terms[r]+'\\b').test(q))return false
 return true
 }
 return /\b(sin (?:usar )?(?:las |los )?(?:imagenes|adjuntos)|ignora (?:todo|ambos|las imagenes|los archivos)|solo (?:el )?(?:prompt|texto escrito))\b/.test(q)||
 new RegExp('\\b'+neg+'\\s+(?:(?:ningun|usar|usar el|usar la|el|la|un|una|mi|los|las|tu|ninguna)\\s+)?'+terms[r]+'\\b').test(q)||
 new RegExp('\\b'+terms[r]+'\\s+(?:no\\b|omitid[oa])').test(q)
}
export function roleUse(t:string,r:Role,roles:Role[]):Use{
 let q=clean(t).replace(/["“«][^"”»]*["”»]/g,'')
 if(forbidden(q,r))return 'ignorar'
 const id=roles.indexOf(r)
 const generic=roles.length===1&&id===0?'|(?:la |esta |mi )?(?:imagen|archivo|adjunto)(?! de referencia)':''
 const ordinal=id===0?'|primera imagen|imagen 1|primer archivo':id===1?'|segunda imagen|imagen 2|segundo archivo':''
 const mention=new RegExp('\\b(?:'+terms[r]+generic+ordinal+')\\b')
 const clauses=q.split(/[,.;\n]|\b(?:pero|y luego|(?:e|y) (?=usa|toma|coloca|pon|con |agrega|anade|inclu|integra|utiliza|el logo|mi logo|la referencia|los colores|la paleta|el estilo|sin |no ))\b/)
 const clause=clauses.find(c=>mention.test(c))
 if(r==='logo'&&/\b(?:la paleta|los colores|los tonos) de (?:la |mi )?referencia\b/.test(q)&&/\b(?:mi |el |este )logo\b/.test(q)&&!/(?:estilo|colores|paleta|tonos) (?:de mi |del )logo/.test(q))return 'integrar'
 if(!clause)return 'ignorar'
 if(r==='logo'&&!roles.includes('logo')&&/un logo|nuevo logo|crear logo/.test(q))return 'ignorar'
 if(/(?:redibuja|transforma|reinterpreta|modifica|recolorea|convierte)/.test(clause))return 'transformar'
 if(/(?:estilo de|como referencia|tipografia de|composicion de)/.test(clause)&&!/solo (?:los colores|la paleta)/.test(clause))return 'estilo'
 if(/(?:colores|paleta|tonos|colorido|gama cromatica)/.test(clause)&&!/(?:conserva|manten|respeta|sin cambiar|sin alterar|sin modificar) (?:sus |los |el |su )?(?:colores|paleta|tonos)/.test(clause)&&(!/estilo|composicion/.test(clause)||/solo (?:los colores|la paleta)/.test(clause)))return 'paleta'
 if(r==='logo'&&/(?:escudo|un balon|una flor|montana|un rayo|el texto|composicion|ilustracion|un tigre|y toma|y usa|y agrega)/.test(q)&&!/^(?:solo |unicamente )/.test(q))return 'integrar'
 if(/(?:tal cual|sin cambios|directamente|como estampado|como diseno final|solo (?:mi |el |la )?(?:logo|referencia|imagen))/.test(clause)&&!/(?:junto|combina|integra|incluye|agrega|anade)/.test(q))return 'original'
 if(/(?:estilo de|inspir|como referencia|tipografia de|composicion de)/.test(clause))return 'estilo'
 if(r==='logo'&&/^(?:pon|coloca|estampa|usa|aplica|quiero|ubica|imprime|agrega)?\s*(?:solo |unicamente )?(?:mi |el )?(?:logo|logotipo)(?: adjunto)?(?: (?:en |sobre |al |del )?(?:el |la |una |un )?(?:pecho|frente|centro|camiseta|espalda|manga|pocillo|taza|caja|lado|izquierdo|derecho|izquierda|derecha|de|la|el|en|corta|larga|blanca|negra))*[.!]?$/.test(q))return 'original'
 return r==='logo'?'integrar':'estilo'
}
export function localPlan(t:string,roles:Role[]):Plan{
 const q=clean(t),logo=roleUse(t,'logo',roles),referencia=roleUse(t,'referencia',roles)
 let text=''
 if(logo==='integrar'&&/espalda/.test(q)&&/pecho|frente|manga izquierda|manga derecha/.test(q))text='Cada diseño se coloca en una zona. ¿Qué hacemos primero, la espalda o la parte del logo?'
 if(logo!=='ignorar'&&!roles.includes('logo')&&!/crea (?:un )?logo|disena (?:un )?logo|un logo|logo de/.test(q))text='¿Puedes adjuntar el archivo en Logo o quitar esa indicación?'
 if(referencia!=='ignorar'&&!roles.includes('referencia')&&/referencia|adjunta/.test(q))text='Sube la imagen en Referencia o quita esa indicación para seguir solo con texto.'
 if(roles.length===2&&/la imagen\b(?! de referencia)|el archivo\b/.test(q)&&logo==='ignorar'&&referencia==='ignorar'&&!/sin |ignora|no uses/.test(q))text='¿Te refieres al logo o a la referencia? Escribe cuál quieres usar.'
 if(/^(?:solo )?(?:usa|pon|toma) (?:el |mi )?logo (?:y |con )(?:la )?referencia[.!]?$/.test(q))text='¿Qué quieres crear con esas imágenes? Por ejemplo, un escudo con tu logo y los colores de la referencia.'
 let where:Plan['where']=/arriba|encima|superior/.test(q)?'arriba':/abajo|debajo|inferior/.test(q)?'abajo':/izquierd/.test(q)?'izquierda':/derech/.test(q)?'derecha':'centro'
 return {action:text?'clarify':/^(?:cambia|anade|agrega|modifica|quita|ajusta|conserva|ponle|hazlo|manten)/.test(q)?'edit':'create',logo,referencia,where,text}
}
export function location(t:string,product:number,zone:number){
 const q=clean(t);
 const p=/pocillo|taza|mug/.test(q)?2:/\bcaja\b/.test(q)?3:/manga larga/.test(q)?1:/manga corta/.test(q)?0:/camiseta|camisa|sudadera/.test(q)&&product>1?0:product;
 let z=p===product?zone:0;
 if(p<2){
 if(/espalda|atras|posterior/.test(q))z=3
 else if(/manga (?:izquierda|derecha)/.test(q))z=q.includes('manga izquierda')?4:5
 else if(/pecho (?:izquierdo|derecho)|lado (?:izquierdo|derecho) del pecho/.test(q))z=/pecho derecho|lado derecho/.test(q)?2:1
 else if(/frente|frontal|centro del pecho/.test(q))z=0
 }else if(/reverso|detras/.test(q))z=1
 else if(p===3&&/tapa/.test(q))z=2
 else if(/frente|frontal/.test(q))z=0
 return {product:p,zone:z}
}