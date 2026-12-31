import {createRequire} from 'node:module'
import {readFileSync,writeFileSync,mkdirSync,cpSync} from 'node:fs'
import {join,resolve} from 'node:path'
const dependencies=resolve(process.env.TINTA_DEPENDENCIES||'node_modules')
const {build}=createRequire(import.meta.url)(join(dependencies,'esbuild'))
const read=f=>readFileSync(f,'utf8')
const dep=name=>join(dependencies,name)
mkdirSync('docs',{recursive:true})
cpSync('public','docs',{recursive:true})
const result=await build({
 entryPoints:['main.tsx'],bundle:true,minify:true,splitting:true,
 format:'esm',outdir:'docs',chunkNames:'part-[hash]',entryNames:'studio-[hash]',
 nodePaths:[dependencies],target:'es2022',jsx:'automatic',metafile:true,
 define:{'process.env.NODE_ENV':'"production"'}
})
const entry=Object.keys(result.metafile.outputs).find(f=>result.metafile.outputs[f].entryPoint==='main.tsx').split('/').pop()
const family='@fontsource-variable/dm-sans'
const font='dm-sans-latin-wght-normal.woff2'
cpSync(dep(family+'/files/'+font),'docs/'+font)
const css="@font-face{font-family:'DM Sans Variable';src:url('./"+font+"') format('woff2');font-style:normal;font-weight:100 1000;font-display:swap}\n"+['app/globals.css','app/kit/uniform.css','app/kit/sports-fonts.css','app/kit/flow.css'].map(read).join('\n')
writeFileSync('docs/estudio.css',css)
writeFileSync('docs/.nojekyll','')
writeFileSync('docs/licencias.txt',['react','react-dom','three','lucide-react',family].map(name=>name+'\n'+read(dep(name+'/LICENSE'))).join('\n\n'))
writeFileSync('docs/index.html','<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Tinta · Diseña tu uniforme</title><meta name="description" content="Crea un uniforme para tu equipo, compara diseños, pruébalos en 3D y solicita tu pedido."><link rel="icon" href="./favicon.svg"><link rel="stylesheet" href="./estudio.css"></head><body><div id="app"><noscript>Activa JavaScript para diseñar tu uniforme en Tinta.</noscript></div><script type="module" src="./'+entry+'"></script></body></html>')
console.log('Estudio público generado en docs/',entry)
