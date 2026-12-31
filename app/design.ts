export const products=['Manga corta','Manga larga','Pocillo','Caja'];
export const colors=['#ffffff','#22232b','#b5a1fa','#ff735d','#ffc851','#86d6ba'];
export const names=['Blanco','Negro','Lavanda','Coral','Amarillo','Menta'];
export type Print={mark?:{src:string,lift?:boolean,where:import('./intent').Plan['where']},product:number,color:string,zone:number,size:number,x:number,y:number,src:string,ratio:number,outline:string,boost:boolean};
export const sample:Print={product:0,color:colors[0],zone:0,size:305,x:0,y:75,src:'./tigre.png',ratio:1,outline:'',boost:false};
export const zones=(p:number)=>p<2?['Frente central','Pecho izquierdo','Pecho derecho','Espalda','Manga izquierda','Manga derecha']:p===2?['Frente','Reverso']:['Frente','Reverso','Tapa'];
// Coordinates in mm. X is relative to the centre of the printable panel and Y to the indicated seam.
export function spec(p:number,z:number){
const [w,h,size,y]=p===2?[104,96,74,11]:p===3?(z===2?[200,140,104,18]:[200,160,126,17]):z>=4?[134,165,90,35]:z===3?[450,610,300,90]:z>0?[165,230,100,70]:[450,550,305,75];
const from=p>1?'el borde superior':z>=4?'la costura superior de la manga':'la base del cuello';
return {w,h,size,y,from};
}
export function place(d:Print,product:number,zone=0):Print{
 const {size,y}=spec(product,zone);
 return fit({...d,product,zone,size,y,x:0});
}
export function fit(d:Print){
 const {w,h}=spec(d.product,d.zone), clamp=(a:number,b:number)=>Math.round(Math.max(-b,Math.min(b,a)));
 const size=Math.min(Math.max(15,Math.round(d.size)),w-10,Math.floor((h-10)*d.ratio));
 return {...d,size,x:clamp(d.x,Math.floor((w-size)/2)-5),y:Math.max(5,Math.min(Math.floor(h-size/d.ratio)-5,Math.round(d.y)))};
}
export function brief(d:Print){
 const {from,w,h}=spec(d.product,d.zone);
 return {producto:products[d.product],zona:zones(d.product)[d.zone],color:d.color,ancho_mm:d.size,alto_mm:Math.round(d.size/d.ratio),distanciaSuperior_mm:d.y,origen:from,desplazamientoDelCentro_mm:d.x,ejeX:'positivo hacia la derecha del observador en la cara seleccionada',area_mm:[w,h],borde:d.outline||'ninguno',realce:d.boost,logoIntegrado:d.mark?.where||'ninguno',referencia:d.product<2?'Camiseta adulta M orientativa. Centros de pecho a 110 mm del eje del torso.':'Plantilla orientativa. Verificar con el proveedor.'};
}
export function image(src:string){return new Promise<HTMLImageElement>((ok,fail)=>{let i=new Image();i.onload=()=>ok(i);i.onerror=()=>fail(Error('No se pudo abrir la imagen. Prueba con un PNG o JPG.'));i.src=src})}
export function canvas(w:number,h:number){let c=document.createElement('canvas');c.width=w;c.height=h;return c}
export async function artwork(d:Print){
 let img=await image(d.src), c=canvas(img.width,img.height),g=c.getContext('2d')!;
 if(d.outline){
 const stroke=img.width*.012;
 for(let i=0;i<24;i++)g.drawImage(img,Math.cos(i*Math.PI/12)*stroke,Math.sin(i*Math.PI/12)*stroke);
 g.globalCompositeOperation='source-in';g.fillStyle=d.outline;g.fillRect(0,0,c.width,c.height);g.globalCompositeOperation='source-over';
 }
 if(d.boost)g.filter='saturate(1.18) contrast(1.09)';
 g.drawImage(img,0,0);
 if(d.mark){const {combine}=await import('./local');await combine(c,d.mark.src,d.mark.where,d.mark.lift)}
 return c;
}
export async function inspect(d:Print){
 const art=await artwork(d),c=canvas(160,160),g=c.getContext('2d')!;g.drawImage(art,0,0,160,160);
 const px=g.getImageData(0,0,160,160).data;
 const lum=(r:number,g:number,b:number)=>.2126*r+.7152*g+.0722*b;
 let bg=lum(...(d.color.slice(1).match(/../g)!.map(s=>parseInt(s,16)) as [number,number,number]));
 let low=0,n=0,blank=0;for(let i=0;i<px.length;i+=4){
 if(px[i+3]<100){blank++;continue}n++;if(Math.abs(lum(px[i],px[i+1],px[i+2])-bg)<55)low++;
 }
 const dpi=Math.round(art.width*25.4/d.size),def=place(d,d.product,d.zone);
 const notes:string[]=[],changes:Partial<Print>={};
 if(n===0)return {notes:['La imagen está vacía. Sube otra con elementos visibles.'],changes,dpi};
 if(low/n>.13 && !d.outline && blank>250){changes.outline=bg<130?'#fffaf2':'#221c35';notes.push('Parte del dibujo se pierde sobre el fondo. Le pondría un borde '+(bg<130?'claro':'oscuro')+' para separarlo.')}
 if(dpi<150&&d.size>35){changes.size=Math.max(Math.round(d.size*.8),Math.round(art.width*25.4/150));notes.push('Al imprimir a este tamaño puede verse pixelado. Reduciría el ancho a '+changes.size+' mm para ganar nitidez.')}
 else if(d.size<def.size*.6&&dpi>350){changes.size=def.size;notes.push('El dibujo se ve pequeño. Lo ampliaría para que se reconozca a distancia.')}
 if(d.x!==0||Math.abs(d.y-def.y)>18){changes.x=0;changes.y=def.y;notes.push('Lo centraría en la zona elegida, a '+def.y+' mm desde '+spec(d.product,d.zone).from+'.')}
 if(!notes.length&&!d.boost&&!d.mark){changes.boost=true;notes.push('La ubicación funciona bien. Daría un poco más de intensidad al color y al contraste para resaltar los detalles.')}
 if(!notes.length)notes.push('La ubicación y el contraste se ven bien. Comprueba el tamaño en una prueba de impresión antes de producir varias unidades.');
 return {notes,changes,dpi};
}
export function letterArt(text:string,variant:number){
 let c=canvas(1600,1600),g=c.getContext('2d')!;g.translate(800,800);
 const [a,b,k]=[['#ff6434','#7937eb','#191531'],['#97faca','#2662fa','#121738'],['#ffc43d','#fa3862','#481946']][variant%3];
 const words=text.toUpperCase().trim().split(/\s+/);let lines=[''];
 for(const w of words){if(lines[lines.length-1].length+w.length>13&&lines[lines.length-1])lines.push('');lines[lines.length-1]=(lines[lines.length-1]+' '+w).trim()}
 const round=(r:number,color:string)=>{g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.fillStyle=color;g.fill()};
 round(740,k);round(710,a);round(662,k);round(645,b);
 for(let i=0;i<36;i++){g.rotate(Math.PI/18);g.beginPath();g.moveTo(0,-628);g.lineTo(38,-360);g.lineTo(-38,-360);g.fillStyle=k;g.fill()}
 round(484,k);round(457,a);
 g.rotate(-.115);g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';
 const hh=Math.min(300,920/lines.length);
 lines.forEach((s,i)=>{g.font='1000 '+hh+'px "DM Sans Variable", Arial';g.lineWidth=hh*.17;g.strokeStyle=k;g.fillStyle='#fff8e6';let y=(i-(lines.length-1)/2)*hh;g.strokeText(s,0,y,1440);g.fillText(s,0,y,1440)});
 return c.toDataURL();
}