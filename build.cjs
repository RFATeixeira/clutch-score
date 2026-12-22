const fs = require('node:fs')
const path = require('node:path')
const esbuild = require('esbuild')

process.chdir(__dirname)
require('./offline-models.cjs')
fs.rmSync('dist',{recursive:true,force:true})
fs.mkdirSync('dist', { recursive: true })
const site=path.join('dist','site')
fs.mkdirSync(site,{recursive:true})
esbuild.buildSync({
  entryPoints: ['main.js'], bundle: true, minify: true, outfile: 'dist/editor.js'
})
// Keep the existing offline index.html usable after a build.
fs.copyFileSync('dist/editor.js', 'editor.js')
esbuild.buildSync({
  entryPoints: ['server.cjs'], bundle: true, platform: 'node', target: 'node22',
  outfile: 'dist/server.cjs', external: ['./dev.cjs','firebase-admin/*'],
  define: { BUNDLED_SERVER: 'true' }
})
for (const file of ['index.html', 'game.css', 'CANNON-LICENSE.txt', 'THREE-LICENSE.txt']) {
  fs.copyFileSync(file, path.join('dist', file))
  if(file==='index.html'||file==='game.css'||file.endsWith('-LICENSE.txt'))
    fs.copyFileSync(file,path.join(site,file))
}
const serverUrl=(process.env.CLUTCH_SERVER_URL||'').replace(/\/+$/,'')
if(String(process.env.NETLIFY).toLowerCase()==='true'){
  let endpoint
  try{endpoint=new URL(serverUrl)}catch{}
  if(!endpoint||endpoint.protocol!=='https:'||endpoint.origin!==serverUrl)
    throw Error('Set CLUTCH_SERVER_URL to the HTTPS origin of the persistent game server before deploying to Netlify.')
}
const config='window.CLUTCH_SERVER_URL='+JSON.stringify(serverUrl)+';\n'
fs.writeFileSync(path.join('dist','config.js'),config)
fs.writeFileSync(path.join(site,'config.js'),config)
fs.copyFileSync(path.join('dist','editor.js'),path.join(site,'editor.js'))
fs.copyFileSync('node_modules/ws/LICENSE','dist/WS-LICENSE.txt')
fs.writeFileSync('dist/package.json',JSON.stringify({
  private: true,
  engines: {node: '>=22'},
  scripts: {start: 'node server.cjs'},
  dependencies: {'firebase-admin':require('./package.json').dependencies['firebase-admin']}
},null,2))
console.log('Build concluído em dist/ e cliente Netlify em dist/site/')
