// Local-only visual test harness. Never included in public/ or production routes.
import http from 'node:http';import {readFile} from 'node:fs/promises';import path from 'node:path';
const root=path.resolve('public');
http.createServer(async(req,res)=>{try{const u=new URL(req.url,'http://localhost'),name=u.pathname==='/'?'index.html':u.pathname.slice(1),file=path.resolve(root,name);if(!file.startsWith(root+path.sep))throw Error();let data=await readFile(file);if(name==='index.html'){data=data.toString().replace('<script src="/online.js" defer></script>','').replace('</body>',`<script>
OyaGame.loadCloud(OyaGame.empty('Visual QA'),'visual-test');OyaGame.authorize(true);
const stats=document.createElement('output');stats.id='renderStats';stats.style.cssText='position:fixed;bottom:0;left:0;z-index:90;background:#102c3bdd;color:white;font:10px monospace;padding:3px';document.body.append(stats);
setInterval(()=>{const r=globalThis.MarketScene?.info();if(r)stats.textContent='LOCAL VISUAL TEST · '+r.drawCalls+' calls · '+r.triangles+' triangles';},1500);
</script></body>`);}res.writeHead(200,{'Content-Type':name.endsWith('.js')?'text/javascript':name.endsWith('.png')?'image/png':'text/html','Cache-Control':'no-store'});res.end(data);}catch{res.writeHead(404);res.end('Not found');}}).listen(4180,'127.0.0.1',()=>console.log('Local-only visual QA: http://127.0.0.1:4180/'));
