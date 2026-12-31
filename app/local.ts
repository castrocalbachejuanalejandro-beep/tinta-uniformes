import {clean,forbidden,type Plan,type Ref} from './intent'
import {canvas,image,letterArt} from './design'

const inks:Record<string,string>={azul:'#215bf4',celeste:'#65dcff',naranja:'#ff7222',rojo:'#ef3049',roja:'#ef3049',amarillo:'#ffce36',amarilla:'#ffce36',dorado:'#faba36',verde:'#0fb386',turquesa:'#13d9ce',negro:'#141327',negra:'#141327',morado:'#7341fa',morada:'#7341fa',violeta:'#8139db',rosa:'#ff629d',rosado:'#ff629d',fucsia:'#f92687',blanco:'#fffaf4',blanca:'#fffaf4'}
export async function palette(src:string){
 const c=canvas(90,90),g=c.getContext('2d')!;g.drawImage(await image(src),0,0,90,90)
 const px=g.getImageData(0,0,90,90).data,bins=new Map<number,number[]>()
 for(let i=0;i<px.length;i+=4){
 if(px[i+3]<128)continue
 const r=px[i],b=px[i+2],v=px[i+1],id=(r>>5)*64+(v>>5)*8+(b>>5)
 const bin=bins.get(id)||[0,0,0,0];bin[0]++;bin[1]+=r;bin[2]+=v;bin[3]+=b;bins.set(id,bin)
 }
 const colors:number[][]=[]
 for(const [n,r,g,b] of [...bins.values()].sort((a,b)=>b[0]-a[0])){
 const avg=[r/n,g/n,b/n].map(Math.round)
 if(colors.some(col=>Math.hypot(...avg.map((x,i)=>x-col[i]))<90))continue
 colors.push(avg);if(colors.length===4)break
 }
 if(!colors.length)throw Error('No veo colores en ese archivo. Prueba con otra imagen.')
 return colors.sort((a,b)=>(Math.max(...b)-Math.min(...b))-(Math.max(...a)-Math.min(...a))).map(col=>'#'+col.map(x=>x.toString(16).padStart(2,'0')).join(''))
}
export async function combine(c:HTMLCanvasElement,logo:string,where:Plan['where'],lift=false){
 const mark=await image(logo),g=c.getContext('2d')!;g.filter='none'
 const scale=Math.min(c.width*.32/mark.width,c.height*.29/mark.height)
 const w=mark.width*scale,h=mark.height*scale
 const x=where==='izquierda'?.07*c.width:where==='derecha'?.93*c.width-w:(c.width-w)/2
 const y=where==='arriba'?.06*c.height:where==='abajo'?.94*c.height-h:(c.height-h)/2-(lift?.075*c.height:0)
 g.drawImage(mark,x,y,w,h)
}
export function labelOf(t:string){
 const match=t.match(/["“«‘']([^"”»’']+)["”»’']/)
 if(match)return match[1].slice(0,54)
 const name=t.match(/(?:que diga|con el texto|llamad[oa]|nombre de|con la frase)\s+([^,.!]+?)(?=\s+(?:en|con|para|y el|y la)\s|[,.!]|$)/i)
 if(name)return name[1].slice(0,54)
 return ''
}
export async function localDesign(t:string,plan:Plan,refs:Ref[],colors:string[],editing:string){
 const q=clean(t),label=labelOf(t)
 const logo=refs.find(r=>r.role==='logo'&&plan.logo==='integrar')
 if(editing&&plan.action==='edit'&&logo&&!colors.length&&!label&&!/escudo|montana|flor|balon|rayo/.test(q))return editing
 if(/tigre/.test(q)&&!logo&&!colors.length&&!label&&!/sin tigre|sin logo|escudo|negro|azul|amarillo|verde|rojo/.test(q))return './tigre.png'
 const football=/futbol|balon|pelota|soccer/.test(q)
 const hills=/montana|pico|senderismo|cordillera|bosque|atardecer/.test(q)
 const sun=/sol\b|playa|surf|mar\b|olas|oceano/.test(q)
 const bolt=/rayo|relampago|trueno|electrico/.test(q)
 const floral=/flor|margarita|girasol/.test(q)
 const badge=/escudo|emblema|equipo|club|deportiv|insignia/.test(q)||(!forbidden(t,'logo')&&/logo/.test(q))||/logo nuevo|nuevo logo|crea un logo/.test(q)
 const simple=!hills&&!football&&!sun&&!bolt&&!floral&&!badge
 const name=label||((simple||/^(club|escuela|equipo|academia) /.test(q))&&q.split(/\s+/).length<7&&!/^(quiero|crea|genera|un |una |pon |usa |haz |dibuja|disena|agrega|coloca|anade|cambia|quita|necesito|sin )/.test(q)?t.slice(0,54):'')
 if(simple&&!name&&!logo)return ''
 if(simple&&name&&!colors.length&&!logo&&!Object.keys(inks).some(k=>q.includes(k)))return letterArt(name,0)
 const picked=[...new Set(q.split(/\W+/).map(w=>inks[w]).filter(Boolean))]
 const defaults=hills||sun?['#ff7241','#ffc741','#203968','#fff3cd']:floral?['#f83c82','#ffbc26','#371c60','#ffe5ba']:['#2865f4','#52ecca','#131c46','#fff9ea']
 const palette=colors.length?colors:picked
 const [a,b,d,l]=defaults.map((v,i)=>palette[i]||v)
 const c=canvas(1600,1600),g=c.getContext('2d')!;g.translate(800,800);g.lineJoin='round'
 function path(fill:string,commands:string){g.fillStyle=fill;g.fill(new Path2D(commands))}
 function circle(x:number,y:number,r:number,color:string){g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()}
 function poly(col:string,n:number,r:number,x=0,y=0){g.beginPath();for(let i=0;i<n;i++){const angle=i*2*Math.PI/n;g.lineTo(x+r*Math.sin(angle),y-r*Math.cos(angle))}g.closePath();g.fillStyle=col;g.fill()}
 if(hills||sun){
 circle(0,0,735,d);circle(0,0,695,l);circle(0,0,670,a)
 g.save();g.beginPath();g.arc(0,0,670,0,Math.PI*2);g.clip()
 for(let i=0;i<9;i++){g.fillStyle=b;g.fillRect(-700,-450+i*72,1400,8+i*5)}
 circle(130,-190,225,b)
 if(hills){
 path(d,'M-735 180L-400 -210L-235 -72L-40 -395L187 -62L340 -227L780 170V800H-735Z')
 path(l,'M-40 -354L103 -139L16 -197L-30 -146L-80 -206L-169 -135ZM-405 -177L-288 -71L-392 -109L-472 -96ZM340 -191L456 -85L353 -132L258 -98Z')
 path(a,'M-800 270L-330 23L-200 170L130 -60L410 175L550 58L835 210V800H-800Z')
 }
 for(let i=0;i<4;i++){g.save();g.translate(0,80+i*132);path(i%2?b:d,'M-780 0Q-470 -112 -140 0T460 0T980 0V600H-780Z');g.restore()}
 g.restore()
 }else if(floral){
 for(let i=0;i<12;i++){g.rotate(Math.PI/6);g.fillStyle=i%2?a:b;g.beginPath();g.ellipse(0,-415,138,315,0,0,Math.PI*2);g.fill();g.strokeStyle=d;g.lineWidth=19;g.stroke()}
 circle(0,0,298,d);circle(0,0,265,b);circle(-97,-43,35,d);circle(97,-43,35,d)
 g.beginPath();g.arc(0,6,155,.22,Math.PI-.22);g.strokeStyle=d;g.lineWidth=23;g.stroke()
 }else{
 for(let i=0;i<3;i++){
 g.save();g.scale(1-i*.06,1-i*.06);path([d,b,a][i],'M0 -750L650 -535L576 210Q515 550 0 753Q-515 550 -576 210L-650 -535Z');g.restore()
 }
 path(d,'M0 -574L495 -423L430 181Q394 405 0 587Z')
 for(let i=0;i<3;i++){g.fillStyle=b;g.fillRect(-410+i*75,365+i*51,820-i*150,22)}
 if(!logo||plan.where!=='centro'){
 g.save();g.translate(0,name?-153:-30)
 if(football){
 circle(0,0,337,d);circle(0,0,308,l);poly(d,5,123)
 for(let i=0;i<5;i++){g.rotate(Math.PI*2/5);poly(d,5,97,0,-257);g.fillStyle=d;g.fillRect(-11,-215,22,110)}
 }else if(bolt){path(l,'M40 -373L-267 74H-53L-146 397L279 -94H41L195 -373Z')}
 else{poly(b,6,332);poly(d,6,275);poly(l,5,196)}
 g.restore()
 }
 }
 if(name){
 const yy=logo&&plan.where==='abajo'?-390:logo&&plan.where==='arriba'?370:!hills&&!sun&&!floral&&!football&&!bolt&&!logo?0:320
 g.translate(0,yy);g.rotate(-.07);g.textAlign='center';g.textBaseline='middle'
 g.strokeStyle=d;g.fillStyle=l;g.lineWidth=46;g.font='1000 240px "DM Sans Variable",Arial';g.strokeText(name.toUpperCase(),0,0,1390);g.fillText(name.toUpperCase(),0,0,1390)
 }
 return c.toDataURL()
}