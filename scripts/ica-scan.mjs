import { createHash } from 'node:crypto';
import { mkdir, readFile, readdir, writeFile, rename } from 'node:fs/promises';
import { resolve, posix } from 'node:path';
import sharp from 'sharp';
import { existsSync } from 'node:fs';
import { measure, detect, rules } from './ica-rules.mjs';
import { confirmedNotes } from './ica-review.mjs';
import { inventoryNotes } from './ica-inventory.mjs';

const root = resolve(process.argv[2] || 'E:/Nguyen_lieu_game');
const out = resolve(process.env.ART_DATA_DIR || 'data','ica-audit');
await mkdir(out,{recursive:true});
async function walk(folder, pattern) {
  const list = [];
  for(const item of await readdir(resolve(root,folder),{withFileTypes:true})) {
    const path = folder+'/'+item.name;
    if(item.isDirectory()) list.push(...await walk(path,pattern));
    if(item.isFile() && pattern.test(item.name)) list.push(path);
  }
  return list.sort((a,b)=>a.localeCompare(b,'en',{numeric:true}));
}
const sources = new Map(), documents=[];
for(const path of await walk('Text',/\.txt$/i)) {
  const content = (await readFile(resolve(root,path),'utf8')).trim();
  const lines = content.split(/\r?\n/);
  const names=[];
  lines.forEach((line,i)=>{
    const name = line.match(/^Nguồn:\s*(.+)/i)?.[1]?.trim();
    if(!name) return;
    if(sources.has(name)) throw Error('Nguồn trùng trong Text · '+name);
    names.push(name);
    sources.set(name,{title:lines[i-1]?.trim(),doc:documents.length});
  });
  documents.push({path,content,names});
}
const items=[],rows=[];
for(const kind of ['Screen_game','UI_UX','Icon','Character','Background']){
  for(const path of await walk(kind,/\.(png|jpe?g|webp)$/i)){
    const parts=path.split('/');
    const source=parts.includes('_Tham_khao')?'ref':parts.includes('Mau_AI')?'ai':'game';
    const name=parts.at(-1);
    const input=await readFile(resolve(root,path));
    const id=createHash('sha256').update(input).digest('hex');
    const img=sharp(input).autoOrient();
    const {width,height}=await img.metadata();
    const screen=kind==='Screen_game' && source==='game';
    const link=screen?sources.get(name):undefined;
    const group=link ? documents[link.doc].path.split('/')[1] : parts.slice(1,-1).filter(x=>!['_Tham_khao','Mau_AI'].includes(x)).join(' / ') || kind;
    const title=link?.title || posix.parse(name).name.replaceAll('_',' ');
    const limit=screen?2400:1400;
    const previewPath=resolve(out,id+'.webp');
    if(!existsSync(previewPath)){
      const preview=await img.resize(limit,limit,{fit:'inside',withoutEnlargement:true}).webp({lossless:true}).toBuffer();
      await writeFile(previewPath,preview);
    }
    const item={path,id,source,kind,title,group,doc:link?.doc,width,height};
    items.push(item);
    if(source==='game')rows.push(await measure(item,input));
  }
}
const leads=detect(rows);
const notes=confirmedNotes(items,leads);
const pending=leads.filter(l=>!notes.some(n=>n.rule===l.rule&&n.anchors.some(a=>a.id===l.id)));
await writeFile(resolve(out,'measurements.json'),JSON.stringify({rules,rows,leads,pending},null,2));
const main=items.filter(x=>x.source==='game');
const screens=main.filter(x=>x.kind==='Screen_game');
const groups=[...new Set(screens.map(x=>x.group))];
const stats = [
  items.length+' ảnh · '+documents.length+' bản chữ · '+new Set(items.map(x=>x.id)).size+' mã SHA-256 khác nhau.',
  main.length+' ảnh làm việc, gồm '+screens.length+' màn hình và '+(main.length-screens.length)+' ảnh thành phần.',
  screens.filter(x=>x.doc!==undefined).length+' màn hình ghép được với bản chữ theo tên nguồn.',
  items.filter(x=>x.source==='ref').length+' ảnh tham khảo và '+items.filter(x=>x.source==='ai').length+' mẫu AI được tách riêng.'
];
const report=[
  '# I_Ca · Rà soát art theo nhóm', '', ...stats.map(s=>'- '+s), '',
  'Chỉ ghi nhận trên đúng phiên bản ảnh đã xem. Các mục cần đối chiếu phải được thử lại trong game.','','## Phát hiện mới','',
  ...notes.flatMap(({tag,title,area,observation,action,anchors},i)=>['### '+(i+1)+'. '+title+' · '+area,'','**'+tag+'** · '+observation,'','**Đề xuất**  '+action,'',...anchors.map(a=>'- ['+a.label+'](./'+a.id+'.webp) · '+items.find(x=>x.id===a.id).path),'']),
  '## Quy tắc và giới hạn','',
  ...Object.values(rules).map(r=>'- '+r),'',
  'Đo biên ảnh ở kích thước thu nhỏ trên '+rows.length+' ảnh. Các phép đo chuyên biệt chỉ chạy khi có cấu trúc phù hợp. Đánh giá che khuất, ý nghĩa ký hiệu và vùng cuộn bằng mắt.',
  'Đọc số trên thanh bằng mắt và đo độ dài màu hồng trên nhiều hàng pixel. Với tab, chỉ đo màu ruột chữ trên nền cục bộ, bỏ qua viền. Ngưỡng 2,5 là ngưỡng sàng lọc nội bộ.',
  'So độ sáng phân vị 96 và 4 trong vùng hình của các thẻ cùng loại ở cỡ tối đa 96 px. Chọn kiểm tra khi mức chênh trên 1 thấp hơn 55% trung vị tương ứng. Màu nền, lớp khóa và ảnh cắt có thể ảnh hưởng phép đo.',
  '[Dữ liệu đo](./measurements.json) · '+leads.length+' tín hiệu. Một lỗi có thể liên quan nhiều ảnh. Tín hiệu chưa xác nhận không được tính là lỗi.','',
  '## Màn hình theo tính năng','',
  ...groups.flatMap(group=>['### '+group.replaceAll('_',' '),'',...screens.filter(x=>x.group===group).map(x=>'- '+x.title+' — '+x.path+' — '+(documents[x.doc]?.path||'Chưa có bản chữ')),'']),
  '## Phạm vi rà soát','',
  ...['UI_UX','Icon','Character','Background'].map(kind=>'- '+kind+' · '+main.filter(x=>x.kind===kind).length+' ảnh'),
  '', 'So icon và nhân vật theo bộ cùng vai trò. Đọc UI, chữ và nền trên màn hình đầy đủ. Trạng thái khóa, lớp phủ và chủ đề sự kiện có thể tạo khác biệt có chủ ý. Các ảnh chưa ghi nhận vấn đề vẫn cần kiểm tra.'
].join('\n');
// Keep captured QA states out of similarity cohorts and approved references.
// The export is rebuilt separately from the offline Godot scene snapshots.
const extra=resolve(out,'../ica-export/catalog-extra.json');
let appendix='';
if(existsSync(extra)){
  const capture=JSON.parse(await readFile(extra,'utf8'));
  const offset=documents.length;
  const paths=new Set(items.map(x=>x.path));
  for(const row of capture.items){
    if(row.origin!=='offline-5a46fddb'||row.source!=='game'||paths.has(row.path)
      ||!capture.documents[row.doc]||!/^[a-f0-9]{64}$/.test(row.id)||!existsSync(resolve(out,row.id+'.webp')))
      throw Error('Tư liệu QA chưa hợp lệ · '+row.path);
    paths.add(row.path);
    row.doc+=offset;
  }
  documents.push(...capture.documents);
  items.unshift(...capture.items);
  const count=capture.items.filter(x=>x.kind==='Screen_game').length;
  const summary=count+' ảnh màn hình QA offline và '+count+' bảng art theo màn. Tư liệu này được lưu riêng với mẫu duyệt.';
  stats.push(summary);
  appendix='\n\n## Tư liệu bổ sung\n\n'+summary+' [Mở thư mục tra cứu](../ica-export/Thu_vien/I_Ca.md)\n';
}
const full=resolve(out,'../ica-export/catalog-resource.json');
if(existsSync(full)){
  const rows=JSON.parse(await readFile(full,'utf8'));
  const paths=new Set(items.map(x=>x.path));
  for(const row of rows){
    if(row.origin!=='library-5a46fddb'||row.source!=='game'||paths.has(row.path)
      ||!/^[a-f0-9]{64}$/.test(row.id)||!existsSync(resolve(out,row.id+'.webp')))
      throw Error('Tài nguyên chưa hợp lệ · '+row.path);
    paths.add(row.path);
  }
  items.push(...rows);
  const summary=rows.length+' ảnh và vùng cắt bổ sung từ bản 5a46fddb. Các mục ngoài frame_index được tách nhóm riêng.';
  stats.push(summary);
  appendix+='\n'+summary+' [Tải tài nguyên gốc](../ica-export/I_Ca-5a46fddb.zip) · [Danh sách](../ica-export/Nguon.csv)\n';
}
const inventory=inventoryNotes(items);
if(inventory.length){
  const lookup=new Map(items.map(p=>[p.id,p.path]));
  const cards=inventory.map(n=>[
    '### '+n.area+' · '+n.tag,'','**'+n.title+'**','',
    '- '+n.observation,'- '+n.action,'- Kiểm tra lại ở bước sau. '+n.check,
    ...n.anchors.map(a=>'- ['+a.label+'](./'+a.id+'.webp) · '+lookup.get(a.id))
  ].join('\n')).join('\n\n');
  const heading='# Túi đồ · Phiếu sửa nháp\n\nẢnh QA01 từ bản offline 5a46fddb và ảnh lưu trong kho. Các mục đang chờ chọn để giao.\n\n';
  await writeFile(resolve(out,'Tui-do.md'),heading+cards+'\n');
  appendix+='\n[Phiếu sửa nháp Túi đồ](./Tui-do.md) · '+inventory.length+' mục chờ duyệt.\n';
  notes.unshift(...inventory);
}
await writeFile(resolve(out,'I_Ca.md'),report+appendix);
const tmp=resolve(out,'catalog-'+process.pid+'.json');
await writeFile(tmp,JSON.stringify({items,documents,notes,stats}));
await rename(tmp,resolve(out,'catalog.json'));
console.log(...stats,notes.length+' nhận xét.',out);
