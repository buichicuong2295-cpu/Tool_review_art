import { randomUUID } from 'node:crypto';
import { readFile, writeFile, unlink } from 'node:fs/promises';
import { resolve } from 'node:path';
import sharp from 'sharp';
import { all, artworkTrash, db, getRecord, imageDir, isArtworkTrashed, save, transaction } from './db';
import { activeAssets, canRequestFix, requestedFix, artReviewScope, comparisonRubric, criteriaFor, defaultComparisonThreshold, findingCategories, hasStandaloneSubject, kinds, orderVersions, outcomes, priorities, relationRoles, reviewKind, ruleStates, stages, suitableRules, type Approval, type Asset, type ComparisonPoints, type ComparisonScore, type Criterion, type Finding, type FindingDemoResult, type Region, type Review, type Rule } from './domain';
import { InputError, criterionOf, fields, findingDemoOf, findingOf, idOf, list, now, num, one, regionOf, str, unit, type Fields } from './input';
import { aiReview, planFindingDemo, proposeLesson, recognize, scoreComparison } from './vision';
import { cancelCodexLogin, checkCodex, startCodexLogin } from './codex-review';
import { saveSelection } from './review-model';
import { purgeArtwork } from './trash';
import { rememberFinding, saveChatKnowledge, setKnowledgeActive } from './review-knowledge';

