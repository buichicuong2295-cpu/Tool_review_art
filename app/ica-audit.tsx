import {useEffect, useState, type ReactNode} from 'react';
import {ArrowLeft, Check, Download, Search} from 'lucide-react';
import {fold} from '../lib/domain';
import {Modal} from './studio';

type Photo={id:string;path:string;kind:string;source:string;group:string;title:string;doc?:number;width:number;height:number};
type Anchor={id:string;label:string;box?:number[]};
type Note={tag:string;area:string;title:string;observation:string;action:string;anchors:Anchor[]};
type Catalog={items:Photo[];documents:{path:string;content:string;names:string[]}[];notes:Note[];stats:string[]};
const labels:Record<string,string>={notes:'Phát hiện',Screen_game:'Màn hình',UI_UX:'UI',Icon:'Icon',Character:'Nhân vật',Background:'Nền',ref:'Tham khảo',ai:'Mẫu AI'};
const features:Record<string,string>={Ho_ca:'Hồ cá',Ho_so_va_hoi_vien:'Hồ sơ và hội viên',Lang_chai:'Làng chài',Minigame:'Minigame',Nap_va_uu_dai:'Nạp và ưu đãi',Nhiem_vu:'Nhiệm vụ',Shop_danh_vong:'Shop danh vọng',Tui_do_va_ngoai_trang:'Túi đồ và ngoại trang',Tuong_than_bien_va_nhiem_vu:'Tượng Thần Biển và nhiệm vụ',Tien_te:'Tiền tệ',Vat_pham:'Vật phẩm',Nut_va_dieu_huong:'Nút và điều hướng',Thanh_va_tab:'Thanh và tab',O_va_the:'Ô và thẻ',Banner_va_tieu_de:'Banner và tiêu đề',Bang_va_panel:'Bảng và panel'};
const human=(group:string)=>group.split(' / ').map(s=>features[s]||s.replaceAll('_',' ')).join(' · ');
const preview=(p:Photo)=>'/api/ica?image='+p.id;
function exportNotes(c:Catalog){
  const lines=c.notes.map(n=>[n.tag,n.area,n.title,n.observation,n.action,n.anchors.map(a=>c.items.find(x=>x.id===a.id)?.path).join(' | ')]);
  lines.unshift(['Phân loại','Khu vực','Vấn đề','Quan sát','Đề xuất','Ảnh']);
  const csv=lines.map(row=>row.map(value=>'"'+value.replaceAll('"','""')+'"').join(',')).join('\r\n');
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob(['\uFEFF',csv],{type:'text/csv;charset=utf-8'}));
  a.download='I_Ca-ra-soat.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
