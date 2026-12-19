'use client';

import { useEffect, useId, useLayoutEffect, useRef, useState, type FormEvent, type PointerEvent } from 'react';
import { createPortal } from 'react-dom';
import { ClipboardList, Eye, EyeOff, Images, ArrowLeft, ArrowRight, BookOpen, Check, CheckCircle2, ChevronDown, ChevronRight, Download, Focus, GitCompareArrows, History, Layers3, Link2, Maximize, Minus, MousePointer2, Pipette, Plus, Ruler, ScanLine, Settings2, Sparkles, SquareDashed, Trash2, Upload, X } from 'lucide-react';
import { activeAssets, canRequestFix, requestedFix, artReviewScope, comparisonLabel, comparisonRubric, criteria, criteriaFor, defaultComparisonThreshold, findingCategories, findingCategory, findingCategoryLabels, hasStandaloneSubject, kinds, orderVersions, outcomes, priorities, providerLabel, relationRoles, reviewCriterion, reviewKind as effectiveReviewKind, standaloneIconPreviewSize, stages, suitableRules, type Asset, type ComparisonScore, type Criterion, type Finding, type FindingDemoPlan, type FindingDemoResult, type Region, type Review, type Rule, type Workspace } from '../lib/domain';
import { Badge, dateLabel, Field, imageUrl, thumbnailUrl, Modal, type Call } from './studio';
import { RuleEditor, RuleEvidence, screenLimit } from './library';
import { FindingDemo } from './finding-demo';
import { downloadAnnotations } from './annotation-export';

type Point={x:number;y:number};
type Mode='select'|'draw'|'color'|'measure';
type ReviewPane='image'|'setup'|'findings'|'score'|'regions';
const compactReviewMedia='(max-width: 880px), (max-width: 960px) and (max-height: 500px) and (pointer: coarse)';
type Detection={kind:Asset['kind'];ambiguity:string;regions:Region[];usage?:string};
type Props={asset:Asset;candidates:Asset[];ticketDrafts:Map<string,string[]>;data:Workspace;call:Call;toast:(text:string,error?:boolean)=>void;openAsset:(id:string)=>void;openLibrary:()=>void;uploadVersion:()=>void;openModel:()=>void;trashArtwork:()=>void;selectedFinding:string};
type FindingItem={finding:Finding;review:Review};
type NumberedFinding=FindingItem & { number:number };
type ReviewMarker={region:Region;entries:NumberedFinding[]};
const regionBox=(r:Region)=>[r.x,r.y,r.w,r.h].join(':');
const findingElementId=(id:string)=>'finding-'+id;
function focusResultCard(id:string) {
  const card=document.getElementById('result-'+findingElementId(id));
  card?.querySelector<HTMLElement>('.finding-target')?.focus({preventScroll:true});
  card?.scrollIntoView({block:'nearest'});
}
const needsAnnotation=canRequestFix;
function findingRank(f:Finding) {
  if(f.state==='Đã bác'||f.resolvedOn)return 100;
  return (requestedFix(f)?0:({fix:1,suggestion:2,keep:3,unclassified:4})[findingCategory(f)])*10+priorities.indexOf(f.priority);
}
function RegionDetail({src,region:r}:{src:Asset;region:Region}){
  const x=r.x*src.width,y=r.y*src.height,w=r.w*src.width,h=r.h*src.height;
  if(!w||!h)return null;
  return <svg className="region-detail" role="img" aria-label={'Chi tiết vùng '+r.label} viewBox={[x,y,w,h].join(' ')}>
    <svg x={x} y={y} width={w} height={h} overflow="hidden">
      <image href={imageUrl(src.id)} x={-x} y={-y} width={src.width} height={src.height}/>
    </svg>
  </svg>;
}

const markerSize=44;
const markerStep=markerSize+6;

// Keep the hit areas separate, including when different reviews mark almost the same box.
// If the buttons would obscure the image, put them together below it instead.
function placeMarkers(entries:NumberedFinding[],width:number,height:number) {
  if(width<markerSize||height<markerSize||entries.length*markerSize**2>width*height*.4)return null;
  const placed:Point[]=[];
  const align=(axis:keyof Point,value:number)=>placed.find(p=>Math.abs(p[axis]-value)<=8)?.[axis]??value;
  for(const {finding} of entries){
    const r=finding.region!;
    const x=align('x',Math.min(Math.round(r.x*width),width-markerSize));
    const y=align('y',Math.min(Math.round(r.y*height),height-markerSize));
    const right=Math.max(x,(r.x+r.w)*width-markerSize/2);
    const bottom=Math.max(y,(r.y+r.h)*height-markerSize/2);
    // Try the nearest free position along the top or left edge of this region.
    const candidates=[{x,y}];
    for(const p of placed){
      candidates.push({x:p.x+markerStep,y},{x,y:p.y+markerStep});
    }
    const distance=(p:Point)=>p.x-x+(p.y-y);
    const slot=candidates.sort((a,b)=>distance(a)-distance(b)).find(p=>
      p.x>=x&&p.x<=right&&p.x+markerSize<=width&&p.y>=y&&p.y<=bottom&&p.y+markerSize<=height&&
      placed.every(q=>Math.abs(q.x-p.x)>=markerStep||Math.abs(q.y-p.y)>=markerStep));
    if(!slot)return null;
    placed.push(slot);
  }
  return placed;
}

function ArtView({asset,zoom,hide=false,phone=false,fit=false,active,draft,mode='select',onDraw,onPoint,onSelect,markers=[],focusedFinding,onFinding,markerHintId}:{
  asset:Asset;zoom:number;hide?:boolean;phone?:boolean;fit?:boolean;active?:Region|null;draft?:Region|null;mode?:Mode;
  onDraw?:(region:Region)=>void;onPoint?:(p:Point)=>void;onSelect?:(id:string)=>void;
  markers?:ReviewMarker[];focusedFinding?:string;onFinding?:(item:FindingItem)=>void;markerHintId?:string;
}) {
  const [start,setStart]=useState<Point|null>(null);
  const [end,setEnd]=useState<Point|null>(null);
  const [mark,setMark]=useState<Point|null>(null);
  const coords=(e:PointerEvent<HTMLDivElement>)=>{
    const bounds=e.currentTarget.getBoundingClientRect();
    const unit=(n:number)=>Math.max(0,Math.min(1,n));
    return {x:unit((e.clientX-bounds.left)/bounds.width),y:unit((e.clientY-bounds.top)/bounds.height)};
  };
  const make=(a:Point,b:Point):Region=>({id:'',label:'',kind:asset.kind,x:Math.min(a.x,b.x),y:Math.min(a.y,b.y),w:Math.abs(a.x-b.x),h:Math.abs(a.y-b.y)});
  const projected=start&&end?make(start,end):draft;
  const percent=Math.round(zoom*100);
  const width=phone&&asset.displayWidth?asset.displayWidth+'px':fit?`min(${percent}%, ${percent*asset.width/asset.height}cqh)`:`${percent}%`;
  const visibleMarkers=mode==='select'&&!hide?markers:[];
  const marked=(region:Region)=>visibleMarkers.some(marker=>regionBox(marker.region)===regionBox(region));
  const canvas=useRef<HTMLDivElement>(null);
  const [size,setSize]=useState({width:0,height:0});
  const hasMarkers=visibleMarkers.length>0;
  useLayoutEffect(()=>{
    const node=canvas.current;
    if(!node||!hasMarkers)return;
    const measure=()=>{
      const {width,height}=node.getBoundingClientRect();
      setSize({width:Math.floor(width),height:Math.floor(height)});
    };
    measure();
    const observer=new ResizeObserver(measure);
    observer.observe(node);
    return ()=>observer.disconnect();
  },[hasMarkers,width]);
  const entries=visibleMarkers.flatMap(marker=>marker.entries).sort((a,b)=>a.number-b.number);
  const positions=placeMarkers(entries,size.width,size.height);
  const buttons=entries.map((item,index)=>{
    const {finding,number}=item;
    const tone=findingCategory(finding);
    const label=`Xem góp ý ${number} · ${finding.region?.label} · ${findingCategoryLabels[tone]}`;
    const position=positions?.[index];
    return <button key={finding.id} type="button" className="review-marker-number" data-review-category={tone} title={label}
      style={{width:markerSize,height:markerSize,left:position?.x,top:position?.y}}
      aria-label={label} aria-describedby={markerHintId} aria-pressed={finding.id===focusedFinding} onClick={()=>onFinding?.(item)}><span>{number}</span></button>;
  });
  return <><div className={'art-viewport '+(phone?'game-preview':'')}>
    <div ref={canvas} className={'art-canvas mode-'+mode+(hide?' art-clean':'')} style={{width,maxWidth:phone?'none':undefined,aspectRatio:phone&&asset.displayWidth&&asset.displayHeight?`${asset.displayWidth}/${asset.displayHeight}`:`${asset.width}/${asset.height}`}}
      onPointerDown={e=>{if(mode==='draw'&&onDraw){e.currentTarget.setPointerCapture(e.pointerId);const p=coords(e);setStart(p);setEnd(p);}}}
      onPointerMove={e=>{if(start)setEnd(coords(e));}}
      onPointerUp={e=>{const p=coords(e);if(start&&onDraw){const r=make(start,p);if(r.w>.005&&r.h>.005)onDraw(r);setStart(null);setEnd(null);}
        if(mode==='measure'||mode==='color'){setMark(mode==='measure'&&!mark?p:null);onPoint?.(p);}}}
      onPointerCancel={()=>{setStart(null);setEnd(null);}}>
      <img key={asset.id} src={imageUrl(asset.id)} alt={asset.name} draggable={false}
        onLoad={e=>{e.currentTarget.dataset.ready='true';}}/>
      {onSelect&&asset.regions.filter(r=>!marked(r)).map(r=><button key={r.id} type="button" title={r.label} className={'annotation '+(active?.id===r.id?'annot-active':'')} style={boxStyle(r)} disabled={mode!=='select'} onClick={()=>onSelect(r.id)}><span>{r.label}</span></button>)}
      {active&&!marked(active)&&(!onSelect||!asset.regions.some(r=>r.id===active.id&&regionBox(r)===regionBox(active)))&&<div className="annotation annot-active passive" style={boxStyle(active)}><span>{active.label}</span></div>}
      {visibleMarkers.map(({region,entries})=>{
        const selected=entries.find(({finding})=>finding.id===focusedFinding);
        const category=findingCategory((selected||entries[0]).finding);
        return <div key={regionBox(region)} className={'review-marker'+(selected?' review-marker-active':'')} data-review-category={category} style={boxStyle(region)} aria-hidden="true"/>;
      })}
      {positions&&buttons}
      {projected&&<div className="annotation annot-active passive draft" style={boxStyle(projected)}/>}
      {onSelect&&asset.colors.map(c=><i key={c.id} className="pixel-point" title={c.hex+' · '+c.role} style={{left:c.x*100+'%',top:c.y*100+'%',background:c.hex}}/>)}
      {!!onSelect&&!!asset.distances.length&&<svg className="distance-lines" viewBox={`0 0 ${asset.width} ${asset.height}`} preserveAspectRatio="none">{asset.distances.map(d=><line key={d.id} x1={d.x1*asset.width} y1={d.y1*asset.height} x2={d.x2*asset.width} y2={d.y2*asset.height} vectorEffect="non-scaling-stroke"/>)}</svg>}
      {mark&&mode==='measure'&&<i className="pixel-point" style={{left:mark.x*100+'%',top:mark.y*100+'%'}}/>}
    </div>
  </div>
    {hasMarkers&&size.width>0&&!positions&&<div className="review-marker-strip" role="group" aria-label="Các vùng góp ý">{buttons}</div>}
  </>;
}
const boxStyle=(r:Region)=>({left:r.x*100+'%',top:r.y*100+'%',width:r.w*100+'%',height:r.h*100+'%'});

