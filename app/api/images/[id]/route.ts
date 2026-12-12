import { readFile } from 'node:fs/promises';
import { resolve, extname } from 'node:path';
import sharp from 'sharp';
import { getRecord, imageDir } from '../../../../lib/db';
import { mimeByFormat } from '../../../../lib/operations';

export const runtime = 'nodejs';
export async function GET(request: Request, { params }: {params:Promise<{id:string}>}) {
  const {id}=await params;
  const asset=getRecord('assets',id);
  if (!asset) return new Response(null,{status:404});
  const data=await readFile(resolve(imageDir,asset.filename)).catch(()=>null);
  if (!data) return new Response(null,{status:404});
  const format=extname(asset.filename).slice(1);
  const headers:Record<string,string>={
    'Content-Type':mimeByFormat[format] || 'application/octet-stream',
    'X-Content-Type-Options':'nosniff',
    'Cache-Control':'private, max-age=31536000, immutable',
  };
  const query=new URL(request.url).searchParams;
  if(query.has('download'))headers['Content-Disposition']=`attachment; filename*=UTF-8''${encodeURIComponent(asset.name.replace(/[\r\n]/g,''))}.${format}`;
  else if(query.has('thumbnail')&&Math.max(asset.width,asset.height)>480){
    try {
      const image=sharp(data);
      const {pages}=await image.metadata();
      if((pages??1)===1){
        const thumbnail=await image.autoOrient().resize(480,480,{fit:'inside',withoutEnlargement:true}).webp({quality:85}).toBuffer();
        if(thumbnail.length<data.length)return new Response(Uint8Array.from(thumbnail),{headers:{...headers,'Content-Type':'image/webp'}});
      }
    } catch { /* A preview failure can fall back to the source image. */ }
  }
  return new Response(data, {headers});
}
