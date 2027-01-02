import {canvas} from '../design'
import {fetchImage} from './draw'
import {type PrintPDF,type PrintTile,cropFragment} from './pdf'
import type {Team} from './order'

// Separate A4 reference sheet. Never bake these marks onto the sublimation panels.
export async function identitySheet(pdf:PrintPDF,t:Team,signal:AbortSignal){
 if(!t.logo&&!t.brand&&!t.sponsor)return
 const list:PrintTile[]=[]
 for(const [i,mark] of [t.logo,t.brand].entries()){
 const title=i?'Logo del patrocinador':'Logo del equipo'
 if(!mark&&(!i||!t.sponsor))continue
 const y=140+i*1680
 const label=canvas(2140,220),ctx=label.getContext('2d')!
 ctx.fillStyle='#ffffff';ctx.fillRect(0,0,2140,220)
 ctx.fillStyle='#28165b';ctx.font='bold 78px sans-serif';ctx.fillText(mark?title:'Patrocinador',0,90)
 ctx.font='60px sans-serif';ctx.fillText(i?t.sponsor:'',0,180,2100)
 list.push({id:await pdf.tile(label),oc:pdf.group('Identificación · '+title),x:170,y,w:2140,h:220})
 if(!mark)continue
 const img=await fetchImage(mark.src)
 const c=canvas(img.width,img.height),g=c.getContext('2d')!
 g.drawImage(img,0,0)
 const data=g.getImageData(0,0,c.width,c.height).data
 const scale=Math.min(1930/c.width,1140/c.height),w=c.width*scale,h=c.height*scale,x=(2480-w)/2,top=y+260+(1140-h)/2
 const oc=pdf.group(title)
 {
 const part=await cropFragment(data,c.width,c.height,0,0)
 if(part)list.push({...await pdf.plate([part],oc,signal),x:x+part.x*scale,y:top+part.y*scale,w:part.w*scale,h:part.h*scale})
 }
 c.width=1
 }
 pdf.page(210,297,2480,3508,list,[],false,"Identidad del equipo y patrocinio")
}
