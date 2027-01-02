import {Zoom} from './zoom'
import {useState,useRef,useEffect,useMemo} from 'react'
import {Download,Upload,X,Box,MessageCircle} from 'lucide-react'
import {asset} from './command'
import {masters,sizes} from './production'
import {masterPNG,masterPDF,Pack,prepare} from './master'
import {type Kit,modes} from './model'
import {flatKit} from './draw'
import {roster,personalize,resize,type Team} from './order'
import {download,readFile} from './io'
import {traceKit} from './trace-ink'

export function Pair({k}:{k:Kit}){
 const [zoom,open]=useState<number>()
 const ref=useRef<HTMLCanvasElement>(null)
 const [failed,error]=useState(false)
 useEffect(()=>{
 let live=true
 error(false)
 const c=ref.current!;c.width=1
 Promise.all([false,true].map(back=>flatKit(k,back,660))).then(([a,b])=>{
 if(!live)return
 c.width=a.width*2;c.height=a.height
 const g=c.getContext('2d')!
 g.drawImage(a,0,0);g.drawImage(b,a.width,0)
 }).catch(()=>{if(live)error(true)})
 return ()=>{live=false}
 },[k])
 return failed?<p>No pude dibujar la vista previa.</p>:<> <canvas ref={ref} className="order-pair" aria-label="Ampliar frente y espalda" role="button" tabIndex={0} onKeyDown={e=>{if(e.key==='Enter'||e.key===' ')open(-1)}} onClick={e=>open(e.nativeEvent.offsetX>e.currentTarget.clientWidth/2?-2:-1)}/>{zoom!==undefined&&<Zoom k={k} initial={zoom} close={()=>open(undefined)}/>}</>
}