export function ReviewPanel({asset,candidates,ticketDrafts,data,call,toast,openAsset,openLibrary,uploadVersion,openModel,trashArtwork,selectedFinding}:Props) {
  const versions=data.assets.filter(a=>a.groupId===asset.groupId).sort(orderVersions);
  const before=versions.find(v=>orderVersions(v,asset)>0);
  const [tab,setTab]=useState<'review'|'history'|'context'>('review');
  const [pane,setPane]=useState<ReviewPane>(selectedFinding||data.reviews.some(r=>r.assetId===asset.id&&r.findings.length)?'findings':'setup');
  const [slot,setSlot]=useState<HTMLElement|null>(null);
  useLayoutEffect(()=>setSlot(document.getElementById('review-decision-slot')),[]);
  const [showAll,setShowAll]=useState(false);
  const [hideMarks,setHideMarks]=useState(false);
  const [draftIds,setDraftIds]=useState<string[]|undefined>(()=>ticketDrafts.get(asset.id));
  const findingsPane=useRef<HTMLDivElement>(null);
  const setupHeading=useRef<HTMLHeadingElement>(null);
  const artworkHeading=useRef<HTMLHeadingElement>(null);
  const imageFindingSummary=useRef<HTMLDivElement>(null);
  const focusAfterNavigation=useRef<'image'|'finding'|null>(null);
  const [regionId,setRegionId]=useState('');
  const [criterion,setCriterion]=useState<Criterion>(criteriaFor(asset.kind)[0]);
  const [compare,setCompare]=useState('');
  const [scoreThreshold,setScoreThreshold]=useState<string|null>(null);
  const [editingScore,setEditingScore]=useState(false);
  const scoreFormId=useId();
  const markerHintId=useId();
  const [focus,setFocus]=useState<FindingItem|null>(null);
  const [zoom,setZoom]=useState(1);
  const [phone,setPhone]=useState(false);
  const [mode,setMode]=useState<Mode>('select');
  const [draft,setDraft]=useState<Region|null>(null);
  const [redraw,setRedraw]=useState<Region|null>(null);
  const [colorPoint,setColorPoint]=useState<Point|null>(null);
  const [measureStart,setMeasureStart]=useState<Point|null>(null);
  const [pair,setPair]=useState<[Point,Point]|null>(null);
  const [modal,setModal]=useState<'finding'|'decision'|'resolve'|'finalize'|'meta'|'link'|'reference'|'result'|'switch'|'ticket'|null>(null);
  const [openedResult,setOpenedResult]=useState<Review|null>(null);
  const [resultFindingId,setResultFindingId]=useState('');
  const focusResultFinding=useRef(false);
  const [demo,setDemo]=useState<{id:string;plan:FindingDemoPlan}|null>(null);
  const [demoRequest,setDemoRequest]=useState('');
  const [exporting,setExporting]=useState(false);
  const demoCache=useRef(new Map<string,FindingDemoPlan>());
  const [evidence,setEvidence]=useState<Rule|null>(null);
  const [detection,setDetection]=useState<Detection|null>(null);
  const [pending,setPending]=useState('');
  const triedAutoKind=useRef(false);
  const region=asset.regions.find(r=>r.id===regionId) || null;
  const reviewKind=effectiveReviewKind(asset.kind,region?.kind);
  const applicable=criteriaFor(reviewKind);
  const activeCriterion=applicable.includes(criterion)?criterion:applicable[0];
  const savedReference=data.rules.find(rule=>rule.afterId===asset.id&&rule.state==='Đã duyệt'&&
    rule.criterion===activeCriterion&&(rule.region?.id||'')===regionId);
  const selectable=activeAssets(data.assets,data.trash);
  const selectableById=new Map(selectable.map(item=>[item.id,item]));
  const suggestions=suitableRules(data.rules.filter(rule=>selectableById.has(rule.afterId)),asset,reviewKind,activeCriterion)
    .filter(rule=>artReviewScope(reviewKind)!=='standalone'||hasStandaloneSubject(selectableById.get(rule.afterId),rule.region,reviewKind));
  const current=data.reviews.filter(r=>r.assetId===asset.id).sort((a,b)=>b.created.localeCompare(a.created));
  const olderIds=new Set(versions.filter(v=>orderVersions(v,asset)>0).map(v=>v.id));
  const older=data.reviews.filter(r=>olderIds.has(r.assetId));
  const scoreHistory=[...current,...older].flatMap(review=>review.comparison?[{review,score:review.comparison}]:[])
    .sort((a,b)=>b.review.created.localeCompare(a.review.created));
  const currentItems=current.flatMap(review=>review.findings.map(finding=>({finding,review})));
  const olderItems=older.flatMap(review=>review.findings.filter(f=>f.state==='Đã xác nhận'&&f.outcome==='Cần xem lại'&&f.inTicket!==false).map(finding=>({finding,review})));
  const ranked=currentItems.slice().sort((a,b)=>findingRank(a.finding)-findingRank(b.finding));
  const items=[...ranked,...olderItems];
  const latestFocus=items.find(item=>item.finding.id===focus?.finding.id) || focus;
  const focusedIndex=items.findIndex(item=>item.finding.id===latestFocus?.finding.id);
  const markerNumbers=new Map<string,number>();
  const markersByAsset=new Map<string, Map<string,ReviewMarker>>();
  const spatialFindings=[...currentItems,...olderItems].filter(item=>item.finding.region).sort((a,b)=>a.review.created.localeCompare(b.review.created));
  spatialFindings.forEach((item,index)=>{
    const {finding,review}=item;
    const position=finding.region;
    if(!position)return;
    const number=index+1;
    markerNumbers.set(finding.id,number);
    const markers=markersByAsset.get(review.assetId) ?? new Map<string,ReviewMarker>();
    markersByAsset.set(review.assetId,markers);
    const box=regionBox(position);
    const marker=markers.get(box) ?? {region:position,entries:[]};
    marker.entries.push({...item,number});
    markers.set(box,marker);
  });
  const markersFor=(id:string)=>Array.from(markersByAsset.get(id)?.values() ?? []);
  const scoreReference=suggestions[0];
  const currentScope=(review:Review)=>review.criterion===activeCriterion&&(review.region?.id||'')===regionId;
  const lastScore=current.find(review=>review.comparison&&currentScope(review)&&review.references[0]?.id===scoreReference?.id);
  const savedScore=lastScore||current.find(review=>review.comparison&&currentScope(review));
  const lastAiResult=current.find(review=>review.origin==='AI'&&currentScope(review)&&
    (!review.comparison||review.references[0]?.id===scoreReference?.id))||savedScore||current.find(review=>review.origin==='AI');
  const displayedResult=current.find(review=>review.id===openedResult?.id)||openedResult;
  const resultScope=(review:Review)=>review.criterion===displayedResult?.criterion&&
    (review.region?.id||'')===(displayedResult?.region?.id||'');
  const popupReview=displayedResult?.comparison
    ? current.find(review=>review.origin==='AI'&&!review.comparison&&resultScope(review))
    : displayedResult;
  const popupScore=displayedResult?.comparison?displayedResult:
    displayedResult&&currentScope(displayedResult)?savedScore:
    current.find(review=>review.comparison&&resultScope(review));
  const threshold=scoreThreshold ?? String(lastScore?.comparison?.threshold ?? defaultComparisonThreshold);
  const peer=selectableById.get(compare);
  const currentMarkers=markersFor(asset.id);
  const peerMarkers=peer?markersFor(peer.id):[];
  const resultFindings=popupReview?.findings??[];
  const resultFinding=resultFindings.find(finding=>finding.id===resultFindingId)||
    resultFindings.find(needsAnnotation)||resultFindings[0];
  const resultMarkers=currentMarkers.flatMap(({region,entries})=>{
    const matches=entries.filter(({review})=>review.id===popupReview?.id);
    return matches.length?[{region,entries:matches}]:[];
  });
  const clean=hideMarks&&mode==='select';
  const showMarkerHint=!clean&&mode==='select'&&(currentMarkers.length>0||peerMarkers.length>0);
  const activeMarker=latestFocus?.review.assetId===asset.id?latestFocus.finding.region:region;
  const referenceMarker=latestFocus?.review.assetId===peer?.id?latestFocus?.finding.region:null;
  const approval=data.approvals.find(a=>a.assetId===asset.id);
  const finalized=!!approval||asset.stage==='Đã chốt';
  const needsVersion=asset.stage==='Cần sửa'||asset.stage==='Đang sửa';
  const shouldReview=asset.stage==='Chưa review'||asset.stage==='Chờ duyệt lại';
  const imageFinding=latestFocus?.finding.region&&(latestFocus.review.assetId===asset.id||latestFocus.review.assetId===peer?.id)?latestFocus.finding:null;
  const run=async <T,>(action:string,input:Record<string,unknown>,message?:string,refresh=true)=>{
    setPending(action);
    try{return await call<T>(action,input,message,refresh);}finally{setPending('');}
  };
  const canOrder=!finalized&&versions[0]?.id===asset.id;
  const confirmed=currentItems.map(i=>i.finding).filter(requestedFix);
  const picks=new Set(draftIds??confirmed.map(f=>f.id));
  const ticket=ranked.map(i=>i.finding).filter(f=>canOrder&&picks.has(f.id)&&canRequestFix(f));
  const savedTicket=!!ticket.length&&confirmed.length===ticket.length&&confirmed.every(f=>picks.has(f.id));
  function toggleTicket(f:Finding){
    const ids=ticket.map(entry=>entry.id);
    const next=ids.includes(f.id)?ids.filter(id=>id!==f.id):[...ids,f.id];
    setDraftIds(next);
    ticketDrafts.set(asset.id,next);
  }
  function ticketProps(f:Finding){
    return canOrder&&canRequestFix(f)?{checked:picks.has(f.id),onTicket:()=>toggleTicket(f)}:{};
  }
  async function sendTicket(){
    if(!ticket.length||pending)return;
    if(await run('requestChanges',{id:asset.id,findingIds:ticket.map(f=>f.id)},'Đã lưu phiếu vào Danh sách sửa.')){
      ticketDrafts.delete(asset.id);setDraftIds(undefined);
      setModal(null);chooseFinding(ranked.find(i=>i.finding.id===ticket[0].id)!);
    }
  }
  const list=candidates.some(a=>a.id===asset.id)?candidates:[asset,...candidates];
  const nextAsset=list[(list.findIndex(a=>a.id===asset.id)+1)%list.length];
  const filmstrip=<div className="art-switch-list">{list.map(a=>
    <button key={a.id} disabled={!!pending} aria-current={a.id===asset.id?'true':undefined} onClick={()=>{
      if(a.id!==asset.id)openAsset(a.id);else setModal(null);
    }}>
      <img src={thumbnailUrl(a.id)} alt="" loading="lazy"/>
      <span><strong title={a.name}>{a.id===asset.id?'✓ ':''}{a.name}</strong><small>{a.kind} · {a.version}</small><small>{a.stage}</small></span>
    </button>)}</div>;
  useLayoutEffect(()=>{
    const selected=document.querySelector<HTMLElement>('.review-strip [aria-current=true]');
    if(tab==='review'&&selected?.offsetHeight)selected.scrollIntoView({block:'nearest'});
  },[asset.id,tab]);
  const recognize=async()=>{
    const result=await run<Detection>('recognize',{id:asset.id},undefined,false);
    if(result)setDetection(result);
  };
  useEffect(()=>{
    if (!data.ai || asset.kind!=='Chưa phân loại' || triedAutoKind.current || pending) return;
    triedAutoKind.current=true;
    void run<Detection>('recognize',{id:asset.id,applyKind:true});
  },[asset.id,asset.kind,data.ai,pending]);
  useEffect(()=>{
    const found=items.find(item=>item.finding.id===selectedFinding);
    if(found)chooseFinding(found);
    else if(ranked[0]&&!window.matchMedia(compactReviewMedia).matches)setFocus(ranked[0]);
  },[selectedFinding]);
  useEffect(()=>{
    const compact=window.matchMedia(compactReviewMedia);
    if(compact.matches&&!selectedFinding)setPane('image');
    const sync=()=>{if(!compact.matches)setPane(current=>current==='image'?(items.length?'findings':'setup'):current);};
    compact.addEventListener('change',sync);
    return ()=>compact.removeEventListener('change',sync);
  },[selectedFinding]);
  useEffect(()=>{
    if(pane!=='findings'||!latestFocus)return;
    const body=findingsPane.current;
    const card=document.getElementById(findingElementId(latestFocus.finding.id));
    if(!body||!card||!body.contains(card))return;
    const viewport=body.getBoundingClientRect();
    const target=card.getBoundingClientRect();
    if(target.top<viewport.top||target.bottom>viewport.bottom)body.scrollTop+=target.top-viewport.top-6;
  },[pane,latestFocus?.finding.id]);
  useLayoutEffect(()=>{
    if(modal!=='result'||!focusResultFinding.current||!resultFinding)return;
    focusResultFinding.current=false;
    focusResultCard(resultFinding.id);
  },[modal,resultFinding?.id]);
  useLayoutEffect(()=>{
    if(modal||tab!=='review'||!focusAfterNavigation.current)return;
    const moveTo=focusAfterNavigation.current;
    focusAfterNavigation.current=null;
    if(moveTo==='image'){
      const summary=imageFindingSummary.current;
      (summary?.getClientRects().length?summary:artworkHeading.current)?.focus({preventScroll:true});
      return;
    }
    if(latestFocus)document.getElementById(findingElementId(latestFocus.finding.id))?.querySelector<HTMLElement>('.finding-target')?.focus({preventScroll:true});
  },[modal,tab,pane,latestFocus?.finding.id]);
  function chooseFinding(item:FindingItem) {
    setFocus(item);setTab('review');setPane('findings');setDemo(null);setMode('select');setHideMarks(false);
    if(ranked.findIndex(i=>i.finding.id===item.finding.id)>=3)setShowAll(true);
    const match=item.review.assetId===asset.id?asset.regions.find(r=>r.id===item.finding.region?.id):null;
    setRegionId(match?.id||'');setCriterion(item.finding.criterion);
    setCompare(item.review.assetId!==asset.id?item.review.assetId:'');
  }
  function revealImage() {
    if(window.matchMedia(compactReviewMedia).matches)setPane('image');
  }
  function showFindingOnImage(item:FindingItem) {
    chooseFinding(item);
    revealImage();
  }
  function toggleFinding(item:FindingItem) {
    if(latestFocus?.finding.id===item.finding.id)setFocus(null);
    else chooseFinding(item);
  }
  function select(id:string) {
    setRegionId(id);setFocus(null);setDemo(null);
  }
  function changeCriterion(next:Criterion) {
    setCriterion(next);setFocus(null);setDemo(null);
  }
  const target={id:asset.id,regionId,criterion:activeCriterion};
  const showResult=(review:Review)=>{
    setEditingScore(false);
    setResultFindingId('');
    focusResultFinding.current=false;
    setOpenedResult(review);
    setModal('result');
  };
  async function exportFindings(findings:Finding[],preview?:FindingDemoPlan) {
    if(exporting||!findings.length)return;
    setExporting(true);
    try{
      let nextNumber=markerNumbers.size+1;
      await downloadAnnotations(asset,imageUrl(asset.id),findings.map(finding=>({
        finding,number:markerNumbers.get(finding.id)??nextNumber++,
      })),preview);
      toast('Đã xuất ảnh chú thích.');
    }catch{
      toast('Chưa xuất được ảnh chú thích. Hãy thử lại.',true);
    }finally{
      setExporting(false);
    }
  }
  async function openDemo(item:FindingItem) {
    if(pending||item.review.assetId!==asset.id)return;
    const key=item.finding.id+':'+item.finding.action;
    let plan=item.finding.demoPlan||demoCache.current.get(key);
    if(!plan){
      setDemoRequest(item.finding.id);
      const response=await run<FindingDemoResult>('demoFinding',{reviewId:item.review.id,findingId:item.finding.id},undefined,false);
      setDemoRequest('');
      if(!response)return;
      if(!response.plan){toast(response.reason,true);return;}
      plan=response.plan;
      demoCache.current.set(key,plan);
    }
    setTab('review');
    setMode('select');
    setModal(null);
    revealImage();
    setDemo({id:item.finding.id,plan});
  }
  async function reviewWithAi() {
    const result=await run<Review>('aiReview',target,'Đã lưu lượt review AI.');
    if(result){
      const first=result.findings.find(canRequestFix)||result.findings[0];
      if(first)chooseFinding({review:result,finding:first});
      showResult(result);
    }
  }
  async function submitScore(e:FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if(!scoreReference)return;
    const result=await run<Review>('scoreComparison',{...target,threshold:Number(threshold)},'Đã lưu kết quả chấm điểm.');
    if(result){setScoreThreshold(null);showResult(result);}
  }
  function scoreControls(result?:Review) {
    if(!scoreReference)return <div className="stack">
      <p className="hint">Chưa có chuẩn đã duyệt phù hợp để chấm điểm. Bạn vẫn có thể review bằng AI.</p>
      <button className="text-button" onClick={openLibrary}>Mở thư viện chuẩn art <ArrowRight size={13}/></button>
    </div>;
    const showForm=!result||editingScore;
    return <div className="stack">
      {result&&<div className="button-row">
        <button type="button" className="button compact score-options-toggle" aria-expanded={showForm} aria-controls={scoreFormId} onClick={()=>setEditingScore(!editingScore)}>
          {showForm?'Ẩn tùy chọn':'Chấm lại'} <ChevronDown size={14}/>
        </button>
      </div>}
      <form id={scoreFormId} className="stack score-controls-form" hidden={!showForm} onSubmit={submitScore}>
        <Field label="Ngưỡng đạt trên 100"><input type="number" min={0} max={100} step={1} required value={threshold} onChange={e=>setScoreThreshold(e.target.value)}/></Field>
        <div className="button-row"><button className="button primary compact ai-action" aria-busy={pending==='scoreComparison'} disabled={!!pending}><Sparkles size={15}/>{pending==='scoreComparison'?'Đang chấm điểm…':'Chấm điểm bằng AI'}</button></div>
      </form>
    </div>;
  }
  function point(p:Point) {
    if(mode==='color')setColorPoint(p);
    if(mode==='measure'){
      if(measureStart){setPair([measureStart,p]);setMeasureStart(null);}
      else setMeasureStart(p);
    }
  }
  function changeMode(next:Mode){setMode(mode===next?'select':next);setMeasureStart(null);setRedraw(null);}
  const setStage=async(stage:string)=>{await run('asset',{id:asset.id,stage},'Đã cập nhật trạng thái.');};
  function startReview() {
    setTab('review');
    if(asset.stage==='Chờ duyệt lại'&&items.length){setPane('findings');return;}
    setPane('setup');
    requestAnimationFrame(()=>setupHeading.current?.focus({preventScroll:true}));
  }
  const readForm=(e:FormEvent<HTMLFormElement>)=>{e.preventDefault();return Object.fromEntries(new FormData(e.currentTarget));};
  const decisionAction=ticket.length?
    <button className="button primary" disabled={!!pending} onClick={()=>setModal('ticket')}><ClipboardList size={16}/>{savedTicket?'Xem phiếu':'Yêu cầu sửa'} ({ticket.length})</button>:
    finalized?<Badge value="Đã chốt"/>:<button className="button primary" disabled={!!pending} onClick={()=>setModal('finalize')}><CheckCircle2 size={16}/> Chốt bản art</button>;
  return <>
    {slot&&tab==='review'&&createPortal(<div className="review-actions">
      <div className="ticket-status" aria-live="polite"><strong>{ticket.length?(savedTicket?'Đã lưu phiếu sửa':'Phiếu sửa · '+ticket.length+' mục'):finalized?'Đã duyệt':canOrder?'Phiếu sửa':'Phiên bản cũ'}</strong>
        <small>{ticket.length?ticket.map(f=>f.region?.label||criteria[f.criterion]).join(' · '):finalized?asset.version:canOrder?'Chọn góp ý cần sửa hoặc chốt bản art.':'Mở bản mới nhất để yêu cầu sửa.'}</small>
      </div>
      {list.length>1&&<button className="button" disabled={!!pending} onClick={()=>openAsset(nextAsset.id)}>{savedTicket||finalized?'Ảnh tiếp':'Xem sau'}<ArrowRight size={15}/></button>}
      {decisionAction}
    </div>,slot)}
    <div className="page-intro detail-intro">
      <div>
        <h1 title={asset.name}>{asset.name}</h1>
        <p>{asset.kind} · {asset.version}{asset.screen&&' · '+asset.screen}{asset.game&&' · Game '+asset.game}{asset.style&&' · '+asset.style}</p>
      </div>
      <div className="button-row review-artwork-actions">
        {finalized?<Badge value="Đã chốt"/>:<select aria-label="Trạng thái artwork" value={asset.stage} onChange={e=>void setStage(e.target.value)}>{stages.filter(s=>s!=='Đã chốt').map(s=><option key={s}>{s}</option>)}</select>}
        {!finalized&&shouldReview&&<button className="button primary" onClick={startReview}><ScanLine size={16}/> {asset.stage==='Chờ duyệt lại'?'Duyệt lại':'Bắt đầu review'}</button>}
        <button className={'button'+(!finalized&&needsVersion?' primary':'')} onClick={uploadVersion}><Upload size={16}/> Tải bản mới</button>
        <button className="button review-switch" disabled={!!pending} onClick={()=>setModal('switch')}><Images size={16}/> Đổi ảnh</button>
      </div>
    </div>
    <div className="detail-tabs">
      <button className={tab==='review'?'tab-active':''} aria-pressed={tab==='review'} onClick={()=>setTab('review')}><ScanLine size={16}/> Bàn review</button>
      <button className={tab==='history'?'tab-active':''} aria-pressed={tab==='history'} onClick={()=>setTab('history')}><History size={16}/> Lịch sử <span>{versions.length}</span></button>
      <button className={tab==='context'?'tab-active':''} aria-pressed={tab==='context'} onClick={()=>setTab('context')}><Link2 size={16}/> Ngữ cảnh</button>
      {lastAiResult&&<button onClick={()=>showResult(lastAiResult)}><Sparkles size={16}/> Xem kết quả AI</button>}
    </div>
    {tab==='review'&&<div className="review-workspace" data-pane={pane}>
      <div className="review-pane-tabs" role="group" aria-label="Phần review">
        <button className="button compact review-image-tab" aria-pressed={pane==='image'} onClick={()=>setPane('image')}>Ảnh</button>
        <button className="button compact" aria-pressed={pane==='setup'} onClick={()=>setPane('setup')}>Thiết lập</button>
        <button className="button compact" aria-pressed={pane==='findings'} onClick={()=>setPane('findings')}>Góp ý <span className="total">{currentItems.length}</span></button>
        <button className="button compact" aria-pressed={pane==='score'} onClick={()=>setPane('score')}>Chấm điểm</button>
        <button className="button compact" aria-pressed={pane==='regions'} onClick={()=>setPane('regions')}>Vùng &amp; đo</button>
      </div>
      <div className="review-layout">
      <aside className="panel review-strip" aria-label="Danh sách artwork"><div className="panel-head"><h2>Danh sách art <span className="total">{list.length}</span></h2></div>{filmstrip}</aside>
      <div className="review-main">
        <section className="panel review-art">
          <div className="panel-head"><div><h2 ref={artworkHeading} tabIndex={-1}><ScanLine size={18}/> Artwork đang review</h2><small>Ảnh gốc · {asset.width} × {asset.height} px</small></div><div className="button-row">
            {!demo&&mode==='select'&&(markerNumbers.size>0||asset.regions.length>0||asset.colors.length>0||asset.distances.length>0)&&
              <button className="button compact mark-toggle" aria-pressed={clean} onClick={()=>setHideMarks(!clean)}>
                {clean?<Eye size={15}/>:<EyeOff size={15}/>} {clean?'Hiện đánh dấu':'Ẩn đánh dấu'}
              </button>}
            <a className="icon-btn" title="Tải ảnh gốc" aria-label="Tải ảnh gốc" href={imageUrl(asset.id)+'?download'}><Download size={17}/></a></div></div>
          {demo?<FindingDemo key={demo.id} asset={asset} plan={demo.plan} close={()=>setDemo(null)} exporting={exporting} onExport={target=>{
            const item=currentItems.find(({finding})=>finding.id===demo.id);
            if(item)void exportFindings([item.finding],target?{...demo.plan,target}:undefined);
          }}/>:<>
          <div className="review-tools">
            <div className="button-row tool-group">
              <button className="icon-btn" aria-label="Thu nhỏ" title="Thu nhỏ" onClick={()=>setZoom(Math.max(.5,zoom-.25))}><Minus size={16}/></button><span>{Math.round(zoom*100)}%</span>
              <button className="icon-btn" aria-label="Phóng to" title="Phóng to" onClick={()=>setZoom(Math.min(3,zoom+.25))}><Plus size={16}/></button><button className="icon-btn" aria-label="Vừa khung" title="Vừa khung" onClick={()=>setZoom(1)}><Maximize size={15}/></button>
            </div>
            <div className="button-row tool-group">
              {[{id:'select' as const,label:'Chọn vùng',icon:MousePointer2},{id:'draw' as const,label:'Vẽ vùng',icon:SquareDashed},{id:'color' as const,label:'Chấm màu',icon:Pipette},{id:'measure' as const,label:'Đo khoảng cách',icon:Ruler}].map(tool=><button key={tool.id} className={'icon-btn '+(mode===tool.id?'tool-active':'')} aria-pressed={mode===tool.id} aria-label={tool.label} title={tool.label} onClick={()=>changeMode(tool.id)}><tool.icon size={16}/></button>)}
            </div>
            <button className={'button compact '+(phone?'selected':'')} disabled={!asset.displayWidth} onClick={()=>setPhone(!phone)} title={asset.displayWidth?'Xem ở kích thước game':'Nhập kích thước trong tab Ngữ cảnh'}>{phone?`${asset.displayWidth} × ${asset.displayHeight||'auto'} px`:'Kích thước game'}</button>
          </div>
          {mode!=='select'&&<p className="tool-hint">{mode==='draw'?'Kéo trên ảnh để khoanh vùng.':mode==='color'?'Bấm vào một pixel trên ảnh gốc để chấm màu.':measureStart?'Bấm điểm cuối để xem khoảng cách trên ảnh gốc.':'Bấm lần lượt hai điểm trên ảnh gốc để đo.'}</p>}
          {mode==='select'&&(showMarkerHint||clean)&&<p className="review-marker-hint" id={markerHintId}><MousePointer2 size={15} aria-hidden="true"/> {clean?'Đang xem ảnh gốc.':'Bấm vào số để xem vùng ảnh và góp ý.'}</p>}
          <div className={'compare-grid '+(!peer?'single':'')}>
            <div className="compare-cell"><div className="compare-label"><i/> Đang review <span>{asset.version}</span></div>
              <ArtView asset={asset} hide={clean} zoom={zoom} fit phone={phone} mode={mode} active={activeMarker} draft={draft} onSelect={select}
                markers={currentMarkers} focusedFinding={latestFocus?.finding.id} onFinding={showFindingOnImage} markerHintId={showMarkerHint?markerHintId:undefined}
                onDraw={r=>{setDraft(redraw?{...redraw,x:r.x,y:r.y,w:r.w,h:r.h}:r);setRedraw(null);setMode('select');}} onPoint={point}/></div>
            {peer&&<div className="compare-cell compare-reference"><div className="compare-label secondary" title={peer.name}><i/><strong className="comparison-name">Phiên bản đối chiếu · {peer.name}</strong><span>{peer.version}</span></div><ArtView asset={peer} hide={clean} zoom={zoom} fit phone={phone&&!!peer.displayWidth} active={referenceMarker} markers={peerMarkers} focusedFinding={latestFocus?.finding.id} onFinding={showFindingOnImage} markerHintId={showMarkerHint?markerHintId:undefined}/></div>}
          </div>
          {imageFinding&&mode==='select'&&<div className="review-image-finding" ref={imageFindingSummary} tabIndex={-1} data-review-category={findingCategory(imageFinding)}>
            <div><strong>{imageFinding.region?.label}</strong><p>{imageFinding.observation}</p></div>
            <button className="button compact" onClick={()=>{
              focusAfterNavigation.current='finding';
              setPane('findings');
            }}>Xem góp ý <ArrowRight size={14}/></button>
          </div>}
          {(peer||reviewKind==='Chưa phân loại')&&<div className="panel-footer comparison-picker">
            {peer&&<button className="button compact" onClick={()=>setCompare('')}>Chỉ xem ảnh đang review</button>}
            {reviewKind==='Chưa phân loại'&&(pending==='recognize'
              ? <p className="hint" role="status">Đang nhận diện loại art…</p>
              : <button className="text-button" onClick={()=>setModal('meta')}>Chọn loại art</button>)}
          </div>}
          </>}
        </section>
      </div>
      <aside className="review-side">
        <section className="panel review-pane" hidden={pane!=='regions'}><div className="panel-head"><h2><Focus size={18}/> Vùng và phép đo</h2></div>
          <div className="review-pane-actions button-row">
          <button className="button compact" onClick={()=>{setDemo(null);setRedraw(null);setMode('draw');revealImage();}}><Plus size={15}/> Thêm vùng</button>
          <button className="button compact ai-action" aria-busy={pending==='recognize'} disabled={pending==='recognize'} onClick={()=>void recognize()}><Sparkles size={15}/>{pending==='recognize'?'Đang nhận diện…':'Nhận diện ảnh'}</button></div>
          <div className="panel-content review-pane-body">
            <div className="region-list"><button className={'region-chip '+(!region?'selected':'')} onClick={()=>select('')}>Toàn ảnh</button>
              {asset.regions.map(r=><button className={'region-chip '+(region?.id===r.id?'selected':'')} key={r.id} onClick={()=>select(r.id)}>{r.label}</button>)}</div>
            {region&&<div className="info-row"><span>{region.kind}</span><div className="button-row"><button className="text-button" onClick={()=>setDraft(region)}>Sửa vùng</button><button className="text-button" onClick={()=>{setDemo(null);setRedraw(region);setMode('draw');revealImage();}}>Vẽ lại</button><button className="text-button danger" onClick={async()=>{if(await run('region',{id:asset.id,regionId:region.id,remove:true},'Đã bỏ vùng.'))select('');}}>Bỏ vùng</button></div></div>}
            {(asset.colors.length>0||asset.distances.length>0)&&<div className="measure-list">
              {asset.colors.map(c=><div className="info-row" key={c.id}><span className="color-row"><i style={{background:c.hex}}/><strong>{c.hex}</strong> {c.role} <small>· Ảnh gốc</small></span><button className="icon-btn" aria-label={'Bỏ màu '+c.hex} onClick={()=>void run('color',{id:asset.id,colorId:c.id,remove:true},'Đã bỏ mẫu màu.')}><X size={15}/></button></div>)}
              {asset.distances.map(d=><div className="info-row" key={d.id}><span>{d.label} · <strong>{d.px} px</strong> <small>· Ảnh gốc</small></span><button className="icon-btn" aria-label={'Bỏ phép đo '+d.label} onClick={()=>void run('distance',{id:asset.id,distanceId:d.id,remove:true},'Đã bỏ phép đo.')}><X size={15}/></button></div>)}
            </div>}
          </div>
        </section>
        <section className="panel review-pane" hidden={pane!=='setup'&&pane!=='image'}><div className="panel-head"><h2 ref={setupHeading} tabIndex={-1}><ScanLine size={17}/> Thiết lập review</h2></div>
          <div className="panel-content stack review-pane-body">
            <Field label="Vùng review"><select value={regionId} onChange={e=>select(e.target.value)}><option value="">Toàn ảnh · {asset.kind}</option>{asset.regions.map(r=><option key={r.id} value={r.id}>{r.label} · {r.kind}</option>)}</select></Field>
            <Field label="Tiêu chí"><select value={activeCriterion} onChange={e=>changeCriterion(e.target.value as Criterion)}>{applicable.map(key=><option key={key} value={key}>{reviewCriterion(reviewKind,key).label}</option>)}</select></Field>
            <p className="hint">{reviewCriterion(reviewKind,activeCriterion).hint}</p>
            <div className="source-head"><strong><Sparkles size={15}/> {providerLabel(data.modelSettings?.provider || 'openai')}</strong><button className="text-button" onClick={openModel}>Đổi model</button></div>
            <p className="hint">{data.ai ? data.model : 'Nguồn model chưa kết nối. Bạn có thể review thủ công.'}</p>
          </div>
          <div className="review-pane-actions button-row"><button className="button primary ai-action" aria-busy={pending==='aiReview'} disabled={!!pending} onClick={()=>void reviewWithAi()}><Sparkles size={16}/>{pending==='aiReview'?'AI đang review…':'Review bằng AI'}</button>
              <button className="button" onClick={()=>setModal('finding')}><Plus size={16}/> Góp ý thủ công</button></div>
        </section>
        <section className="panel review-pane" hidden={pane!=='score'}>
          <div className="panel-head"><h2><GitCompareArrows size={17}/> Chấm điểm</h2></div>
          <div className="panel-content stack review-pane-body">
            {savedScore?.comparison&&<ScoreResult score={savedScore.comparison}/>}
            {scoreControls(savedScore)}
          </div>
        </section>
        <section className="panel review-pane" hidden={pane!=='findings'}>
          <div className="panel-head"><h2>Góp ý <span className="total">{currentItems.length}</span></h2>
            {currentItems.some(({finding})=>needsAnnotation(finding))&&<button className="button compact" disabled={exporting}
              onClick={()=>void exportFindings(ticket.length?ticket:currentItems.map(item=>item.finding).filter(needsAnnotation))}><Download size={14}/> {ticket.length?'Tải phiếu sửa':'Tải ảnh chú thích'}</button>}
          </div>
          <div className="panel-content stack review-pane-body" ref={findingsPane}>
            {!currentItems.length&&<p className="hint">Chưa có góp ý cho phiên bản này.</p>}
            {!items.length&&<button className="button" onClick={startReview}>Thiết lập review</button>}
            {(showAll?ranked:ranked.slice(0,3)).map(item=><FindingCard key={item.finding.id} source={asset} {...ticketProps(item.finding)} item={item} number={markerNumbers.get(item.finding.id)} active={item.finding.id===latestFocus?.finding.id} select={()=>toggleFinding(item)}
              onDemo={()=>void openDemo(item)} demoBusy={demoRequest===item.finding.id} demoDisabled={!!pending}
              decision={()=>{chooseFinding(item);setModal('decision');}} resolve={()=>{chooseFinding(item);setModal('resolve');}} evidence={setEvidence}/>)}
            {ranked.length>3&&<button className="button compact" aria-expanded={showAll} onClick={()=>{
              if(showAll&&focusedIndex>=3&&focusedIndex<ranked.length)setFocus(ranked[0]);
              setShowAll(!showAll);
            }}>{showAll?'Thu gọn':'Xem thêm '+(ranked.length-3)+' góp ý'}</button>}
            {!!olderItems.length&&<h3 className="subheading">Góp ý từ bản trước</h3>}
            {olderItems.map(item=><FindingCard source={selectableById.get(item.review.assetId)} key={item.finding.id} item={item} number={markerNumbers.get(item.finding.id)} active={item.finding.id===latestFocus?.finding.id} select={()=>toggleFinding(item)}
              resolve={()=>{chooseFinding(item);setModal('resolve');}} evidence={setEvidence}/>)}
          </div>
          {focusedIndex>=0&&items.length>1&&<div className="review-pane-actions finding-navigation" role="group" aria-label="Chuyển góp ý">
            <button className="button compact" aria-label="Góp ý trước" disabled={!focusedIndex} onClick={()=>chooseFinding(items[focusedIndex-1])}><ArrowLeft size={15}/></button>
            <span aria-live="polite">{markerNumbers.has(items[focusedIndex].finding.id)?'Vùng số '+markerNumbers.get(items[focusedIndex].finding.id):'Toàn ảnh'}</span>
            <button className="button compact" aria-label="Góp ý tiếp theo" disabled={focusedIndex===items.length-1} onClick={()=>chooseFinding(items[focusedIndex+1])}><ArrowRight size={15}/></button>
          </div>}
        </section>
      </aside>
      </div>
    </div>}
    {modal==='switch'&&<Modal title="Đổi artwork" onClose={()=>setModal(null)}>{filmstrip}</Modal>}
    {modal==='ticket'&&<Modal title={savedTicket?'Phiếu sửa đã lưu':'Phiếu sửa'} onClose={()=>setModal(null)}>
      <div className="stack ticket-details">
        <h3>{asset.name} · {asset.version}</h3>
        {ticket.map(f=><div className="ticket-line" key={f.id} data-review-category={findingCategory(f)}>
          {f.region&&<RegionDetail src={asset} region={f.region}/>}
          <div><strong>{f.region?'#'+markerNumbers.get(f.id)+' · '+f.region.label:criteria[f.criterion]}</strong>
          <p>{f.action||f.observation}</p></div>
          <button className="icon-btn" disabled={!!pending} aria-label={'Bỏ khỏi phiếu · '+(f.region?.label||criteria[f.criterion])} onClick={()=>{toggleTicket(f);if(ticket.length===1)setModal(null);}}><X size={16}/></button>
        </div>)}
        <p className="hint">{savedTicket?'Đã lưu trong Danh sách sửa.':'Chỉ các mục trên sẽ được lưu vào Danh sách sửa cho phiên bản này.'}</p>
      </div>
      <div className="dialog-actions">
        <button className="button" disabled={exporting} onClick={()=>void exportFindings(ticket)}><Download size={15}/> Tải ảnh chú thích</button>
        {savedTicket?<button className="button primary" onClick={()=>setModal(null)}>Đóng</button>:
          <button className="button primary" disabled={!!pending} onClick={()=>void sendTicket()}>Lưu vào Danh sách sửa</button>}
      </div>
    </Modal>}
    {tab==='history'&&<div className="stack review-secondary"><section className="panel"><div className="panel-head"><h2><History size={18}/> Lịch sử phiên bản</h2></div>
      <div className="panel-content history-list">{versions.map(v=>{
        const saved=data.approvals.find(a=>a.assetId===v.id);
        return <div className="history-item" key={v.id}><img src={imageUrl(v.id)} alt=""/><div><h3>{v.version} · Bản số {v.order}</h3><p>{v.date?'Ngày tạo '+dateLabel(v.date)+' · ':''}Tải lên {dateLabel(v.created)}{v.game?' · Game '+v.game:''}</p>{v.notes&&<p>{v.notes}</p>}{saved&&<p><strong>Đã chốt {dateLabel(saved.created)}</strong>{saved.reason?' · '+saved.reason:''}{saved.resolved.length?' · '+saved.resolved.length+' góp ý đã xử lý':''}</p>}</div>
          <Badge value={v.stage}/><button className="button compact" onClick={()=>{if(v.id!==asset.id)openAsset(v.id);else setTab('review');}}>{v.id===asset.id?'Về bàn review':'Mở bản này'}</button>
          {v.id!==asset.id&&<button className="button compact" onClick={()=>{setTab('review');setCompare(v.id);}}>So sánh</button>}
          {saved?.beforeId&&<button className="button compact" onClick={()=>{if(v.id===asset.id){setCompare(saved.beforeId);setTab('review');}else openAsset(v.id);}}>Trước / sau</button>}
        </div>;
      })}</div></section>
      {!!scoreHistory.length&&<section className="panel">
        <div className="panel-head"><h2>Kết quả chấm điểm</h2></div>
        <div className="panel-content stack">{scoreHistory.map(({review:r,score})=><div className="stack" key={r.id}>
          <p className="hint">{r.context?.version || versions.find(v=>v.id===r.assetId)?.version} · {r.region?.label || 'Toàn ảnh'} · {reviewCriterion(effectiveReviewKind(r.context?.kind||asset.kind,r.region?.kind),r.criterion).label} · {dateLabel(r.created)}</p>
          {r.model&&<p className="hint">{r.model}</p>}
          <ScoreResult score={score}/>
        </div>)}</div>
      </section>}
    </div>}
    {tab==='context'&&<section className="panel review-secondary"><div className="panel-head"><h2><Link2 size={18}/> Bối cảnh sử dụng</h2><div className="button-row">{savedReference
      ? <button className="button compact" onClick={()=>setEvidence(savedReference)}>Xem quy tắc đã duyệt</button>
      : <button className="button compact" onClick={()=>setModal('reference')}>Lưu làm mẫu chuẩn</button>}
      <button className="button compact" onClick={()=>setModal('meta')}><Settings2 size={16}/> Sửa thông tin</button><button className="icon-btn trash-card-button" aria-label="Đưa artwork vào Thùng rác" title="Đưa vào Thùng rác" onClick={trashArtwork}><Trash2 size={16}/></button></div></div>
      <div className="panel-content">
        <dl className="metadata">{Object.entries({'Loại asset':asset.kind,'Màn hình':asset.screen,'Mục tiêu người chơi':asset.goal,'Phiên bản game':asset.game,'Phiên bản style':asset.style,'Mục đích':asset.usage,'Ngoại lệ':asset.exception,'Kích thước game':asset.displayWidth?`${asset.displayWidth} × ${asset.displayHeight||'auto'} px`:'','Ghi chú':asset.notes}).map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value||'—'}</dd></div>)}</dl>
        <div className="source-head meta-head"><strong>Ảnh liên quan</strong><button className="button compact" onClick={()=>setModal('link')}><Plus size={16}/> Gắn ảnh</button></div>
        {!asset.relations.length?<p className="hint">Chưa gắn screenshot, background hoặc layer.</p>:<div className="history-list">{asset.relations.map(r=><div className="history-item" key={r.assetId+r.role}>
          <img src={imageUrl(r.assetId)} alt=""/><div><h3>{data.assets.find(a=>a.id===r.assetId)?.name}</h3><p>{r.role}</p></div><button className="button compact" onClick={()=>openAsset(r.assetId)}>Mở ảnh</button>
          <button className="icon-btn" aria-label="Bỏ liên kết" onClick={()=>void run('link',{id:asset.id,...r,remove:true},'Đã bỏ liên kết.')}><X size={16}/></button></div>)}</div>}
      </div>
    </section>}
    {draft&&<Modal title={draft.id?'Sửa vùng đánh dấu':'Thêm vùng đánh dấu'} onClose={()=>setDraft(null)}><form onSubmit={async e=>{
      const v=readForm(e);const result=await run<Region>('region',{id:asset.id,region:{...draft,label:v.label,kind:v.kind,x:Number(v.x)/100,y:Number(v.y)/100,w:Number(v.w)/100,h:Number(v.h)/100}},'Đã lưu vùng.');
      if(result){setDraft(null);select(result.id);}
    }}><div className="form-grid"><Field label="Nhãn vùng"><input name="label" required autoFocus defaultValue={draft.label} placeholder="VD: Nút mua"/></Field>
      <Field label="Loại vùng"><select name="kind" defaultValue={draft.kind}>{kinds.map(k=><option key={k}>{k}</option>)}</select></Field>
      {(['x','y','w','h'] as const).map((key,index)=><Field key={key} label={['Tọa độ trái (%)','Tọa độ trên (%)','Rộng (%)','Cao (%)'][index]}><input name={key} type="number" min="0" max="100" step=".01" required defaultValue={(draft[key]*100).toFixed(2)}/></Field>)}</div>
      <div className="dialog-actions"><button className="button primary" disabled={!!pending}>Lưu vùng</button></div></form></Modal>}
    {colorPoint&&<Modal title="Lưu mẫu màu" onClose={()=>setColorPoint(null)}><form onSubmit={async e=>{const v=readForm(e);if(await run('color',{id:asset.id,...colorPoint,role:v.role},'Đã lưu mã màu từ ảnh gốc.'))setColorPoint(null);}}>
      <Field label="Vai trò màu"><input name="role" autoFocus required placeholder="VD: Highlight, giá mua, nút chính"/></Field><div className="dialog-actions"><button className="button primary" disabled={!!pending}>Lưu mẫu màu</button></div></form></Modal>}
    {pair&&<Modal title="Lưu khoảng cách" onClose={()=>setPair(null)}><form onSubmit={async e=>{const v=readForm(e);if(await run('distance',{id:asset.id,x1:pair[0].x,y1:pair[0].y,x2:pair[1].x,y2:pair[1].y,label:v.label},'Đã lưu khoảng cách trên ảnh gốc.'))setPair(null);}}>
      <p className="hint">{Math.round(Math.hypot((pair[1].x-pair[0].x)*asset.width,(pair[1].y-pair[0].y)*asset.height)*10)/10} px · Đo giữa hai điểm trên ảnh gốc</p><Field label="Nhãn phép đo"><input name="label" autoFocus placeholder="VD: Khoảng cách giữa hai thẻ"/></Field>
      <div className="dialog-actions"><button className="button primary" disabled={!!pending}>Lưu phép đo</button></div></form></Modal>}
    {detection&&<DetectionDialog asset={asset} value={detection} close={()=>setDetection(null)} save={async value=>{if(await run('applyDetection',{id:asset.id,...value},'Đã lưu nhãn và vùng AI đã chọn.'))setDetection(null);}}/>}
    {modal==='finding'&&<Modal title="Thêm góp ý thủ công" onClose={()=>setModal(null)} wide><form onSubmit={async e=>{
      const v=readForm(e);const result=await run<Review>('review',{...target,finding:{...v,sourceIds:new FormData(e.currentTarget).getAll('sources')}},'Đã lưu góp ý.');
      if(result){setModal(null);chooseFinding({review:result,finding:result.findings[0]});}
    }}><p className="hint">{region?.label || 'Toàn ảnh'} · {reviewCriterion(reviewKind,activeCriterion).label}</p>
      <div className="form-grid"><Field label="Kết quả"><select name="outcome" defaultValue="Cần xem lại">{outcomes.map(s=><option key={s}>{s}</option>)}</select></Field>
        <Field label="Ưu tiên"><select name="priority" defaultValue="Vừa">{priorities.map(s=><option key={s}>{s}</option>)}</select></Field>
        <FindingFields/>
      </div><div className="dialog-actions"><button className="button primary" disabled={!!pending}>Lưu góp ý</button></div></form></Modal>}
    {modal==='decision'&&latestFocus&&<Modal title="Xác nhận hoặc bác góp ý" onClose={()=>setModal(null)} wide><form onSubmit={async e=>{
      const submitter=(e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement|null;
      const v:Record<string,unknown>=readForm(e);if(v.regionId==='original')delete v.regionId;
      v.findingAction=v.action;delete v.action;
      v.sourceIds=new FormData(e.currentTarget).getAll('sources');
      if(await run('finding',{...v,reviewId:latestFocus.review.id,findingId:latestFocus.finding.id,reject:submitter?.value==='reject'},'Đã lưu quyết định.'))setModal(null);
    }}><div className="form-grid"><Field wide label="Vùng góp ý"><select name="regionId" defaultValue="original"><option value="original">{latestFocus.finding.region?.label || 'Toàn ảnh'} · Giữ vùng đã lưu</option><option value="">Toàn ảnh</option>{asset.regions.map(r=><option key={r.id} value={r.id}>{r.label}</option>)}</select></Field>
      <Field label="Kết quả"><select name="outcome" defaultValue={latestFocus.finding.outcome}>{outcomes.map(s=><option key={s}>{s}</option>)}</select></Field>
      <Field label="Ưu tiên"><select name="priority" defaultValue={latestFocus.finding.priority}>{priorities.map(s=><option key={s}>{s}</option>)}</select></Field>
      <FindingFields finding={latestFocus.finding}/>{latestFocus.review.references.length>0&&<div className="field wide"><span>Căn cứ tại lúc review</span><div className="checkbox-list">{latestFocus.review.references.map(r=><label className="check-row" key={r.id}><input type="checkbox" name="sources" value={r.id} defaultChecked={latestFocus.finding.sourceIds.includes(r.id)}/>{r.title} · v{r.revision}</label>)}</div></div>}<Field label="Lý do quyết định" wide><textarea name="reason" required rows={2} defaultValue={latestFocus.finding.reason}/></Field></div>
      <div className="dialog-actions"><button className="button" type="submit" value="reject" disabled={!!pending}>Bác góp ý</button><button className="button primary" type="submit" value="confirm" disabled={!!pending}><Check size={16}/> Xác nhận</button></div></form></Modal>}
    {modal==='resolve'&&latestFocus&&<Modal title="Ghi kết quả duyệt lại" onClose={()=>setModal(null)}><form onSubmit={async e=>{
      const v=readForm(e);
      if(await run('finding',{...v,reviewId:latestFocus.review.id,findingId:latestFocus.finding.id,resolvedOn:asset.id},'Đã liên kết kết quả duyệt lại với góp ý.'))setModal(null);
    }}><p className="hint">{asset.version} · {latestFocus.finding.region?.label || criteria[latestFocus.finding.criterion]}</p><Field label="Kết quả kiểm tra đạt"><textarea name="resolution" rows={3} required defaultValue={latestFocus.finding.resolvedOn===asset.id?latestFocus.finding.resolution:''} placeholder="Ghi điều đã được sửa và cách bạn kiểm tra lại."/></Field>
      <div className="dialog-actions"><button className="button primary" disabled={!!pending}>Lưu kết quả</button></div></form></Modal>}
    {modal==='result'&&displayedResult&&<Modal title="Kết quả AI" className="review-result-dialog" onClose={()=>setModal(null)}>
      <p className="hint result-scope">{asset.name} · {displayedResult.region?.label||'Toàn ảnh'} · {reviewCriterion(effectiveReviewKind(asset.kind,displayedResult.region?.kind),displayedResult.criterion).label}</p>
      <div className="review-result-grid">
        <section className="review-result-artwork" aria-label="Artwork có đánh dấu góp ý">
          <ArtView asset={asset} zoom={1} fit markers={resultMarkers} focusedFinding={resultFinding?.id}
            onFinding={({finding})=>{
              if(resultFinding?.id===finding.id)focusResultCard(finding.id);
              else{
                focusResultFinding.current=true;
                setResultFindingId(finding.id);
              }
            }}/>
        </section>
        <section className="stack">
          <h3>Góp ý {popupReview&&<span className="total">{popupReview.findings.length}</span>}</h3>
          {popupReview?<>
            {!popupReview.findings.length&&<p className="hint">AI không ghi nhận góp ý cho lượt này.</p>}
            {popupReview.findings.map(finding=>{
              const item={review:popupReview,finding};
              return <FindingCard key={finding.id} source={asset} {...ticketProps(finding)} item={item} number={markerNumbers.get(finding.id)}
                active={resultFinding?.id===finding.id} inResult
                onDemo={()=>void openDemo(item)} demoBusy={demoRequest===finding.id} demoDisabled={!!pending}
                select={()=>setResultFindingId(finding.id)}
                decision={()=>{chooseFinding(item);setModal('decision');}}
                resolve={()=>{chooseFinding(item);setModal('resolve');}}
                evidence={rule=>{setModal(null);setEvidence(rule);}}/>;
            })}
          </>:<>
            <p className="hint">Chưa có lượt review AI cho vùng và tiêu chí này.</p>
            {currentScope(displayedResult)&&<div className="button-row"><button className="button compact ai-action" aria-busy={pending==='aiReview'} disabled={!!pending} onClick={()=>void reviewWithAi()}>
              <Sparkles size={15}/>{pending==='aiReview'?'AI đang review…':'Review bằng AI'}
            </button></div>}
          </>}
          {popupScore?.comparison&&<section className="stack"><h3>Chấm điểm</h3><ScoreResult score={popupScore.comparison}/></section>}
        </section>
      </div>
      <div className="dialog-actions review-result-actions">
        {popupReview?.findings.some(needsAnnotation)&&<button className="button" disabled={exporting}
          onClick={()=>void exportFindings(popupReview.findings.filter(needsAnnotation))}><Download size={15}/> Tải ảnh chú thích</button>}
        <button className="button" onClick={()=>{setTab('review');setModal(null);}}>Về bàn review</button>
        {decisionAction}
      </div>
    </Modal>}
    {modal==='finalize'&&<FinalizeDialog asset={asset} before={before} previous={versions.filter(v=>orderVersions(v,asset)>0)} items={items} preferredCriterion={activeCriterion} close={()=>setModal(null)} pending={!!pending}
      save={async values=>{if(await run('finalize',{id:asset.id,...values},values.lessons.length?'Đã chốt bản art và lưu mẫu đã chọn.':'Đã chốt bản art.'))setModal(null);}}/>}
    {modal==='meta'&&<Modal title="Sửa thông tin artwork" onClose={()=>setModal(null)} wide><form onSubmit={async e=>{
      const v:Record<string,unknown>=readForm(e);for(const field of ['order','displayWidth','displayHeight'])v[field]=Number(v[field]);
      if(await run('asset',{id:asset.id,...v},'Đã lưu thông tin artwork.'))setModal(null);
    }}><div className="form-grid">
      {([['name','Tên artwork'],['screen','Màn hình sử dụng'],['game','Phiên bản game'],['style','Phiên bản style'],['goal','Mục tiêu người chơi'],['usage','Mục đích sử dụng'],['version','Tên bản art'],['order','Thứ tự bản art','number'],['date','Ngày tạo','date'],['displayWidth','Rộng trong game (px)','number'],['displayHeight','Cao trong game (px)','number']] as const).map(([key,label,type])=>
        <Field key={key} label={label}>{key==='usage'?<><input name={key} list="usage-presets" defaultValue={asset[key]}/><datalist id="usage-presets"><option value="Portrait"/><option value="Icon"/><option value="Minh họa toàn màn"/></datalist></>:<input name={key} type={type || 'text'} defaultValue={asset[key]}/>}</Field>)}
      <Field label="Loại asset"><select name="kind" defaultValue={asset.kind}>{kinds.map(k=><option key={k}>{k}</option>)}</select></Field>
      <Field label="Gộp vào asset đã có" wide><select name="groupId" defaultValue=""><option value="">Giữ nhóm hiện tại</option>{selectable.filter(a=>a.groupId!==asset.groupId).map(a=><option key={a.id} value={a.id}>{a.name} · {a.version}</option>)}</select></Field>
      <Field label="Ngoại lệ có chủ ý" wide><input name="exception" defaultValue={asset.exception}/></Field>
      <Field label="Ghi chú gốc" wide><textarea name="notes" rows={3} defaultValue={asset.notes}/></Field>
    </div><div className="dialog-actions"><button className="button primary" disabled={!!pending}>Lưu thông tin</button></div></form></Modal>}
    {modal==='link'&&<Modal title="Gắn ảnh ngữ cảnh" onClose={()=>setModal(null)}><form onSubmit={async e=>{const v=readForm(e);if(!v.assetId){toast('Hãy chọn một ảnh đã tải lên.',true);return;}if(await run('link',{id:asset.id,...v},'Đã gắn ảnh ngữ cảnh.'))setModal(null);}}>
      <div className="stack"><Field label="Vai trò ảnh"><select name="role">{relationRoles.map(r=><option key={r}>{r}</option>)}</select></Field>
      <Field label="Ảnh trong kho"><select name="assetId" required><option value="">Chọn ảnh đã tải lên</option>{selectable.filter(a=>a.id!==asset.id).map(a=><option key={a.id} value={a.id}>{a.name} · {a.version}</option>)}</select></Field></div>
      <div className="dialog-actions"><button className="button primary" disabled={!!pending}>Gắn ảnh</button></div></form></Modal>}
    {modal==='reference'&&<RuleEditor data={data} source={asset} selection={{criterion:activeCriterion,region}} call={call} close={()=>setModal(null)}/>}
    {evidence&&<RuleEvidence rule={evidence} data={data} close={()=>setEvidence(null)} onAsset={id=>{setEvidence(null);openAsset(id);}}/>}
  </>;
}

