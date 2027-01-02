import srgb from './srgb.json'
// Optional Content Groups (PDF 1.6). Tiles in each group share the page's physical coordinate system.
export type PrintTile={id:number,x:number,y:number,w:number,h:number,oc?:number,commands?:string}
async function compress(bytes:Uint8Array<ArrayBuffer>){
 return new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate'))).blob()
}
export type Fragment={x:number,y:number,w:number,h:number,band:number,body:Blob}
export async function cropFragment(data:Uint8ClampedArray,w:number,h:number,x:number,y:number):Promise<Fragment|undefined>{
 let a=w,b=h,A=-1,B=-1
 for(let row=0;row<h;row++)for(let col=0,i=4*row*w+3;col<w;col++,i+=4)if(data[i]){
 a=Math.min(a,col);A=Math.max(A,col);b=Math.min(b,row);B=row
 }
 if(A<0)return
 const W=A-a+1,H=B-b+1,bytes=new Uint8Array(W*H*4)
 for(let row=b;row<=B;row++){
 const start=(row*w+a)*4
 bytes.set(data.subarray(start,start+W*4),(row-b)*W*4)
 }
 return {x:x+a,y:y+b,band:y,w:W,h:H,body:await compress(bytes)}
}
function encoder(){
 const stream=new CompressionStream('deflate'),blob=new Response(stream.readable).blob(),writer=stream.writable.getWriter()
 return {write:(data:Uint8Array<ArrayBuffer>)=>writer.write(data),finish:async()=>{await writer.close();return blob}}
}
// Stitch the individual blocks into a single lossless XObject for each
// printing layer. No rasterizer can resample or double-paint an inner edge.
export async function stitch(parts:Fragment[],signal:AbortSignal){
 const x=Math.min(...parts.map(p=>p.x)),y=Math.min(...parts.map(p=>p.y))
 const w=Math.max(...parts.map(p=>p.x+p.w))-x,h=Math.max(...parts.map(p=>p.y+p.h))-y
 const rgb=encoder(),alpha=encoder()
 let row=y,opaque=true
 for(const band of Array.from(new Set(parts.map(p=>p.band))).sort((a,b)=>a-b)){
 const strips=parts.filter(p=>p.band===band)
 const bottom=Math.max(...strips.map(p=>p.y+p.h))
 const chunks=[]
 for(const p of strips){
 if(signal.aborted)throw Error('Cancelado')
 chunks.push({...p,bytes:new Uint8Array(await new Response(p.body.stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer())})
 }
 while(row<bottom){
 if(signal.aborted)throw Error('Cancelado')
 const n=Math.min(64,bottom-row),color=new Uint8Array(n*w*3),mask=new Uint8Array(n*w)
 for(const p of chunks)for(let r=Math.max(row,p.y);r<Math.min(row+n,p.y+p.h);r++){
 let i=(r-p.y)*p.w*4,j=(r-row)*w+p.x-x
 for(let col=0;col<p.w;col++,i+=4,j++){
 mask[j]=p.bytes[i+3]
 color[j*3]=p.bytes[i];color[j*3+1]=p.bytes[i+1];color[j*3+2]=p.bytes[i+2]
 }
 }
 if(opaque&&!mask.every(v=>v===255))opaque=false
 await rgb.write(color);await alpha.write(mask)
 row+=n
 }
 }
 const bytes=await rgb.finish(),matte=await alpha.finish()
 return {x,y,w,h,bytes,mask:opaque?undefined:matte}
}
function pdfName(label:string){
 let s='feff'
 for(let i=0;i<label.length;i++)s+=label.charCodeAt(i).toString(16).padStart(4,'0')
 return '<'+s+'>'
}
export async function readEmbedded(file:Blob){
 const tail=await file.slice(-512).text()
 const match=tail.match(/%TINTA1 (\d+) (\d+)\nstartxref\n\d+\n%%EOF\s*$/)
 if(!match)throw Error('Abre un PDF por capas exportado en Tinta o el proyecto JSON.')
 const offset=Number(match[1]),length=Number(match[2])
 if(!Number.isSafeInteger(offset)||offset<8||length>180000000||offset+length>=file.size)throw Error('Proyecto adjunto inválido o demasiado grande.')
 return JSON.parse(await file.slice(offset,offset+length).text())
}
const ascii=(s:string)=>new TextEncoder().encode(s)
const number=(x:number)=>+x.toFixed(6)
export type SheetLabel={name:string,detail:string,index:number,total:number,x?:number,y?:number,width?:number}
// WinAnsi hexadecimal strings keep PDF operators and byte offsets independent of accents.
const literal=(text:string)=>'<'+Array.from(text,c=>c.charCodeAt(0)<=255?c.charCodeAt(0).toString(16).padStart(2,'0'):'3f').join('')+'>'
export const labelMM=32
function banner(l:SheetLabel,w:number,h:number){
 const x=number((l.x||0)*72/25.4),y=number(h-((l.y||0)+labelMM)*72/25.4)
 const width=l.width?number(l.width*72/25.4):w,scale=Math.min(1,width/1250)
 const num=(n:number)=>String(n).padStart(2,'0')
 const line=(pos:number,baseline:number,size:number,s:string)=>'BT /TintaBold '+number(size*scale)+' Tf '+number(pos)+' '+baseline+' Td '+literal(s)+' Tj ET\n'
 const left=number(165*scale)
 return 'q 1 0 0 1 '+x+' '+y+' cm\n0.96 0.95 1 rg 0 0 '+width+' '+number(labelMM*72/25.4)+' re f\n'+
 '0.30 0.14 0.74 rg 0 0 '+number(140*scale)+' '+number(labelMM*72/25.4)+' re f\n1 1 1 rg\n'+
 line(23*scale,54,21,'TINTA')+line(23*scale,21,22,num(l.index)+' / '+num(l.total))+
 '0.1 0.07 0.2 rg\n'+line(left,47,31,l.name)+
 '0.30 0.23 0.44 rg\n'+line(left,17,17,l.detail)+'Q\n'
}
export class PrintPDF{
 private names:string[]=[]
 private stream:BlobPart[]=[]
 private cursor=0
 private positions=[0,0,0]
 private pages:number[]=[]
 private groups:number[]=[]
 private embedded=''
 private marker=''
 private profile=0
 group(name:string){
 const id=this.object('<< /Type /OCG /Name '+pdfName(name)+' >>')
 this.groups.push(id)
 return id
 }
 attach(project:unknown){
 const body=new Blob([JSON.stringify(project)])
 if(body.size>180000000)throw Error('El proyecto supera los 180 MB. Exporta el PDF plano y guarda el JSON aparte.')
 const id=this.object('<< /Type /EmbeddedFile /Subtype /application#2Fjson /Length '+body.size+' >>',body)
 this.marker='%TINTA1 '+(this.cursor-body.size-ascii('\nendstream\nendobj\n').length)+' '+body.size+'\n'
 const spec=this.object('<< /Type /Filespec /F (Tinta.json) /EF << /F '+id+' 0 R >> >>')
 this.embedded=' /Names << /EmbeddedFiles << /Names [(Tinta.json) '+spec+' 0 R] >> >>'
 }
 private colorProfile(){
 if(!this.profile){
 const profile=new Blob([Uint8Array.from(atob(srgb),c=>c.charCodeAt(0))])
 this.profile=this.object('<< /N 3 /Alternate /DeviceRGB /Length '+profile.size+' >>',profile)
 }
 return this.profile
 }
 // All placement, resource names and graphics commands are generated here.
 // Remote clients only supply image samples.
 jpeg(w:number,h:number,bytes:Blob){
 return this.object('<< /Type /XObject /Subtype /Image /Width '+w+' /Height '+h+' /BitsPerComponent 8 /Interpolate false /Filter /DCTDecode /ColorSpace [/ICCBased '+this.colorProfile()+' 0 R] /Length '+bytes.size+' >>',bytes)
 }
 async form(commands:string){
 const states=Array.from(new Set(Array.from(commands.matchAll(/\/Opacity(\d+) gs/g),v=>Number(v[1])))).map(n=>'/Opacity'+n+' << /Type /ExtGState /CA '+(n/100)+' /ca '+(n/100)+' >>').join(' ')
 const stream=await compress(new TextEncoder().encode(commands))
 return this.object('<< /Type /XObject /Subtype /Form /FormType 1 /BBox [0 0 1000 1000] /Resources << /ExtGState << '+states+' >> /ColorSpace << /DefaultRGB [/ICCBased '+this.colorProfile()+' 0 R] >> >> /Filter /FlateDecode /Length '+stream.size+' >>',stream)
 }
 async plate(parts:Fragment[],oc:number,signal:AbortSignal):Promise<PrintTile>{
 const {x,y,w,h,bytes,mask}=await stitch(parts,signal)
 const image='<< /Type /XObject /Subtype /Image /Width '+w+' /Height '+h+' /BitsPerComponent 8 /Interpolate false /Filter /FlateDecode '
 let soft=''
 if(mask)soft=' /SMask '+this.object(image+'/ColorSpace /DeviceGray /Length '+mask.size+' >>',mask)+' 0 R'
 this.colorProfile()
 const id=this.object(image+'/ColorSpace [/ICCBased '+this.profile+' 0 R]'+soft+' /Length '+bytes.size+' >>',bytes)
 return {id,x,y,w,h,oc}
 }
 private push(b:Blob|string){
  const chunk=typeof b==='string'?ascii(b):b
  this.stream.push(chunk)
  this.cursor+=chunk instanceof Blob?chunk.size:chunk.length
 }
 constructor(){this.push('%PDF-1.6\n%Tinta\n')}
 private object(header:string,stream?:Blob,id=this.positions.length){
  this.positions[id]=this.cursor
  this.push(id+' 0 obj\n'+header)
  if(stream){this.push('\nstream\n');this.push(stream);this.push('\nendstream')}
  this.push('\nendobj\n');return id
 }
 async tile(c:HTMLCanvasElement){
  const g=c.getContext('2d')!,w=c.width,h=c.height
  const rgba=g.getImageData(0,0,w,h).data,rgb=new Uint8Array(w*h*3)
  for(let i=0,j=0;i<rgba.length;i+=4){
   const alpha=rgba[i+3]/255
   for(let k=0;k<3;k++)rgb[j++]=Math.round(255+(rgba[i+k]-255)*alpha)
  }
  const compressed=await new Response(new Blob([rgb]).stream().pipeThrough(new CompressionStream('deflate'))).blob()
  return this.object('<< /Type /XObject /Subtype /Image /Width '+w+' /Height '+h+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Interpolate false /Filter /FlateDecode /Length '+compressed.size+' >>',compressed)
 }
 page(mmW:number,mmH:number,pxW:number,pxH:number,tiles:PrintTile[],labels:SheetLabel[]=[],trim=false,bookmark=''){
  const w=number(mmW*72/25.4),h=number(mmH*72/25.4)
  const keys=tiles.map(t=>'/T'+t.id+' '+t.id+' 0 R').join(' ')
  const properties=Array.from(new Set(tiles.map(t=>t.oc).filter(Boolean))).map(id=>'/G'+id+' '+id+' 0 R').join(' ')
  const commands=tiles.map(t=>(t.oc?'/OC /G'+t.oc+' BDC\n':'')+'q '+(t.commands||[number(w*t.w/pxW),0,0,number(h*t.h/pxH),number(w*t.x/pxW),number(h*(pxH-t.y-t.h)/pxH)].join(' ')+' cm /T'+t.id+' Do ')+' Q\n'+(t.oc?'EMC\n':'')).join('')
  const artH=number(h+(trim&&labels.length?labelMM*72/25.4:0))
  const title=labels.map(l=>banner(l,w,artH)).join('')
  const font=labels.length?' /Font << /TintaBold << /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >> >>':''
  const boxes=trim&&labels.length?' /TrimBox [0 0 '+w+' '+h+'] /ArtBox [0 0 '+w+' '+h+']':''
  const content=this.object('<< /Length '+(commands.length+title.length)+' >>',new Blob([commands,title]))
  this.names.push(bookmark||labels[0]?.name||'')
  this.pages.push(this.object('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+w+' '+artH+']'+boxes+' /Resources <<'+font+' /Properties << '+properties+' >> /XObject << '+keys+' >> >> /Contents '+content+' 0 R >>'))
 }
 finish(){
  if(!this.pages.length)throw Error('Faltan las piezas.')
  this.object('<< /Type /Pages /Count '+this.pages.length+' /Kids ['+this.pages.map(i=>i+' 0 R').join(' ')+'] >>',undefined,2)
  const ids=this.groups.map(v=>v+' 0 R').join(' ')
  const layers=ids?' /OCProperties << /OCGs ['+ids+'] /D << /Name (Tinta) /BaseState /ON /Order ['+ids+'] >> >>':''
  const names=this.names.some(Boolean)?' /PageLabels << /Nums ['+this.names.map((name,i)=>i+' << /P '+pdfName(name||(i+1).toString())+' >>').join(' ')+'] >>':''
  this.object('<< /Type /Catalog /Pages 2 0 R'+names+layers+this.embedded+' /ViewerPreferences << /PrintScaling /None >> >>',undefined,1)
  const start=this.cursor
  this.push('xref\n0 '+this.positions.length+'\n0000000000 65535 f \n'+this.positions.slice(1).map(p=>String(p).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+this.positions.length+' /Root 1 0 R >>\n'+this.marker+'startxref\n'+start+'\n%%EOF\n')
  return new Blob(this.stream,{type:'application/pdf'})
 }
}
