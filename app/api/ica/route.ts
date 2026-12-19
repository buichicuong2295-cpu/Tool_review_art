import { readFile, stat } from 'node:fs/promises';
import { resolve } from 'node:path';

export const runtime='nodejs';
// A scan atomically replaces the catalog. Reuse the allow-list across thumbnail requests.
let index: {key:string, ids:Promise<Set<string>>} | undefined;
async function imageIds(path:string) {
  const file=await stat(path,{bigint:true});
  const key=[path,file.ino,file.mtimeNs,file.size].join('|');
  if(index?.key===key) return index.ids;
  const ids=readFile(path,'utf8').then(text=>{
    const catalog:{items:{id:string}[]}=JSON.parse(text);
    return new Set(catalog.items.map(item=>item.id));
  });
  index={key,ids};
  try { return await ids; }
  catch(error) { if(index?.ids===ids) index=undefined; throw error; }
}
export async function GET(request:Request) {
  const root=resolve(process.env.ART_DATA_DIR || 'data','ica-audit');
  const id=new URL(request.url).searchParams.get('image');
  const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'};
  if(id!==null && !/^[a-f0-9]{64}$/.test(id)) return new Response(null,{status:400});
  try {
    const path=resolve(root,'catalog.json');
    if(id===null) return new Response(await readFile(path,'utf8'),{headers:{...headers,'Content-Type':'application/json; charset=utf-8'}});
    if(!(await imageIds(path)).has(id)) return new Response(null,{status:404});
    const bytes=await readFile(resolve(root,id+'.webp'));
    return new Response(new Uint8Array(bytes),{headers:{...headers,'Content-Type':'image/webp','Cache-Control':'private, max-age=86400, immutable'}});
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code==='ENOENT') return new Response(null,{status:404});
    return new Response(null,{status:500});
  }
}
