const fs = require('node:fs')
const {join,resolve} = require('node:path')
const {execFileSync} = require('node:child_process')
const assert = require('node:assert/strict')
const deploy = require('./build-addons')
const {stopped} = deploy
const projects = {
  Laboria: ['BearAir.xml','bearair-738-laboria',56],
  Vesper: ['Vesper.xml','bearair-c750-vesper',24]
}
process.chdir(__dirname)
const [mode, aircraft] = process.argv.slice(2)
assert(['Development','Release'].includes(mode) && Object.hasOwn(projects,aircraft),
  'Paintshop.cmd Development|Release Laboria|Vesper')
const [xml,name,count] = projects[aircraft]
const root = resolve('Development')
const project = join(root,aircraft)
const options = {stdio:'inherit'}
function generate() {
  const temp = fs.mkdtempSync(join(root,aircraft+'-'))
  const next = join(temp,'new')
  if (aircraft === 'Laboria') {
    execFileSync(process.execPath,['build5.js','PaintKit',next],options)
  } else {
    execFileSync('python',['design4.py',next],{...options,cwd:resolve('Vesper')})
  }
  assert(fs.statSync(join(next,xml)).size > 0)
  const names = [xml,'PackageDefinitions','PackageSources']
  if (aircraft === 'Laboria') names.push('Vorschau')
  else names.push('sides4.jpg')
  fs.mkdirSync(project,{recursive:true})
  const previous = join(temp,'previous')
  fs.mkdirSync(previous)
  const saved = [], installed = []
  try {
    for (const file of names) {
      const dest = join(project,file)
      if (fs.existsSync(dest)) {
        fs.renameSync(dest,join(previous,file))
        saved.push(file)
      }
      fs.renameSync(join(next,file),dest)
      installed.push(file)
    }
  } catch (error) {
    for (const file of installed.reverse()) fs.renameSync(join(project,file),join(next,file))
    for (const file of saved.reverse()) fs.renameSync(join(previous,file),join(project,file))
    throw error
  }
  fs.rmSync(temp,{recursive:true,force:true})
  console.log('DevMode > Open Project >',join(project,xml),' > Build and Mount')
}
function release() {
  assert(fs.existsSync(join(project,xml)),'Run Development first')
  stopped()
  execFileSync('D:/MSFS2024SDK/Tools/bin/fspackagetool.exe',
    [join(project,xml),'-forcesteam','-nopause'],{...options,cwd:project})
  deploy(join(project,'Packages',name),'D:/fsim/AddOns',name,count)
}
fs.mkdirSync(root,{recursive:true})
const lock = join(root,'.paintshop-lock')
fs.mkdirSync(lock)
try {
  if (mode === 'Development') generate()
  else release()
} finally { fs.rmdirSync(lock) }
