import {canvas,image} from '../design'
// Feed the scanner a single flattened PNG. No geometry or hint map accompanies it.
export async function patternSample(){
 const shape=await image('./corta.png')
 const sheet=canvas(1520,760),out=sheet.getContext('2d')!
 for(let side=0;side<2;side++){
 const c=canvas(720,720),g=c.getContext('2d')!
 g.drawImage(shape,0,0,720,720)
 g.globalCompositeOperation='source-in';g.fillStyle='#21164d';g.fillRect(0,0,720,720)
 g.globalCompositeOperation='source-atop'
 const ink=g.createLinearGradient(0,0,0,720)
 ink.addColorStop(0,'#2ce0d0');ink.addColorStop(1,'#50f8bb')
 g.fillStyle=g.strokeStyle=ink
 for(let i=0;i<4;i++){
 const x=50+i*24
 g.lineWidth=12
 for(const s of [1,-1]){
 g.beginPath();g.moveTo(360+s*(360-x),340);g.lineTo(360+s*(155-x),135);g.stroke()
 }
 }
 for(let y=0;y<7;y++)for(let x=0;x<5;x++){
 const u=228+x*25,v=388+y*25
 g.beginPath();g.arc(side?720-u:u,v,7,0,Math.PI*2);g.fill()
 }
 for(let j=0;j<5;j++){
 const x=380+j*27
 g.fillRect(side?710-x:x,382,10,168)
 }
 for(let y=0;y<3;y++)g.fillRect(120,585+y*15,480,6)
 g.fillRect(120,642,480,32)
 g.fillStyle='#ffffff'
 g.textAlign='center'
 if(side){
 g.font='900 148px Arial';g.fillText('08',360,325)
 }else{
 g.beginPath();g.moveTo(388,152);g.lineTo(290,264);g.lineTo(353,264);g.lineTo(326,338);g.lineTo(438,214);g.lineTo(370,214);g.closePath();g.fill()
 }
 out.drawImage(c,20+side*760,20)
 }
 return new File([await new Promise<Blob>((resolve,reject)=>sheet.toBlob(b=>b?resolve(b):reject(Error('No pude generar el ejemplo.'))))],'Pulso.png',{type:'image/png'})
}
