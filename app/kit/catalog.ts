export const collections=[
 ['Esenciales','Liso','Degradado','Franjas','Horizontal','Diagonal','Geométrico','Espiga','Velocidad','Banda','Cuadros','Montañas','Olas','Galaxia','Llamas','Flores','Camuflaje','Animal print','Circuitos','Puntos','Hexágonos'],
 ['Rayas','Diplomática','Doble carril','Tricolor','Banda central','Rugby','Diagonales dobles','Escalera','Cinta cruzada','Carrera','Frecuencia','Agujas','Laterales'],
 ['Geometría','Rombos','Pata de gallo','Damero oblicuo','Triángulos','Cubos','Tejido','Aspas','Celdas','Escamas','Vichy','Arlequín','Escocia'],
 ['Fluidas','Topografía','Resonancia','Órbitas','Marea','Vórtice','Dunas','Seda','Pulso','Eclipse','Abanico','Cascada','Remolino'],
 ['Botánica','Pétalos','Trébol','Bambú','Ginkgo','Monstera','Loto','Espigas','Jardín','Paisley','Plumas','Rosetas','Palmeras'],
 ['Deporte','Ráfaga','Flechas','Relámpagos','Estrellas','Pista','Diana','Confeti','Malla','Flecos','Cruces','Píxeles','Diamante óptico']
]
export const catalog=collections.flatMap(c=>c.slice(1))
type G=CanvasRenderingContext2D
export function decoration(g:G,p:number,b:string,c:string,zoom=100,angle=0){
 g.save()
 g.translate(500,500);g.rotate(angle*Math.PI/180);g.scale(zoom/100,zoom/100);g.translate(-500,-500)
 const f=Math.floor((p-20)/12),k=(p-20)%12
 let seed=781
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 const path=(d:string,color=b,w=0)=>{const v=new Path2D(d);if(w){g.strokeStyle=color;g.lineWidth=w;g.stroke(v)}else{g.fillStyle=color;g.fill(v)}}
 const rect=(x:number,y:number,w:number,h:number,color=b)=>{g.fillStyle=color;g.fillRect(x,y,w,h)}
 const disk=(r:number,col=b,w=0)=>{g.beginPath();g.arc(0,0,r,0,Math.PI*2);if(w){g.lineWidth=w;g.strokeStyle=col;g.stroke()}else{g.fillStyle=col;g.fill()}}
 const span=Math.ceil(75000/zoom)+100
 if(f===0){
 g.translate(500,500);g.rotate(([0,0,0,0,90,36,-32,0,64,90,0,0][k])*Math.PI/180)
 const band=(x:number,w:number,col=b)=>rect(x,-span,w,2*span,col)
 if(k===3){band(-82,164);band(-104,10,c);band(94,10,c)}
 else if(k===7){for(const s of [-1,1]){g.save();g.rotate(s*.69);band(-40,80);band(48,8,c);g.restore()}}
 else if(k===11){for(const x of [-288,188]){band(x,100);band(x+35,14,c)}}
 else for(let i=-Math.ceil(span/35);i<=Math.ceil(span/35);i++){
 const x=i*[35,94,168,100,204,130,115,50,85,56,77,80][k]
 if(k===0)band(x,3)
 if(k===1||k===5){band(x,22);band(x+32,8,c)}
 if(k===2){band(x,65);band(x+65,44,c)}
 if(k===4){band(x-46,92);band(x-55,5,c);band(x+50,5,c)}
 if(k===6)band(x,9+Math.abs(i%5)*11)
 if(k===8){band(x,14);band(x+22,6);band(x+34,3,c)}
 if(k===9)band(x,22+20*Math.cos(i*.52))
 if(k===10)path('M'+x+' -1600l32 1600 -32 1600 -19 -1600Z',i%3?b:c)
 }
 }else if(f===2){
 g.translate(500,500)
 for(let i=-70;i<=70;i++){
 const col=i%8?b:c,t=i*22
 if([1,2,4,8,9,11].includes(k)){
 if(i<1)continue
 g.save()
 if(k===9){g.rotate(i*Math.PI/35);rect(50,0,span,7,col)}
 else{
 if(k===1)g.translate(50,310)
 if(k===2){g.rotate(.5);g.scale(1,.46)}
 if(k===4||k===11){g.rotate(i*(k===4?.057:.125));g.scale(1,k===4?.68:.3)}
 if(k===8)g.translate(0,Math.sin(i*.11)*165)
 disk(t,col,i%8?4:10)
 }
 g.restore()
 }else{
 let d=''
 for(let j=-span;j<=span+25;j+=19){
 const delta=[75*Math.sin(j*.009+t*.004)+36*Math.cos(j*.013-t*.003),0,0,91*Math.sin(j*.011),0,60*Math.sin(j*.006+t*.006)+j*.39,145*Math.cos(j*.004)*Math.sin(t*.004),Math.abs(Math.sin(j*.018))*98,0,0,56*Math.cos(j*.008+i*.16)][k]
 d+=(d?'L':'M')+(k===10?t+delta:j)+' '+(k===10?j:t+delta)
 }
 path(d,col,k===6?10:5)
 }
 }
 }else{
 const pitch=f===3?154:f===4&&k===6?58:94
 const lim=Math.ceil(span/pitch)
 for(let row=-lim;row<=lim;row++)for(let col=-lim;col<=lim;col++){
 g.save();g.translate(500+(col+(f===3||k===8?row%2*.5:0))*pitch,500+row*pitch)
 const alt=(row+col)%2===0
 const ink=alt?b:c
 if(f===1){
 if(k===0)path('M0 -47L47 0L0 47L-47 0Z',ink)
 if(k===1)path('M-47 0L0 -47V-24L24 -47V0L-23 47V24L-47 47Z M0 0L47 -47V0L0 47Z')
 if(k===2){g.rotate(.33);rect(-38,-38,76,76,ink)}
 if(k===3)path(alt?'M-47 47L0 -47L47 47Z':'M-47 -47L0 47L47 -47Z',ink)
 if(k===4){path('M-47 -23L0 -47L47 -23L0 0Z');path('M0 0L47 -23V24L0 47Z',c)}
 if(k===5){if(alt)g.rotate(Math.PI/2);for(let j=-40;j<48;j+=19)rect(-47,j,94,10,ink)}
 if(k===6){for(let j=0;j<4;j++){g.rotate(Math.PI/2);path('M0 0V-48L44 -32Z',ink)}}
 if(k===7){rect(-40,-40,80,80,ink);rect(-24,-24,48,48,alt?c:b)}
 if(k===8){for(let r=11;r<=94;r+=17)path('M-'+r+' 45a'+r+' '+r+' 0 0 1 '+r*2+' 0',b,6)}
 if(k===9){g.globalAlpha=.52;rect(-47,-47,47,94);rect(-47,-47,94,47)}
 if(k===10){path('M0 -47L41 0L0 47L-41 0Z',ink);path('M0 -26L24 0L0 26L-24 0Z',alt?c:b,3)}
 if(k===11){for(let i=0;i<2;i++){g.rotate(Math.PI/2);g.globalAlpha=.55;rect(-43,-48,28,96);g.globalAlpha=1;rect(10,-48,4,96,c);rect(21,-48,3,96,c)}}
 }else if(f===3){
 if(alt)g.rotate(.33);else g.rotate(-.45)
 if([0,1,5,7,10].includes(k)){
 const n=[7,3,0,0,0,5,0,11,0,0,14][k]
 if(k===7)g.scale(.5+rand()*.66,.5+rand()*.66)
 for(let j=0;j<n;j++){g.rotate(Math.PI*2/n);path(k===1?'M0 0C-70 -40 -30 -94 0 -63C31 -94 65 -40 0 0Z':k===5?'M0 0Q-45 -35 0 -80Q42 -36 0 0Z':'M0 0Q-29 -75 0 -71Q32 -72 0 0Z',j%2?b:ink);if(k===10)path('M0 -21V-58',c,4)}
 disk(k===1?10:18,c)
 }else if(k===8){path('M0 65C-96 54 -46 -29 33 -68Q15 -36 36 -10C77 27 41 72 0 65Z',ink);g.translate(0,21);disk(24,alt?c:b,7)}
 else if(k===3){path('M0 58L-64 -18Q-58 -70 -6 -55L0 -24L8 -55Q57 -68 66 -20Z',ink);for(let i=-3;i<=3;i++)path('M0 56L'+i*16+' -29',alt?c:b,2)}
 else{
 path('M0 78Q-12 -5 0 -80',ink,5)
 for(let j=0;j<6;j++){g.save();g.translate(0,54-j*21)
 for(const s of [-1,1]){g.save();g.scale(s,1)
 const d=k===2?'M0 0Q50 -14 22 -80Q9 -39 0 0Z':k===4?'M0 0Q41 14 63 -30Q22 -20 0 -9Z':k===6?'M0 0Q34 -3 33 -29Q3 -26 0 0Z':k===9?'M0 0L66 -40Q22 -37 0 -12Z':'M0 0Q51 -41 66 12Q49 -25 0 -8Z'
 path(d,ink);g.restore()}g.restore()}
 }
 }else{
 if(k===0){g.rotate(.47);rect(-5,-52,9,rand()*91+18,ink)}
 if(k===1)path('M-43 32L0 -20L43 32V6L0 -46L-43 6Z',ink)
 if(k===2)path('M12 -45L-36 10H-4L-24 45L34 -10H6L33 -45Z',ink)
 if(k===3)path('M0 -42L10 -13L40 -13L16 5L26 36L0 18L-26 36L-16 5L-40 -13L-10 -13Z',ink)
 if(k===4){if(alt)g.rotate(Math.PI/2);for(let j=14;j<96;j+=24)path('M-47 '+(j-47)+'a'+j+' '+j+' 0 0 0 '+j+' -'+j,ink,6)}
 if(k===5){disk(37,ink,7);disk(20,ink,5);disk(6,ink)}
 if(k===6){g.rotate(rand()*6);rect(-6,-17,10,31,ink)}
 if(k===7){path('M-47 -47L47 47M47 -47L-47 47',b,6);disk(10,c)}
 if(k===8)path('M-47 -47L-12 47L0 3L14 47L47 -47Z',ink)
 if(k===9){g.rotate(alt?0:.785);rect(-10,-34,20,68,ink);rect(-34,-10,68,20,ink)}
 if(k===10){for(let i=0;i<9;i++)if(rand()<.55)rect(i%3*31.4-47,Math.floor(i/3)*31.4-47,31.7,31.7,rand()<.75?b:c)}
 if(k===11){g.rotate(Math.PI/4);for(let i=12;i<70;i+=13)path('M-'+i+' -'+i+'h'+2*i+'v'+2*i+'h-'+2*i+'Z',ink,4)}
 }
 g.restore()
 }
 }
 g.restore()
}
