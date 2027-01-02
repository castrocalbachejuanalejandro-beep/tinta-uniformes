'use client'
import {useEffect,useRef,useState,type RefObject} from 'react'
import {flatKit} from './draw'
import {height,geometry,shows,positioned,type Kit} from './model'
import type {viewer} from './viewer'
type Props={k:Kit,face:number,zoom:number,sel:string,choose:(s:string)=>void,patch:(p:Partial<Kit>,continuous?:boolean)=>void}
export function Flat({k,face,zoom,sel,choose,patch}:Props){
 const c=useRef<HTMLCanvasElement>(null),grab=useRef<{id:string,x:number,y:number,left:number,top:number,started:boolean}|null>(null)
 const [loading,set]=useState(true)
 useEffect(()=>{
 let active=true
 flatKit(k,!!face).then(result=>{if(!active||!c.current)return
 c.current.width=result.width;c.current.height=result.height;c.current.getContext('2d')!.drawImage(result,0,0);set(false)
 });return ()=>{active=false}
 },[k,face])
 return <div className="ku-cell"><div style={{aspectRatio:'1000 / '+height(k.mode),width:'min(100cqw, '+100000/height(k.mode)+'cqh)',transform:'scale('+zoom+')'}} className="ku-shape">
 <canvas ref={c} aria-label={face?'Espalda 2D':'Frente 2D'}/>{loading&&<div className="ku-wait">Preparando prenda…</div>}
 {k.layers.filter(l=>!l.hidden&&!l.locked&&(l.kind!=='pattern'||l.id===sel)&&(k.mode===2||l.part===k.mode)&&shows(l.face,!!face)).map(l=>{
 const pos=geometry(k.mode,l.part),h=height(k.mode)
 return <button key={l.id} className={'ku-target '+(sel===l.id?'chosen':'')} aria-label={'Mover '+l.label}
 style={{left:(pos.x+l.x*pos.w/1000)/10+'%',top:(pos.y+l.y*pos.w/1000)*100/h+'%',width:Math.min(1000,l.w)*pos.w/10000+'%',height:Math.min(1000,l.h)*pos.w/(10*h)+'%',transform:'translate(-50%,-50%) rotate('+l.angle+'deg)'}}
 onPointerDown={e=>{grab.current={id:l.id,x:e.clientX,y:e.clientY,left:l.x,top:l.y,started:false};e.currentTarget.setPointerCapture(e.pointerId)}}
 onPointerMove={e=>{const g=grab.current;if(!g||g.id!==l.id)return
 const scale=1e6/(pos.w*c.current!.getBoundingClientRect().width)
 const x=g.left+(e.clientX-g.x)*scale,y=g.top+(e.clientY-g.y)*scale
 if(!g.started&&Math.hypot(x-g.left,y-g.top)<3)return
 patch({layers:k.layers.map(v=>v.id===g.id?positioned({...v,x,y}):v)},g.started);g.started=true}}
 onPointerUp={()=>{if(!grab.current?.started)choose(l.id);grab.current=null}} onPointerCancel={()=>grab.current=null}
 onKeyDown={e=>{if(e.key==='Enter')choose(l.id)}}/>
 })}
 </div>{/* each face is a complete printable preview */}</div>
}
export function Three({k,face,zoom,spin,c,stop,fail,revision,pan=false}:{pan?:boolean,revision:number,k:Kit,face:number,zoom:number,spin:boolean,c:RefObject<HTMLCanvasElement|null>,stop:()=>void,fail:()=>void}){
 const engine=useRef<ReturnType<typeof viewer>|null>(null),point=useRef<number[]|null>(null)
 const [ready,set]=useState(false),[updating,draw]=useState(true)
 useEffect(()=>{let alive=true
 import('./viewer').then(m=>{if(alive&&c.current){engine.current=m.viewer(c.current);set(true)}}).catch(()=>{if(alive)fail()})
 return ()=>{alive=false;engine.current?.stop();engine.current=null}
 },[])
 useEffect(()=>{if(!ready)return;let alive=true;draw(true)
 const id=window.setTimeout(()=>engine.current?.change(k).then(()=>{if(alive)draw(false)}).catch(()=>{if(alive)fail()}),45)
 return ()=>{clearTimeout(id);alive=false}
 },[k,ready])
 useEffect(()=>engine.current?.face(!!face),[ready,face,revision])
 useEffect(()=>engine.current?.toggle(spin),[ready,spin])
 useEffect(()=>engine.current?.magnify(zoom),[ready,zoom])
 return <div className="ku-three"><canvas ref={c} aria-label="Modelo 3D giratorio" onPointerDown={e=>{stop();point.current=[e.clientX,e.clientY];e.currentTarget.setPointerCapture(e.pointerId)}} onPointerMove={e=>{if(point.current){if(pan||e.ctrlKey||e.shiftKey)engine.current?.pan(e.clientX-point.current[0],e.clientY-point.current[1]);else engine.current?.turn(e.clientX-point.current[0],e.clientY-point.current[1]);point.current=[e.clientX,e.clientY]}}} onPointerUp={()=>point.current=null} onPointerCancel={()=>point.current=null}/>{updating&&<div className="ku-wait">Aplicando diseño…</div>}</div>
}
