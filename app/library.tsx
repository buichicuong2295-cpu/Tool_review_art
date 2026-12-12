'use client';

import { cloneElement, useId, useState, type FormEvent, type ReactElement } from 'react';
import { BookOpen, ChevronDown, CircleHelp, GitCompareArrows, Plus, Search, Sparkles, X } from 'lucide-react';
import { activeAssets, criteria, fold, kinds, ruleStates, type Asset, type Criterion, type Region, type Rule, type Workspace } from '../lib/domain';
import { Badge, dateLabel, imageUrl, Modal, thumbnailUrl, type Call } from './studio';
import { ScreenPage } from './screen-page';
import { ArtKindFilter, artGroupFor, matchesArtGroup, type ArtFilter } from './art-kind-filter';

export function Library({data,loading,call,kind,setKind,onAsset}:{data:Workspace;loading:boolean;call:Call;kind:ArtFilter;setKind:(value:ArtFilter)=>void;onAsset:(id:string)=>void}) {
  const [query,setQuery]=useState('');
  const [criterion,setCriterion]=useState('');
  const [state,setState]=useState('');
  const [view,setView]=useState<Rule|null>(null);
  const [edit,setEdit]=useState<{rule?:Rule;asset?:Asset}|null>(null);
  const [showCases,setShowCases]=useState(false);
  const [showKnowledge,setShowKnowledge]=useState(false);
  const [updatingKnowledge,setUpdatingKnowledge]=useState('');
  const knowledge=(data.knowledge||[]).slice().sort((a,b)=>b.updated.localeCompare(a.updated));
  const activeRule=data.rules.find(r=>r.id===view?.id) || view;
  const available=new Set(activeAssets(data.assets,data.trash).map(a=>a.id));
  const current=data.rules.filter(r=>available.has(r.afterId)&&(state ? r.state===state : r.state!=='Ngừng áp dụng'));
  const visible=current.filter(r=>matchesArtGroup(r.kind,kind)
    &&(!query||fold([r.title,r.scope,r.screen,r.goal,r.style,r.notes,r.lesson].join(' ')).includes(fold(query)))
    &&(!criterion||r.criterion===criterion))
    .sort((a,b)=>b.created.localeCompare(a.created)||b.revision-a.revision);
  const withoutReason=data.approvals.filter(a=>available.has(a.assetId) && !a.reason && !data.rules.some(r=>r.afterId===a.assetId));
  const filtered=!!(kind||query||criterion||state);
  function resetFilters() {
    setKind('');setQuery('');setCriterion('');setState('');
  }
  return <>
    <div className="page-intro library-intro"><div><h1>Thư viện chuẩn art</h1><p>Tra cứu các ví dụ đã duyệt và lưu kinh nghiệm sản xuất theo từng tiêu chí.</p></div>
      <div className="button-row"><button className="button" onClick={()=>setShowKnowledge(true)}><BookOpen size={16}/> Kinh nghiệm review <span className="total">{knowledge.length}</span></button>
        {!!withoutReason.length&&<button className="button" onClick={()=>setShowCases(true)}>Ca chờ rút bài học <span className="total">{withoutReason.length}</span></button>}
        <button className="button primary" onClick={()=>setEdit({})}><Plus size={17}/> Thêm mẫu / quy tắc</button></div></div>
    <ArtKindFilter kinds={current.map(rule=>rule.kind)} value={kind} onChange={setKind}/>
    <div className="filter-row library-filters">
      <label className="search-control"><Search size={17}/><input aria-label="Tìm chuẩn art" placeholder="Tìm mẫu, quy tắc hoặc phạm vi..." value={query} onChange={e=>setQuery(e.target.value)}/></label>
      <label className="select-control"><select aria-label="Lọc theo tiêu chí" value={criterion} onChange={e=>setCriterion(e.target.value)}><option value="">Tất cả tiêu chí</option>{Object.entries(criteria).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select><ChevronDown size={14}/></label>
      <label className="select-control"><select aria-label="Lọc theo trạng thái quy tắc" value={state} onChange={e=>setState(e.target.value)}><option value="">Hiện hành + đề xuất</option>{ruleStates.map(s=><option key={s}>{s}</option>)}</select><ChevronDown size={14}/></label>
    </div>
    <ScreenPage id="library" scope={JSON.stringify([query,kind,criterion,state])} items={visible} layout="reference-grid"
      empty={<div className="empty-block" role="status"><BookOpen size={30}/><h3>{loading?'Đang tải mẫu chuẩn…':filtered?'Không tìm thấy mẫu phù hợp':'Chưa có mẫu chuẩn art'}</h3>
        {!loading&&(filtered?<button className="button compact" onClick={resetFilters}><X size={14}/> Xóa bộ lọc</button>:<p>Thêm mẫu trong thư viện hoặc khi chốt bản art.</p>)}
      </div>}>
      {page=><div className="asset-grid library-grid screen-grid">{page.map(rule=>{
        const criterionLabel=criteria[rule.criterion];
        const titleIncludesCriterion=rule.title===criterionLabel||rule.title.startsWith(criterionLabel+' · ');
        return <button className="asset-card" key={rule.id} onClick={()=>setView(rule)}>
          <div className={'asset-cover '+(rule.beforeId?'library-pair':'')}>{rule.beforeId&&<img src={thumbnailUrl(rule.beforeId)} alt="Bản trước" loading="lazy"/>}
            <img src={thumbnailUrl(rule.afterId)} alt={rule.beforeId?'Bản sau':''} loading="lazy"/></div>
          <div className="asset-info">
            <div className="asset-title-line"><span className="cover-kind" data-art-kind={artGroupFor(rule.kind)}>{rule.kind}</span><span className="version">v{rule.revision}</span></div>
            <h2 title={rule.title}>{rule.title}</h2>
            {!titleIncludesCriterion&&<p title={criterionLabel}>{criterionLabel}</p>}
            <div className="library-card-status"><Badge value={rule.state}/>{rule.beforeId&&<span>Trước / sau</span>}</div>
          </div>
        </button>;
      })}</div>}
    </ScreenPage>
    {showKnowledge&&<Modal title="Kinh nghiệm review" onClose={()=>setShowKnowledge(false)} wide>
      {knowledge.length?<div className="stack">{knowledge.map(entry=><article className="lesson-form knowledge-entry" key={entry.id}>
        <div className="source-head"><h3>{entry.title}</h3><Badge value={entry.active?'Đang áp dụng':'Ngừng áp dụng'}/></div>
        <p className="hint">{entry.source==='Chat'?'Feedback trong chat':'Góp ý và xác nhận trong tool'} · {entry.projectWide?'Định hướng dự án':entry.kinds.join(', ')} · {dateLabel(entry.updated)}</p>
        {entry.scope&&<p className="hint">Phạm vi · {entry.scope}</p>}
        <p className="knowledge-text">{entry.lesson}</p>
        <button type="button" className="button compact" disabled={!!updatingKnowledge} onClick={async()=>{
          setUpdatingKnowledge(entry.id);
          try{await call('setReviewKnowledgeActive',{id:entry.id,active:!entry.active},entry.active?'Đã ngừng áp dụng kinh nghiệm.':'Đã bật kinh nghiệm.');}
          finally{setUpdatingKnowledge('');}
        }}>{entry.active?'Ngừng áp dụng':'Áp dụng lại'}</button>
      </article>)}</div>:<p className="hint">Góp ý thủ công và quyết định của bạn khi xác nhận review sẽ xuất hiện ở đây.</p>}
    </Modal>}
    {showCases&&<Modal title="Ca đã chốt chờ rút bài học" onClose={()=>setShowCases(false)} wide><div className="history-list">
      {withoutReason.map(a=><div className="history-item" key={a.id}><img src={imageUrl(a.assetId)} alt=""/><div><h3>{a.context.name}</h3><p>{a.context.version} · {dateLabel(a.created)}</p></div>
        <button className="button compact" onClick={()=>{setShowCases(false);setEdit({asset:data.assets.find(asset=>asset.id===a.assetId)});}}><Plus size={15}/> Tạo đề xuất</button></div>)}</div></Modal>}
    {activeRule&&<RuleEvidence rule={activeRule} data={data} close={()=>setView(null)} onAsset={id=>{setView(null);onAsset(id);}}>
      <div className="dialog-actions">
        <label className="inline-select">Trạng thái <select aria-label="Trạng thái quy tắc" value={activeRule.state} onChange={e=>void call('ruleState',{id:activeRule.id,state:e.target.value},'Đã cập nhật trạng thái quy tắc.')}>{ruleStates.map(s=><option key={s}>{s}</option>)}</select></label>
        <button className="button primary" onClick={()=>{setView(null);setEdit({rule:activeRule});}}><Plus size={16}/> Tạo phiên bản thay thế</button></div>
    </RuleEvidence>}
    {edit&&<RuleEditor data={data} prior={edit.rule} source={edit.asset} call={call} close={()=>setEdit(null)}/>}
  </>;
}
function EvidenceImage({id,region,label}:{id:string;region:Region|null;label:string}) {
  return <div className="evidence-cell"><strong>{label}</strong><div className="evidence-image"><img src={imageUrl(id)} alt={label}/>
    {region&&<span className="annotation annot-active passive" style={{left:region.x*100+'%',top:region.y*100+'%',width:region.w*100+'%',height:region.h*100+'%'}}><span>{region.label}</span></span>}
  </div></div>;
}
export function RuleEvidence({rule,data,close,onAsset,children}:{rule:Rule;data:Workspace;close:()=>void;onAsset:(id:string)=>void;children?:React.ReactNode}) {
  const approval=data.approvals.find(a=>a.id===rule.approvalId);
  const [source,setSource]=useState<Rule|null>(null);
  return <Modal title={rule.title} onClose={close} wide>
    <div className="evidence-meta"><Badge value={rule.state}/><span>Quy tắc v{rule.revision}</span><span>{criteria[rule.criterion]}</span><span>{dateLabel(rule.created)}</span></div>
    <div className={'evidence-grid '+(!rule.beforeId?'single':'')}>
      {rule.beforeId&&<EvidenceImage id={rule.beforeId} region={rule.beforeRegion} label="Trước sửa"/>}
      <EvidenceImage id={rule.afterId} region={rule.region} label={rule.beforeId?'Sau khi duyệt':'Ảnh mẫu'}/>
    </div>
    <dl className="metadata compact-meta">
      {Object.entries({'Bài học':rule.lesson,'Phạm vi áp dụng':rule.scope,'Màn hình':rule.screen,'Mục tiêu':rule.goal,'Phiên bản style':rule.style,'Loại asset / vùng':rule.kind,'Ngoại lệ':rule.exception,'Ghi chú gốc của họa sĩ':rule.authorNote,'Ghi chú / hướng dẫn kỹ thuật':rule.notes,'Lý do chốt bản art':approval?.reason}).filter(([,value])=>value).map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
    </dl>
    {!!rule.colors.length&&<div className="swatch-list">{rule.colors.map(c=><span key={c.id} className="color-row" title={`Vị trí ${Math.round(100*c.x)}%, ${Math.round(100*c.y)}%`}><i style={{background:c.hex}}/><strong>{c.hex}</strong> {c.role}</span>)}</div>}
    {!!rule.sourceIds.length&&<div className="stack pad-top"><strong>Ca làm căn cứ</strong>{rule.sourceIds.map(id=>{
      const r=data.rules.find(item=>item.id===id);
      return r&&<button className="text-button" key={id} onClick={()=>setSource(r)}>{r.title} · v{r.revision}</button>;
    })}</div>}
    <button className="text-button pad-top" onClick={()=>onAsset(rule.afterId)}><GitCompareArrows size={16}/> Mở ảnh và lịch sử</button>
    {children}
    {source&&<RuleEvidence rule={source} data={data} close={()=>setSource(null)} onAsset={onAsset}/>}
  </Modal>;
}
export function screenLimit(screen='') {
  return fold(screen)==='tat ca'?'':screen;
}

function RuleField({label,help,children,wide=false}: {
  label:string;help:string;children:ReactElement<{id?:string;'aria-describedby'?:string}>;wide?:boolean;
}) {
  const id=useId();
  const helpId=id+'-help';
  const [open,setOpen]=useState(false);
  return <div className={'field rule-field'+(wide?' wide':'')}>
    <div className="rule-field-heading">
      <label htmlFor={id}>{label}</label>
      <button type="button" className="rule-field-help" aria-label={'Giải thích: '+label} aria-controls={helpId} aria-expanded={open} onClick={()=>setOpen(!open)}>
        <CircleHelp size={16} aria-hidden="true"/>
      </button>
    </div>
    {cloneElement(children,{id,'aria-describedby':open?helpId:undefined})}
    <p className="rule-field-note" id={helpId} hidden={!open}>{help}</p>
  </div>;
}

export function RuleEditor({data,prior,source,selection,call,close}:{
  data:Workspace;prior?:Rule;source?:Asset;selection?:{criterion:Criterion;region:Region|null};call:Call;close:()=>void;
}) {
  const [afterId,setAfterId]=useState(prior?.afterId || source?.id || '');
  const [beforeId,setBeforeId]=useState(prior?.beforeId || data.approvals.find(a=>a.assetId===source?.id)?.beforeId || '');
  const [criterion,setCriterion]=useState<Criterion>(prior?.criterion || selection?.criterion || 'layout');
  const [title,setTitle]=useState(prior?.title||'');
  const [lesson,setLesson]=useState(prior?.lesson||'');
  const [scope,setScope]=useState(prior?.scope||source?.screen||'');
  const [exception,setException]=useState(prior?.exception||source?.exception||'');
  const [kind,setKind]=useState(prior?.kind||selection?.region?.kind||source?.kind||'Chưa phân loại');
  const [screen,setScreen]=useState(prior?.screen ?? screenLimit(source?.screen));
  const [goal,setGoal]=useState(prior?.goal||source?.goal||'');
  const [style,setStyle]=useState(prior?.style||source?.style||'');
  const [authorNote,setAuthorNote]=useState(prior?.authorNote||source?.notes||'');
  const [sourceIds,setSourceIds]=useState(prior?.sourceIds||[]);
  const [pending,setPending]=useState('');
  const available=activeAssets(data.assets,data.trash);
  const priorBefore=data.assets.find(a=>a.id===prior?.beforeId);
  const beforeOptions=priorBefore&&!available.some(a=>a.id===priorBefore.id)?[...available,priorBefore]:available;
  const after=data.assets.find(a=>a.id===afterId);
  const before=data.assets.find(a=>a.id===beforeId);
  const initialRegion=prior?.afterId===afterId?prior?.region:source?.id===afterId?selection?.region:null;
  async function submit(e:FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPending('save');
    const result=await call('rule',{...Object.fromEntries(new FormData(e.currentTarget)),previousId:prior?.id,sourceIds},'Đã lưu quy tắc.');
    setPending('');
    if(result)close();
  }
  return <Modal title={prior?'Thay thế quy tắc v'+prior.revision:selection?'Lưu làm mẫu chuẩn':'Thêm mẫu / quy tắc art'} onClose={close} wide>
    <form onSubmit={submit}>
      {!available.length&&<div className="note">Hãy tải hoặc khôi phục ít nhất một ảnh vào Kho artwork trước khi thêm mẫu.</div>}
      <p className="hint rule-form-help">Bấm dấu <strong>?</strong> cạnh tên ô để xem cách điền.</p>
      <div className="form-grid">
        <RuleField label="Ảnh mẫu / bản cuối" help="Chọn ảnh thể hiện cách làm bạn muốn team dùng làm mẫu."><select name="afterId" value={afterId} required onChange={e=>{
          const a=data.assets.find(item=>item.id===e.target.value);
          setAfterId(e.target.value);
          if(a){setKind(a.kind);setScreen(screenLimit(a.screen));setGoal(a.goal);setStyle(a.style);setAuthorNote(a.notes);}
        }}><option value="">Chọn từ kho artwork</option>{available.map(a=><option key={a.id} value={a.id}>{a.name} · {a.version}</option>)}</select></RuleField>
        <RuleField label="Ảnh trước sửa" help="Thêm bản cũ nếu bạn muốn cho team xem điểm đã chỉnh. Có thể bỏ qua."><select name="beforeId" value={beforeId} onChange={e=>setBeforeId(e.target.value)}><option value="">Không chọn</option>{beforeOptions.filter(a=>a.id!==afterId).map(a=><option key={a.id} value={a.id}>{a.name} · {a.version}</option>)}</select></RuleField>
        <RuleField label="Vùng minh họa trên bản cuối" help="Chọn phần đã khoanh trong ảnh mẫu, ví dụ nút Nhận. Chọn Toàn ảnh nếu quy tắc áp dụng cho cả bố cục."><select key={afterId} name="regionId" defaultValue={initialRegion?.id || ''}><option value="">Toàn ảnh</option>{after?.regions.map(r=><option key={r.id} value={r.id}>{r.label}</option>)}</select></RuleField>
        <RuleField label="Vùng minh họa trên bản trước" help="Nếu có ảnh trước sửa, chọn vùng tương ứng trong ảnh đó để dễ nhìn ra khác biệt."><select key={beforeId} name="beforeRegionId" defaultValue={prior?.beforeRegion?.id || ''}><option value="">Toàn ảnh</option>{before?.regions.map(r=><option key={r.id} value={r.id}>{r.label}</option>)}</select></RuleField>
        <RuleField label="Tiêu chí" help="Chọn khía cạnh bạn muốn lấy làm chuẩn, ví dụ bố cục nếu bài học nói về vị trí nút và khung thưởng."><select name="criterion" value={criterion} onChange={e=>{setCriterion(e.target.value as Criterion);setSourceIds([]);}}>{Object.entries(criteria).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></RuleField>
        <RuleField label="Loại asset / vùng" help="Chọn loại artwork sẽ dùng quy tắc này để đối chiếu, ví dụ UI thuần, Icon hoặc Nhân vật."><select name="kind" value={kind} onChange={e=>setKind(e.target.value as Asset['kind'])}>{kinds.map(k=><option key={k}>{k}</option>)}</select></RuleField>
        <RuleField label="Tên quy tắc" help="Đặt tên theo điều team cần nhớ, ví dụ Đặt nút Nhận dưới khung thưởng." wide><input name="title" required value={title} onChange={e=>setTitle(e.target.value)}/></RuleField>
        <RuleField label="Phạm vi áp dụng" help="Mô tả tình huống nên dùng quy tắc, ví dụ popup nhận thưởng có một nút chính. Tool dùng mô tả này để ưu tiên mẫu phù hợp." wide><input name="scope" value={scope} onChange={e=>setScope(e.target.value)} placeholder="VD: Giá mua trên thẻ vật phẩm thường"/></RuleField>
        <RuleField label="Giới hạn theo màn hình" help="Điền đúng tên màn đã gắn cho artwork nếu quy tắc chỉ dùng ở màn đó. Để trống để dùng cho nhiều màn."><input name="screen" value={screen} onChange={e=>setScreen(e.target.value)} placeholder="Để trống nếu dùng chung"/></RuleField>
        <RuleField label="Giới hạn phiên bản style" help="Điền đúng nhãn style đã gắn cho artwork nếu quy tắc chỉ dùng cho style đó. Để trống để dùng cho nhiều style."><input name="style" value={style} onChange={e=>setStyle(e.target.value)} placeholder="Để trống nếu dùng chung"/></RuleField>
        <RuleField label="Mục tiêu người chơi" help="Nêu điều người chơi cần hiểu hoặc làm được, ví dụ nhìn ra phần thưởng và biết bấm Nhận ở đâu." wide><input name="goal" value={goal} onChange={e=>setGoal(e.target.value)}/></RuleField>
        <RuleField label="Ghi chú gốc của họa sĩ" help="Giữ lời giải thích hoặc ràng buộc ban đầu của họa sĩ, ví dụ cần dùng đúng cỡ nút trong bộ UI hiện tại." wide><textarea name="authorNote" rows={2} value={authorNote} onChange={e=>setAuthorNote(e.target.value)}/></RuleField>
        <RuleField label="Ghi chú hoặc hướng dẫn kỹ thuật" help="Ghi thông số hoặc cách thực hiện có thể làm theo, ví dụ căn nút theo chính giữa khung thưởng." wide><textarea name="notes" rows={2} defaultValue={prior?.notes} placeholder="VD: Hướng sáng, cạnh bóng, độ bão hòa hoặc diện tích màu nhấn"/></RuleField>
        <RuleField label="Ngoại lệ" help="Ghi lúc được làm khác quy tắc, ví dụ popup có hai nút cần bố trí theo hàng ngang." wide><input name="exception" value={exception} onChange={e=>setException(e.target.value)}/></RuleField>
        <RuleField label="Bài học" help="Ghi điều cụ thể team nên làm theo, ví dụ căn nút Nhận dưới khung thưởng và chừa khoảng hở để hai phần tách rõ." wide><textarea name="lesson" rows={3} value={lesson} onChange={e=>setLesson(e.target.value)}/></RuleField>
        <RuleField label="Trạng thái" help="Đề xuất để team xem lại. Đã duyệt để tool có thể dùng làm mẫu đối chiếu. Ngừng áp dụng để giữ lịch sử."><select name="state" defaultValue={selection?'Đã duyệt':'Đề xuất'}>{ruleStates.map(s=><option key={s}>{s}</option>)}</select></RuleField>
      </div>
      <div className="dialog-actions">
        <button type="button" className="button" disabled={!afterId||!!pending} onClick={async e=>{
          const form=e.currentTarget.form;
          const notes=form?new FormData(form).get('notes'):'';
          setPending('ai');
          const result=await call<{title:string;lesson:string;scope:string;exception:string;sourceIds:string[];beforeId:string}>('lesson',{afterId,beforeId,criterion,kind,notes},'Đã điền đề xuất. Kiểm tra nội dung rồi lưu.',false);
          setPending('');
          if(result){setTitle(result.title);setLesson(result.lesson);setScope(result.scope);setException(result.exception);setSourceIds(result.sourceIds);setBeforeId(result.beforeId);}
        }}><Sparkles size={16}/>{pending==='ai'?'Đang đề xuất…':'AI đề xuất bài học'}</button>
        <button className="button primary" disabled={!available.length||!!pending}>Lưu quy tắc</button></div>
    </form>
  </Modal>;
}
