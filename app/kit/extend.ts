import {layer,type Kit} from './model'

// map holds one-based pixel indices in the input photograph. A zero is a hole,
// not a sample of the base colour. Never feed generated pixels back into the search.
export function extendCloth(map:Int32Array,n:number,leg:boolean,long:boolean,labels:Uint8Array,allowed:boolean[]){
 const pad=Math.max(1,Math.round(n*.009))
 const source=map.slice(),work=new Int32Array(map.length)
 // Rectify a contour strip at a time. Leave the centre at unit scale,
 // pulling only the seam allowances outward. Use whole cross-sections for
 // the strongly foreshortened sleeves instead of smearing one edge pixel.
 function line(input:Int32Array,output:Int32Array,start:number,step:number,len:number,arm:boolean,vertical:boolean){
 let lo=0,hi=len-1
 while(lo<len&&!input[start+lo*step])lo++
 while(hi>=0&&!input[start+hi*step])hi--
 if(hi-lo<4*pad)return false
 lo+=pad;hi-=pad
 const full=arm&&vertical
 const margin=Math.floor(len*(vertical?.19:.22))
 const a=Math.min((lo+hi)/2,Math.max(margin,lo+pad*5)),b=Math.max((lo+hi)/2,Math.min(len-margin,hi-pad*5))

 for(let j=0;j<len;j++){
 const u=full?lo+(hi-lo)*j/(len-1):j<a?lo+(a-lo)*j/a:j>b?hi-(hi-b)*(len-j-1)/(len-b-1):j
 const pos=Math.round(u)
 let v=input[start+pos*step]
 if(v&&!allowed[labels[v-1]]){
 // Keep protected marks at their native position rather than stretching them.
 const own=input[start+j*step]
 if(own&&!allowed[labels[own-1]]){output[start+j*step]=own;continue}
 v=0
 }
 if(!v)for(let r=1;r<Math.min(len,pad*9);r++){
 const left=pos-r,right=pos+r
 const x=left>=lo?input[start+left*step]:0,y=right<=hi?input[start+right*step]:0
 if(x&&allowed[labels[x-1]]){v=x;break}
 if(y&&allowed[labels[y-1]]){v=y;break}
 }
 output[start+j*step]=v
 }
 return true
 }
 function fill(left:number,right:number,h:number,arm=false){
 const w=right-left
 if(arm){
 for(let x=left;x<right;x++)line(source,work,x,n,h,true,true)
 for(let y=0;y<h;y++)line(work,map,y*n+left,1,w,true,false)
 }else{
 for(let y=0;y<h;y++)line(source,work,y*n+left,1,w,false,false)
 for(let x=left;x<right;x++)line(work,map,x,n,h,false,true)
 }
 for(let y=0;y<h;y++)for(let x=left;x<right;x++){
 const i=y*n+x,v=source[i]
 if(v&&!allowed[labels[v-1]])map[i]=v
 }
 }
 if(leg){const mid=Math.round(n/2);fill(0,mid,n);fill(mid,n,n)}
 else{
 const l=Math.round(n*.214),r=n-l,h=long?n:Math.ceil(n/2.2)
 fill(l,r,n);fill(0,l,h,true);fill(r,n,h,true)
 for(let y=h;y<n;y++){map.fill(0,y*n,y*n+l);map.fill(0,y*n+r,(y+1)*n)}
 }
}
// A missing view is a proposal. Transfer only repeated geometric families,
// never an entire photograph or a text/mark layer.
export function missingView(k:Kit,present:boolean[]){
 for(const part of [0,1]){
 const i=part*2
 if(!present[i]&&!present[i+1]||present[i]&&present[i+1])continue
 const face=present[i]?1:0
 const a=part?k.pants:k[face?'front':'back']
 if(!part)k[face?'back':'front']={...a}
 if(part)continue
 let repeated=false
 for(const l of k.layers){
 if(l.part!==part||l.face===face||l.transcript||l.hidden||!l.group?.startsWith('pigment-'))continue
 if(/^(Puntos|Cuadros|Rombos|Diagonales|Horizontales|Verticales)/.test(l.label)&&(l.w>=390||l.h>=480)){
 l.face=2;repeated=true
 }
 }
 if(repeated||a.a===a.b||k.layers.length>=45)continue
 const color=a.b
 const d=part?'M0 0H5L15 100H10ZM100 0H95L85 100H90Z':'M0 18Q4 70 25 100H10Q0 73 0 32ZM100 18Q96 70 75 100H90Q100 73 100 32Z'
 k.layers.push({...layer('drawing','Continuación lateral',part,face),id:'continuidad-'+part,zone:part?'all':'torso',x:500,y:500,w:part?1000:572,h:1000,alpha:80,color,src:JSON.stringify([{color,d}])})
 }
 return k
}


// Follow the cuff from its inner corner to the outer edge. The height of a
// printed stripe should be relative to this curve, not to the photo frame.
export function unwrapSleeves(map:Int32Array,n:number,inside:Uint8Array,w:number,h:number,axis:number,radii:number[],protectedAt?:(idx:number)=>boolean){
 const profiles=radii.map((r,side)=>{
 const sign=side?1:-1
 const edge=Math.round(axis+sign*r),width=side?w-1-edge:edge
 if(width<12||width<h*.075)return
 const bottom:number[]=[],top:number[]=[]
 for(let j=0;j<=width;j++){
 const x=edge+sign*j
 let b=Math.floor(h*.61),a=0
 while(b>=0&&!inside[b*w+x])b--
 while(a<b&&!inside[a*w+x])a++
 bottom.push(b);top.push(a)
 }
 const at=(v:number)=>Math.round(width*v)
 const values=bottom.slice(at(.14),at(.9)).sort((a,b)=>a-b)
 const hem=values[Math.floor(values.length/2)]
 if(hem<.28*h||hem>.56*h||values[0]<hem-h*.2)return
 let corner=at(.13)
 for(let j=corner;j<at(.5);j++)if(bottom[j]>bottom[corner])corner=j
 const angled=bottom[corner]-bottom[at(.9)]>h*.065
 const inner=angled?corner:at(.13),outer=at(.97)
 if(top[at(.32)]>h*.33)return
 return {sign,edge,width,inner,outer,bottom,top,angled,hem}
 })
 for(const side of [0,1]){
 const own=profiles[side],other=profiles[1-side]
 // A sleeve occluded by another profile may be clipped at the frame.
 const a=other&&own&&(own.width<other.width*.79||own.hem-other.hem>.062*h)?other:own
 if(!a)continue
 const {sign,edge,width,inner,outer,bottom,top,angled}=a
 const cols=Math.round(n*.214),rows=Math.ceil(n/2.2)
 for(let x=0;x<cols;x++){
 const t=1-x/(cols-1)
 const end=inner+t*(outer-inner),j=Math.round(end)
 const base=(bottom[j-1]+2*bottom[j]+bottom[j+1])/4-Math.max(1,.004*h)
 const shoulder=width*(.045+t*(angled?.21:.36))
 const cap=top[Math.round(shoulder)]+h*(.018+(1-t)*(angled?.22:.11))
 if(base-cap<.08*h)continue
 for(let y=0;y<rows;y++){
 const v=y/(rows-1),u=Math.round(shoulder+(end-shoulder)*v)
 const Y=Math.round(cap+(base-cap)*v)
 const idx=Y*w+edge+sign*u
 const pos=y*n+(side?n-1-x:x)
 if(a!==own&&protectedAt&&(protectedAt(idx)||map[pos]&&protectedAt(map[pos]-1)))continue
 if(inside[idx])map[pos]=idx+1
 }
 }
 }
}
