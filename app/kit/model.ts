import sports from './sports-fonts.json'
export {catalog as patterns} from './catalog'
import {catalog as patterns} from './catalog'
export const collars=['Redondo','En V','Polo','Deportivo','Contraste']
export const fonts=['Impacto','Atlética','Clásica','Universitaria','Moderna',...sports]
export const faces=['Frente','Espalda','Ambos']
export const modes=['Camiseta','Pantaloneta','Uniforme completo']
export const sides=['Izquierda','Derecha','Ambas']
export const presets=[
 ['Voltaje','Moderno','#2354fc','#090d46','#caff38',7,3],
 ['Fénix','Geométrico','#f63239','#690b49','#ffc344',5,1],
 ['Atlético','Clásico','#0879e7','#ffffff','#122550',2,0],
 ['Boreal','Minimalista','#102637','#127a87','#5af5ca',1,0],
 ['Capital','Profesional','#161927','#333848','#efc775',6,2],
 ['Bosque','Clubes','#0d8d6a','#f9ffff','#122544',3,4],
 ['Andes','Selecciones','#ffda26','#fa8c0a','#1d389c',4,1],
 ['Solar','Moderno','#f6f5ff','#7133ee','#ff6d35',8,3],
 ['Circuito','Geométrico','#7632ed','#3d1499','#62fadb',9,0]
] as const
export type Fabric={a:string,b:string,pattern:number,zoom?:number,rotation?:number,opacity?:number}
export type Effects={curve?:number,tracking?:number,outlineSize?:number,strokeColor?:string,fade?:string,glow?:number,glowColor?:string}
export type Letter=Effects&{frontOnly?:boolean,value:string,face:number,font:number,size:number,ink:string,edge:string,second:string,outline:boolean,double:boolean,effect:boolean,upper:boolean,x:number,y:number}
export type Layer=Effects&{symbol?:boolean,wash?:number,id:string,kind:'text'|'image'|'badge'|'flag'|'speed'|'drawing'|'pattern'|'shape',label:string,src:string,part:number,face:number,x:number,y:number,w:number,h:number,color:string,font:number,angle:number,hidden?:boolean,locked?:boolean,alpha?:number,pattern?:number,accent?:string,shade?:boolean,hue?:number,light?:number,chroma?:number,contrast?:number,tint?:boolean,zone?:string,group?:string,transcript?:string,nativeInk?:string}
export type Kit={title:string,mode:number,long:boolean,front:Fabric,back:Fabric,left:Fabric,right:Fabric,cuffL:string,cuffR:string,neck:number,trim:string,piping:string,
 pants:Fabric,legL:string,legR:string,belt:string,hem:string,stripe:string,stripes:boolean,
 player:Letter,number:Letter,legName:Letter,legNumber:Letter,layers:Layer[]}
