import toLab from './vendor/culori/src/oklab/convertRgbToOklab.js'
import toRgb from './vendor/culori/src/oklab/convertOklabToRgb.js'
import type {Layer} from './model'

const lab=(r:number,g:number,b:number)=>toLab({r:r/255,g:g/255,b:b/255})
const hex=(s:string)=>lab(parseInt(s.slice(1,3),16),parseInt(s.slice(3,5),16),parseInt(s.slice(5),16))
const byte=(v:number)=>Math.min(255,Math.max(0,Math.round(255*v)))
export function adjust(data:Uint8ClampedArray,layer:Partial<Layer>){
 const angle=(layer.hue||0)*Math.PI/180,cos=Math.cos(angle),sin=Math.sin(angle)
 const saturation=1+(layer.chroma||0)*.01,light=(layer.light||0)*.006,contrast=1+(layer.contrast||0)*.01
 const target=layer.tint&&layer.color?hex(layer.color):null
 let pivot=.5
 if(target&&layer.shade){
 let r=0,g=0,b=0,n=0
 for(let i=0;i<data.length;i+=4){
 const a=data[i+3]
 r+=data[i]*a;g+=data[i+1]*a;b+=data[i+2]*a;n+=a
 }
 if(n)pivot=lab(r/n,g/n,b/n).l
 }
 const lut=new Map<number,number>()
 for(let i=0;i<data.length;i+=4){
 if(!data[i+3])continue
 const key=data[i]*65536+data[i+1]*256+data[i+2]
 let packed=lut.get(key)
 if(packed===undefined){
 const raw=lab(data[i],data[i+1],data[i+2]),{a,b}=target||raw
 const l=target?target.l+(layer.shade?(raw.l-pivot)*contrast:0):.5+(raw.l-.5)*contrast
 const rgb=toRgb({l:Math.min(1,Math.max(0,l+light)),a:(a*cos-b*sin)*saturation,b:(a*sin+b*cos)*saturation})
 packed=byte(rgb.r)*65536+byte(rgb.g)*256+byte(rgb.b)
 if(lut.size<65536)lut.set(key,packed)
 }
 data[i]=packed>>16;data[i+1]=(packed>>8)&255;data[i+2]=packed&255
 }
}
