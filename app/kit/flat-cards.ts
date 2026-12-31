import {blank,layer,type Kit} from './model'
import type {Box,Pixels} from './recognition'
import {toHex} from './sheet-layout'

export function flatCards(p:Pixels,boxes:Box[],title:string,long:boolean,encode:(a:Pixels)=>string):Kit{
 const k=blank()
 k.title=title.slice(0,48);k.long=long
 for(const [i,box] of boxes.entries()){
 const [x,y,X,Y]=box.map((n,j)=>Math.round(n*(j%2?p.height:p.width)/1000))
 const width=X-x,height=Y-y
 if(width<24||height<24)throw Error('Amplía el recuadro de la pieza.')
 const data=new Uint8ClampedArray(width*height*4)
 for(let j=0;j<height;j++)data.set(p.data.subarray(4*((y+j)*p.width+x),4*((y+j)*p.width+X)),j*width*4)
 const center=(Math.floor(height/2)*width+Math.floor(width/2))*4
 const ink=toHex(Array.from(data.slice(center,center+3)))
 const arm=i===2
 const src=encode({width,height,data})
 if(arm){k.left.a=k.right.a=k.cuffL=k.cuffR=ink}
 else k[i?'back':'front'].a=ink
 k.layers.push({...layer('image',['Frente','Espalda','Mangas'][i],0,i),src,id:arm?'scan-flat-sleeve':'scan-flat-'+i,x:500,y:500,w:arm?1000:572,h:1000,zone:arm?'sleeves':'torso',locked:true})
 }
 return k
}
