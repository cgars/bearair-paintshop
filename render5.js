const sharp=require('sharp'),fs=require('node:fs'),path=require('node:path'),read=require('./psd'),cfg=require('./bearair5.json')
sharp.cache(false);sharp.concurrency(2)
const S=8192,raw={width:S,height:S,channels:3}, {ivory,green,gold,registration}=cfg
const svg=(w,h,data)=>Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'">'+data+'</svg>')
const profiles=[
 ['Fuselage/PMDG_738_MSFS_fuselage_master_rev.psd',91,1,89,'F'],
 ['Generic/PMDG_NG3_TAIL_ALBD_rev.psd',27,2,26,'TAIL'],
 ['Generic/PMDG_NG3_ENG_ALBD_rev.psd',42,3,41,'ENG']]
// Port fuselage: the PMDG wireframe skips a wedge between two UV islands.
// Each pair gives the upper and lower edges at x=4610 + 100*i on F1.
const portSeam = [
 [4431,4561],[4437,4552],[4443,4544],[4449,4535],[4453,4527],
 [4456,4520],[4460,4514],[4463,4509],[4466,4505],[4469,4500],
 [4471,4496],[4474,4492],[4476,4490],[4479,4486],[4481,4484],[4483,4483]
]
async function portTitle(art,width){
 const {data,info}=await sharp('Grafik/'+art+'.png').resize(width).ensureAlpha().raw().toBuffer({resolveWithObject:true})
 const pad=64,height=info.height+pad,stride=width*4
 const result=Buffer.alloc(height*stride)
 data.copy(result,pad*stride)
 for(let x=0;x<Math.min(width,1500);x++){
  const i=Math.floor(x/100),t=x/100-i
  const [upper,lower]=portSeam[i].map((v,k)=>v*(1-t)+portSeam[i+1][k]*t)
  // Sample the same stroke on both edges. Bleed into the unused strip
  // for mipmaps, and fade the correction before the tagline.
  const gap=lower-upper,split=upper+gap*.4
  for(let y=4260-pad;y<4800;y++){
   let src
   if(y<=upper) src=y+gap*.4
   else if(y<lower) src=split
   else src=y-gap*.6*(4800-y)/(4800-lower)
   const pos=src-4260,j=Math.floor(pos),f=pos-j
   const dst=(y-4260+pad)*stride+x*4,idx=j*stride+x*4
   for(let c=0;c<4;c++)result[dst+c]=Math.round((data[idx+c]||0)*(1-f)+(data[idx+stride+c]||0)*f)
  }
 }
 return sharp(result,{raw:{width,height,channels:4}}).png().toBuffer()
}
async function render(kit,out){
 fs.mkdirSync(out,{recursive:true})
 for(const [file,count,start,end,part] of profiles){
  const n=part==='F'?3:1
  const master=read(path.join(kit,file),S*n)
  if(master.layers.length!==count||master.layers[end].name!=='Wireframe')throw Error('Andere Paint-Kit-Version: '+file)
  for(let t=0;t<n;t++){
   const name=part+(n>1?t+1:'')
   console.log('BearAir',name)
   let base=Buffer.alloc(S*S*3,210)
   master.paint(base,t*S,0,start)
   const overlays=[]
   async function place(src,width,x,y,rot=0){
    let pic=sharp(typeof src==='string'?'Grafik/'+src+'.png':src).resize(width)
    if(rot)pic=pic.rotate(rot)
    overlays.push({input:await pic.png().toBuffer(),left:x,top:y})
   }
   if(part==='F'){
    // Coordinates in the continuous master. Both sides meet at the crown.
    const curve='M -10 1890 C 2300 1930 3100 2410 6000 2410 L 15700 2410 C 19300 2410 20100 2770 23400 3360 L 24600 3500'
    const half=(edge)=>'<path fill="'+green+'" d="'+curve+' L 24600 '+edge+' H -10 Z"/><path fill="none" stroke="'+gold+'" stroke-width="57" d="'+curve+'"/><path fill="none" stroke="'+gold+'" stroke-width="20" transform="translate(0,-95)" d="'+curve+'"/>'
    overlays.push({input:svg(S,S,'<g transform="translate('+(-t*S)+' 0)"><rect width="24576" height="6520" fill="'+ivory+'"/>' +half(-20)+'<g transform="translate(0 7770) scale(1 -1)">'+half(1250)+'</g></g>'),left:0,top:0})
    if(t===0){
     const letters=fs.readFileSync('Grafik/Laboria.png').toString('base64')
     const mark='<image width="765" height="187" href="data:image/png;base64,'+letters+'"/>'
     overlays.push({input:svg(S,S,'<g transform="matrix(1 -.128 0 1 2700 5346)">'+mark+'</g><g transform="matrix(-1 -.128 0 -1 3465 2522)">'+mark+'</g>'),left:0,top:0})
     for(const [art,w,x,y,x2] of [['Schrift',cfg.titleWidth,4610,4260,4500]]){
      const meta=await sharp('Grafik/'+art+'.png').metadata()
      overlays.push({input:await portTitle(art,w),left:x,top:y-64})
      await place(art,w,x2,7770-y-Math.round(w*meta.height/meta.width),180)
     }
    }
    if(t===2){
     const label=svg(1250,220,'<text x="12" y="185" textLength="925" lengthAdjust="spacingAndGlyphs" font-family="Arial, sans-serif" font-weight="bold" font-size="193" fill="'+ivory+'">'+registration+'</text><path fill="black" d="M985 38h240v48H985z"/><path fill="#d71920" d="M985 86h240v48H985z"/><path fill="#fcb914" d="M985 134h240v48H985z"/>')
     await place(label,1250,1390,5590);await place(label,1250,1338,1960,180)
    }
   }else if(part==='TAIL'){
    overlays.push({input:svg(S,S,'<path fill="'+green+'" d="M0 0H1750L2180 2070 1850 2090 2010 2400 1940 2810 2510 2850 2150 3550 2610 4570 0 4610Z M0 4670H1600L1980 5900 1510 6250 1980 6630 1400 8192H0Z M1770 7600L2930 3240 8180 3400 8180 3890 7130 8192 1780 8192Z"/>'),left:0,top:0})
    const logo=fs.readFileSync('Grafik/Faulmann2.png').toString('base64')
    const pic='<image width="276" height="336" preserveAspectRatio="none" transform="matrix(1 0 -.31 1 611 326)" href="data:image/png;base64,'+logo+'"/>'
    overlays.push({input:svg(S,S,'<g transform="scale(6.82666667) translate(220 460)">'+pic+'<g transform="translate(1032 753) rotate(180)">'+pic+'</g></g>'),left:0,top:0})
   }else{
    overlays.push({input:svg(S,S,'<path fill="'+green+'" d="M0 0H2530V3150L2330 3200 2320 3700H0Z M5460 0H7950V3670H5630Z M2340 5930H5870L5780 6640 6050 6830 6360 6530 6130 5940H8192V8192H6130L6340 7550 6000 7290 5750 7610 5890 8192H2300L2650 7300 2670 6740Z"/>'),left:0,top:0})
    for(const cx of [858,7154])await place('Tatze',580,cx-290,2832)
   }
   let rgb=await sharp(base,{raw}).composite(overlays).removeAlpha().raw().toBuffer()
   if(rgb.length!==base.length)rgb=await sharp(rgb,{raw:{...raw,channels:4}}).removeAlpha().raw().toBuffer()
   master.paint(rgb,t*S,start,end)
   await sharp(rgb,{raw}).resize(900).jpeg({quality:92}).toFile(path.join(out,name+'.jpg'))
   await sharp(rgb,{raw}).png({compressionLevel:3}).toFile(path.join(out,'PMDG_NG3_'+name+'_ALBD.png'))
  }
 }
}
module.exports=render
