import weights from './weights.json'
import {canvas} from '../design'
// Un píxel de contexto alrededor de cada bloque evita bordes interiores en esta red 3 × 3.
export function infer(pixels:Uint8ClampedArray,w:number,h:number,block=192){
 const out=new Uint8ClampedArray(w*h*16)
 const dx=new Float32Array(8),z=new Float32Array(4)
 const offsets=[-w-1,-w,-w+1,-1,1,w-1,w,w+1]
 for(let top=0;top<h;top+=block)for(let left=0;left<w;left+=block){
 const bottom=Math.min(h,top+block),right=Math.min(w,left+block)
 for(let y=top;y<bottom;y++)for(let x=left;x<right;x++){
 const i=y*w+x
 for(let channel=0;channel<4;channel++){
 const center=pixels[4*i+channel]
 let lo=center,hi=center
 for(let j=0;j<8;j++){
 const n=x>0&&y>0&&x<w-1&&y<h-1?i+offsets[j]:w*Math.min(h-1,Math.max(0,y+Math.floor((j+(j>=4?1:0))/3)-1))+Math.min(w-1,Math.max(0,x+(j+(j>=4?1:0))%3-1))
 const c=pixels[n*4+channel]
 dx[j]=c-center;lo=Math.min(lo,c);hi=Math.max(hi,c)
 }
 z.fill(center)
 if(hi-lo>1)for(let m=0;m<weights.length;m+=12){
 let a=0
 for(let j=0;j<8;j++)a+=weights[m+j]*dx[j]
 if(a>0)for(let j=0;j<4;j++)z[j]+=weights[m+8+j]*a
 }
 for(let j=0;j<4;j++)out[4*((2*y+(j>>1))*2*w+2*x+(j&1))+channel]=Math.min(hi,Math.max(lo,z[j]))
 }
 }
 }
 return out
}
export async function enhance(image:HTMLImageElement,signal:AbortSignal){
 const w=image.naturalWidth,h=image.naturalHeight
 if(w*h>4200000)throw Error('Para la mejora local usa una imagen de hasta 4,2 megapíxeles.')
 const c=canvas(w,h),g=c.getContext('2d',{willReadFrequently:true})!
 g.drawImage(image,0,0)
 const out=canvas(w*2,h*2),ctx=out.getContext('2d')!
 for(let y=0;y<h;y+=256){
 if(signal.aborted)throw Error('Cancelado')
 const start=Math.max(0,y-1),rows=Math.min(h,y+257)-start
 const p=g.getImageData(0,start,w,rows).data
 for(let i=0;i<p.length;i+=4)for(let c=0;c<3;c++)p[i+c]*=p[i+3]/255
 const data=infer(p,w,rows)
 for(let i=0;i<data.length;i+=4)if(data[i+3])for(let c=0;c<3;c++)data[i+c]*=255/data[i+3]
 ctx.putImageData(new ImageData(data,2*w,2*rows),0,2*start,0,2*(y-start),w*2,512)
 await new Promise(r=>setTimeout(r,0))
 }
 return out
}
