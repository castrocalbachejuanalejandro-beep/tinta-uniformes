import {layer,modes,type Kit,type Layer} from './model'
export type Member={mode?:number,gender?:string,size:string,shorts:string,name:string,number:string}
export type Team={people:Member[],sponsor:string,logo?:Layer,brand?:Layer,ink:string,at:number}
export const member=(size='M'):Member=>({size,shorts:size,name:'',number:'',gender:''})
export function teamFor(k:Kit):Team{
 const player=k.mode===1?k.legName:k.player,num=k.mode===1?k.legNumber:k.number
 return {people:[{...member(),name:player.face===3?'':player.value,number:num.face===3||!/^\d{1,3}$/.test(num.value)?'':num.value}],sponsor:k.layers.find(l=>l.id==='pedido-patrocinio')?.label||'',logo:k.layers.find(l=>l.id==='pedido-logo'),brand:k.layers.find(l=>l.id==='pedido-brand'),ink:'',at:0}
}
export function resize(team:Team,total:number):Team{
 if(!Number.isInteger(total)||total<1||total>1000)throw Error('Indica una cantidad de 1 a 1000. Para más unidades, divide el pedido en lotes.')
 const people=Array.from({length:total},(_,i)=>team.people[i]||{...member(team.people[0].size),shorts:team.people[0].shorts})
 return {...team,people,at:Math.min(total-1,team.at)}
}
export function roster(k:Kit,t:Team){
 return [k.title,modes[k.mode]+' · '+t.people.length+' unidades',...t.people.map((p,i)=>
 [String(i+1)+'.',(p.mode??k.mode)===1?'':((k.neck===2?'Camisa ':'Camiseta ')+p.size),(p.mode??k.mode)===0?'':('Pantaloneta '+p.shorts),p.gender,p.name.trim()||'Sin nombre',p.number?'N.º '+p.number:'Sin número'].filter(Boolean).join(' · ')),
 'Patrocinador · '+(t.sponsor.trim()||'Sin texto')+(t.brand?' · Imagen adjunta al proyecto':''),'Logo del equipo · '+(t.logo?'Añadido':'Sin logo nuevo')].join('\n')
}
function contrast(hex:string){
 const [r,g,b]=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4))
 return r*.2126+g*.7152+b*.0722>.21?'#102346':'#ffffff'
}
export function personalize(k:Kit,t:Team,i:number):Kit{
 const p=t.people[i]
 if(k.mode===2&&p.mode!==undefined)k={...k,mode:p.mode}
 const leg=k.mode===1
 const ink=t.ink||contrast(leg?k.legR:k.front.a)
 const back=contrast(k.back.a),pant=contrast(k.legL)
 const sponsor=!!(t.sponsor.trim()||t.brand)
 const occupied=(x:number)=>k.layers.filter(l=>l.part===1&&!l.hidden&&l.face!==1&&l.w<480&&Math.abs(l.x-x)<l.w/2+138&&Math.abs(l.y-k.legNumber.y)<l.h/2+125).length
 const numberLeg=occupied(755)>occupied(245)?1:0
 const field=(v:Kit['player'],value:string,face:number)=>{
 const fresh=!v.value.trim()||v.face===3
 const pants=v===k.legNumber||v===k.legName
 const rear=!pants&&face===1&&(fresh||sponsor&&v===k.number)
 const color=t.ink||(fresh||rear&&sponsor?(pants?(face===0?pant:contrast(k.legR)):back):v.ink)
 return {...v,...(pants&&fresh?{frontOnly:true}:{}),ink:color,value:value.trim(),face:value.trim()?(fresh||rear?face:v.face):3,...(fresh?{outline:!!(pants?k.pants.pattern:k.back.pattern)||k.layers.some(l=>!l.hidden&&l.part===+pants&&l.w>360),edge:contrast(color),double:false,effect:false}:{})}
 }
 const layers=k.layers.filter(l=>!l.id.startsWith('pedido-')&&!(t.logo&&l.id==='crest'))
 if(t.logo)layers.push({...t.logo,part:+leg,x:leg?735:638,y:leg?365:238})
 if(t.brand)layers.push({...t.brand,part:+leg,x:leg?255:500,y:leg?335:430})
 if(t.sponsor.trim())layers.push({...layer('text',t.sponsor.trim(),+leg,0),id:'pedido-patrocinio',x:leg?255:500,y:leg?(t.brand?489:375):(t.brand?565:435),w:leg?305:425,h:leg?48:59,color:ink,outlineSize:7,strokeColor:contrast(ink)})
 if(layers.length>48)throw Error('Libera capas antes de añadir el patrocinio.')
 for(const l of layers)if(l.id.startsWith('pedido-')){
 const original=k.layers.find(v=>v.id===l.id&&v.part===l.part)
 if(original)Object.assign(l,{x:original.x,y:original.y,angle:original.angle,face:original.face,alpha:original.alpha,...(l.src===original.src?{w:original.w,h:original.h}:{})})
 }
 return {...k,layers,...(leg?{}:{player:field(k.player,p.name,1),number:field(k.number,p.number,1)}),...(k.mode===0?{}:{legNumber:field(k.legNumber,p.number,numberLeg),legName:field(k.legName,leg||k.legName.value?p.name:'',0)})}
}
export function orderKit(k:Kit,t:Team){
 if(k.mode!==2)return k
 const modes=new Set(t.people.map(p=>p.mode??2))
 const mode=modes.size===1?t.people[0].mode??2:2
 return mode===2?k:{...k,mode,layers:k.layers.filter(l=>l.part===mode)}
}
export function counts(k:Kit,t:Team){
 const total=(m:number)=>t.people.filter(p=>(k.mode===2?p.mode??2:k.mode)===m).length
 return [k.neck===2?'camisa':'camiseta','pantaloneta','uniforme completo'].map((s,m)=>total(m)?total(m)+' × '+s:'').filter(Boolean).join(' · ')
}
