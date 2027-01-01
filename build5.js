const fs=require('node:fs'),{join,resolve}=require('node:path'),sharp=require('sharp'),render=require('./render5'),cfg=require('./bearair5.json')
const variants=[['737-800','b738_ext'],['BBJ2','b73bbj2_ext']]
const types=['F1','F2','F3','TAIL','ENG']
async function build(kit,out,cache){
 const source=join(kit,'Livery Template for export in FS2024','PMDG 737-800')
 const root='PackageSources/SimObjects/Airplanes/PMDG 737-800/liveries/pmdg'
 const example=join(source,root,'PMDG 737-800 - Your Airline')
 if(!fs.existsSync(join(example,'livery.cfg')))throw Error('Bitte den entpackten Ordner mit Fuselage, Generic und Livery Template angeben.')
 if(!/^[A-Z0-9-]{2,7}$/.test(cfg.registration)||!['BW','SSW'].includes(cfg.winglets)||![cfg.green,cfg.ivory,cfg.gold].every(c=>/^#[a-f0-9]{6}$/i.test(c)))throw Error('Konfiguration prüfen')
 fs.mkdirSync(out)
 const work=cache||join(out,'Vorschau')
 if(!cache)await render(kit,work)
 const project=join(out,'BearAir.xml'),defs=join(out,'PackageDefinitions')
 fs.mkdirSync(defs)
 function xml(file,dest){
  const txt=fs.readFileSync(join(source,file),'utf8').replaceAll('pmdg-738-liveries','bearair-738-laboria').replaceAll('pmdg-aircraft-738-liveries','bearair-738').replace('LIVERY TITLE','BearAir Laboria').replace('LIVERY CREATOR','BearAir')
  fs.writeFileSync(dest,txt)
 }
 xml('pmdg_738_liveries.xml',project)
 xml('PackageDefinitions/pmdg-738-liveries.xml',join(defs,'bearair-738-laboria.xml'))
 for(const [name,tag] of variants){
  const dest=join(out,root,'PMDG 737-800 - BearAir '+name)
  fs.cpSync(example,dest,{recursive:true})
  const wing=cfg.winglets
  fs.writeFileSync(join(dest,'livery.cfg'),'[Version]\r\nmajor = 1\r\nminor = 0\r\n\r\n[GENERAL]\r\nname="BearAir '+name+' | Laboria '+cfg.registration+'"\r\n\r\n[Selection]\r\nrequired_tags = "'+tag+','+wing+'_L,'+wing+'_R"\r\n')
  for(const type of types){
   const f='PMDG_NG3_'+type+'_ALBD.png',src=join(work,f)
   const m=await sharp(src).metadata()
   if(m.width!==8192||m.height!==8192)throw Error('Format '+f)
   fs.copyFileSync(src,join(dest,'texture',f))
  }
  for(const file of ['thumbnail','thumbnail_button','thumbnail_small']){
   const target=join(dest,'thumbnail',file+'.png'),m=await sharp(target).metadata()
   await sharp('Entwurf.png').resize(m.width,m.height,{fit:'contain',background:cfg.green}).png().toFile(target)
  }
 }
 if(!cache)for(const type of types)fs.unlinkSync(join(work,'PMDG_NG3_'+type+'_ALBD.png'))
 await require('./pruefen')(out)
 console.log('SDK-Projekt fertig:',project)
}
module.exports=build
if(require.main===module){
 const kit=resolve(process.argv[2]||'PaintKit'),out=resolve(process.argv[3]||'BearAir-'+Date.now())
 process.chdir(__dirname)
 build(kit,out).catch(e=>{console.error(e.message);process.exitCode=1})
}
