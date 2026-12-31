import {canvas} from '../design'
import {loadKitFonts,fetchImage} from './draw'
import {enhance} from './detail'
import {masters,paint,pieces,type Piece} from './production'
import {plates} from './plates'
import type {Kit} from './model'

export const width=Math.round(650*300/25.4),height=Math.round(800*300/25.4)
const ppm=Math.round(300/.0254)
const encoder=new TextEncoder()
const table=Uint32Array.from({length:256},(_,n)=>{
 for(let i=0;i<8;i++)n=(n>>>1)^((n&1)?0xedb88320:0)
 return n
})
function crc(data:Uint8Array,start=0xffffffff){
 let c=start
 for(let i=0;i<data.length;i++)c=(c>>>8)^table[(c^data[i])&255]
 return c
}
function u32(v:number){return Uint8Array.of(v>>>24,v>>>16,v>>>8,v)}
function chunk(name:string,data:Uint8Array<ArrayBuffer>){
 const tag=encoder.encode(name)
 return new Blob([u32(data.length),tag,data,u32(~crc(data,crc(tag)))])
}
type Progress=(s:string)=>void
type Assets=Map<string,HTMLCanvasElement>
export async function prepare(k:Kit,signal:AbortSignal,say:Progress,boost=false){
 await loadKitFonts(k)
 const assets:Assets=new Map()
 if(boost)for(const l of k.layers){
 if(l.hidden||l.kind!=='image'||assets.has(l.id))continue
 if(signal.aborted)throw Error('Cancelado')
 const source=await fetchImage(l.src)
 if(source.width*source.height>4200000)continue
 say('Mejorando '+l.label)
 assets.set(l.id,await enhance(source,signal))
 }
 return assets
}
// A single zlib stream spans all strips. No per-strip resampling or independent image generation.
export async function masterPNG(k:Kit,p:Piece,assets:Assets,signal:AbortSignal,say:Progress){
 if(!p.master)throw Error('Elige un panel de 65 × 80 cm.')
 const stream=new CompressionStream('deflate'),writer=stream.writable.getWriter()
 const compressed=new Response(stream.readable).arrayBuffer()
 const pad=4,rows=256,c=canvas(width+pad*2,rows+pad*2),g=c.getContext('2d',{willReadFrequently:true})!
 try{
 for(let y=0;y<height;y+=rows){
 if(signal.aborted)throw Error('Cancelado')
 say(p.name+' · '+Math.floor(100*y/height)+' %')
 const h=Math.min(rows,height-y)
 g.save();g.fillStyle='#ffffff';g.fillRect(0,0,c.width,c.height)
 g.setTransform(width/1000,0,0,height/1000,pad,pad-y)
 g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high'
 await paint(g,p,k,assets)
 g.restore()
 const pixels=g.getImageData(pad,pad,width,h).data
 const data=new Uint8Array((width*3+1)*h)
 let a=0,b=0
 for(let row=0;row<h;row++){
 data[b++]=1
 let r=0,green=0,blue=0
 for(let x=0;x<width;x++,a+=4){
 data[b++]=pixels[a]-r;data[b++]=pixels[a+1]-green;data[b++]=pixels[a+2]-blue
 r=pixels[a];green=pixels[a+1];blue=pixels[a+2]
 }
 }
 await writer.write(data)
 await new Promise(resolve=>setTimeout(resolve,0))
 }
 await writer.close()
 const bytes=new Uint8Array(await compressed)
 return new Blob([Uint8Array.of(137,80,78,71,13,10,26,10),chunk('IHDR',Uint8Array.of(...u32(width),...u32(height),8,2,0,0,0)),chunk('sRGB',Uint8Array.of(0)),chunk('pHYs',Uint8Array.of(...u32(ppm),...u32(ppm),1)),chunk('IDAT',bytes),chunk('IEND',new Uint8Array())],{type:'image/png'})
 }catch(e){await writer.abort().catch(()=>{});await compressed.catch(()=>{});throw e}
 finally{c.width=1}
}
export async function masterPDF(k:Kit,signal:AbortSignal,say:Progress,boost=false,branding?:import("./order").Team,clean=false){
 const opt={clean,size:2,bleed:0,dpi:300,grid:1,detail:32,master:true,rectangular:true,board:false,selected:masters(k).map(p=>p.id),list:pieces(k),boost:[] as string[]}
 if(boost)for(const l of k.layers)if(l.kind==='image'&&!l.hidden){
 const img=await fetchImage(l.src)
 if(img.width*img.height<=4200000)opt.boost.push(l.id)
 }
 return (await plates(k,opt,signal,say,undefined,branding)).file
}
// Store compressed PNGs as-is, UTF-8 filenames and no extra copies of the whole archive.
export class Pack{
 private files:BlobPart[]=[]
 private directory:Blob[]=[]
 private size=0
 async add(path:string,file:Blob){
 const name=encoder.encode(path),n=file.size
 if(this.size+n>3900000000||this.directory.length>=65000)throw Error('El paquete es demasiado grande. Exporta una persona por vez.')
 let c=0xffffffff
 for(let at=0;at<n;at+=1048576)c=crc(new Uint8Array(await file.slice(at,at+1048576).arrayBuffer()),c)
 const le=(v:number)=>u32(v).reverse(),short=(v:number)=>Uint8Array.of(v,v>>>8)
 const data=new Blob([short(20),short(2048),short(0),short(0),short(33),le(~c),le(n),le(n),short(name.length),short(0)])
 const header=new Blob([le(0x04034b50),data,name])
 this.files.push(header,file)
 this.directory.push(new Blob([le(0x02014b50),short(20),data,new Uint8Array(10),le(this.size),name]))
 this.size+=header.size+n
 }
 finish(){
 const n=this.directory.length,dir=new Blob(this.directory),tail=new Uint8Array(22),view=new DataView(tail.buffer)
 view.setUint32(0,0x06054b50,true);view.setUint16(8,n,true);view.setUint16(10,n,true)
 view.setUint32(12,dir.size,true);view.setUint32(16,this.size,true)
 return new Blob([...this.files,dir,tail],{type:'application/zip'})
 }
}