function Frame({photo,box}:{photo:Photo;box?:number[]}) {
  return <span className="ica-frame" style={{aspectRatio:photo.width+'/'+photo.height,width:'min(100%, calc(var(--ica-height) * '+(photo.width/photo.height)+'))'}}>
    <img src={preview(photo)} alt={photo.title} width={photo.width} height={photo.height}/>
    {box&&<span className="ica-focus" style={{left:box[0]+'%',top:box[1]+'%',width:box[2]+'%',height:box[3]+'%'}}/>}
  </span>;
}
function DetailCrop({photo,box}:{photo:Photo;box:number[]}) {
  const [x,y,w,h]=box;
  return <span className="ica-crop" style={{aspectRatio:(photo.width*w)/(photo.height*h)}}>
    <img src={preview(photo)} alt={photo.title} style={{width:10000/w+'%',left:-100*x/w+'%',top:-100*y/h+'%'}}/>
  </span>;
}
export function IcaAudit({theme}:{theme:ReactNode}){
  const [data,setData]=useState<Catalog>();
  const [error,setError]=useState('');
  const [tab,setTab]=useState('notes');
  const [selected,setSelected]=useState(0);
  const [group,setGroup]=useState('');
  const [query,setQuery]=useState('');
  const [zoom,setZoom]=useState(false);
  const [small,setSmall]=useState(false);
  const [detail,setDetail]=useState<{photo:Photo;box?:number[]}>();
  useEffect(()=>{
    document.title='Đồng bộ I_Ca · Art Studio';
    const abort=new AbortController();
    fetch('/api/ica',{signal:abort.signal}).then(async r=>{
      if(!r.ok)throw Error(r.status===404?'Chưa có dữ liệu I_Ca. Chạy npm run ica:scan trong thư mục dự án.':'Không đọc được dữ liệu I_Ca.');
      setData(await r.json());
    }).catch(e=>{if(!abort.signal.aborted)setError(e.message);});
    return ()=>abort.abort();
  },[]);
  const items=data?.items||[];
  const inTab=(key:string)=>items.filter(p=>p.source==='game'?key===p.kind:key===p.source);
  const photos=inTab(tab);
  const groups=[...new Set(photos.map(p=>p.group))];
  const search=fold(query.trim());
  const visible=photos.filter(p=>(!group||group===p.group)&&(!search||fold([p.title,p.path,human(p.group),p.doc!==undefined?data?.documents[p.doc].content:''].join(' ')).replaceAll('_',' ').includes(search.replaceAll('_',' '))));
  const note=data?.notes[selected];
  const doc=detail?.photo.doc!==undefined?data?.documents[detail.photo.doc]:null;
  return <main className="ica-board">
    <header><a className="button" href="/"><ArrowLeft size={16}/> Kho artwork</a><h1>Đồng bộ I_Ca</h1>{theme}
      {!!data?.notes.length&&<button className="button" onClick={()=>exportNotes(data)}><Download size={16}/> Xuất {data.notes.length} nhận xét</button>}
    </header>
    {!data?<p role="status">{error||'Đang mở tư liệu…'}</p>:<>
      <nav aria-label="Nhóm tư liệu I_Ca">{Object.keys(labels).map(k=><button key={k} type="button" className={'button'+(tab===k?' primary':'')} aria-pressed={tab===k} onClick={()=>{setTab(k);setQuery('');setGroup('');setSmall(false);}}>
        {tab===k&&<Check size={15}/>} {labels[k]} <strong>{k==='notes'?data.notes.length:inTab(k).length}</strong></button>)}</nav>
      {tab==='notes' ? note?<div className="ica-pair">
        <section className="ica-index" aria-label="Chọn phát hiện">
          <p>Rà sơ bộ · {inTab('Screen_game').length} màn hình · {data.documents.length} bản chữ</p>
          {data.notes.map((n,i)=><button key={n.title} aria-pressed={i===selected} onClick={()=>{setSelected(i);setZoom(false);}}>
            <span>{i+1}. {n.title}</span><small>{n.area}</small></button>)}
        </section>
        <article className="ica-case">
          <div className="ica-heading"><div><small>{note.area}</small><h2>{note.title}</h2></div>
            {note.anchors.some(a=>a.box)&&<button className="button" aria-pressed={zoom} onClick={()=>setZoom(!zoom)}>{zoom?'Xem toàn màn':'Phóng to vùng'}</button>}
          </div>
          <div className="ica-evidence">{note.anchors.map(a=>{
            const p=items.find(x=>x.id===a.id)!;
            return <button key={a.id} onClick={()=>setDetail({photo:p,box:a.box})}>
              {zoom&&a.box?<DetailCrop photo={p} box={a.box}/>:<Frame photo={p} box={a.box}/>}<span>{a.label}</span></button>;
          })}</div>
          <div className="ica-advice"><b>{note.tag}</b><p>{note.observation}</p><b>Đề xuất</b><p>{note.action}</p></div>
          <small>Nhấn ảnh để xem lớn. Hãy xác nhận phiên bản đang chạy trước khi giao sửa.</small>
        </article>
      </div>:<p>Chưa có nhận xét cho phiên bản ảnh này. Chọn nhóm để xem tư liệu.</p>:<>
        <div className="ica-controls">
          <label><Search size={17}/><input type="search" aria-label="Tìm trong nhóm" placeholder={tab==='Screen_game'?'Tìm tên màn, chữ trong game…':'Tìm theo tên hoặc thư mục…'} value={query} onChange={e=>setQuery(e.target.value)}/></label>
          <select value={group} aria-label="Lọc nhóm nhỏ" onChange={e=>setGroup(e.target.value)}>
            <option value="">Tất cả nhóm ({groups.length})</option>{groups.map(x=><option key={x} value={x}>{human(x)}</option>)}
          </select>
          {tab==='Icon'&&<button className={'button'+(small?' primary':'')} aria-pressed={small} onClick={()=>setSmall(!small)}>{small&&<Check size={15}/>} Mô phỏng 40 px</button>}
          <span role="status">{visible.length} / {photos.length} ảnh</span>
        </div>
        <small>{tab==='Screen_game'?'Mở ảnh để đọc bản chữ đi kèm.':tab==='ref'||tab==='ai'?'Tư liệu riêng, chưa được dùng làm chuẩn duyệt.':tab==='UI_UX'||tab==='Background'?'Ảnh thành phần. Xem toàn màn hình trước khi kết luận về bố cục hoặc độ tương phản.':'So các ảnh cùng vai trò. Ảnh cắt có thể mang theo lớp phủ và số lượng của UI.'}</small>
        <section key={tab+group+query} className={'ica-grid '+(tab==='Screen_game'?'screens':'')+(small?' small':'')} aria-label="Ảnh cùng nhóm">
          {visible.map(p=><button key={p.path} title={p.path} onClick={()=>setDetail({photo:p})}>
            <img loading="lazy" src={preview(p)} alt=""/><strong>{p.title}</strong><small>{human(p.group)}</small>
          </button>)}
          {!visible.length&&<p>Không có ảnh phù hợp.</p>}
        </section>
      </>}
      {detail&&<Modal wide title={detail.photo.title} className="ica-dialog" onClose={()=>setDetail(undefined)}>
        <div className="ica-detail">
          <Frame photo={detail.photo} box={detail.box}/>
          <div><b>{human(detail.photo.group)}</b><p>{detail.photo.path}</p><small>{detail.photo.width} × {detail.photo.height} px · ảnh nguồn</small>
            {detail.photo.kind==='Icon'&&<div className="ica-sizes">{['#fcfcfc','#303030'].map(c=><img key={c} src={preview(detail.photo)} style={{background:c}} alt=""/>) }Mô phỏng 40 px</div>}
            {detail.box&&<button className="button" onClick={()=>setDetail({photo:detail.photo})}>Ẩn vùng đánh dấu</button>}
            <a className="button" href={preview(detail.photo)} target="_blank" rel="noreferrer">Mở ảnh lớn</a>
            {doc&&<><h3>{doc.names.length>1?'Bản chữ chung cho '+doc.names.length+' màn':'Bản chữ'}</h3><p className="ica-copy">{doc.content}</p></>}
          </div>
        </div>
      </Modal>}
    </>}
  </main>;
}
