import {hasArt,letterArt,prepareFonts} from './letter-art'
import sports from './sports-fonts.json'
import {adjust} from './tone'
import {decoration} from './catalog'
import {motif} from './motifs'
import {canvas,image} from '../design'
import {geometry,height,shows,type Kit,type Layer,type Letter,type Fabric} from './model'
type G=CanvasRenderingContext2D
const cache=new Map<string,Promise<HTMLImageElement>>()
export function fetchImage(src:string){
 if(!cache.has(src)){
 if(cache.size>40)cache.delete(cache.keys().next().value!)
 cache.set(src,image(src))
 }
 return cache.get(src)!
}
export const garment=(k:Kit,p:number)=>p?'./shorts.png':k.long?'./larga.png':'./corta.png'
function trace(g:G,d:string){return 'pdfPaths' in g?d as unknown as Path2D:new Path2D(d)}
function shape(g:G,color:string,path:string){g.fillStyle=color;g.fill(trace(g,path))}
function rect(g:G,color:string,x:number,y:number,w:number,h:number){g.fillStyle=color;g.fillRect(x,y,w,h)}
function line(g:G,color:string,w:number,path:string){g.strokeStyle=color;g.lineWidth=w;g.stroke(trace(g,path))}
export function cloth(g:G,{a,b,pattern:p,zoom=100,rotation=0,opacity=100}:Fabric,trim:string,sleeve=false,noBase=false){
 g.save();if(!noBase)rect(g,a,-50,-50,1100,1100)
 if(!p||!opacity){g.restore();return}
 const alpha=g.globalAlpha*=opacity/100
 if(p>=20){decoration(g,p,b,trim,zoom,rotation);g.restore();return}
 if(zoom!==100||rotation!==0){g.translate(500,500);g.rotate(rotation*Math.PI/180);g.scale(zoom/100,zoom/100);g.translate(-500,-500)}
 if([1,5,6,7].includes(p)){
 const grad=g.createLinearGradient(0,100,160,1100);grad.addColorStop(0,a);grad.addColorStop(1,b);g.fillStyle=grad;g.fillRect(0,0,1000,1000)
 }
 if(p===2||p===3){
 for(let x=-100;x<1100;x+=160)if(p===2)rect(g,b,x,0,80,1000);else rect(g,b,0,x,1000,80)
 }
 if(p===4||p===8){
 if(sleeve){for(let i=0;i<2;i++)line(g,b,i?7:18,'M-100 '+(112+i*32)+' L410 '+(392+i*32))}
 else{g.translate(500,500);g.rotate(-.68);for(let i=-5;i<=5;i++)if(p===4||i===0)rect(g,b,-790,i*195-68,1580,p===4?80:145)}
 }
 if(p===5){
 for(let y=-90;y<1100;y+=113)for(let x=-90;x<1100;x+=114){
 g.globalAlpha=alpha*(.12+(.5+.5*Math.sin(x*387+y*13))*.65);g.save();g.translate(x,y)
 if((x+y)%2)g.rotate(Math.PI/2)
 shape(g,(x+y)%3?a:b,'M0 0H115L0 114Z');g.restore()}
 }
 if(p===6){for(let i=-220;i<1300;i+=72){g.globalAlpha=.52*alpha;line(g,b,32,'M0 '+i+'l500 182 500 -182')}}
 if(p===7){
 for(let side=0;side<2;side++){
 g.save();if(side){g.translate(1000,0);g.scale(-1,1)}
 shape(g,b,'M0 0H245L440 0L208 197L433 101L221 328L363 258L119 673L470 487L241 760L451 685L311 963L449 866L385 1010H0Z')
 g.globalAlpha=.96*alpha;shape(g,a,'M0 264L240 112L134 228L361 135L132 368L298 273L120 605L348 520L260 609L396 553L0 940Z')
 g.globalAlpha=.55*alpha;shape(g,a,'M123 957L478 649L305 877L406 825L237 1040Z')
 g.globalAlpha=.25*alpha
 for(let i=0;i<48;i++){const x=(i*137)%185+183,y=(i*283)%900+110;g.save();g.translate(x,y);shape(g,i%3?a:'#ffffff','M0 0l'+(30+i*1.5)+' -49 -61 62Z');g.restore()}
 g.globalAlpha=alpha;shape(g,trim,'M207 913L374 702L240 834L354 635L171 891Z')
 shape(g,trim,'M150 200L361 86L174 210Z')
 g.restore()
 }
 }
 if(p>=10)motif(g,{a,b,pattern:p},trim)
 if(p===9)for(let i=0;i<14;i++)for(let j=0;j<14;j++)if((i+j)%2===0)rect(g,b,i*78,j*78,78,78)
 g.restore()
}
function sleeve(g:G,k:Kit,rightOfImage:boolean,back:boolean){
 const left=rightOfImage!==back
 const fabric=left?k.left:k.right,trim=left?k.cuffL:k.cuffR
 g.save();if(rightOfImage){g.translate(1000,0);g.scale(-1,1)}
 const edge=k.long?'M390 70 Q205 148 249 411 L205 1020 H-5V-5H390Z':'M389 64 Q213 155 228 350 L183 560 H-5V-5H390Z'
 g.clip(new Path2D(edge));cloth(g,fabric,trim,true)
 line(g,k.piping,9,edge)
 if(k.long){rect(g,trim,0,932,176,68);rect(g,k.trim,0,917,176,7)}
 else{shape(g,trim,'M-15 340L180 463V600H-10Z');line(g,trim,5,'M-12 327L175 445')}
 g.restore()
}
function neck(g:G,k:Kit,back:boolean){
 const a=k.trim,b=k.piping
 g.save()
 if(back){
 line(g,a,31,'M376 5Q500 77 624 5');line(g,b,6,'M371 21Q500 94 629 21')
 }else{
 const inner='M396 0C380 121 620 121 604 0Z'
 const round='M373 -3C350 169 650 169 627 -3'
 const v='M375 -9Q379 66 500 157Q621 66 625 -9'
 const cut=k.neck===1||k.neck===2
 shape(g,a,cut?v:round);line(g,b,5,cut?v:round)
 shape(g,'#202235',cut?'M396 -5Q400 47 500 128Q600 47 604 -5Z':inner)
 line(g,'#101326',9,'M385 22 Q500 46 615 22')
 if(k.neck===2){
 rect(g,a,484,108,32,77);for(let i=0;i<2;i++){g.beginPath();g.arc(500,135+31*i,5,0,Math.PI*2);g.fillStyle=b;g.fill()}
 for(const s of [-1,1]){
 g.save();g.translate(500,0);g.scale(s,1);g.shadowColor='#0006';g.shadowBlur=12
 shape(g,a,'M103 8L152 57L99 174L14 111Q106 64 103 8Z')
 line(g,b,6,'M15 105L96 162L148 52');g.restore()
 }}
 if(k.neck===3)shape(g,b,'M462 110L500 137L538 110Q500 116 462 110')
 if(k.neck===4)line(g,b,10,'M385 0C360 150 640 150 615 0')
 rect(g,'#ffffff',483,37,34,14)
 }
 g.restore()
}
export function shorts(g:G,k:Kit,back:boolean,pass='all'){
 if(pass==='all')cloth(g,k.pants,k.piping)
 if(pass==='base')rect(g,k.pants.a,0,0,1000,1000)
 if(pass==='pattern')cloth(g,k.pants,k.piping,false,true)
 for(const right of [false,true]){
 g.save();if(right){g.translate(1000,0);g.scale(-1,1)}
 const main=right!==back?k.legL:k.legR
 g.clip(trace(g,'M0 0H500V1000H0Z'))
 if(pass==='all'||pass==='trim'){
 g.globalAlpha=k.pants.pattern?.61:1;rect(g,main,0,0,500,1000);g.globalAlpha=1
 if(k.stripes){line(g,k.stripe,37,'M174 76Q70 418 47 1000');line(g,k.stripe,8,'M211 76Q103 418 82 1000')}
 shape(g,k.hem,'M0 916Q303 988 466 945L460 1010H-5Z')}
 g.restore()
 }
 if(pass==='all'||pass==='trim')shape(g,k.belt,'M0 0H1000V96Q500 138 0 96Z')
}
function star(g:G,x:number,y:number,r:number,c:string){
 g.beginPath();for(let i=0;i<10;i++){const a=i*Math.PI/5,rr=i%2?r*.43:r;g.lineTo(x+Math.sin(a)*rr,y-Math.cos(a)*rr)}g.fillStyle=c;g.fill()
}
export function font(id:number,n:number){
 if(sports[id-5])return n+'px "'+sports[id-5]+'",sans-serif'
 return ['1000 '+n+'px "DM Sans Variable", sans-serif','italic 1000 '+n+'px "Arial Black","DM Sans Variable",sans-serif','bold '+n+'px Georgia,serif','bold '+n+'px Rockwell,"Courier New",serif','bold '+n+'px Arial,sans-serif'][id]||'bold '+n+'px Arial'
}
export function text(g:G,v:Letter,back:boolean,leg=false,isNum=false,aspect=1){
 if(!v.value||leg&&back&&v.frontOnly||(!leg&&!shows(v.face,back))||v.face===3)return
 const xs=leg?(v.face===2?[245,755]:[(v.face===0)!==back?755:245]):[0]
 for(const x of xs){
 const big=!leg&&back&&isNum
 const size=v.size*(big?1.44:1)
 g.save();g.translate(x+v.x,v.y+(big?42:0));g.scale(Math.min(1,1/aspect),Math.min(1,aspect))
 if(isNum)g.scale(.78,1.23)
 g.font=font(v.font,size);g.textAlign='center';g.textBaseline='middle';g.lineJoin='round'
 const value=v.upper?v.value.toLocaleUpperCase('es'):v.value.toLocaleLowerCase('es')
 const lim=leg?319:isNum?442:418
 if(hasArt(v)){
 letterArt(g,value,size,lim,v.ink,v,v.outline?v.edge:undefined,v.double?v.second:undefined,v.effect?v.edge:undefined)
 g.restore();continue
 }
 if(v.effect){g.fillStyle=v.edge;g.fillText(value,size*.047,size*.051,lim)}
 if(v.double){g.strokeStyle=v.second;g.lineWidth=size*.089;g.strokeText(value,0,0,lim)}
 if(v.outline){g.strokeStyle=v.edge;g.lineWidth=size*.05;g.strokeText(value,0,0,lim)}
 g.fillStyle=v.ink;g.fillText(value,0,0,lim);g.restore()
 }
}
const tinted=new Map<string,HTMLCanvasElement>()
export async function graphic(g:G,l:Layer,assets?:Map<string,HTMLCanvasElement>,aspect=1){
 if(l.hidden)return
 let img=l.kind==='image'?assets?.get(l.id)||await fetchImage(l.src):null
 if(img&&(l.tint||l.hue||l.light||l.chroma||l.contrast)){
 const key=[img.width,img.height,l.color,+!!l.tint,+!!l.shade,l.hue,l.light,l.chroma,l.contrast].join('/')+l.src
 if(!tinted.has(key)){
 while(tinted.size>=(img.width*img.height>2000000?2:10))tinted.delete(tinted.keys().next().value!)
 const c=canvas(img.width,img.height),t=c.getContext('2d')!
 t.drawImage(img,0,0)
 if(l.tint&&!l.shade&&!l.light&&!l.chroma&&!l.hue){t.globalCompositeOperation='source-in';t.fillStyle=l.color;t.fillRect(0,0,c.width,c.height)}
 else{
 const pixels=t.getImageData(0,0,c.width,c.height)
 adjust(pixels.data,l)
 t.putImageData(pixels,0,0)
 }
 tinted.set(key,c)
 }
 img=tinted.get(key)!
 }
 g.save();g.globalAlpha*=(l.alpha??100)/100;g.translate(l.x,l.y)
 if(l.kind!=='shape'&&l.kind!=='pattern'&&!l.id.startsWith('scan-')&&l.w<950&&l.h<950)g.scale(Math.min(1,1/aspect),Math.min(1,aspect))
 g.rotate(l.angle*Math.PI/180)
 if(img)g.drawImage(img,-l.w/2,-l.h/2,l.w,l.h)
 else if(l.kind==='shape'&&l.wash!==undefined){
 g.scale(l.w/2,l.h/2)
 const grad=l.wash===1?g.createLinearGradient(0,-1,0,1):l.wash===2?g.createLinearGradient(0,-1,0,1):g.createRadialGradient(0,0,0,0,0,1)
 grad.addColorStop(0,l.wash===1?l.color+'00':l.color)
 grad.addColorStop(.5,l.wash===1?l.color:l.color+(l.wash===2?'88':'56'))
 grad.addColorStop(1,l.color+'00');g.fillStyle=grad;g.fillRect(-1,-1,2,2)
 }
 else if(l.kind==='shape'){rect(g,l.color,-l.w/2,-l.h/2,l.w,l.h)}
 else if(l.kind==='pattern'){
 g.scale(l.w/1000,l.h/1000);g.translate(-500,-500)
 g.beginPath();g.rect(0,0,1000,1000);g.clip()
 cloth(g,{a:'#00000000',b:l.color,pattern:l.pattern??2},l.accent||l.color)
 }
 else if(l.kind==='text'){
 g.font=font(l.font,l.h);g.textAlign='center';g.textBaseline='middle';if(hasArt(l))letterArt(g,l.label,l.h,l.w,l.color,l);else{g.fillStyle=l.color;g.fillText(l.label,0,0,l.w)}
 }else{
 g.scale(l.w/100,l.h/100);g.translate(-50,-50)
 if(l.kind==='drawing'){
  if(l.symbol)g.scale(100/256,100/256)
  for(const [i,path] of JSON.parse(l.src).entries())shape(g,i===0?l.color:path.color,path.d)
 }
 if(l.kind==='speed')shape(g,l.color,'M6 84L40 21H54L22 84ZM30 84L64 21H82L49 84ZM58 84L90 21L98 84Z')
 if(l.kind==='flag'){rect(g,l.color,0,0,100,50);rect(g,'#174bd4',0,50,100,25);rect(g,'#fc3736',0,75,100,25)}
 if(l.kind==='badge'){
 for(let i=-1;i<=1;i++)star(g,50+i*20,8+Math.abs(i)*3,7,l.color)
 shape(g,'#fcfcff','M10 28L50 17L90 28L85 69Q81 86 50 99Q19 86 15 69Z')
 shape(g,'#09133d','M14 31L50 21L86 31L81 67Q77 84 50 95Q23 84 19 67Z')
 shape(g,l.color,'M19 34L50 25L81 34L77 65Q74 80 50 91Q26 80 23 65Z')
 shape(g,'#0a1c55','M24 37L50 30L76 37L72 64Q69 77 50 86Q31 77 28 64Z')
 shape(g,l.color,'M55 37L31 61H47L39 80L68 51H54L62 37Z')
 }
 }
 g.restore()
}
export const under=(l:Layer)=>l.zone==='torso'||(!l.zone&&l.id.startsWith('fabric-'))
export const loadKitFonts=(k:Kit)=>prepareFonts([k.player.font,k.number.font,k.legNumber.font,k.legName.font,...k.layers.filter(l=>l.kind==='text').map(l=>l.font)])
export async function surface(k:Kit,part:number,back:boolean,res=1200){
 await loadKitFonts(k)
 const img=await fetchImage(garment(k,part)),c=canvas(res,res),g=c.getContext('2d')!
 g.scale(res/1000,res/1000)
 if(part)shorts(g,k,back)
 else{
 cloth(g,back?k.back:k.front,k.piping)
 sleeve(g,k,false,back);sleeve(g,k,true,back)
 }
 for(const l of k.layers)if(l.part===part&&shows(l.face,back)){
 g.save()
 if(!part&&l.zone==='sleeves'){
 const edge=k.long?'M390 70 Q205 148 249 411 L205 1020 H-5V-5H390Z':'M389 64 Q213 155 228 350 L183 560 H-5V-5H390Z'
 const arms=new Path2D(edge);arms.addPath(new Path2D(edge),new DOMMatrix([-1,0,0,1,1000,0]));g.clip(arms)
 if(l.id.startsWith("scan-flat-sleeve")){
 for(const side of [0,1]){g.save();if(side){g.translate(1000,0);g.scale(-1,1)}g.beginPath();g.rect(0,0,500,1000);g.clip();g.scale(.79,k.long?1:.455);if(back)g.translate(-265,0);await graphic(g,l);g.restore()}
 g.restore();continue
 }
 }
 if(!part&&under(l))g.clip(new Path2D(k.long?'M390 70 Q205 148 249 411 L205 1020 H795 L751 411 Q795 148 610 70 L610 0 H390Z':'M389 64 Q213 155 228 350 L183 560 V1000 H817 V560 L772 350 Q787 155 611 64 V0 H389Z'))
 await graphic(g,l)
 g.restore()
 }
 if(!part)neck(g,k,back)
 text(g,part?k.legName:k.player,back,!!part);text(g,part?k.legNumber:k.number,back,!!part,true)
 // All parts share a UV atlas. The alpha mask and weave are the only photographic layers.
 g.save()
 if(back){g.translate(1000,0);g.scale(-1,1)}
 g.globalCompositeOperation='multiply'
 if(back&&!part){
 g.save();g.beginPath();g.rect(0,0,1000,1000);g.ellipse(500,20,126,110,0,0,Math.PI*2);g.clip('evenodd');g.drawImage(img,0,0,1000,1000);g.restore()
 }
 else g.drawImage(img,0,0,1000,1000)
 g.globalCompositeOperation='destination-in';g.drawImage(img,0,0,1000,1000);g.restore()
 return c
}
export async function flatKit(k:Kit,back:boolean,res=1300){
 const c=canvas(res,Math.round(res*height(k.mode)/1000)),g=c.getContext('2d')!
 g.scale(res/1000,res/1000)
 for(let part of k.mode===2?[0,1]:[k.mode]){
 const {x,y,w}=geometry(k.mode,part)
 g.drawImage(await surface(k,part,back,Math.round(res*w/1000)),x,y,w,w)
 }
 return c
}
export async function sheet(k:Kit){
 const h=height(k.mode),c=canvas(3400,Math.round(h*1.55)+380),g=c.getContext('2d')!
 const grad=g.createLinearGradient(0,0,3400,c.height);grad.addColorStop(0,'#f6f6ff');grad.addColorStop(1,'#e8e8f7');g.fillStyle=grad;g.fillRect(0,0,c.width,c.height)
 g.textAlign='center';g.fillStyle='#1d1c37';g.font=font(0,86);g.fillText(k.title,1700,130,3100)
 for(let i=0;i<2;i++){
 const face=await flatKit(k,!!i,1550)
 g.drawImage(face,75+1700*i,195);g.font=font(4,52);g.fillText(i?'ESPALDA':'FRENTE',850+1700*i,c.height-76)
 }
 return c
}