export const mimeByFormat: Record<string, string> = {png:'image/png',jpeg:'image/jpeg',webp:'image/webp',gif:'image/gif',avif:'image/avif',heif:'image/avif'};
function requiredAsset(id: unknown, allowTrashed=false) {
  const asset = getRecord('assets', idOf(id));
  if (!asset) throw new InputError('Không tìm thấy ảnh.', 404);
  if (!allowTrashed && isArtworkTrashed(asset.groupId)) throw new InputError('Artwork đang ở Thùng rác. Hãy khôi phục để chỉnh sửa.',409);
  return asset;
}
function availableRules() {
  const ids = new Set(activeAssets(all('assets'),artworkTrash()).map(asset=>asset.id));
  return all('rules').filter(rule=>ids.has(rule.afterId));
}
function changeTrash(input: unknown, restore: boolean) {
  if (!Array.isArray(input) || !input.length) throw new InputError('Hãy chọn artwork.');
  const ids = [...new Set(input.map(idOf))];
  return transaction(()=>{
    const existing = new Set(all('assets').map(asset=>asset.groupId));
    if (ids.some(id=>!existing.has(id))) throw new InputError('Một số artwork đã thay đổi. Hãy tải lại trang và chọn lại.',409);
    if (restore) {
      const remove=db().prepare('DELETE FROM asset_trash WHERE groupId=?');
      for (const id of ids) remove.run(id);
    } else {
      const timestamp=now();
      const move=db().prepare('INSERT INTO asset_trash (groupId, trashedAt) VALUES (?, ?) ON CONFLICT(groupId) DO NOTHING');
      for (const id of ids) move.run(id,timestamp);
    }
    return {count:ids.length};
  });
}
function requiredRule(id: unknown) {
  const rule = getRecord('rules',idOf(id));
  if (!rule) throw new InputError('Không tìm thấy chuẩn art.',404);
  return rule;
}
function assetFields(values: Fields, asset: Asset): Asset {
  const result = {...asset};
  const names = ['name','screen','game','style','date','notes','goal','exception','usage','version'] as const;
  for (const name of names) if (name in values) result[name] = str(values[name]);
  result.name ||= asset.name;
  result.version ||= asset.version;
  if ('order' in values) result.order = Math.trunc(num(values.order, asset.order));
  if ('kind' in values) result.kind = one(values.kind,kinds,asset.kind);
  if ('stage' in values && asset.stage !== 'Đã chốt') result.stage = one(values.stage,stages.filter(stage=>stage!=='Đã chốt'),asset.stage);
  for (const name of ['displayWidth','displayHeight'] as const) if (name in values) result[name] = Math.max(0,Math.min(16000,Math.trunc(num(values[name]))));
  return result;
}
export async function upload(form: FormData) {
  const files = form.getAll('files');
  if (!files.length || files.length > 16) throw new InputError('Chọn từ 1 đến 16 ảnh mỗi lần.');
  const details = fields(JSON.parse(String(form.get('details') || '{}')));
  const parent = details.parentId ? requiredAsset(details.parentId) : undefined;
  if (parent && files.length > 1) throw new InputError('Mỗi lần tải lên một phiên bản cho asset đã có.');
  const order = parent ? Math.max(...all('assets').filter(a=>a.groupId===parent.groupId).map(a=>a.order)) + 1 : 1;
  db();
  const created: Asset[] = [];
  const paths: string[] = [];
  try {
    for (const file of files) {
      if (!(file instanceof File) || !file.size || file.size > 20 * 1024 * 1024) throw new InputError('Mỗi tệp ảnh cần nhỏ hơn hoặc bằng 20 MB.');
      const buffer = Buffer.from(await file.arrayBuffer());
      const metadata = await sharp(buffer,{limitInputPixels:40_000_000}).metadata().catch(()=>null);
      if (!metadata?.width || !metadata.height || !metadata.format || !mimeByFormat[metadata.format]) throw new InputError('Ảnh không hợp lệ. Hỗ trợ PNG, JPEG, WEBP, GIF và AVIF.');
      // Decode before persisting so corrupted files cannot enter the asset library.
      await sharp(buffer,{limitInputPixels:40_000_000}).resize({width:64,height:64,fit:'inside',withoutEnlargement:true}).png().toBuffer().catch(()=>{throw new InputError('Không đọc được nội dung ảnh.');});
      const id = randomUUID();
      const filename = id + '.' + metadata.format;
      const path = resolve(imageDir,filename);
      await writeFile(path,buffer,{flag:'wx'});
      paths.push(path);
      const initial: Asset = {
        id,groupId:parent?.groupId || id,filename,name:parent?.name || file.name.replace(/\.[^.]+$/,''),
        width:metadata.width, height:metadata.pageHeight || metadata.height, kind:parent?.kind || 'Chưa phân loại',
        screen:parent?.screen || '', game:parent?.game || '', style:parent?.style || '',
        date:'', notes:'', goal:parent?.goal || '', exception:parent?.exception || '', usage:parent?.usage || '',
        stage:parent ? 'Chờ duyệt lại' : 'Chưa review', version:'v' + order, order,
        displayWidth:parent?.displayWidth || 0,displayHeight:parent?.displayHeight || 0,created:now(),
        regions:[],colors:[],distances:[],relations:parent?.relations || [],
      };
      created.push(assetFields(files.length > 1 ? {...details,name:undefined} : details,initial));
    }
    transaction(()=>{
      const currentParent=parent&&requiredAsset(parent.id);
      if (parent && currentParent?.groupId !== parent.groupId) {
        throw new InputError('Nhóm artwork đã thay đổi. Hãy tải lại trang rồi thử lại.',409);
      }
      const next = parent ? Math.max(...all('assets').filter(a=>a.groupId===parent.groupId).map(a=>a.order)) + 1 : 1;
      for (const asset of created) {
        if (currentParent) asset.relations=currentParent.relations;
        if (parent && details.order === undefined) asset.order=next;
        if (parent && !str(details.version)) asset.version='v'+asset.order;
        save('assets',asset);
      }
    });
  } catch (error) {
    await Promise.allSettled(paths.map(path=>unlink(path)));
    throw error;
  }
  return created;
}
function getTarget(body: Fields) {
  const asset = requiredAsset(body.id);
  const regionId = idOf(body.regionId);
  const region = asset.regions.find(r=>r.id===regionId) || null;
  if (regionId && !region) throw new InputError('Vùng này đã thay đổi. Hãy chọn lại vùng.');
  const criterion = criterionOf(body.criterion);
  const kind = reviewKind(asset.kind,region?.kind);
  if (!criteriaFor(kind).includes(criterion)) throw new InputError('Tiêu chí này không áp dụng cho loại vùng đã chọn.');
  const standalone=artReviewScope(kind)==='standalone';
  const eligible = suitableRules(availableRules(),asset,kind,criterion)
    .filter(rule=>!standalone||hasStandaloneSubject(getRecord('assets',rule.afterId),rule.region,kind));
  const refs = body.referenceIds === undefined ? eligible.slice(0,3) : eligible.filter(r=>list(body.referenceIds,6).includes(r.id)).slice(0,6);
  return {asset,region,criterion,refs};
}
function writeReview(asset: Asset, region: Region | null, criterion: Criterion, refs: Rule[], findings: Finding[], inference?: { model: string; provider: Review['provider'] }, comparison?: ComparisonScore) {
  return transaction(()=>{
    const current=requiredAsset(asset.id);
    if (refs.some(ref=>!getRecord('rules',ref.id)||!getRecord('assets',ref.afterId)||(ref.beforeId&&!getRecord('assets',ref.beforeId)))) {
      throw new InputError('Mẫu đối chiếu đã thay đổi trong lúc review. Hãy chọn lại mẫu rồi thử lại.',409);
    }
    const standaloneInference=inference&&artReviewScope(reviewKind(asset.kind,region?.kind))==='standalone';
    const context={...asset,relations:standaloneInference?[]:asset.relations.filter(link=>getRecord('assets',link.assetId))};
    const review: Review = {
      id:randomUUID(),assetId:asset.id,region,criterion,references:refs,findings,
      origin:inference?'AI':'Thủ công',context,model:inference?.model || '',provider:inference?.provider,created:now(),comparison,
    };
    save('reviews',review);
    if(!inference&&!comparison)for(const finding of findings)rememberFinding(current,finding);
    if (!comparison && current.stage === 'Chưa review') save('assets',{...current,stage:'Chờ xác nhận'});
    return review;
  });
}
function newRule(body: Fields, asset: Asset, before?: Asset): Rule {
  const id = randomUUID();
  const afterRegion = asset.regions.find(r=>r.id===idOf(body.regionId)) || null;
  const beforeRegion = before?.regions.find(r=>r.id===idOf(body.beforeRegionId)) || null;
  const criterion = criterionOf(body.criterion);
  const title = str(body.title,140);
  if (!title) throw new InputError('Hãy đặt tên cho mẫu hoặc quy tắc.');
  return {
    id,familyId:id,revision:1,state:one(body.state,ruleStates,'Đề xuất'),title,criterion,
    kind:one(body.kind,kinds,afterRegion?.kind || asset.kind),scope:str(body.scope),screen:str(body.screen,160),
    goal:str(body.goal,300),style:str(body.style,120),exception:str(body.exception),notes:str(body.notes),
    lesson:str(body.lesson),authorNote:str(body.authorNote),afterId:asset.id,beforeId:before?.id || '',
    region:afterRegion,beforeRegion,colors:criterion==='color'?asset.colors:[],
    sourceIds:list(body.sourceIds,12).map(idOf).filter(sourceId=>{const r=getRecord('rules',sourceId);return r?.state==='Đã duyệt' && r.criterion===criterion;}),
    created:now(),approvalId:'',
  };
}
function priorFindings(asset: Asset) {
  const family = all('assets').filter(a=>a.groupId===asset.groupId && orderVersions(a,asset)>=0);
  const ids = new Set(family.map(a=>a.id));
  return all('reviews').filter(r=>ids.has(r.assetId)).flatMap(r=>r.findings);
}
function finalize(body: Fields) {
  return transaction(()=>{
    const asset = requiredAsset(body.id);
    const stored = getRecord('approvals',asset.id);
    if (stored) return stored;
    const before = 'beforeId' in body ? (body.beforeId ? requiredAsset(body.beforeId) : undefined) : all('assets').filter(a=>a.groupId===asset.groupId && orderVersions(a,asset)>0).sort(orderVersions)[0];
    if (before && (before.groupId!==asset.groupId || orderVersions(before,asset)<=0)) throw new InputError('Hãy chọn bản trước thuộc cùng asset.');
    const currentPassed = new Set(all('reviews').filter(r=>r.assetId===asset.id).flatMap(r=>r.findings.filter(f=>f.outcome==='Đạt').map(f=>f.id)));
    const resolved = priorFindings(asset).filter(f=>f.state==='Đã xác nhận' && (f.resolvedOn===asset.id || currentPassed.has(f.id)));
    const reason = str(body.reason);
    const context = {...asset,stage:'Đã chốt' as const};
    const approval: Approval = {id:asset.id,assetId:asset.id,beforeId:before?.id || '',reason,context,resolved,created:now()};
    save('assets',context);
    save('approvals',approval);
    const seen = new Set<Criterion>();
    for (const entry of list(body.lessons,12)) {
      const v = fields(entry);
      const criterion = criterionOf(v.criterion);
      if (seen.has(criterion)) continue;
      seen.add(criterion);
      const match = resolved.find(f=>f.criterion===criterion);
      const rule = newRule({...v, state: reason && v.approve === true ? 'Đã duyệt':'Đề xuất',
        notes:str(v.notes) || reason,authorNote:str(v.authorNote) || asset.notes,
        exception:str(v.exception) || asset.exception,style:asset.style,goal:asset.goal,
        kind:v.kind || match?.region?.kind || asset.kind },asset,before);
      save('rules',{...rule,approvalId:approval.id,region:rule.region || asset.regions.find(r=>r.label===match?.region?.label) || null,
        beforeRegion:rule.beforeRegion || (before && match ? before.regions.find(r=>r.id===match.region?.id) || null : null)});
    }
    return approval;
  });
}
export async function operate(action: string, body: Fields) {
  if(action==='saveReviewKnowledge')return transaction(()=>saveChatKnowledge(body));
  if(action==='setReviewKnowledgeActive')return transaction(()=>setKnowledgeActive(body));
  if (action==='trashArtwork' || action==='restoreArtwork') return changeTrash(body.groupIds,action==='restoreArtwork');
  if (action==='purgeArtwork') return purgeArtwork(body.groupId,body.confirmed);
  if (action==='modelSettings') return saveSelection(body);
  if (action==='codexStatus') return checkCodex();
  if (action==='codexLogin') return startCodexLogin();
  if (action==='codexCancel') return cancelCodexLogin();
  if (action==='asset') {
    const asset = requiredAsset(body.id);
    const updated = assetFields(body,asset);
    if (body.groupId) updated.groupId = requiredAsset(body.groupId).groupId;
    save('assets',updated);
    return updated;
  }
  if (action==='link') {
    const asset = requiredAsset(body.id);
    const other = requiredAsset(body.assetId,body.remove===true);
    if (asset.id===other.id) throw new InputError('Chọn một ảnh ngữ cảnh khác.');
    const role = one(body.role,relationRoles,'Screenshot ngữ cảnh');
    const relations = asset.relations.filter(r=>!(r.assetId===other.id && r.role===role));
    if (!body.remove) relations.push({assetId:other.id,role});
    save('assets',{...asset,relations});
    return relations;
  }
  if (action==='region') {
    const asset = requiredAsset(body.id);
    if (body.remove) {
      save('assets',{...asset,regions:asset.regions.filter(r=>r.id!==idOf(body.regionId))});
      return null;
    }
    const region = regionOf(body.region);
    save('assets',{...asset,regions:[...asset.regions.filter(r=>r.id!==region.id),region]});
    return region;
  }
  if (action==='color') {
    const asset = requiredAsset(body.id);
    if (body.remove) {
      save('assets',{...asset,colors:asset.colors.filter(c=>c.id!==idOf(body.colorId))});
      return null;
    }
    const x = unit(body.x), y = unit(body.y);
    const original = await readFile(resolve(imageDir,asset.filename));
    const { data } = await sharp(original).extract({left:Math.min(asset.width-1,Math.floor(x*asset.width)),top:Math.min(asset.height-1,Math.floor(y*asset.height)),width:1,height:1}).toColourspace('srgb').ensureAlpha().raw().toBuffer({resolveWithObject:true});
    if (!data[3]) throw new InputError('Điểm này trong suốt. Hãy chọn một pixel có màu.');
    const color = {id:randomUUID(),x,y,hex:'#'+data.subarray(0,3).toString('hex').toUpperCase(),role:str(body.role,120) || 'Chưa xác nhận'};
    const current = requiredAsset(asset.id);
    save('assets',{...current,colors:[...current.colors,color]});
    return color;
  }
  if (action==='distance') {
    const asset = requiredAsset(body.id);
    if (body.remove) {
      save('assets',{...asset,distances:asset.distances.filter(d=>d.id!==idOf(body.distanceId))});
      return null;
    }
    const x1=unit(body.x1),y1=unit(body.y1),x2=unit(body.x2),y2=unit(body.y2);
    const px = Math.round(Math.hypot((x2-x1)*asset.width,(y2-y1)*asset.height)*10)/10;
    const distance = {id:randomUUID(),x1,y1,x2,y2,px,label:str(body.label,120) || 'Khoảng cách hai điểm'};
    save('assets',{...asset,distances:[...asset.distances,distance]});
    return distance;
  }
  if (action==='recognize') {
    const asset = requiredAsset(body.id);
    const {value:detected} = await recognize(asset);
    const kind=one(detected.kind,kinds,'Chưa phân loại');
    if (body.applyKind===true && kind!=='Chưa phân loại') transaction(()=>{
      const current=requiredAsset(asset.id);
      if(current.kind==='Chưa phân loại') save('assets',{...current,kind});
    });
    return {kind,ambiguity:str(detected.ambiguity),regions:list(detected.regions,12).flatMap(raw=>{
      try {return [regionOf(raw)];} catch {return [];}
    })};
  }
  if (action==='applyDetection') {
    const asset = requiredAsset(body.id);
    save('assets',{...asset,kind:one(body.kind,kinds,asset.kind),usage:str(body.usage,200) || asset.usage,regions:[...asset.regions,...list(body.regions,12).map(regionOf)]});
    return null;
  }
  if (action==='demoFinding') {
    const review=getRecord('reviews',idOf(body.reviewId));
    const finding=review?.findings.find(item=>item.id===idOf(body.findingId));
    if (!review||!finding) throw new InputError('Không tìm thấy góp ý.',404);
    if (!finding.action||finding.state==='Đã bác') throw new InputError('Góp ý này chưa có thay đổi để làm demo.');
    const asset=requiredAsset(review.assetId);
    if(finding.demoPlan)return {plan:finding.demoPlan,reason:''} satisfies FindingDemoResult;
    const {value}=await planFindingDemo(asset,finding);
    const reason=str(value.reason,300);
    if (value.plan===null) return {plan:null,reason:reason||'Chưa xác định được phần tử để làm demo.'} satisfies FindingDemoResult;
    try {
      return {plan:findingDemoOf(value.plan),reason:''} satisfies FindingDemoResult;
    } catch {
      throw new InputError('AI chưa xác định được vị trí demo hợp lệ. Hãy thử lại.',502);
    }
  }
  if (action==='scoreComparison') {
    const threshold=body.threshold===undefined?defaultComparisonThreshold:num(body.threshold,NaN);
    if (!Number.isInteger(threshold)||threshold<0||threshold>100) throw new InputError('Ngưỡng đạt phải là số nguyên từ 0 đến 100.');
    const scoreTarget=body.referenceId===undefined?{...body,referenceIds:undefined}:{...body,referenceIds:[idOf(body.referenceId)]};
    const {asset,region,criterion,refs}=getTarget(scoreTarget);
    if (!refs.length) throw new InputError('Hãy chọn một mẫu đã duyệt phù hợp để chấm điểm.');
    const previous=all('reviews').filter(r=>r.assetId===asset.id&&r.criterion===criterion&&r.region?.id===region?.id&&
      r.references[0]?.id===refs[0].id&&r.comparison?.guide).sort((a,b)=>b.created.localeCompare(a.created))[0];
    const report=await scoreComparison(asset,region,criterion,refs[0],previous?.comparison?.guide);
    const summary=str(report.value.summary,1800);
    if (!summary) throw new InputError('AI chưa giải thích được kết quả so sánh. Hãy thử lại.',502);
    const comparison:ComparisonScore={threshold,total:null,points:null,summary,guide:report.guide,scope:report.scope};
    if (report.value.points!==null) {
      const raw=report.value.points;
      if (!raw||typeof raw!=='object'||Array.isArray(raw)) throw new InputError('AI chưa trả được điểm thành phần hợp lệ. Hãy thử lại.',502);
      const evidence=report.value.evidence;
      if (!evidence||typeof evidence!=='object'||Array.isArray(evidence)) throw new InputError('AI chưa trả căn cứ cho từng phần điểm. Hãy thử lại.',502);
      const items=Object.entries(comparisonRubric).map(([key,{max}])=>{
        const point=num((raw as Fields)[key],NaN);
        if (!Number.isInteger(point)||point<0||point>max) throw new InputError('AI trả điểm ngoài thang cho phép. Hãy thử lại.',502);
        const reason=str((evidence as Fields)[key],500);
        if (!reason) throw new InputError('AI chưa giải thích đủ các phần điểm. Hãy thử lại.',502);
        return {key,point,reason};
      });
      comparison.points=Object.fromEntries(items.map(({key,point})=>[key,point])) as ComparisonPoints;
      comparison.evidence=Object.fromEntries(items.map(({key,reason})=>[key,reason])) as NonNullable<ComparisonScore['evidence']>;
      comparison.total=items.reduce((sum,{point})=>sum+point,0);
    }
    return writeReview(asset,region,criterion,refs,[],report,comparison);
  }
  if (action==='review' || action==='aiReview') {
    const {asset,region,criterion,refs} = getTarget(body);
    const allowed = new Set(refs.map(r=>r.id));
    if (action==='review') return writeReview(asset,region,criterion,refs,[findingOf(body.finding,criterion,region,allowed)]);
    const report = await aiReview(asset,region,criterion,refs);
    const findings = list(report.value.findings,6).flatMap(raw=>{
      const value = fields(raw);
      if (report.icon&&(value.edgeBasis==='canvas-only'||value.edgeBasis==='game-clipped'||(report.crop&&value.edgeBasis==='source-truncated'))) return [];
      let location = region;
      if (value.region) {try {
        let proposed = regionOf(value.region);
        if(report.crop){
          const {left,top,width,height}=report.crop;
          proposed={...proposed,x:(left+proposed.x*width)/asset.width,y:(top+proposed.y*height)/asset.height,
            w:proposed.w*width/asset.width,h:proposed.h*height/asset.height};
        }
        if (!region || (proposed.x>=region.x-0.03 && proposed.y>=region.y-0.03 && proposed.x+proposed.w<=region.x+region.w+0.03 && proposed.y+proposed.h<=region.y+region.h+0.03)) location=proposed;
      } catch {} }
      // Image measurements live in the recorded measurements panel. Never store model-estimated px values as findings.
      for (const name of ['observation','hypothesis','impact','action','verify'] as const) {
        value[name]=str(value[name]).replace(/\d+(?:[.,]\d+)?(?:\s*×\s*\d+(?:[.,]\d+)?)*\s*(?:px|pixels?)\b/giu,'[kích thước cần đối chiếu]');
      }
      const finding = findingOf(value,criterion,location,allowed,true);
      if (!finding.sourceIds.length && finding.outcome!=='Thiếu ngữ cảnh') finding.outcome='Chưa có chuẩn nội bộ';
      return [finding];
    });
    if (!findings.length&&(asset.kind!=='Icon'||!Array.isArray(report.value.findings))) {
      throw new InputError('AI chưa trả góp ý. Bạn có thể thử lại hoặc review thủ công.',502);
    }
    return writeReview(asset,region,criterion,refs,findings,report);
  }
  if (action==='requestChanges') return transaction(()=>{
    const asset=requiredAsset(body.id);
    if(asset.stage==='Đã chốt'||getRecord('approvals',asset.id))throw new InputError('Bản này đã chốt.');
    if(all('assets').some(a=>a.groupId===asset.groupId&&orderVersions(a,asset)<0))throw new InputError('Hãy lập phiếu cho phiên bản mới nhất.');
    const ids=new Set(Array.isArray(body.findingIds)?body.findingIds.map(idOf):[]);
    const reviews=all('reviews').filter(r=>r.assetId===asset.id);
    const available=new Set(reviews.flatMap(r=>r.findings.filter(canRequestFix).map(f=>f.id)));
    if(!ids.size||[...ids].some(id=>!available.has(id)))throw new InputError('Chọn góp ý cần sửa còn hiệu lực của bản này.');
    for(const review of reviews){
      let changed=false;
      for(const f of review.findings){
        if(!ids.has(f.id)&&!requestedFix(f))continue;
        f.inTicket=ids.has(f.id);
        if(f.inTicket){
          f.state='Đã xác nhận';
          f.outcome='Cần xem lại';
          rememberFinding(asset,f);
        }
        changed=true;
      }
      if(changed)save('reviews',review);
    }
    save('assets',{...asset,stage:asset.stage==='Đang sửa'?'Đang sửa':'Cần sửa'});
    return {findingIds:[...ids]};
  });
  if (action==='finding') {
    return transaction(()=>{
      const review = getRecord('reviews',idOf(body.reviewId));
      const finding = review?.findings.find(f=>f.id===idOf(body.findingId));
      if (!review || !finding) throw new InputError('Không tìm thấy góp ý.',404);
      const asset = requiredAsset(review.assetId);
      if (body.resolvedOn) {
        const revision = requiredAsset(body.resolvedOn);
        if (revision.groupId!==asset.groupId || orderVersions(revision,asset)>0 || finding.state!=='Đã xác nhận') throw new InputError('Hãy xác nhận góp ý và chọn đúng phiên bản để duyệt lại.');
        const resolution = str(body.resolution);
        if (!resolution) throw new InputError('Hãy ghi kết quả kiểm tra lại.');
        finding.resolvedOn=revision.id;
        finding.resolution=resolution;
      } else {
        const reason = str(body.reason);
        if (!reason) throw new InputError('Hãy ghi lý do cho quyết định.');
        const previousRegion=finding.region?.id;
        const previousAction=finding.action;
        if ('regionId' in body) finding.region=asset.regions.find(r=>r.id===idOf(body.regionId)) || null;
        finding.state=body.reject?'Đã bác':'Đã xác nhận';
        finding.reason=reason;
        finding.priority=one(body.priority,priorities,finding.priority);
        finding.outcome=one(body.outcome,outcomes,finding.outcome);
        if ('category' in body) finding.category = one(body.category, findingCategories, '') || undefined;
        if (Array.isArray(body.sourceIds)) {
          const allowed=new Set(review.references.map(r=>r.id));
          finding.sourceIds=list(body.sourceIds,6).map(idOf).filter(id=>allowed.has(id));
        }
        for (const field of ['observation','impact','hypothesis','verify'] as const) if (field in body) finding[field]=str(body[field]);
        if ('findingAction' in body) finding.action=str(body.findingAction);
        if (!finding.observation) throw new InputError('Hãy ghi điều quan sát được.');
        if(body.reject||finding.action!==previousAction||finding.region?.id!==previousRegion)delete finding.demoPlan;
        if('demoPlan' in body){
          if(body.reject||!finding.action)throw new InputError('Hãy xác nhận nội dung đề xuất trước khi lưu demo.');
          finding.demoPlan=findingDemoOf(body.demoPlan);
        }
        delete finding.inTicket;
        if (body.reject) { finding.resolvedOn=''; finding.resolution=''; }
        if (finding.state==='Đã xác nhận' && finding.outcome==='Cần xem lại' && ['Chưa review','Chờ xác nhận','Cần sửa'].includes(asset.stage)) save('assets',{...asset,stage:'Cần sửa'});
      }
      save('reviews',review);
      rememberFinding(asset,finding);
      return review;
    });
  }
  if (action==='rule') {
    return transaction(()=>{
      const previous= body.previousId ? requiredRule(body.previousId) : undefined;
      if (previous && all('rules').some(r=>r.familyId===previous.familyId && r.revision>previous.revision)) throw new InputError('Hãy thay thế phiên bản mới nhất của quy tắc.');
      const candidate = newRule(body,requiredAsset(body.afterId),body.beforeId?requiredAsset(body.beforeId,body.beforeId===previous?.beforeId):undefined);
      const rule = previous ? {...candidate,familyId:previous.familyId,revision:previous.revision+1} : candidate;
      if (previous && rule.state==='Đã duyệt') save('rules',{...previous,state:'Ngừng áp dụng'});
      save('rules',rule);
      return rule;
    });
  }
  if (action==='ruleState') {
    return transaction(()=>{
      const rule = requiredRule(body.id);
      rule.state=one(body.state,ruleStates,rule.state);
      if (rule.state==='Đã duyệt') {
        const family=all('rules').filter(r=>r.familyId===rule.familyId);
        if (family.some(r=>r.revision>rule.revision && r.state==='Đã duyệt')) throw new InputError('Đã có phiên bản mới hơn được duyệt.');
        for (const member of family) if (member.id!==rule.id && member.state==='Đã duyệt') save('rules',{...member,state:'Ngừng áp dụng'});
      }
      save('rules',rule);
      return rule;
    });
  }
  if (action==='lesson') {
    const asset = requiredAsset(body.afterId);
    const criterion=criterionOf(body.criterion);
    const approval=getRecord('approvals',asset.id);
    const before=body.beforeId?requiredAsset(body.beforeId,true):approval?.beforeId?requiredAsset(approval.beforeId,true):undefined;
    const eligible=suitableRules(availableRules(),asset,one(body.kind,kinds,asset.kind),criterion).slice(0,3);
    const {value:suggestion}=await proposeLesson(asset,before,criterion,str(body.notes) || approval?.reason || asset.notes,eligible);
    return {...suggestion,sourceIds:eligible.map(r=>r.id),beforeId:before?.id || ''};
  }
  if (action==='finalize') return finalize(body);
  throw new InputError('Hành động không hợp lệ.',404);
}
