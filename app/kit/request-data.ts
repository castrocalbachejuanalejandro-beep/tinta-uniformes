import {Pack} from './master'
import {layer,type Kit,type Layer} from './model'
import {counts,type Team} from './order'
import {canvas} from '../design'
import {blobOf,download} from './io'

export type Summary={id:string,created:number,client:string,product:string,units:number}
export type Ticket=Omit<Summary,'units'>&{phone:string,source:string,team:Team,kit:Kit}
export const productOf=(k:Kit)=>k.mode===1?'Pantaloneta':k.neck===2?'Camisa':'Camiseta'
export const description=(k:Kit)=>productOf(k)+(k.mode===2?' + pantaloneta':'')
// Only migrate confidently isolated player data. Keep team lettering as artwork.
export function splitNames(k:Kit):Kit{
 const numbers=k.layers.filter(l=>!l.hidden&&l.transcript&&/^\d{1,3}$/.test(l.transcript)&&/^(dorsal|número|numero)\b/i.test(l.label))
 const num=numbers.find(l=>!l.part&&l.face===1)||numbers.find(l=>!l.part)||numbers[0]
 const player=k.layers.find(l=>!l.hidden&&!l.part&&l.face===1&&l.transcript&&(/^(nombre|jugador)\b/i.test(l.label)||num&&num.face===1&&!num.part&&/^texto\b/i.test(l.label)&&l.y<num.y&&l.y<355))
 if(!num&&!player)return k
 const same=numbers
 const out={...k,layers:k.layers.filter(l=>l!==player&&!same.includes(l))}
 if(num){
 for(const part of [0,1]){
 const known=same.filter(v=>v.part===part)
 if(!known.length)continue
 const key=part?'legNumber':'number'
 out[key]={...out[key],value:num.transcript!,face:known.some(v=>v.face!==known[0].face)?2:known[0].face}
 }
 if(k.mode===2&&num.part)out.number={...out.number,value:num.transcript!,face:1}
 }
 if(player)out.player={...out.player,value:player.transcript!.slice(0,32),face:1}
 return out
}
export function baseArt(k:Kit):Kit{
 const out={...k,layers:k.layers.filter(l=>!l.id.startsWith('pedido-'))}
 for(const v of ['number','player','legName','legNumber'] as const)out[v]={...k[v],value:'',face:3}
 return out
}
export function teamOf(t:Team):Team{
 function mark(v:Layer|undefined,id:string,label:string){
 return v?{...layer('image',label),...v,id}:undefined
 }
 return {...t,at:0,ink:'',logo:mark(t.logo,'pedido-logo','Logo del equipo'),brand:mark(t.brand,'pedido-brand','Patrocinador')}
}
export function rows(r:Ticket){
 const shirt=r.kit.mode!==1,shorts=r.kit.mode!==0
 return [['Fila','Nombre','Género',...(shirt?[r.product,'N.º espalda']:[]),...(shorts?['Pantaloneta','N.º pierna']:[]),'Patrocinio'],...r.team.people.map((p,i)=>[String(i+1),p.name,p.gender||'',...(shirt?p.mode===1?['','']:[p.size,p.number]:[]),...(shorts?p.mode===0?['','']:[p.shorts,p.number]:[]),r.team.sponsor])]
}
export const when=(n:number)=>new Date(n).toLocaleString('es-CO',{dateStyle:'medium',timeStyle:'short'})
export const codeOf=(id:string)=>id.slice(-10).toUpperCase()
const heading=(r:Ticket)=>['Tinta · '+codeOf(r.id),r.client,r.phone,when(r.created),counts(r.kit,r.team),r.team.people.length+' unidades']
export async function excel(r:Ticket){
 const zip=new Pack(),xml=(path:string,s:string)=>zip.add(path,new Blob(['<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'+s]))
 const rel='http://schemas.openxmlformats.org/officeDocument/2006/relationships'
 function link(path:string,type:string,target:string){return xml(path,'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="'+rel+'/'+type+'" Target="'+target+'"/></Relationships>')}
 const main='http://schemas.openxmlformats.org/spreadsheetml/2006/main'
 const mime='application/vnd.openxmlformats-officedocument.spreadsheetml'
 await xml('[Content_Types].xml','<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="'+mime+'.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="'+mime+'.worksheet+xml"/></Types>')
 await link('_rels/.rels','officeDocument','xl/workbook.xml')
 await xml('xl/workbook.xml','<workbook xmlns="'+main+'" xmlns:r="'+rel+'"><sheets><sheet name="Pedido" sheetId="1" r:id="rId1"/></sheets></workbook>')
 await link('xl/_rels/workbook.xml.rels','worksheet','worksheets/sheet1.xml')
 const table=[heading(r),[],...rows(r)]
 const escape=(s:string)=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
 const cols=Array.from({length:Math.max(...table.map(a=>a.length))},(_,j)=>'<col min="'+(j+1)+'" max="'+(j+1)+'" width="'+Math.max(14,...table.map(a=>(a[j]?.length||0)*1.2+4))+'" customWidth="1"/>').join('')
 const body=table.map((row,i)=>'<row r="'+(i+1)+'">'+row.map((v,j)=>'<c r="'+String.fromCharCode(65+j)+(i+1)+'" t="inlineStr"><is><t xml:space="preserve">'+escape(v)+'</t></is></c>').join('')+'</row>').join('')
 await xml('xl/worksheets/sheet1.xml','<worksheet xmlns="'+main+'"><sheetViews><sheetView workbookViewId="0"><pane ySplit="3" topLeftCell="A4" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>'+cols+'</cols><sheetData>'+body+'</sheetData><autoFilter ref="A3:'+String.fromCharCode(64+table[2].length)+table.length+'"/></worksheet>')
 return new Blob([zip.finish()],{type:mime+'.sheet'})
}
export async function rosterPNG(r:Ticket){
 const [header,...data]=rows(r),zip=new Pack(),name='Pedido-'+codeOf(r.id)
 const width=3000
 for(let at=0;at<data.length;at+=80){
 const page=[header,...data.slice(at,at+80)]
 const c=canvas(width,234+page.length*78),g=c.getContext('2d')!
 g.fillStyle='#ffffff';g.fillRect(0,0,width,c.height)
 g.fillStyle='#251642';g.font='bold 49px sans-serif';g.fillText(heading(r).slice(0,3).join('    ·    '),54,80,width-108)
 g.font='36px sans-serif';g.fillText(heading(r).slice(3).join('    ·    '),54,145)
 const weight:number[]=header.map((v,i)=>i===0?1:i===1?5:i===header.length-1?6:2.45),unit=(width-96)/weight.reduce((a,b)=>a+b)
 page.forEach((row,i)=>{
 const y=187+i*78
 g.fillStyle=!i?'#5532c6':i%2?'#f3f0fc':'#ffffff';g.fillRect(48,y,width-96,78)
 g.fillStyle=i?'#241b40':'#ffffff';g.font=(i?'':'bold ')+'32px sans-serif'
 let x=64
 row.forEach((s,j)=>{const w=unit*weight[j];g.fillText(s||'—',x,y+52,w-25);x+=w})
 })
 const file=await blobOf(c);c.width=1
 if(data.length<=80)return download(file,name+'.png')
 await zip.add(name+'-'+(at/80+1)+'.png',file)
 }
 download(zip.finish(),name+'.zip')
}
