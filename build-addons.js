const fs = require('node:fs')
const path = require('node:path')
const { createHash, randomUUID } = require('node:crypto')
const { execFileSync } = require('node:child_process')
const assert = require('node:assert/strict')
const { join } = path

const projects = {
  Laboria: ['Laboria5', 'BearAir.xml', 'bearair-738-laboria', 56],
  Vesper: ['Vesper/Project4', 'Vesper.xml', 'bearair-c750-vesper', 24]
}
function stopped() {
  execFileSync('powershell.exe', ['-NoProfile', '-Command',
    'if(Get-Process FlightSimulator* -ErrorAction SilentlyContinue){exit 1}; exit 0'])
}
function inventory(root) {
  const files = new Map()
  function walk(dir) {
    for (const entry of fs.readdirSync(dir, {withFileTypes:true})) {
      const file = join(dir, entry.name)
      assert(!entry.isSymbolicLink(), file)
      if (entry.isDirectory()) walk(file)
      else {
        assert(entry.isFile(), file)
        files.set(path.relative(root,file).replaceAll('\\','/').toLowerCase(),
          createHash('sha256').update(fs.readFileSync(file)).digest('hex'))
      }
    }
  }
  assert(!fs.lstatSync(root).isSymbolicLink(), root)
  walk(root)
  return files
}
function deploy(source, addons, name, count) {
  const read = file => JSON.parse(fs.readFileSync(join(source,file),'utf8').replace(/^\uFEFF/,''))
  const entries = read('layout.json').content
  assert.equal(entries.length,count,'Unexpected layout size')
  assert(read('manifest.json').title)
  const expected = inventory(source)
  assert.equal(expected.size,count+2)
  const seen = new Set(['layout.json','manifest.json'])
  for (const {path:file,size} of entries) {
    const key = file.replaceAll('\\','/').toLowerCase()
    assert(expected.has(key) && !seen.has(key) && size > 0, file)
    seen.add(key)
    assert.equal(fs.statSync(join(source,file)).size,size,file)
  }
  const dest = join(addons,name)
  const exists = fs.existsSync(dest)
  if (exists) {
    const old = inventory(dest)
    if (require('node:util').isDeepStrictEqual(old,expected)) return console.log(name,'current')
  }
  const work = join(path.dirname(addons),'BearAir-backups',name,randomUUID())
  const stage = join(work,'stage'), backup = join(work,'previous')
  fs.mkdirSync(work,{recursive:true})
  fs.cpSync(source,stage,{recursive:true})
  assert.deepEqual(inventory(stage),expected)
  stopped()
  if (exists) fs.renameSync(dest,backup)
  let moved = false
  try {
    fs.renameSync(stage,dest)
    moved = true
    assert.deepEqual(inventory(dest),expected)
  } catch (error) {
    if (moved) fs.renameSync(dest,join(work,'failed'))
    if (exists) fs.renameSync(backup,dest)
    throw error
  }
  console.log(name,'installed',exists ? 'backup '+backup : '')
}
if (require.main === module) {
  const [, , target='Both', mode='build'] = process.argv
  assert(['Both',...Object.keys(projects)].includes(target))
  assert(['build','sync'].includes(mode))
  for (const [key,[dir,xml,name,count]] of Object.entries(projects)) {
    if (target !== 'Both' && key !== target) continue
    const cwd = join(__dirname,dir)
    if (mode === 'build') {
      stopped()
      execFileSync('D:/MSFS2024SDK/Tools/bin/fspackagetool.exe',
        [join(cwd,xml),'-forcesteam','-nopause'],{cwd,stdio:'inherit'})
    }
    deploy(join(cwd,'Packages',name),'D:/fsim/AddOns',name,count)
  }
}
module.exports = deploy
module.exports.stopped = stopped
