const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),sharp=require('sharp')
const {join}=path
async function check(out){
 const project=fs.readFileSync(join(out,'BearAir.xml'),'utf8')
 const def=project.match(/<Package>([^<]+)<\/Package>/)[1].replaceAll('\\','/')
 const xml=fs.readFileSync(join(out,def),'utf8')
 assert(xml.includes('BearAir Laboria')&&xml.includes('ModularSimObject'))
 const p=join(out,'PackageSources/SimObjects/Airplanes/PMDG 737-800/liveries/pmdg')
 assert.equal(fs.readdirSync(p).length,2)
 for(const name of fs.readdirSync(p)){
  const cfg=fs.readFileSync(join(p,name,'livery.cfg'),'utf8')
  assert(cfg.includes(name.endsWith('BBJ2')?'b73bbj2_ext':'b738_ext'))
  const dir=join(p,name,'texture')
  for(const key of ['F1','F2','F3','ENG','TAIL']){
   const file=join(dir,'PMDG_NG3_'+key+'_ALBD.png')
   assert(fs.existsSync(file+'.xml'))
   const m=await sharp(file).metadata()
   assert.deepEqual([m.width,m.height,m.channels],[8192,8192,3])
  }
  for(const key of ['thumbnail','thumbnail_button','thumbnail_small'])assert(fs.statSync(join(p,name,'thumbnail',key+'.png')).size>5000)
  console.log('OK:',name)
 }
}
module.exports=check
if(require.main===module)check(process.argv[2]).catch(e=>{console.error(e);process.exitCode=1})
