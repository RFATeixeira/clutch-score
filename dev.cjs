const esbuild = require('esbuild')
const fs = require('node:fs')
const path = require('node:path')

module.exports = async function development() {
  let bundle
  let revision = Date.now()
  const context = await esbuild.context({
    absWorkingDir: __dirname, entryPoints: ['main.js'], bundle: true,
    sourcemap: 'inline', write: false, outfile: 'editor.js',
    plugins: [{
      name: 'reload',
      setup(build) {
        build.onEnd(result => {
          if (result.errors.length) return
          const output=result.outputFiles[0].contents
          if(bundle && Buffer.from(bundle).equals(output))return
          bundle = output
          revision++
          console.log('Cliente recompilado.')
        })
      }
    }]
  })
  await context.rebuild()
  await context.watch()
  for (const name of ['index.html','game.css']) {
    fs.watchFile(path.join(__dirname,name),{interval:250},()=>revision++)
  }
  return {
    revision: () => String(revision),
    asset(name) {
      if (name === '/editor.js') return bundle
      const content = fs.readFileSync(path.join(__dirname,name),'utf8')
      if (name !== '/index.html') return content
      return content.replace('</html>',`<script>
        const buildId = '${revision}';
        setInterval(async () => {
          try {
            const response = await fetch('/__revision', {cache:'no-store'});
            if (response.ok && await response.text() !== buildId) location.reload();
          } catch {}
        }, 800);
      </script></html>`)
    }
  }
}
