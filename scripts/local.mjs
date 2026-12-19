import http from 'node:http';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { Readable } from 'node:stream';
import { loadEnvFile } from 'node:process';
import { build } from 'esbuild';

// Use the same component tree and route handlers for an offline local preview.
if (process.env.ART_STUDIO_LOAD_ENV!=='0') {
  for (const file of ['.env.local','.env']) if (existsSync(file)) loadEnvFile(file);
}
const options = {bundle:true,write:false,logLevel:'warning'};
const [client,server] = await Promise.all([
  build({...options,stdin:{contents:`import {createRoot} from 'react-dom/client';import {Studio} from './app/studio';createRoot(document.getElementById('root')).render(<Studio/>);`,
    loader:'tsx',resolveDir:process.cwd()},platform:'browser',jsx:'automatic',minify:true,
    define:{'process.env.NODE_ENV':'"production"'}}),
  build({...options,absWorkingDir:process.cwd(),entryPoints:{ica:'app/api/ica/route.ts',studio:'app/api/studio/route.ts',images:'app/api/images/[id]/route.ts'},outdir:'local',platform:'node',format:'cjs',packages:'external'}),
]);
const {createRequire}=await import('node:module');
const require=createRequire(resolve('package.json'));
const modules=Object.fromEntries(server.outputFiles.map(file=>{
  const filename=file.path;
  const module={exports:{}};
  new Function('require','module','exports',file.text)(require,module,module.exports);
  return [filename.endsWith('studio.js')?'studio':filename.endsWith('ica.js')?'ica':'images',module.exports];
}));
const css=await (await import('node:fs/promises')).readFile('app/globals.css');
const html='<!doctype html><html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content"><meta name="theme-color" content="#282828"><title>Art Studio — Kho artwork</title><link rel="stylesheet" href="/studio.css"><link rel="icon" href="data:,"><div id="root"></div><script src="/studio.js" defer></script></html>';
const port=Number(process.env.PORT || 3000);
const preview=http.createServer(async (incoming,outgoing)=>{
  const host='http://'+(incoming.headers.host || '127.0.0.1:'+port);
  try {
    const url=new URL(incoming.url,host);
    const method=incoming.method || 'GET';
    let result;
    if (url.pathname==='/api/studio' && ['GET','POST'].includes(method)) {
      const request=new Request(url,{method,headers:incoming.headers,...(method==='POST'?{body:Readable.toWeb(incoming),duplex:'half'}:{})});
      result=await modules.studio[method](request);
    } else if (url.pathname==='/api/ica' && method==='GET') {
      result=await modules.ica.GET(new Request(url));
    } else if (url.pathname.startsWith('/api/images/') && method==='GET') {
      result=await modules.images.GET(new Request(url),{params:Promise.resolve({id:decodeURIComponent(url.pathname.slice(12))})});
    } else if (url.pathname==='/studio.js') result=new Response(client.outputFiles[0].contents,{headers:{'Content-Type':'text/javascript; charset=utf-8'}});
    else if (url.pathname==='/studio.css') result=new Response(css,{headers:{'Content-Type':'text/css; charset=utf-8'}});
    else if (url.pathname==='/') result=new Response(html,{headers:{'Content-Type':'text/html; charset=utf-8'}});
    else result=new Response(null,{status:404});
    outgoing.writeHead(result.status,Object.fromEntries(result.headers));
    if(result.body) Readable.fromWeb(result.body).pipe(outgoing); else outgoing.end();
  } catch (error) {
    console.error(error);
    if(!outgoing.headersSent)outgoing.writeHead(500);
    outgoing.end();
  }
});
preview.listen(port,'127.0.0.1',()=>console.log('Art Studio: http://127.0.0.1:'+preview.address().port));