function ScoreResult({score}:{score:ComparisonScore}) {
  const {total,threshold,points,summary,guide,evidence,scope}=score;
  const status=total===null?'Chưa đủ căn cứ':total>=threshold?'Đạt':'Chưa đạt';
  const tone=total===null?'unclassified':total>=threshold?'keep':'fix';
  const details=<>
    {scope==='standalone-icon'&&<p className="hint">Icon rời · Xem thử tối đa {standaloneIconPreviewSize} px cạnh dài</p>}
    {guide&&<p className="hint">Skill chấm điểm · {guide}</p>}
    {points&&<dl>{(Object.keys(comparisonRubric) as (keyof typeof comparisonRubric)[]).map(key=><div key={key}>
      <dt>{comparisonLabel(key,scope)}</dt><dd>{points[key]}/{comparisonRubric[key].max}</dd>
      {evidence?.[key]&&<dd className="score-evidence">{evidence[key]}</dd>}
    </div>)}</dl>}
  </>;
  return <div className="comparison-result" data-review-category={tone} aria-live="polite">
    <div className="source-head"><strong>{total===null?status:`${total}/100 · ${status}`}</strong><span>Ngưỡng {threshold}/100</span></div>
    <p>{summary}</p>
    {(points||guide||scope==='standalone-icon')&&<details className="score-breakdown">
      <summary>Chi tiết điểm</summary>
      <div>{details}</div>
    </details>}
  </div>;
}

