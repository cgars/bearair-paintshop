// Narrow reader for the original 8-bit RGB PMDG masters. Decode one horizontal tile at a time.
const fs=require('node:fs')
function read(file,width){
 const a=fs.readFileSync(file), N=p=>a.readUInt32BE(p), H=p=>a.readUInt16BE(p)
 if(a.toString('ascii',0,4)!=='8BPS'||H(4)!==1||H(22)!==8||H(24)!==3||N(14)!==8192||N(18)!==width) throw Error('Unbekanntes PSD-Format '+file)
 let p=26
 for(let i=0;i<2;i++)p+=4+N(p)
 p+=8
 const layers=[],count=Math.abs(a.readInt16BE(p));p+=2
 for(let i=0;i<count;i++){
  const y=a.readInt32BE(p),x=a.readInt32BE(p+4),h=a.readInt32BE(p+8)-y,w=a.readInt32BE(p+12)-x,k=H(p+16),channels=[]
  p+=18
  for(let j=0;j<k;j++,p+=6)channels.push({id:a.readInt16BE(p),len:N(p+2)})
  const blend=a.toString('ascii',p+4,p+8),opacity=a[p+8],hidden=a[p+10]&2
  p+=12
  const end=p+4+N(p);p+=4
  for(let j=0;j<2;j++)p+=4+N(p)
  const name=a.toString('latin1',p+1,p+1+a[p]);p=end
  layers.push({x,y,h,w,name,channels,opacity,hidden,blend})
 }
 for(const l of layers)for(const c of l.channels){c.offset=p;c.type=H(p);p+=c.len}
 function channel(c,w,h,dx,dy,W,T){
  if(c.type>1)throw Error('PSD-Kompression '+c.type)
  const result=Buffer.alloc(W*T),line=Buffer.alloc(w)
  let pos=c.offset+2+2*h
  for(let j=0;j<dy+T;j++){
   if(!c.type){if(j>=dy)a.copy(result,(j-dy)*W,c.offset+2+w*j+dx,c.offset+2+w*j+dx+W);continue}
   const end=pos+H(c.offset+2+j*2)
   if(j<dy){pos=end;continue}
   let q=0
   while(pos<end){
    let n=a[pos++]
    if(n===128)continue
    if(n>128){n=257-n;const val=a[pos++];for(let z=q;z<q+n;z++)line[z]=val}
    else{n++;for(let z=q;z<q+n;z++)line[z]=a[pos++]}
    q+=n
   }
   if(q!==w||pos!==end)throw Error('Ungültige PSD-Zeile')
   line.copy(result,(j-dy)*W,dx,dx+W)
  }
  return result
 }
 function paint(rgb,left,from,to){
  for(const l of layers.slice(from,to)){
   const {x,y,w,h,opacity,hidden,blend}=l
   const x0=Math.max(left,x),y0=Math.max(0,y),W=Math.min(x+w,left+8192)-x0,T=Math.min(y+h,8192)-y0
   if(hidden||W<=0||T<=0||l.name==='N738SW')continue
   const data=[]
   for(const c of l.channels)if(c.id>=-1&&c.id<3)data[c.id===-1?3:c.id]=channel(c,w,h,x0-x,y0-y,W,T)
   if(!data[0]||!data[1]||!data[2])continue
   const alpha=data[3],mul=blend==='mul ',screen=blend==='scrn'
   for(let j=0,k=0;j<T;j++){
    let idx=((j+y0)*8192+x0-left)*3
    for(let i=0;i<W;i++,k++,idx+=3){
     const f=(alpha?alpha[k]:255)*opacity/65025
     if(!f)continue
     for(let m=0;m<3;m++){
      const b=rgb[idx+m],s=data[m][k],v=mul?b*s/255:screen?255-(255-s)*(255-b)/255:s
      rgb[idx+m]=Math.round(b+(v-b)*f)
     }
    }
   }
  }
 }
 return {layers,paint}
}
module.exports=read
