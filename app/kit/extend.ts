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
