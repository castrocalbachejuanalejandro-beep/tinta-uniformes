import {blank,layer,type Kit} from './model'
export const bridgePrompt='Camiseta blanca con ondas azules y semitonos, puente de Calicanto sobre el río, montañas y mangas azules. Espalda libre para el patrocinador.'
export function calicanto():Kit{
 const k=blank(),blue='#0071ce',sky='#00a7ed',light='#77d5ff',ink='#003a79',white='#ffffff'
 k.title='Calicanto · Río azul'
 k.left.a=k.right.a=blue;k.cuffL=k.cuffR=white;k.piping=blue
 function add(label:string,face:number,color:string,d:string,zone='torso'){
 k.layers.push({...layer('drawing',label,0,face),id:'cal-'+k.layers.length,x:500,y:500,w:zone==='torso'?572:1000,h:1000,zone,color,src:JSON.stringify([{color,d}])})
 }
 function dots(x:number,y:number,dx:number,dy:number){
 let d=''
 for(let i=0;i<14;i++)for(let j=0;j<12-i*.72;j++){
 const r=+(.89-.037*i-.036*j).toFixed(2),cx=+(x+dx*(i*2.3+j*.72)).toFixed(2),cy=+(y+dy*(j*1.56-i*.32)).toFixed(2)
 const ry=+(r*(y===9?1.32:.74)).toFixed(2)
 d+='M'+cx+' '+cy+'a'+r+' '+ry+' 0 1 1 '+(2*r)+' 0a'+r+' '+ry+' 0 1 1 '+(-2*r)+' 0Z'
 }
 return d
 }
 add('Cielo de la cordillera',0,light,'M0 60L22 54L27 55L38 51L47 53L57 50L61 51L72 48L80 50L97 44L100 43V74H0Z')
 add('Cumbres',0,sky,'M0 63L20 58L35 54L42 56L59 51L66 53L85 48L100 51V70H0ZM35 54L31 56L36 55L41 56ZM59 51L57 52.6L61 52.5Z')
 add('Sierras del valle',0,blue,'M0 69L26 62L35 64L45 60L52 63L60 59L66 61L78 56L100 54V72H0Z')
 add('Río',0,light,'M0 68H100V100H0Z')
 let waves=''
 for(let j=0;j<19;j++){
 const x=42+Math.sin(j*.6)*6,y=69+j*1.6
 waves+='M'+(x-19+j*.55)+' '+y+'l18 .32 -4 .28 17 .17 -22 .44 -5 -.23 5 -.38Z'
 }
 add('Reflejos del río',0,white,waves)
 add('Orilla',0,blue,'M0 64L24 66L35 66.5L47 68L20 68.6L41 69.4L26 70L36 71L28 72L34 72.4L21 73L18 85H0ZM100 58L69 65L57 67L77 68L61 69L84 69V76H100Z')
 let rail=''
 for(let i=0;i<43;i++)rail+='M'+(8+2*i)+' '+(56.8-i*.155)+'h.55v2h-.55Z'
 add('Puente · piedra',0,ink,'M7 58.5L96 51.6V65H91C90 50 69 53 67 67H62C59 52 36 55 34 68H29C27 57 13 58 10 68H7ZM8 56.6L95 49.85V50.5L8 57.2Z'+rail+'M29 57V55H30V53H32V55H34V68H29ZM62 55V52H63V50H66V52H67V67H62Z')
 add('Puente · luz en los arcos',0,white,'M10 59L93 52.6V53.3L10 59.6ZM30 56H33V58H30ZM30 60H33V67H30ZM63 53H66V55H63ZM63 57H66V66H63ZM34 66Q42 49 61 62Q43 51 34 66ZM68 62Q76 48 90 56Q77 50 68 62Z')
 add('Corriente superior',0,blue,'M0 0H78C66 16 21 16 12 35C6 48 21 60 0 75Z')
 add('Brillo superior',0,sky,'M0 8Q29 6 42 0H49Q36 10 0 20ZM0 72C17 56 5 45 9 40Q6 58 0 63Z')
 add('Abertura del hombro',0,white,'M0 32C19 14 54 18 69 0H72C59 18 24 17 0 36ZM6 42Q17 24 49 19Q24 25 6 42Z')
 add('Ribera blanca',0,white,'M0 49C40 78 15 73 4 100H100V51C86 82 40 70 25 100H0Z')
 add('Ola inferior',0,blue,'M100 50C85 82 42 74 33 100H41C54 76 86 82 100 60ZM100 65C87 80 71 82 58 100H100ZM0 78Q22 64 4 51Q16 69 0 72Z')
 add('Ráfaga inferior',0,sky,'M100 61Q95 73 73 81Q88 74 100 61ZM100 73Q94 89 76 100H58Q85 81 100 73ZM0 100V88Q17 78 13 65Q21 76 5 100Z')
 add('Semitono de pecho',0,sky,dots(98,2,-1,1)+dots(1,98,1,-1))
 add('Espalda · diagonales',1,blue,'M0 0H38Q8 12 0 40ZM100 0H56Q84 10 100 37ZM0 28Q24 64 0 87ZM100 31C92 76 23 82 12 100H35Q43 88 72 76Q89 68 100 53ZM100 54Q94 75 57 100H100Z')
 add('Espalda · luz',1,sky,'M0 4L16 0H35Q9 15 0 32ZM0 46Q15 62 0 78ZM100 58Q88 79 60 100H73Q92 81 100 58ZM100 1H74L100 9Z')
 add('Espalda · cintas',1,white,'M0 19Q8 7 29 0H32Q13 8 0 23ZM100 48C86 81 34 84 24 100H21C36 81 86 79 100 48Z')
 add('Semitono de espalda',1,light,dots(92,12,-1,1)+dots(3,95,1,-1))
 add('Mangas · cinta',2,white,'M0 37H100V38H0ZM0 39H100V40H0Z','sleeves')
 add('Mangas · destellos',2,light,dots(0,9,1,1)+dots(99,9,-1,1),'sleeves')
 return k
}
export function fullCalicanto():Kit{
 const k=calicanto()
 k.mode=2;k.pants.a=k.legL=k.legR='#0066bf';k.stripes=false;k.belt='#003a79';k.hem='#fffFFF'
const layers:[string,string,number,string][]=[
 ['Niebla', '#00cfff',55,'M0 20Q50 69 100 20V40Q50 75 0 40Z'],
 ['Sombra','#003a79',44,'M0 0H100V35C73 54 47 76 0 37Z'],
 ['Franja exterior','#ffffff',100,'M0 18Q13 48 41 57Q10 50 0 34ZM100 18Q87 48 59 57Q90 50 100 34Z'],
 ['Reflejo','#65d9ff',78,'M0 44Q21 65 45 60Q24 69 0 51ZM100 44Q79 65 55 60Q76 69 100 51Z'],
 ['Franja inferior','#ffffff',100,'M0 86Q27 90 50 89Q73 90 100 86V87Q75 92 50 90Q25 92 0 87Z']
]
for(const [label,color,alpha,d] of layers)k.layers.push({...layer('drawing',label,1,2),id:'line-'+k.layers.length,color,alpha,x:500,y:500,w:1000,h:1000,src:JSON.stringify([{d,color}])})
k.layers.push({...layer('drawing','Cumbres del río',1,0),id:'montes',x:735,y:688,w:211,h:116,color:'#ffffff',src:JSON.stringify([{d:'M1 75L30 22L42 40L60 6L98 75L60 30L48 50L60 73L30 40ZM10 82H92L60 88H34ZM24 93H77L42 99Z',color:'#ffffff'}])})

 return k
}
