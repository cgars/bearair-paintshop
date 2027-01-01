const sharp = require('sharp')
async function lettering() {
  await sharp(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="1250" height="420"><text x="40" y="302" font-family="Georgia" font-style="italic" font-size="332" fill="#0b3024">Vesper</text></svg>')).png().toFile('Vesper.png')
  await sharp(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="1180" height="250"><text x="12" y="200" font-family="Arial" font-weight="bold" font-size="215" fill="#0B3024">D-BEAR2</text></svg>')).png().toFile('RegV.png')
}
lettering().catch(error => { console.error(error); process.exitCode = 1 })