export const layer=(kind:Layer['kind'],label:string,part=0,face=0):Layer=>({id:'',kind,label,src:'',part,face,x:part?740:500,y:part?540:440,w:160,h:160,color:'#ffffff',font:1,angle:0})
export function template(i=0):Kit{
 const [title,,a,b,accent,pattern,neck]=presets[i]
 const dark=['#f6f5ff','#ffda26'].includes(a)
 const ink=dark?'#11183b':'#ffffff'
 const base=(value:string,y:number,size:number,face:number):Letter=>({value,y,size,face,font:1,upper:true,ink,edge:'#101735',second:accent,outline:!dark,double:false,effect:false,x:500})
 const sleeve={a:i===2?a:b,b:accent,pattern:i===0?8:0}
 return {title:title+' FC',mode:0,long:false,front:{a,b,pattern},back:{a,b,pattern:1},left:{...sleeve},right:{...sleeve},cuffL:accent,cuffR:accent,neck,trim:sleeve.a,piping:accent,
 pants:{a:sleeve.a,b:a,pattern:0},legL:sleeve.a,legR:sleeve.a,belt:sleeve.a,hem:accent,stripe:accent,stripes:true,
 player:base('RIVERA',224,79,1),number:base('10',475,238,2),
 legName:{...base('',545,75,0),x:0,ink:'#ffffff'},legNumber:{...base('10',748,205,0),x:0,ink:'#ffffff'},
 layers:[{...layer('badge',title+' FC'),x:636,y:239,w:102,h:121,id:'crest',color:accent},
 {...layer('speed','Marca deportiva'),x:360,y:244,w:80,h:48,id:'brand',color:ink}]}
}
export const shows=(face:number,back:boolean)=>face===2||face===Number(back)
export const clamp=(v:number,a:number,b:number)=>Math.min(b,Math.max(a,v))
export function geometry(mode:number,part:number){
 return mode!==2?{x:0,y:0,w:1000}:part===0?{x:0,y:0,w:1000}:{x:211,y:1005,w:578}
}
export const height=(mode:number)=>mode===2?1583:1000
export function positioned(l:Layer){
 const w=clamp(l.w,16,6000),h=clamp(l.h,8,6000)
 return {...l,w,h,x:clamp(l.x,0,1000),y:clamp(l.y,0,1000)}
}
export function restore(raw:unknown):Kit{
 const value=raw as any
 if(!value||typeof value.title!=='string'||!Array.isArray(value.layers)||value.layers.length>48)throw Error('No pude abrir este uniforme.')
 function read(src:any,base:any):any{
 if(typeof base==='object')return Object.fromEntries(Object.keys(base).map(key=>[key,read(src?.[key],base[key])]))
 if(typeof src!==typeof base)return base
 if(typeof base==='string'&&base.startsWith('#')&&!/^#[a-f0-9]{6}$/i.test(src))return base
 return typeof src==='string'?src.slice(0,120):typeof src==='number'?clamp(src,-1200,1200):src
 }
 const result=read({...value,layers:[]},{...template(),layers:[]}) as Kit
 result.mode=clamp(Math.round(result.mode),0,2)
 result.neck=clamp(Math.round(result.neck),0,collars.length-1)
 for(const fabric of [result.front,result.back,result.left,result.right,result.pants])fabric.pattern=clamp(Math.round(fabric.pattern),0,patterns.length-1)
 for(const key of ['front','back','left','right','pants'] as const){
 const f=value[key]
 if(Number.isFinite(f?.zoom))result[key].zoom=clamp(f.zoom,40,220)
 if(Number.isFinite(f?.rotation))result[key].rotation=clamp(f.rotation,-180,180)
 if(Number.isFinite(f?.opacity))result[key].opacity=clamp(f.opacity,0,100)
 }
 function effects(v:Effects&{font:number},raw:any){
 v.font=clamp(Math.round(v.font),0,fonts.length-1)
 if(!raw)return
 for(const key of ['curve','tracking','outlineSize','glow'] as const)if(Number.isFinite(raw[key])){
 const [a,b]={curve:[-100,100],tracking:[-10,60],outlineSize:[0,18],glow:[0,100]}[key]
 v[key]=clamp(raw[key],a,b)
 }
 for(const key of ['strokeColor','fade','glowColor'] as const)if(/^#[0-9a-f]{6}$/i.test(raw[key]))v[key]=raw[key]
 }
 for(const key of ['player','number','legName','legNumber'] as const)effects(result[key],value[key])
 for(const key of ['legName','legNumber'] as const)if(value[key]?.frontOnly===true)result[key].frontOnly=true
 result.layers=value.layers.map((s:any)=>{
 const l=read(s,layer('text','')) as Layer
 effects(l,s)
 for(const flag of ['hidden','locked','tint','shade','symbol'] as const)if(typeof s[flag]==='boolean')l[flag]=s[flag]
 for(const key of ['hue','chroma','light','contrast'] as const)if(Number.isFinite(s[key])){
 const limit=key==='hue'?180:100
 l[key]=clamp(s[key],-limit,limit)
 }
 if(Number.isInteger(s.wash))l.wash=clamp(s.wash,0,2)
 if(Number.isFinite(s.alpha))l.alpha=clamp(s.alpha,0,100)
 if(Number.isInteger(s.pattern))l.pattern=clamp(s.pattern,0,patterns.length-1)
 if(/^#[0-9a-f]{6}$/i.test(s.accent))l.accent=s.accent
 if(/^#[0-9a-f]{6}$/i.test(s.nativeInk))l.nativeInk=s.nativeInk
 if(typeof s.group==='string')l.group=s.group.slice(0,32)
 if(typeof s.transcript==='string')l.transcript=s.transcript.slice(0,52)
 if(['torso','all','sleeves'].includes(s.zone))l.zone=s.zone
 if(!['text','image','badge','flag','speed','drawing','shape','pattern'].includes(l.kind))throw Error('Elemento desconocido.')
 if(Number.isFinite(s.w)&&Number.isFinite(s.h)){l.w=s.w;l.h=s.h}
 if(l.kind==='drawing'){
 const paths=JSON.parse(s.src)
 if(!Array.isArray(paths)||paths.length>80||s.src.length>48000||!paths.every(p=>typeof p.d==='string'&&/^[Mm][MmZzLlHhVvCcSsQqTtAaEe0-9., +-]*$/.test(p.d)&&/^#[a-f0-9]{6}$/i.test(p.color)))throw Error('Ilustración inválida.')
 l.src=s.src
 }
 if(l.kind==='image'){
 if(!/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(s.src))throw Error('Imagen inválida.')
 l.src=s.src
 }
 return positioned(l)
 })
 return result
}
export const blank=():Kit=>{
 const k=template();k.title='Mi uniforme';k.layers=[]
 for(const f of [k.front,k.back,k.left,k.right,k.pants]){f.a='#ffffff';f.b='#202b50';f.pattern=0}
 k.player.value=k.legName.value=k.number.value=k.legNumber.value=''
 k.trim=k.piping=k.legL=k.legR=k.cuffL=k.cuffR=k.belt=k.hem='#ffffff';k.stripes=false;k.neck=0
 return k
}
