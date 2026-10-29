import {build} from 'esbuild';
import {readFile,writeFile,mkdir,rm} from 'node:fs/promises';
await mkdir('public',{recursive:true});
// Restore the original detailed artwork and perspective renderer. The experimental
// procedural scene is retained in source history but must not replace recovered art.
await rm('public/scene3d.js',{force:true});
await build({entryPoints:['client/online.js'],bundle:true,platform:'browser',format:'iife',target:['safari16','chrome100'],outfile:'public/online.js',minify:true,define:{'process.env.NODE_ENV':'"production"'},logLevel:'info'});
const html=await readFile('game.html','utf8');
// Server validation executes this same deterministic gameplay code without graphics or audio assets.
await writeFile('server/runner-simulation.js',html.match(/<script>([\s\S]*?)<\/script>/)[1].replace(/data:[^'"\s]+/g,''));
await import('./build-portable.mjs');
await build({entryPoints:['client/radio.js'],bundle:true,platform:'browser',format:'iife',target:['safari16','chrome100'],loader:{'.css':'text'},outfile:'public/radio.js',minify:true,logLevel:'info'});
await writeFile('public/index.html',html.replace('</body>','<script src="/online.js" defer></script><script src="/radio.js" defer></script></body>'));
console.log('Built game + optional online client. Netlify packages server functions separately.');
