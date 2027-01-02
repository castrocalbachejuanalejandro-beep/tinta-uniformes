import {Zoom} from './zoom'
import {useEffect,useMemo,useRef,useState} from 'react'
import {prepare} from './master'
import {masters,paint,type Piece} from './production'
import {baseArt,splitNames} from './request-data'
import type {Kit} from './model'
function Card({k,p}:{k:Kit,p:Piece}){
 const c=useRef<HTMLCanvasElement>(null)
 const [err,error]=useState(false)
 useEffect(()=>{
 let live=true
 const ctl=new AbortController()
 const src=document.createElement('canvas')
 src.width=455;src.height=560
 const g=src.getContext('2d')!
 g.scale(.455,.56)
 prepare(k,ctl.signal,()=>{}).then(async assets=>{
 if(!live)return
 await paint(g,p,k,assets)
 if(live&&c.current){c.current.getContext('2d')!.drawImage(src,0,0);error(false)}
 }).catch(()=>{if(live)error(true)})
 return ()=>{live=false;ctl.abort()}
 },[k,p.id])
 const [expanded,open]=useState(false)
 return <figure><div role="button" aria-label={'Ampliar '+p.name} tabIndex={0} onClick={()=>open(true)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' ')open(true)}}><canvas ref={c} aria-label={p.name} width={455} height={560}/></div>{expanded&&<Zoom k={k} initial={p.id} close={()=>open(false)}/>}<figcaption>{p.name}{err?' · Revisar imagen':''}</figcaption></figure>
}
export function ScanPanels({k}:{k:Kit}){
 const base=useMemo(()=>baseArt(splitNames(k)),[k])
 return <div className="scan-panels">{masters(base).map(p=><Card key={p.id} k={base} p={p}/>)}</div>
}
