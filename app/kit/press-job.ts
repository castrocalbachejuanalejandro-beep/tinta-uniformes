import {type Kit,layer} from './model'
import {type Team} from './order'
import {PrintPDF,type PrintTile} from './pdf'
import {passes,sheetLabel} from './plates'
import {masters,pieces,paint,type Piece} from './production'
import {vectorPass,impose,outline} from './vector-print'
import {canvas} from '../design'
import {fetchImage,graphic} from './draw'
import {prepare,width,height} from './master'

// Reconstruct the original colour field before interpolation. Fractional
// coverage of independent colour masks would otherwise expose dark seams.
// This is only a rendering copy. The PDF attachment retains every source layer.
export async function composite(k:Kit){
 const layers:Kit['layers']=[]
 const scan=(l:Kit['layers'][number])=>l.kind==='image'&&l.id.startsWith('scan-rect-')&&!l.hidden&&!l.angle
 for(let i=0;i<k.layers.length;){
 const l=k.layers[i]
 if(!scan(l)){layers.push(l);i++;continue}
 let end=i+1
 while(end<k.layers.length&&scan(k.layers[end])&&k.layers[end].face===l.face&&k.layers[end].part===l.part)end++
 const block=k.layers.slice(i,end);i=end
 if(block.length<2){layers.push(l);continue}
 const imgs=await Promise.all(block.map(v=>fetchImage(v.src)))
 const n=Math.min(3200,Math.round(Math.max(...imgs.map((v,j)=>Math.min(v.width*1000/block[j].w,v.height*1000/block[j].h)))))
 const c=canvas(n,n),g=c.getContext('2d')!
 g.imageSmoothingEnabled=false;g.scale(n/1000,n/1000)
 for(const v of block)await graphic(g,v)
 layers.push({...layer('image','Ilustración · color continuo',l.part,l.face),zone:'all',id:l.id,src:c.toDataURL(),x:500,y:500,w:1000,h:1000})
 c.width=1
 }
 return {...k,layers}
}

