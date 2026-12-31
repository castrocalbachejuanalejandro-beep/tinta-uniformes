import type {Fabric} from './model'
export function motif(g:CanvasRenderingContext2D,{a,b,pattern:p}:Fabric,accent:string){
 const alpha=g.globalAlpha
 let seed=1127
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 const circle=(x:number,y:number,r:number,c:string)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()}
 const fill=(d:string,c:string)=>{g.fillStyle=c;g.fill(new Path2D(d))}
 const line=(d:string,c:string,w:number)=>{g.lineWidth=w;g.strokeStyle=c;g.stroke(new Path2D(d))}
 const grad=g.createLinearGradient(0,130,70,940)
 grad.addColorStop(0,a);grad.addColorStop(1,b)
 if([10,11,12,13,17,18].includes(p)){g.fillStyle=grad;g.fillRect(0,0,1000,1000)}
 if(p===10){
  g.save();g.beginPath();g.arc(555,579,169,0,Math.PI*2);g.clip()
  g.fillStyle=accent;for(let y=410;y<755;y+=22)g.fillRect(360,y,380,Math.max(4,23-(y-410)/17));g.restore()
  for(let i=0;i<4;i++){
   let d='M-40 1000'
   const start=485+135*i
   for(let x=-40;x<1150;x+=145){
    const y=start+130*rand(),top=y-145*rand()
    d+='L'+x+' '+y+'l30 -22 17 6 L'+(x+75)+' '+top+'l18 35 5 -8 '
   }
   g.globalAlpha=alpha*(.56+i*.14)
   fill(d+'L1200 1100Z',i%2?b:a);line(d,accent,i===0?5:2)
  }
 }else if(p===11){
  for(let i=0;i<82;i++){
   const y=108+i*13,x=Math.sin(i*.064)*180
   g.globalAlpha=alpha*(.18+.7*Math.pow(Math.sin(i*.13),2))
   line('M-30 '+y+' Q'+(x+245)+' '+(y-242)+' 515 '+(y-23)+' T1050 '+(y-80),i%13===0?accent:i<38?b:a,i%13===0?7:3.8)
  }
 }else if(p===12){
  const h=g.createRadialGradient(500,500,82,500,500,388)
  h.addColorStop(0,b);h.addColorStop(1,b+'00')
  g.save();g.translate(500,510);g.rotate(-.72);g.scale(1.8,.55);g.fillStyle=h;g.fillRect(-500,-500,1000,1000);g.restore()
  for(let i=0;i<970;i++){
   const x=rand()*1000,y=rand()*1000,r=.5+rand()**4*3
   g.globalAlpha=alpha*(.34+rand()*.66);circle(x,y,r,i%4?'#ffffff':accent)
   if(i%22===0)fill('M'+x+' '+y+'m0 -13l2 11 7 2 -7 2 -2 13 -2 -13 -7 -2 7 -2Z','#ffffff')
  }
  g.globalAlpha=alpha*(1);circle(617,636,120,accent);circle(596,601,127,a)
  line('M410 800Q324 791 554 650 M708 589Q928 517 674 686Q480 807 410 800',accent,7)
 }else if(p===13){
  for(let j=0;j<3;j++)for(let x=-140;x<1000;x+=120){
   g.save();g.translate(x,1040);g.scale(1,(.68+rand()*.52)*(1-j*.27))
   fill('M0 0C135 -178 -64 -227 111 -403Q85 -281 143 -268C104 -449 321 -456 221 -723C423 -471 182 -360 237 -129L200 0Z',[b,accent,a][j]);g.restore()
  }
 }else if(p===14||p===15||p===16){
  for(let y=-40;y<1160;y+=p===14?163:80)for(let x=-90;x<1100;x+=p===14?138:87){
   g.save();g.translate(x+rand()*70,y+rand()*69);g.rotate(rand()*6.28)
   const s=.54+rand()*.73;g.scale(s,s)
   if(p===14){
    for(let j=0;j<8;j++){g.rotate(Math.PI/4);fill('M0 0C-51 -52 43 -106 26 -38Q20 -12 0 0Z',b);line('M1 -5L12 -41',accent,2)}
    circle(0,0,15,accent);circle(0,0,8,a)
   }else if(p===15){
    g.globalAlpha=alpha*(.4+rand()*.6);g.scale(2,1.6)
    fill('M-60 5l25 -33 20 9 19 -31 33 4 21 34 -15 12 -6 34 -41 -7 -23 15Z',rand()<.27?accent:rand()<.22?a:b)
   }else{
    fill('M-32 -3Q-37 -41 11 -31Q52 -2 15 21Q-15 19 -32 -3Z',b)
    line('M-21 18Q-54 -20 -11 -33 M13 -31Q55 -10 20 22',accent,11)
   }
   g.restore()
  }
 }else if(p===17){
  for(let j=0;j<2;j++){
   if(j){g.translate(1000,1000);g.rotate(Math.PI)}
   for(let i=0;i<20;i++){
    const x=i*22+75,y=135+rand()*570
    g.globalAlpha=alpha*(i%4?.43:.98)
    line('M'+x+' 0V'+(y-100)+'l-100 100v110',accent,i%4?2:5)
    circle(x-100,y+110,8,accent);circle(x-100,y+110,4,a)
   }
  }
 }else if(p===18||p===19){
  for(let i=0;i<46;i++)for(let j=0;j<45;j++){
   const d=p===18?26:68,x=(i+.5*(j%2))*d,y=j*d*.866
   if(y>1050||x>1050)continue
   g.globalAlpha=alpha*(.28+.72*Math.abs(Math.cos(.004*x+.006*y)))
   if(p===18)circle(x,y,2+10*(1+Math.sin(x*.006+y*.009))/2,accent)
   else{const path='M'+x+' '+(y-39.25)+'l34 19.63v39.25l-34 19.63 -34 -19.63v-39.25Z';if(rand()<.46)fill(path,b);line(path,accent,2)}
  }
 }
}