function FindingFields({finding}:{finding?:Finding}) {
  return <>
    <Field label="Loại góp ý" wide><select name="category" defaultValue={finding?.category || ''}>
      <option value="">Tự phân loại theo kết quả</option>
      {findingCategories.map(category=><option key={category} value={category}>{findingCategoryLabels[category]}</option>)}
    </select></Field>
    <Field label="Điều quan sát được" wide><textarea name="observation" rows={2} required defaultValue={finding?.observation}/></Field>
    <Field label="Giả thuyết UX cần kiểm tra" wide><input name="hypothesis" defaultValue={finding?.hypothesis} placeholder="Có thể để trống"/></Field>
    <Field label="Tác động hoặc lý do đề xuất" wide><input name="impact" defaultValue={finding?.impact} placeholder="Nêu hệ quả cụ thể trong một câu"/></Field>
    <Field label="Cách chỉnh đề xuất" wide><textarea name="action" rows={2} defaultValue={finding?.action} placeholder="Nêu thành phần cần chỉnh và thao tác cụ thể"/></Field>
    <Field label="Cách kiểm tra lại" wide><input name="verify" defaultValue={finding?.verify}/></Field>
  </>;
}
function FindingCard({item,number,source,checked,onTicket,active,inResult=false,select,decision,resolve,evidence,onDemo,demoBusy,demoDisabled}: {
  source?:Asset;checked?:boolean;onTicket?:()=>void;
  item:FindingItem;number?:number;active:boolean;inResult?:boolean;select:()=>void;decision?:()=>void;resolve?:()=>void;evidence:(rule:Rule)=>void;
  onDemo?:()=>void;demoBusy?:boolean;demoDisabled?:boolean;
}) {
  const {finding:f,review}=item;
  const expanded=active;
  const detailsId=useId();
  const refs=review.references.filter(r=>f.sourceIds.includes(r.id));
  const category=findingCategory(f);
  const isSuggestion=category==='suggestion';
  const mainPoint=isSuggestion?(f.impact||f.hypothesis||f.observation):f.observation;
  const mainLabel=isSuggestion&&f.impact?'Vì sao nên chỉnh':'Ý chính';
  const actionLabel=category==='keep'?'Điểm nên giữ':category==='unclassified'?'Việc cần kiểm tra':'Cách chỉnh';
  const label=f.state==='Đã bác'?'Đã bác góp ý':findingCategoryLabels[category];
  const demoButton=f.action&&f.state!=='Đã bác'&&onDemo&&
    <button type="button" className="button compact ai-action" aria-busy={!!demoBusy} disabled={demoDisabled} onClick={onDemo}><Sparkles size={14}/>{demoBusy?'Đang dựng demo…':'Xem demo'}</button>;
  const showObservation=f.observation!==mainPoint;
  const showHypothesis=!!f.hypothesis&&f.hypothesis!==mainPoint;
  const showImpact=!!f.impact&&f.impact!==mainPoint;
  const context=<>
      <div className="finding-meta"><Badge value={f.outcome}/><Badge value={f.priority}/></div>
      <small className="finding-origin">{review.origin==='AI'?[review.provider?providerLabel(review.provider):'AI',review.model].filter(Boolean).join(' · '):'Thủ công'} · {f.state} · {dateLabel(review.created)}</small>
      <p className="hint">Tiêu chí · {reviewCriterion(effectiveReviewKind(review.context?.kind||'Chưa phân loại',review.region?.kind),f.criterion).label}</p>
      {(showObservation||showHypothesis||showImpact||f.verify)&&<dl className="finding-section">
        {showObservation&&<div><dt>Quan sát trên ảnh</dt><dd>{f.observation}</dd></div>}
        {showHypothesis&&<div><dt>Giả thuyết UX</dt><dd>{f.hypothesis}</dd></div>}
        {showImpact&&<div><dt>Tác động dự kiến</dt><dd>{f.impact}</dd></div>}
        {f.verify&&<div><dt>Cách kiểm tra lại</dt><dd>{f.verify}</dd></div>}
      </dl>}
      {(f.reason||f.resolution)&&<dl className="finding-section">
        {f.reason&&<div><dt>Lý do quyết định</dt><dd>{f.reason}</dd></div>}
        {f.resolution&&<div><dt>Kết quả duyệt lại</dt><dd>{f.resolution}</dd></div>}
      </dl>}
      {refs.map(r=><button className="text-button source-link" key={r.id} onClick={()=>evidence(r)}><BookOpen size={14}/> {r.title} · v{r.revision}</button>)}
      {!refs.length&&<small>Chưa viện dẫn mẫu chuẩn.</small>}
      {review.context&&<details className="review-context"><summary>Ngữ cảnh tại lúc review</summary>
        <p>{[review.context.screen,review.context.goal,review.context.style,review.context.exception].filter(Boolean).join(' · ') || 'Chưa ghi thông tin ngữ cảnh.'}</p>
        {review.context.relations.map(r=><a key={r.role+r.assetId} href={imageUrl(r.assetId)} target="_blank" rel="noreferrer">{r.role}</a>)}
        {review.context.distances.map(d=><p key={d.id}>{d.label} · {d.px} px trên ảnh gốc</p>)}
        {review.context.colors.map(c=><p key={c.id}>{c.role} · {c.hex} trên ảnh gốc</p>)}
      </details>}
  </>;
  return <article id={(inResult?'result-':'')+findingElementId(f.id)} className={'finding '+(active?'finding-active':'')} data-review-category={category}>
    <div className="finding-header"><span className="finding-category">{label}</span>
      {onTicket&&<label className="ticket-check"><input type="checkbox" checked={checked} onChange={onTicket} aria-label={'Đưa vào phiếu sửa · '+(f.region?.label||criteria[f.criterion])}/>{checked?'Trong phiếu':'Thêm vào phiếu'}</label>}
    </div>
    <button className="finding-target" aria-expanded={expanded} aria-controls={expanded?detailsId:undefined} title={expanded?(inResult?'Góp ý đang xem':'Thu gọn chi tiết'):'Mở chi tiết'}
      onClick={select}>
      {number!==undefined&&<span className="review-number" aria-label={`Góp ý ${number}`}>{number}</span>}
      <span className="finding-title">{f.region?.label || 'Toàn ảnh'}</span>
      <ChevronRight size={15} className="finding-chevron" aria-hidden="true"/>
    </button>
    {expanded&&<div className="finding-details" id={detailsId}>
      {source&&f.region&&<RegionDetail src={source} region={f.region}/>}
      {f.outcome==='Thiếu ngữ cảnh'&&<div className="finding-meta"><Badge value={f.outcome}/></div>}
      <ul className="finding-summary">
        <li><strong>{mainLabel}</strong> {mainPoint}</li>
        {f.action&&f.action!==mainPoint&&<li><strong>{actionLabel}</strong> {f.action}</li>}
      </ul>
      {demoButton&&<div className="button-row">{demoButton}</div>}
      <details className="finding-evidence">
        <summary><ChevronRight size={15} aria-hidden="true"/> {f.verify?'Căn cứ và cách kiểm tra':'Căn cứ góp ý'}</summary>
        <div className="finding-evidence-body">{context}</div>
      </details>
      <div className="button-row">{decision&&<button className="button compact" onClick={decision}>Xác nhận / chỉnh sửa</button>}{resolve&&f.state==='Đã xác nhận'&&f.outcome==='Cần xem lại'&&<button className="button compact" onClick={resolve}><Check size={14}/> Ghi duyệt lại</button>}</div>
    </div>}
  </article>;
}
function DetectionDialog({asset,value,close,save}: {asset:Asset;value:Detection;close:()=>void;save:(v:Detection)=>Promise<void>}) {
  const [kind,setKind]=useState(value.kind);
  const [usage,setUsage]=useState(asset.usage);
  const [chosen,setChosen]=useState('');
  const [regions,setRegions]=useState(value.regions.map(r=>({...r,keep:true})));
  const [saving,setSaving]=useState(false);
  const checked=regions.filter(r=>r.keep);
  return <Modal title="Kết quả nhận diện AI" onClose={close} wide>
    <div className="stack"><Field label="Loại ảnh tổng thể"><select value={kind} onChange={e=>setKind(e.target.value as Asset['kind'])}>{kinds.map(k=><option key={k}>{k}</option>)}</select></Field>
      {value.ambiguity&&<><div className="note">{value.ambiguity}</div><Field label="Mục đích sử dụng"><input value={usage} onChange={e=>setUsage(e.target.value)} list="detection-usage" placeholder="VD: Portrait hoặc icon trang bị"/><datalist id="detection-usage"><option value="Portrait"/><option value="Icon"/><option value="Minh họa toàn màn"/></datalist></Field></>}
      <div className="detection-preview"><ArtView asset={{...asset,regions:checked}} zoom={1} active={checked.find(r=>r.id===chosen)} onSelect={setChosen}/></div>
      {regions.map(r=><div className="detection-row" key={r.id}><input type="checkbox" value={r.id} aria-label={'Lưu vùng '+r.label} checked={r.keep} onChange={e=>setRegions(regions.map(item=>item.id===r.id?{...item,keep:e.target.checked}:item))}/><input aria-label="Nhãn vùng" value={r.label} onFocus={()=>setChosen(r.id)} onChange={e=>setRegions(regions.map(item=>item.id===r.id?{...item,label:e.target.value}:item))}/><select aria-label="Loại vùng" value={r.kind} onChange={e=>setRegions(regions.map(item=>item.id===r.id?{...item,kind:e.target.value as Asset['kind']}:item))}>{kinds.map(k=><option key={k}>{k}</option>)}</select></div>)}
      <p className="hint">Vùng nhận diện là ước lượng. Sau khi lưu, mở từng vùng để sửa nhãn hoặc vẽ lại.</p>
    </div><div className="dialog-actions"><button className="button primary" disabled={saving} onClick={async()=>{setSaving(true);await save({...value,kind,usage,regions:checked});setSaving(false);}}>Lưu kết quả</button></div>
  </Modal>;
}
type Lesson={criterion:Criterion;title:string;scope:string;lesson:string;regionId:string;beforeRegionId:string;screen:string;kind:Asset['kind'];approve:boolean};
type FinalizeValues={reason:string;beforeId:string;lessons:Lesson[]};
function FinalizeDialog({asset,before,previous,items,preferredCriterion,pending,close,save}: {
  asset:Asset;before?:Asset;previous:Asset[];items:FindingItem[];preferredCriterion:Criterion;
  pending:boolean;close:()=>void;save:(values:FinalizeValues)=>Promise<void>;
}) {
  const [reason,setReason]=useState('');
  const [beforeId,setBeforeId]=useState(before?.id || '');
  const [lessons,setLessons]=useState<Lesson[]>([]);
  const [editing,setEditing]=useState<Criterion|null>(null);
  const prior=previous.find(a=>a.id===beforeId);
  const supported=new Map<Criterion,Finding>();
  for(const {finding,review} of items){
    if(finding.state==='Đã xác nhận'&&(finding.resolvedOn===asset.id||(review.assetId===asset.id&&finding.outcome==='Đạt'))&&!supported.has(finding.criterion))supported.set(finding.criterion,finding);
  }
  const remaining=(Object.keys(criteria) as Criterion[]).filter(key=>!lessons.some(l=>l.criterion===key));
  const recommended=[...new Set([preferredCriterion,...supported.keys(),...criteriaFor(asset.kind)])].filter(key=>remaining.includes(key));
  const other=remaining.filter(key=>!recommended.includes(key));
  const defaultTitle=(criterion:Criterion)=>criteria[criterion]+' · '+asset.name;
  const update=(criterion:Criterion,patch:Partial<Lesson>)=>setLessons(current=>current.map(l=>l.criterion===criterion?{...l,...patch}:l));

  function addLesson(criterion:Criterion) {
    const finding=supported.get(criterion);
    const region=asset.regions.find(r=>r.label===finding?.region?.label);
    setLessons(current=>[...current,{
      criterion,title:defaultTitle(criterion),scope:screenLimit(asset.screen),screen:screenLimit(asset.screen),
      lesson:finding?.resolution || finding?.observation || '',regionId:region?.id||'',
      beforeRegionId:prior?.regions.find(r=>r.id===finding?.region?.id)?.id||'',kind:finding?.region?.kind||asset.kind,approve:true,
    }]);
    setEditing(criterion);
  }
  function selectBefore(id:string) {
    setBeforeId(id);
    const selected=previous.find(v=>v.id===id);
    setLessons(current=>current.map(l=>selected?.regions.some(r=>r.id===l.beforeRegionId)?l:{...l,beforeRegionId:''}));
  }

  return <Modal title="Chốt bản art" onClose={close} className="finalize-dialog" wide>
    <form className="finalize-form" onSubmit={async e=>{
      e.preventDefault();
      if(!pending)await save({reason,beforeId,lessons:lessons.map(l=>({...l,title:l.title.trim()||defaultTitle(l.criterion),screen:screenLimit(l.screen)}))});
    }}>
      <div className="stack finalize-fields">
        <p className="finalize-asset"><strong>{asset.name}</strong><span className="version">{asset.version}</span></p>
        <Field label="Lý do duyệt (tùy chọn)"><textarea value={reason} onChange={e=>setReason(e.target.value)} rows={2} placeholder="Ghi một điểm đã đạt."/></Field>
        {!!previous.length&&<details className="finalize-option">
          <summary><ChevronRight size={15}/><strong>Bản trước để đối chiếu</strong><small>{prior?.version||'Không chọn'}</small></summary>
          <div className="finalize-option-body"><Field label="Lưu cặp so sánh với"><select value={beforeId} onChange={e=>selectBefore(e.target.value)}><option value="">Không chọn</option>{previous.map(v=><option key={v.id} value={v.id}>{v.version} · {dateLabel(v.date || v.created)}</option>)}</select></Field></div>
        </details>}
        <details className="finalize-option">
          <summary><ChevronRight size={15}/><strong>Lưu làm mẫu chuẩn</strong><small>{lessons.length?`${lessons.length} tiêu chí đã chọn`:'Tùy chọn'}</small></summary>
          <div className="finalize-option-body stack">
            {!!remaining.length&&<Field label="Tiêu chí làm mẫu"><select value="" onChange={e=>{if(e.target.value)addLesson(e.target.value as Criterion);}}>
              <option value="">Chọn tiêu chí</option>
              {!!recommended.length&&<optgroup label="Gợi ý">{recommended.map(key=><option key={key} value={key}>{criteria[key]}</option>)}</optgroup>}
              {!!other.length&&<optgroup label="Tiêu chí khác">{other.map(key=><option key={key} value={key}>{criteria[key]}</option>)}</optgroup>}
            </select></Field>}
            {!!lessons.length&&!reason.trim()&&lessons.some(l=>l.approve)&&<p className="hint">Thêm lý do duyệt để duyệt các mẫu đã chọn. Nếu để trống, mẫu sẽ được lưu dưới dạng đề xuất.</p>}
        {lessons.map(l=><div className="lesson-form" key={l.criterion}>
          <div className="source-head">
            <button type="button" className="text-button lesson-toggle" aria-expanded={editing===l.criterion} onClick={()=>setEditing(editing===l.criterion?null:l.criterion)}><ChevronRight size={15}/>{criteria[l.criterion]}</button>
            <button type="button" className="icon-btn" aria-label={'Bỏ '+criteria[l.criterion]} onClick={()=>setLessons(current=>current.filter(item=>item.criterion!==l.criterion))}><X size={15}/></button>
          </div>
          {editing===l.criterion&&<div className="stack lesson-detail">
            <Field label="Bài học cho lần sau"><textarea rows={2} value={l.lesson} onChange={e=>update(l.criterion,{lesson:e.target.value})} placeholder="Ghi điểm nên giữ trong các bản sau."/></Field>
            <details className="finalize-option">
              <summary><ChevronRight size={15}/><strong>Tên, phạm vi và vùng áp dụng</strong></summary>
              <div className="finalize-option-body form-grid">
                <Field label="Tên mẫu" wide><input value={l.title} onChange={e=>update(l.criterion,{title:e.target.value})}/></Field>
                <Field label="Phạm vi áp dụng" wide><input value={l.scope} onChange={e=>update(l.criterion,{scope:e.target.value})}/></Field>
                <Field label="Giới hạn theo màn hình"><input value={l.screen} placeholder="Mọi màn hình" onChange={e=>update(l.criterion,{screen:e.target.value})}/></Field>
                <Field label="Loại asset / vùng"><select value={l.kind} onChange={e=>update(l.criterion,{kind:e.target.value as Asset['kind']})}>{kinds.map(k=><option key={k}>{k}</option>)}</select></Field>
                {prior&&<Field label="Vùng bản trước"><select value={l.beforeRegionId} onChange={e=>update(l.criterion,{beforeRegionId:e.target.value})}><option value="">Toàn ảnh</option>{prior.regions.map(r=><option key={r.id} value={r.id}>{r.label}</option>)}</select></Field>}
                <Field label="Vùng bản cuối"><select value={l.regionId} onChange={e=>update(l.criterion,{regionId:e.target.value})}><option value="">Toàn ảnh</option>{asset.regions.map(r=><option key={r.id} value={r.id}>{r.label}</option>)}</select></Field>
                <label className="check-row wide"><input type="checkbox" checked={l.approve} onChange={e=>update(l.criterion,{approve:e.target.checked})}/> Duyệt mẫu này khi chốt</label>
              </div>
            </details>
          </div>}
        </div>)}
          </div>
        </details>
      </div>
      <div className="dialog-actions"><button type="button" className="button" onClick={close}>Hủy</button><button className="button primary" disabled={pending}><CheckCircle2 size={17}/> Chốt bản art</button></div>
    </form>
  </Modal>;
}