const step=768,pad=16
const bands=Array.from({length:Math.ceil(height/step)},(_,i)=>({y:i*step,h:Math.min(step,height-i*step)}))
const field=(p:Piece,y:number)=>'p'+p.id+'-'+y
async function plan(k:Kit,p:Piece){
 const layers=passes(k,p)
 const commands=await Promise.all(layers.map(v=>vectorPass(k,p,v.kind,v.index)))
 let last=-1
 commands.forEach((v,i)=>{if(v===undefined)last=i})
 return {commands,layers,last}
}
function jpeg(c:HTMLCanvasElement,quality:number){
 return new Promise<Blob>((yes,no)=>c.toBlob(b=>b?yes(b):no(Error('No se pudo preparar una banda de impresión.')),'image/jpeg',quality))
}
type Entry=[string,Blob]
export async function rasterJob(k:Kit,signal:AbortSignal,say:(s:string)=>void){
 const parts:Entry[]=[]
 const work=await composite(k)
 const assets=await prepare(work,signal,say,true)
 const stop=()=>{if(signal.aborted)throw Error('Cancelado')}
 for(const p of masters(work)){
 stop()
 const {layers,last}=await plan(work,p)
 if(last<0)continue
 // The colour plane ends at the last photographic/unsupported effect.
 // Later curves (including measured piping) remain independent PDF paths.
 const c=canvas(width+2*pad,step+2*pad),g=c.getContext('2d')!
 try{
 for(const {y,h} of bands){
 stop();say(p.name+' · '+Math.round((y+h)*100/height)+' %')
 if(c.height!==h+pad*2)c.height=h+pad*2
 g.fillStyle='#ffffff';g.fillRect(0,0,c.width,c.height)
 g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high'
 // Cells share a global transform and overlap. Only the central samples of
 // each band are printed. Aligned 16px halos keep the same JPEG block grid.
 for(let x=0;x<width;x+=1024){
 const end=Math.min(width,x+1024)
 g.save();g.beginPath();g.rect(x?x+pad:0,0,end-x+(x?0:pad)+(end===width?pad:0),c.height);g.clip()
 g.setTransform(width/1000,0,0,height/1000,pad,pad-y)
 for(const v of layers.slice(0,last+1)){
 g.save();await paint(g,p,work,assets,v.kind,v.index);g.restore()
 }
 g.restore()
 }
 const blob=await jpeg(c,.985)
 parts.push([field(p,y),blob])
 await new Promise(r=>setTimeout(r,0))
 }
 }finally{c.width=1}
 }
 stop()
 return parts
}
export async function packet(data:string,parts:Entry[],t:Team){
 const form=new FormData()
 form.append('pedido',data)
 let size=new Blob([data]).size
 for(const [key,blob] of parts){size+=blob.size;form.append(key,blob,key+'.jpg')}
 for(const [j,v] of [t.logo,t.brand].entries())if(v){
 const img=await fetchImage(v.src),scale=Math.min(1,1930/img.width,1140/img.height)
 const w=Math.max(1,Math.round(img.width*scale)),h=Math.max(1,Math.round(img.height*scale))
 const c=canvas(w,h),g=c.getContext('2d')!
 g.fillStyle='white';g.fillRect(0,0,w,h);g.imageSmoothingQuality='high';g.drawImage(img,0,0,w,h)
 const mark=await jpeg(c,1)
 form.append('marca'+j,mark,'logo.jpg');size+=mark.size;c.width=1
 }
 if(size>46000000)throw Error('El arte supera 46 MB. Usa paneles de origen más ligeros.')
 return form
}
// Accept only an image, never PDF objects, PDF operators or client layout.
async function photo(form:FormData,key:string,pdf:PrintPDF,expect?:number[]){
 const blob=form.get(key)
 if(!(blob instanceof Blob)||blob.size<80||blob.size>9000000)throw Error('Falta la imagen '+key)
 const bytes=new Uint8Array(await blob.slice(0,65536).arrayBuffer())
 const tail=new Uint8Array(await blob.slice(-2).arrayBuffer())
 if(bytes[0]!==255||bytes[1]!==216||tail[0]!==255||tail[1]!==217)throw Error('Imagen incompleta')
 const word=(i:number)=>bytes[i]*256+bytes[i+1]
 for(let i=2;i<bytes.length-10&&bytes[i]===255;){
 const tag=bytes[i+1],len=word(i+2)
 if(len<2)break
 if(tag===192||tag===194){
 const h=word(i+5),w=word(i+7)
 if(bytes[i+4]!==8||bytes[i+9]!==3||!w||!h||(expect?w!==expect[0]||h!==expect[1]:w>1930||h>1140))break
 return {id:pdf.jpeg(w,h,blob),w,h}
 }
 i+=len+2
 }
 throw Error('Dimensiones no válidas')
}
export async function assemble(k:Kit,t:Team,form:FormData){
 const pdf=new PrintPDF(),panels=masters(k),marks=!!(t.logo||t.brand||t.sponsor)
 const total=panels.length+Number(marks)
 for(const [index,p] of panels.entries()){
 const images:PrintTile[]=[],{commands,layers,last}=await plan(k,p)
 const clip=outline(p,0)
 if(last>=0){
 const oc=pdf.group(p.name+' · Ilustración y textura')
 const sx=650*72/25.4/width,sy=800*72/25.4/height
 for(const {y,h} of bands){
 const {id}=await photo(form,field(p,y),pdf,[width+2*pad,h+2*pad])
 // A shared clipping boundary prevents visible hairlines between strips.
 const matrix=[(width+2*pad)*sx,0,0,(h+2*pad)*sy,-pad*sx,(height-y-h-pad)*sy].map(x=>x.toFixed(7)).join(' ')
 const cut=[0,(height-y-h)*sy,width*sx,h*sy].map(x=>x.toFixed(7)).join(' ')
 images.push({id,x:0,y,w:width,h,oc,commands:cut+' re W n '+matrix+' cm /T'+id+' Do'})
 }
 }
 for(let j=last+1;j<layers.length;j++){
 const curve=commands[j]
 if(!curve)continue
 const id=await pdf.form(curve),oc=pdf.group(p.name+' · '+layers[j].name)
 images.push({id,x:0,y:0,w:width,h:height,oc,commands:impose(p,0,clip,id)})
 }
 if(!images.length)throw Error('Panel vacío')
 const title=sheetLabel(k,p,index+1,total)
 pdf.page(650,800,width,height,images,[title],true,title.name)
 }
 if(marks){
 const list:PrintTile[]=[]
 for(const [j,mark] of [t.logo,t.brand].entries())if(mark){
 const {id,w,h}=await photo(form,'marca'+j,pdf)
 list.push({oc:pdf.group(j?'Patrocinador':'Equipo'),id,w,h,x:(2480-w)/2,y:390+1690*j+(1140-h)/2})
 }
 pdf.page(210,297,2480,3508,list,[{name:'Logo del equipo',detail:t.logo?'Equipo':'Sin archivo',index:total,total},{name:'Patrocinador',detail:t.sponsor||(t.brand?'Logo del patrocinador':'Sin archivo'),index:total,total,y:143}],false,'Identidad y patrocinio')
 }
 pdf.attach({format:'tinta-press-1',kit:k,press:{size:2,bleed:0,dpi:300,grid:1,boost:[],master:true,rectangular:true,board:false,detail:32,selected:panels.map(p=>p.id),list:pieces(k)}})
 return pdf.finish()
}
