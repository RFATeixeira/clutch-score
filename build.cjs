const fs = require('node:fs')
const path = require('node:path')
const esbuild = require('esbuild')
const onlineAssets = require('./online-assets.cjs')

process.chdir(__dirname)
require('./offline-models.cjs')
fs.rmSync('dist',{recursive:true,force:true})
fs.mkdirSync('dist', { recursive: true })
const site=path.join('dist','site')
fs.mkdirSync(site,{recursive:true})
const sourceAssets=path.resolve('web-assets')
const outputAssets=path.resolve(site,'web-assets')
for(const url of onlineAssets){
  if(!/^\/(?:local\/)?[A-Za-z0-9_.-]+\.(?:glb|svg|json|png|vpcf|wav|mp3)$/i.test(url))
    throw Error('Unsupported online asset path: '+url)
  const relative=url.slice(1)
  const source=path.resolve(sourceAssets,relative)
  const destination=path.resolve(outputAssets,relative)
  if(!source.startsWith(sourceAssets+path.sep)||!destination.startsWith(outputAssets+path.sep))
    throw Error('Unsafe online asset path: '+url)
  if(!fs.existsSync(source)||!fs.statSync(source).isFile())
    throw Error('Missing selected online asset: '+source)
  fs.mkdirSync(path.dirname(destination),{recursive:true})
  fs.copyFileSync(source,destination)
}
esbuild.buildSync({
  entryPoints: ['main.js'], bundle: true, minify: true, outfile: 'dist/editor.js'
})
// Keep the existing offline index.html usable after a build.
fs.copyFileSync('dist/editor.js', 'editor.js')
esbuild.buildSync({
  entryPoints: ['server.cjs'], bundle: true, platform: 'node', target: 'node22',
  outfile: 'dist/server.cjs', external: ['./dev.cjs'],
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
  dependencies: {ws:require('./package.json').dependencies.ws}
},null,2))
console.log('Build concluído em dist/ e cliente Netlify em dist/site/')
