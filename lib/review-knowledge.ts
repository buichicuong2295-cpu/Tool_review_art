import { randomUUID } from 'node:crypto';
import { all, getRecord, save } from './db';
import { criteria, fold, kinds, type Asset, type Criterion, type Finding, type Region, type ReviewKnowledge } from './domain';
import { InputError, idOf, list, now, str, type Fields } from './input';

export function saveChatKnowledge(body:Fields) {
  const title=str(body.title,180);
  const lesson=str(body.lesson,1600);
  if(!title||!lesson)throw new InputError('Hãy ghi tên và nội dung kinh nghiệm.');
  const id=idOf(body.id)||randomUUID();
  const prior=getRecord('knowledge',id);
  if(prior&&prior.source!=='Chat')throw new InputError('Hãy cập nhật kinh nghiệm này từ góp ý gốc.');
  const applicableKinds=kinds.filter(kind=>list(body.kinds,16).includes(kind));
  const applicableCriteria=(Object.keys(criteria) as Criterion[]).filter(key=>list(body.criteria,16).includes(key));
  if(!applicableKinds.length||!applicableCriteria.length)throw new InputError('Hãy chọn loại art và tiêu chí áp dụng.');
  const entry:ReviewKnowledge={id,title,lesson,scope:str(body.scope,350),kinds:applicableKinds,criteria:applicableCriteria,
    screen:str(body.screen,160),groupId:'',source:'Chat',active:prior?.active??true,updated:now(),
    projectWide:typeof body.projectWide==='boolean'?body.projectWide:prior?.projectWide};
  save('knowledge',entry);
  return entry;
}

export function setKnowledgeActive(body:Fields) {
  const entry=getRecord('knowledge',idOf(body.id));
  if(!entry)throw new InputError('Không tìm thấy kinh nghiệm.',404);
  if(typeof body.active!=='boolean')throw new InputError('Trạng thái kinh nghiệm không hợp lệ.');
  const updated={...entry,active:body.active};
  save('knowledge',updated);
  return updated;
}

export function rememberFinding(asset:Asset,finding:Finding) {
  const id='finding-'+finding.id;
  const prior=getRecord('knowledge',id);
  const notes=finding.state==='Đã bác'?[finding.reason]:[finding.reason,finding.action,finding.resolution,finding.observation];
  const lesson=str([...new Set(notes.filter(Boolean))].join('\n'),1600);
  if(!lesson)return;
  const regionKind=finding.region?.kind;
  const kind=regionKind&&regionKind!=='Chưa phân loại'?regionKind:asset.kind;
  const screen=fold(asset.screen)==='tat ca'?'':asset.screen;
  const title=(finding.state==='Đã bác'?'Lý do bác góp ý':'Kinh nghiệm review')+' · '+(finding.region?.label||asset.name);
  save('knowledge',{id,title,lesson,scope:[screen,asset.usage,asset.style].filter(Boolean).join(' · ')||asset.name,
    kinds:[kind],criteria:[finding.criterion],screen,groupId:asset.groupId,
    source:'Review',active:prior?.active??true,updated:now()});
}

export function knowledgeForReview(asset:Asset,region:Region|null,criterion:Criterion) {
  const kind=region&&region.kind!=='Chưa phân loại'?region.kind:asset.kind;
  const screen=fold(asset.screen);
  return all('knowledge').filter(entry=>entry.active&&entry.kinds.includes(kind)&&entry.criteria.includes(criterion)&&
    (!entry.screen||entry.groupId===asset.groupId||screen===fold(entry.screen)))
    .sort((a,b)=>Number(!!b.projectWide)-Number(!!a.projectWide)||
      Number(b.groupId===asset.groupId)-Number(a.groupId===asset.groupId)||
      Number(b.source==='Chat')-Number(a.source==='Chat')||b.updated.localeCompare(a.updated))
    .slice(0,4).map(({title,scope,lesson,projectWide})=>({title,scope,lesson,projectWide}));
}
