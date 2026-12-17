import {build} from 'vite'
import {execFileSync} from 'node:child_process'
import {mkdirSync,readFileSync,readdirSync,writeFileSync,renameSync} from 'node:fs'
import {resolve} from 'node:path'
import {createHash} from 'node:crypto'

mkdirSync('release',{recursive:true})
const bundle = await build({
  mode:'offline',logLevel:'error',
  build:{write:false,copyPublicDir:false,cssCodeSplit:false,modulePreload:false,assetsInlineLimit:100000}
})
const files = bundle.output
const js=files.find(f=>f.type==='chunk' && f.isEntry).code
const style=String(files.find(f=>f.fileName.endsWith('.css')).source)
const images={}
for(const f of readdirSync('public/images').filter(f=>f.endsWith('.webp'))){
  images['/images/'+f]='data:image/webp;base64,'+readFileSync('public/images/'+f).toString('base64')
}
const mask='data:image/svg+xml;base64,'+readFileSync('public/mask.svg').toString('base64')
const css=style.replace(/\/images\/[\w-]+\.webp/g,key=>images[key])
const jsText=js.replaceAll('/mask.svg',mask).replace(/<\/script/gi,'<\\/script')
const licenses=readFileSync('public/credits.txt','utf8')
const html=readFileSync('index.html','utf8')
  .replace('/mask.svg',mask)
  .replace('</head>',()=>'<style>'+css+'</style></head>')
  .replace(/<script type="module".*?<\/script>/,()=>`<script type="module">
const __embeddedImages=${JSON.stringify(images)};
${jsText}
</script>`)
  .replace('</body>',()=>'<template id="credits">'+licenses.replaceAll('<','&lt;')+'</template></body>')
const single='idiving.me.html', zip='idiving.me-static.zip'
writeFileSync('release/'+single,html)
const archive=resolve('release','site-'+process.pid+'.zip')
execFileSync('zip',['-q','-r',archive,'.','-x','*.DS_Store'],{cwd:'dist'})
renameSync(archive,'release/'+zip)
writeFileSync('release/SHA256SUMS',[single,zip].map(name=>createHash('sha256').update(readFileSync('release/'+name)).digest('hex')+'  '+name+'\n').join(''))
console.log('Created release/'+single+' and release/'+zip)
