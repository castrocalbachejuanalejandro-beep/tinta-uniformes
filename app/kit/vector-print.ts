import svgpath from './vendor/svgpath.js'
import {paint,type Piece} from './production'
import type {Kit} from './model'
type XY=[number,number]
const num=(n:number)=>{
 if(!Number.isFinite(n)||Math.abs(n)>1e8)throw Error('Coordenada vectorial fuera de rango')
 return String(+n.toFixed(7))
}
function rgb(color:string){
 if(!/^#[a-f0-9]{6}$/i.test(color))throw Error('Tinta no plana')
 return [1,3,5].map(i=>num(parseInt(color.slice(i,i+2),16)/255)).join(' ')
}
export function pathPDF(d:string,points?:XY[],sx=1,sy=1){
 const path=svgpath(d).abs().unshort().unarc()
 if(path.err)throw Error('Revisa el trazado SVG')
 let x=0,y=0,X=0,Y=0,result=''
 function curve(a:number,b:number,c:number,e:number,u:number,v:number){
 result+=[a,b,c,e,u,v].map(num).join(' ')+' c\n'
 if(points){
 const steps=128
 for(let i=1;i<=steps;i++){
 const t=i/steps,r=1-t
 points.push([sx*(r*r*r*x+3*r*r*t*a+3*r*t*t*c+t*t*t*u),sy*(r*r*r*y+3*r*r*t*b+3*r*t*t*e+t*t*t*v)])
 }
 }
 x=u;y=v
 }
 for(const [op,a,b,c,e,u,v] of path.segments){
 if(op==='Z'||op==='z'){result+='h\n';x=X;y=Y;continue}
 if(op==='Q'){curve(x+2*(a-x)/3,y+2*(b-y)/3,c+2*(a-c)/3,e+2*(b-e)/3,c,e);continue}
 if(op==='C'){curve(a,b,c,e,u,v);continue}
 if(!['M','L','H','V'].includes(op))throw Error('Segmento no admitido')
 if(op!=='V')x=a
 if(op!=='H')y=op==='V'?a:b
 if(op==='M'){X=x;Y=y}
 result+=num(x)+' '+num(y)+(op==='M'?' m\n':' l\n')
 points?.push([sx*x,sy*y])
 }
 return result
}
// Standard single-contour garment templates. For custom molds with bleed use
// the existing canvas stroke mask so concave or multi-path cuts stay intact.
export function outline(p:Piece,bleed:number){
 if(p.panel)return [-bleed,-bleed,p.w+2*bleed,p.h+2*bleed].map(num).join(" ")+" re\n"
 const sx=p.w/p.vw,sy=p.h/p.vh
 if(!bleed)return pathPDF(svgpath(p.d).scale(sx,sy).toString())
 if(p.custom)return ''
 const pts:XY[]=[]
 pathPDF(p.d,pts,sx,sy)
 const arr=pts.filter(([x,y],i)=>{const [a,b]=pts[(i+pts.length-1)%pts.length];return Math.hypot(x-a,y-b)>.00001})
 const normal=arr.map(([x,y],i)=>{
 const [a,b]=arr[(i+1)%arr.length],len=Math.hypot(a-x,b-y)
 return Math.atan2((x-a)/len,(b-y)/len)
 })
 let d=''
 for(let i=0;i<arr.length;i++){
 const [x,y]=arr[i],start=normal[(i+arr.length-1)%arr.length]
 const turn=Math.atan2(Math.sin(normal[i]-start),Math.cos(normal[i]-start))
 const steps=turn>0?Math.max(1,Math.ceil(turn/.055)):0
 for(let j=0;j<=steps;j++){
 const theta=start+turn*(steps?j/steps:.5),r=steps?bleed:bleed/Math.cos(turn/2)
 d+=num(x+r*Math.cos(theta))+' '+num(y+r*Math.sin(theta))+(d?' l\n':' m\n')
 }
 }
 return d+'h\n'
}
// Small vector subset of the same canvas operations used in the 100% proof.
// Gradients, photographic layers and unsupported effects stay on the tiled path.
class Paths{
 pdfPaths=true
 commands=''
 fillStyle='#000000';strokeStyle='#000000';lineWidth=1;globalAlpha=1
 stack:{fillStyle:string,strokeStyle:string,lineWidth:number,globalAlpha:number}[]=[]
 save(){this.stack.push({fillStyle:this.fillStyle,strokeStyle:this.strokeStyle,lineWidth:this.lineWidth,globalAlpha:this.globalAlpha});this.commands+='q\n'}
 restore(){Object.assign(this,this.stack.pop());this.commands+='Q\n'}
 transform(...args:number[]){this.commands+=args.map(num).join(' ')+' cm\n'}
 translate(x:number,y:number){this.transform(1,0,0,1,x,y)}
 scale(x:number,y:number){this.transform(x,0,0,y,0,0)}
 rotate(a:number){this.transform(Math.cos(a),Math.sin(a),-Math.sin(a),Math.cos(a),0,0)}
 beginPath(){}
 rect(...args:number[]){this.commands+=args.map(num).join(' ')+' re\n'}
 clip(d?:string){this.commands+=(d?pathPDF(d):'')+'W n\n'}
 fill(d?:string){
 if(this.globalAlpha!==1)this.commands+='/Opacity'+Math.round(this.globalAlpha*100)+' gs\n'
 this.commands+=rgb(this.fillStyle)+' rg\n'+(d?pathPDF(d):'')+'f\n'
 }
 stroke(d:string){if(this.globalAlpha!==1)this.commands+='/Opacity'+Math.round(this.globalAlpha*100)+' gs\n';this.commands+=rgb(this.strokeStyle)+' RG\n'+num(this.lineWidth)+' w\n'+pathPDF(d)+'S\n'}
 fillRect(...args:number[]){this.rect(...args);this.fill()}
}
export async function vectorPass(k:Kit,p:Piece,kind:string,index:number){
 const l=k.layers[index]
 if(kind==='layer'&&(!l||!(l.kind==='drawing'||l.kind==='shape'&&l.wash===undefined)))return
 if(!['base','layer','trim'].includes(kind)||kind==='trim'&&p.id>=5&&k.pants.pattern)return
 const g=new Paths()
 try{
 await paint(g as unknown as CanvasRenderingContext2D,p,k,new Map(),kind,index)
 return g.commands.includes('f\n')||g.commands.includes('S\n')?g.commands:''
 }catch{return}
}
export function impose(p:Piece,bleed:number,clip:string,form:number){
 const s=72/25.4
 let cmd=[s,0,0,-s,bleed*s,(p.h+bleed)*s].map(num).join(' ')+' cm\n'+clip+'W n\n'
 const signs=bleed?[0,-1,1]:[0]
 for(const x of signs)for(const y of signs){
 cmd+='q '+[p.w/1000*(x?-1:1),0,0,p.h/1000*(y?-1:1),x>0?2*p.w:0,y>0?2*p.h:0].map(num).join(' ')+' cm /T'+form+' Do Q\n'
 }
 return cmd
}
