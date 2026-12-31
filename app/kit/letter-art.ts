import type {Effects} from './model'
import sports from './sports-fonts.json'
export const hasArt=(s:Effects)=>!!(s.curve||s.tracking||s.outlineSize||s.fade||s.glow)
// A stroked halo in design coordinates stays the same physical size on
// every tile. Canvas shadowBlur is in device pixels and would clip at seams.
export function letterArt(g:CanvasRenderingContext2D,value:string,size:number,limit:number,color:string,e:Effects,edge?:string,second?:string,shadow?:string){
 if(!value)return
 g.save()
 g.lineJoin='round';g.textAlign='center';g.textBaseline='middle'
 const letters=Array.from(value.normalize('NFC')),spacing=(e.tracking||0)*size/100
 const widths=letters.map(v=>g.measureText(v).width)
 const total=Math.max(1,widths.reduce((a,b)=>a+b,0)+(letters.length-1)*spacing)
 const bend=(e.curve||0)*Math.PI/100,scale=Math.min(1,limit/total)
 const fill=e.fade?g.createLinearGradient(0,-size*.41,0,size*.41):color
 if(typeof fill!=='string'){fill.addColorStop(0,color);fill.addColorStop(1,e.fade!)}
 function pass(ink:string|CanvasGradient,width=0,offset=0){
 g.save();g.translate(offset,offset)
 g.fillStyle=ink;g.strokeStyle=ink;g.lineWidth=width||1
 if(!bend&&!spacing){
 if(width)g.strokeText(value,0,0,limit);else g.fillText(value,0,0,limit)
 }else{
 let cursor=-total/2
 for(let i=0;i<letters.length;i++){
 const mid=cursor+widths[i]/2,angle=bend*mid/total
 g.save()
 if(!bend)g.translate(mid*scale,0)
 else{
 const radius=total*scale/bend
 g.translate(radius*Math.sin(angle),radius*(Math.cos(bend/2)-Math.cos(angle)))
 g.rotate(angle)
 }
 g.scale(scale,1)
 if(width)g.strokeText(letters[i],0,0);else g.fillText(letters[i],0,0)
 g.restore();cursor+=widths[i]+spacing
 }
 }
 g.restore()
 }
 if(e.glow){
 g.save()
 const a=g.globalAlpha
 for(let i=10;i>0;i--){g.globalAlpha=a*(.025+.016*(10-i));pass(e.glowColor||color,size*(.02+i*e.glow*.00062))}
 g.restore()
 }
 if(shadow)pass(shadow,0,size*.05)
 if(second)pass(second,size*(.089+(e.outlineSize||0)/100))
 if(edge||e.outlineSize)pass(e.strokeColor||edge||'#14132c',size*(e.outlineSize||5)/100)
 pass(fill)
 g.restore()
}
export async function prepareFonts(ids:number[]){
 if(typeof document==='undefined'||!document.fonts)return
 await Promise.all(Array.from(new Set(ids)).filter(i=>sports[i-5]).map(i=>document.fonts.load('32px "'+sports[i-5]+'"')))
}
