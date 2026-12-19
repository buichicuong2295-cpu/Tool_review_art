'use client';

import { createContext, useCallback, useContext, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, ArrowUpRight, BookOpen, Check, CheckCircle2, ChevronDown, ChevronRight, CircleHelp, ClipboardList, CloudUpload, Ellipsis, FolderOpen, Gamepad2, Grid2X2, Image as ImageIcon, Layers3, LayoutGrid, List, ListChecks, Moon, RotateCcw, Search, SlidersHorizontal, Sparkles, Sun, Trash2, Upload, X } from 'lucide-react';
import { activeAssets, requestedFix, criteria, findingCategory, findingCategoryLabels, fold, kinds, orderVersions, stages, type Asset, type CodexConnection, type Finding, type Review, type ReviewModelSettings, type ReviewProvider, type Rule, type TrashEntry, type Workspace } from '../lib/domain';
import { IcaAudit } from './ica-audit';
import { ReviewPanel } from './review-panel';
import { Library } from './library';
import { ScreenPage, PagePositions, type PagePosition } from './screen-page';
import { ArtKindFilter, artGroupFor, artGroups, matchesArtGroup, type ArtFilter } from './art-kind-filter';

export const imageUrl = (id: string) => '/api/images/' + encodeURIComponent(id);
export const thumbnailUrl = (id: string) => imageUrl(id)+'?thumbnail';
export const dateLabel = (date: string) => date && Number.isFinite(new Date(date).getTime()) ? new Intl.DateTimeFormat('vi-VN',{day:'2-digit',month:'2-digit',year:'numeric',timeZone:'Asia/Ho_Chi_Minh'}).format(new Date(date)) : '—';
export const statusTone = (value: string) => ({
  'Cần sửa':'orange','Đang sửa':'blue','Chờ duyệt lại':'purple','Chờ xác nhận':'yellow',
  'Đã chốt':'green','Đã duyệt':'green','Mẫu chuẩn đã duyệt':'green','Đã xác nhận':'green','Đã đăng nhập':'green','Đạt':'green','Đề xuất':'purple','Đề xuất AI':'purple','Cao':'orange',
  'Cần xem lại':'orange','Thiếu ngữ cảnh':'yellow','Đã bác':'orange','Ngừng áp dụng':'muted',
} as Record<string,string>)[value] || 'muted';
export function Badge({ value }: {value:string}) {
  return <span className={'badge '+statusTone(value)}><i/>{value}</span>;
}
export function Field({label,children,wide=false}: {label:string;children:ReactNode;wide?:boolean}) {
  return <label className={wide?'field wide':'field'}><span>{label}</span>{children}</label>;
}
type Notice={text:string;error?:boolean;approval?:boolean};
const Notification = createContext<Notice|null>(null);
export function Modal({title,children,onClose,wide=false,className=''}: {title:string;children:ReactNode;onClose:()=>void;wide?:boolean;className?:string}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const notice=useContext(Notification);
  const headingId=useId();
  useLayoutEffect(()=>{
    const modal=dialog.current;
    modal?.showModal();
    return ()=>{if(modal?.open)modal.close();};
  },[]);
  return <dialog ref={dialog} aria-labelledby={headingId} className={['dialog',wide?'dialog-wide':'',className].filter(Boolean).join(' ')} onCancel={e=>{e.preventDefault();onClose();}} onClick={e=>{
    if(e.target!==e.currentTarget)return;
    const {left,right,top,bottom}=e.currentTarget.getBoundingClientRect();
    if(e.clientX<left||e.clientX>right||e.clientY<top||e.clientY>bottom)onClose();
  }}>
    <div className="dialog-body"><div className="dialog-head"><h2 id={headingId}>{title}</h2><button className="icon-btn" aria-label="Đóng" onClick={onClose}><X size={18}/></button></div>{children}{notice?.error&&<p className="dialog-error" role="alert">{notice.text}</p>}</div>
  </dialog>;
}
async function payload(response: Response) {
  const value=await response.json();
  if (!response.ok) throw new Error(value.error || 'Không thể kết nối đến máy chủ.');
  return value;
}
export type Call = <T=unknown>(action:string, data:Record<string,unknown>, message?:string, reload?:boolean)=>Promise<T|null>;
type Section = 'assets'|'queue'|'approved'|'library'|'trash';
type Theme = 'light'|'dark';
const themeStorageKey='art-studio-theme';

function ThemeButton() {
  const [theme,setTheme]=useState<Theme>('dark');
  function applyTheme(next:Theme) {
    document.documentElement.dataset.theme=next;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content',next==='light'?'#ffffff':'#282828');
    setTheme(next);
  }
  useLayoutEffect(()=>{
    try { applyTheme(localStorage.getItem(themeStorageKey)==='light'?'light':'dark'); }
    catch { /* Use the default when browser storage is unavailable. */ }
    const sync=(event:StorageEvent)=>{
      if(event.key===themeStorageKey||event.key===null)applyTheme(event.newValue==='light'?'light':'dark');
    };
    window.addEventListener('storage',sync);
    return ()=>window.removeEventListener('storage',sync);
  },[]);

  const next=theme==='dark'?'light':'dark';
  const label=next==='light'?'Chuyển sang giao diện sáng':'Chuyển sang giao diện tối';
  return <button className="button compact theme-button" type="button" aria-label={label} title={label} onClick={()=>{
    applyTheme(next);
    try { localStorage.setItem(themeStorageKey,next); }
    catch { /* The selection still works for the current page. */ }
  }}>{theme==='dark'?<Moon size={15}/>:<Sun size={15}/>} <span>{theme==='dark'?'Tối':'Sáng'}</span></button>;
}

const sections = [
  {id:'assets' as const,label:'Kho artwork',mobileLabel:'Kho art',icon:LayoutGrid},
  {id:'queue' as const,label:'Danh sách sửa',mobileLabel:'Cần sửa',icon:ClipboardList},
  {id:'approved' as const,label:'Đã duyệt',mobileLabel:'Đã duyệt',icon:CheckCircle2},
  {id:'library' as const,label:'Thư viện chuẩn art',mobileLabel:'Mẫu chuẩn',icon:BookOpen},
  {id:'trash' as const,label:'Thùng rác',mobileLabel:null,icon:Trash2},
];
const empty: Workspace = {assets:[],reviews:[],rules:[],approvals:[],trash:[],ai:false,model:''};
const initialModel: ReviewModelSettings = {provider:'openai',openaiModel:'gpt-5.4-mini',codexModel:'',openaiReady:false,codex:{state:'unchecked',models:[],detail:''}};
type UploadState = {parent?:Asset; files?:File[]};
const needsWork = (asset: Asset) => ['Cần sửa','Đang sửa','Chờ duyệt lại'].includes(asset.stage);
const latestVersions = (assets:Asset[]) =>
  Array.from(new Map(assets.slice().sort((a,b)=>orderVersions(b,a)).map(asset=>[asset.groupId,asset])).values());

type QueueEntry = {a:Asset;finding:Finding|null};
function repairQueue(latest:Asset[],assets:Asset[],reviews:Review[]):QueueEntry[] {
  const assetById=new Map(assets.map(asset=>[asset.id,asset]));
  const reviewsByGroup=new Map<string,Review[]>();
  for(const review of reviews){
    const groupId=assetById.get(review.assetId)?.groupId;
    if(!groupId)continue;
    const group=reviewsByGroup.get(groupId);
    if(group)group.push(review);
    else reviewsByGroup.set(groupId,[review]);
  }
  return latest.flatMap(a=>{
    if(a.stage==='Đã chốt')return [];
    const findings=(reviewsByGroup.get(a.groupId)||[]).flatMap(review=>review.findings.filter(requestedFix));
    return (findings.length?findings:needsWork(a)?[null]:[]).map(finding=>({a,finding}));
  });
}

export function Studio() {
  const [data,setData]=useState<Workspace>(empty);
  const [loading,setLoading]=useState(true);
  const [loadError,setLoadError]=useState('');
  const loadedWorkspace=useRef(false);
  const [ica,setIca]=useState(false);
  const [section,setSection]=useState<Section>('assets');
  const [active,setActive]=useState('');
  const ticketDrafts=useRef(new Map<string,string[]>());
  const [initialRegion,setInitialRegion]=useState('');
  const [query,setQuery]=useState('');
  const [artFilters,setArtFilters]=useState<Partial<Record<Section,ArtFilter>>>({});
  const kind=artFilters.assets||'';
  const activeKind=artFilters[section]||'';
  const setArtFilter=(value:ArtFilter,target=section)=>setArtFilters(previous=>({...previous,[target]:value}));
  const [approvedQuery,setApprovedQuery]=useState('');
  const [stage,setStage]=useState('');
  const [sort,setSort]=useState('recent');
  const [grid,setGrid]=useState(true);
  const [selecting,setSelecting]=useState(false);
  const [selectedGroups,setSelectedGroups]=useState<string[]>([]);
  const [trashRequest,setTrashRequest]=useState<Asset[]|null>(null);
  const [trashBusy,setTrashBusy]=useState(false);
  const [drop,setDrop]=useState(false);
  const [upload,setUpload]=useState<UploadState|null>(null);
  const [workspaceMenu,setWorkspaceMenu]=useState<'more'|'guide'|null>(null);
  const [modelDialog,setModelDialog]=useState(false);
  const [toast,setToast]=useState<Notice|null>(null);
  const [busy,setBusy]=useState(false);
  const timer=useRef<ReturnType<typeof setTimeout>|null>(null);
  const searchRef=useRef<HTMLInputElement>(null);
  const collectionOptions=useRef<HTMLDetailsElement>(null);
  const pagePositions=useRef(new Map<string,PagePosition>());
  const notify=useCallback((text:string,error=false,approval=false)=>{
    setToast({text,error,approval});
    if(timer.current)clearTimeout(timer.current);
    timer.current=setTimeout(()=>setToast(null),error?8000:4000);
  },[]);
  const reload=useCallback(async()=>{
    try {
      const received=await payload(await fetch('/api/studio',{cache:'no-store'}));
      setData({...received,trash:received.trash || []});
      loadedWorkspace.current=true;
      setLoadError('');
    }
    catch(error){
      const message=error instanceof TypeError||error instanceof SyntaxError
        ?'Không thể kết nối đến máy chủ. Thử lại sau khi máy chủ đã sẵn sàng.'
        :String((error as Error).message);
      if(loadedWorkspace.current)notify(message,true);
      else setLoadError(message);
    }
    finally{setLoading(false);}
  },[notify]);
  useEffect(()=>{void reload();},[reload]);
  useEffect(()=>{
    const read=()=>{
      const params=new URLSearchParams(location.search);
      setIca(params.get('ica')==='1');
      const tab=params.get('view');
      setSection(sections.find(item=>item.id===tab)?.id || 'assets');
      setActive(params.get('asset')||'');
      setInitialRegion(params.get('finding')||'');
      setWorkspaceMenu(null);
    };
    read(); window.addEventListener('popstate',read);
    return ()=>window.removeEventListener('popstate',read);
  },[]);
  useEffect(()=>{
    const keys=(e:KeyboardEvent)=>{
      if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&searchRef.current&&!document.querySelector('dialog[open]')){
        e.preventDefault();searchRef.current.focus();
      }
    };
    window.addEventListener('keydown',keys);
    return ()=>window.removeEventListener('keydown',keys);
  },[]);
  useEffect(()=>{
    const dismissOptions=(event:PointerEvent)=>{
      const options=collectionOptions.current;
      if(options?.open&&event.target instanceof Node&&!options.contains(event.target))options.open=false;
    };
    document.addEventListener('pointerdown',dismissOptions);
    return ()=>document.removeEventListener('pointerdown',dismissOptions);
  },[]);
  const navigate=(view:Section,id='',finding='')=>{
    const params=new URLSearchParams();
    if(view!=='assets')params.set('view',view);
    if(id)params.set('asset',id);
    if(finding)params.set('finding',finding);
    window.history.pushState(null,'',params.size?'?'+params.toString():location.pathname);
    if(view!=='assets'){setSelecting(false);setSelectedGroups([]);}
    setSection(view);setActive(id);setInitialRegion(finding);setWorkspaceMenu(null);window.scrollTo(0,0);
  };
  const call:Call=useCallback(async <T,>(action:string,input:Record<string,unknown>,message?:string,refresh=true):Promise<T|null>=>{
    try {
      const value=await payload(await fetch('/api/studio',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...input,action})}));
      if(refresh)await reload();
      if(message)notify(message,false,action==='finalize');
      return value ?? true;
    } catch(error){notify((error as Error).message,true);return null;}
  },[notify,reload]);
  const activeProvider=data.modelSettings?.provider;
  const accountState=data.modelSettings?.codex.state;
  useEffect(()=>{
    if(activeProvider==='codex'&&accountState==='unchecked')void call('codexStatus',{});
  },[activeProvider,accountState,call]);
  const latestByGroup=useMemo(()=>latestVersions(data.assets),[data.assets]);
  const latest=useMemo(()=>activeAssets(latestByGroup,data.trash),[latestByGroup,data.trash]);
  const {closedIds,approved,working}=useMemo(()=>{
    const closedIds=new Set(data.approvals.map(item=>item.assetId));
    for (const asset of data.assets) {
      if(asset.stage==='Đã chốt')closedIds.add(asset.id);
    }
    const approvedIds=new Set(closedIds);
    const inLibrary=new Set<string>();
    for (const rule of data.rules) {
      if(rule.state==='Đã duyệt')approvedIds.add(rule.afterId);
      if(rule.state==='Đã duyệt'||rule.state==='Đề xuất')inLibrary.add(rule.afterId);
    }
    const approved=latestVersions(activeAssets(data.assets,data.trash).filter(asset=>approvedIds.has(asset.id)))
      .sort((a,b)=>b.created.localeCompare(a.created));
    const working=latest.filter(asset=>!approvedIds.has(asset.id)&&!inLibrary.has(asset.id));
    return {closedIds,approved,working};
  },[data.assets,data.trash,data.rules,data.approvals,latest]);
  const trashByGroup=useMemo(()=>new Map(data.trash.map(entry=>[entry.groupId,entry])),[data.trash]);
  const visible=useMemo(()=>{
    const matches=working.filter(a=>(!query || fold([a.name,a.screen,a.notes,a.game,a.kind,a.goal,a.version].join(' ')).includes(fold(query))) &&
      matchesArtGroup(a.kind,kind) && (!stage || a.stage===stage || (stage==='awaiting'&&['Chờ xác nhận','Chờ duyệt lại'].includes(a.stage)) || (stage==='work'&&needsWork(a))));
    return matches.sort((a,b)=>sort==='name'?a.name.localeCompare(b.name,'vi'):sort==='oldest'?a.created.localeCompare(b.created):b.created.localeCompare(a.created));
  },[working,query,kind,stage,sort]);
  const queue=useMemo(()=>repairQueue(latest,data.assets,data.reviews),[latest,data.assets,data.reviews]);
  const workCount=working.filter(needsWork).length;
  const stageLabel=stage==='work'?'Ca chỉnh sửa':stage==='awaiting'?'Chờ duyệt':stage;
  const noWork=stage==='work'&&!workCount;
  const asset=data.assets.find(a=>a.id===active);
  const archived=asset?trashByGroup.get(asset.groupId):undefined;
  const selected=working.filter(item=>selectedGroups.includes(item.groupId));
  const demoGroups=visible.filter(item=>data.assets.filter(a=>a.groupId===item.groupId).every(a=>a.notes.includes('[Demo Art Studio]')));
  const title=sections.find(item=>item.id===section)?.label || '';
  const openAsset=(id:string,finding='')=>navigate(section,id,finding);
  function returnToCollection() {
    navigate(section);
    requestAnimationFrame(()=>document.getElementById('studio-content')?.focus({preventScroll:true}));
  }
  function toggleArtwork(groupId:string) {
    setSelectedGroups(previous=>previous.includes(groupId)?previous.filter(id=>id!==groupId):[...previous,groupId]);
  }
  async function changeTrash(items:Asset[],restore=false) {
    setTrashBusy(true);
    const ids=items.map(item=>item.groupId);
    const result=await call(restore?'restoreArtwork':'trashArtwork',{groupIds:ids},
      restore?'Đã khôi phục artwork.':'Đã chuyển '+items.length+' artwork vào Thùng rác.');
    setTrashBusy(false);
    if(!result)return;
    setTrashRequest(null);
    setSelectedGroups(previous=>previous.filter(id=>!ids.includes(id)));
    if(!restore)setSelecting(false);
    if(asset&&ids.includes(asset.groupId))navigate(restore?'assets':section,restore?asset.id:'');
  }
  async function permanentlyDelete(item:Asset) {
    if(trashBusy)return;
    setTrashBusy(true);
    const result=await call<{count:number;pendingFiles:number}>('purgeArtwork',{groupId:item.groupId,confirmed:true});
    setTrashBusy(false);
    if(!result)return;
    setSelectedGroups(previous=>previous.filter(id=>id!==item.groupId));
    if(asset?.groupId===item.groupId)navigate('trash');
    notify(result.pendingFiles?'Đã xóa artwork. Máy chủ sẽ thử xóa lại các tệp ảnh còn sót.':'Đã xóa vĩnh viễn artwork.');
  }
  async function sendUpload(e:FormEvent<HTMLFormElement>, files:File[]) {
    e.preventDefault();if(!files.length){notify('Hãy chọn ít nhất một ảnh.',true);return;}
    const form=new FormData(e.currentTarget);
    const details:Record<string,unknown>=Object.fromEntries(form);
    if(upload?.parent)details.parentId=upload.parent.id;
    for(const key of ['order','displayWidth','displayHeight']) {
      if(details[key])details[key]=Number(details[key]);else delete details[key];
    }
    const outgoing=new FormData();
    files.forEach(file=>outgoing.append('files',file));
    outgoing.set('details',JSON.stringify(details));
    setBusy(true);
    try{
      const added:Asset[]=await payload(await fetch('/api/studio',{method:'POST',body:outgoing}));
      setUpload(null);await reload();
      notify(added.length===1?'Đã lưu ảnh gốc.':`Đã lưu ${added.length} ảnh gốc.`);
      if(added.length===1)openAsset(added[0].id);
      else {setQuery('');setArtFilter('','assets');setStage('');navigate('assets');}
    }catch(error){notify((error as Error).message,true);}finally{setBusy(false);}
  }
  if(ica)return <IcaAudit theme={<ThemeButton/>}/>;
  const icaLink=<a className="nav-item" href="/?ica=1"><span className="nav-icon"><Layers3 size={17}/></span><span>Đồng bộ I_Ca</span></a>;
  return <Notification.Provider value={toast}><div className="shell"
    onPointerDownCapture={e=>{if(e.currentTarget.dataset.input!=='pointer')e.currentTarget.dataset.input='pointer';}}
    onKeyDownCapture={e=>{
      if(e.currentTarget.dataset.input!=='keyboard')e.currentTarget.dataset.input='keyboard';
    }}>
    <a className="skip-link" href="#studio-content">Đến nội dung chính</a>
    <aside className="sidebar">
      <a className="brand" href="/" onClick={e=>{e.preventDefault();navigate('assets');}}><span className="brand-mark"><Gamepad2 size={24} strokeWidth={2.4}/></span><span>Art Studio</span></a>
      <nav aria-label="Không gian làm việc">{sections.map(item=><button key={item.id} className={'nav-item '+(section===item.id?'nav-active':'')} aria-current={section===item.id?'page':undefined} onClick={()=>navigate(item.id)}><span className="nav-icon"><item.icon size={17}/></span><span>{item.label}</span>{item.id==='queue'&&queue.length>0&&<em>{queue.length}</em>}{item.id==='approved'&&approved.length>0&&<em>{approved.length}</em>}{item.id==='trash'&&data.trash.length>0&&<em>{data.trash.length}</em>}</button>)}</nav>
      <div className="side-bottom">
        {icaLink}
        <button className="nav-item" onClick={()=>setWorkspaceMenu('guide')}><span className="nav-icon"><CircleHelp size={17}/></span><span>Hướng dẫn</span></button>
      </div>
    </aside>
    <div className="main-shell">
      <header className="topbar">
        <div className="breadcrumbs">{asset?<><button className="breadcrumb-back" aria-label={'Về '+title} onClick={returnToCollection}><ArrowLeft className="mobile-back-icon" size={19}/>{title}</button><ChevronRight size={14}/><strong>{asset.name}</strong></>:<span className="studio-team"><span className="desktop-team-name">Game Studio</span><span className="mobile-team-name">Art Studio</span></span>}</div>
        <div className="topbar-actions"><ThemeButton/><button className={'ai-status '+(data.ai?'online':'')} aria-label="Cấu hình model review" title={data.ai?data.model:'Cấu hình model review'} onClick={()=>setModelDialog(true)}><Sparkles size={15}/><span>{loading?'Model review':data.ai?'AI sẵn sàng':'Cài đặt AI'}</span></button></div>
      </header>
      <PagePositions.Provider value={pagePositions.current}>
      <main key={asset?.id||section} id="studio-content" tabIndex={-1} className={'content '+(asset?(archived?'archive-content':'review-content'):'collection-content')}>
        {loadError ? <div className="empty-block workspace-load-error">
          <CircleHelp size={28}/><h1>Chưa tải được Art Studio</h1><p role="alert">{loadError}</p>
          <button className="button primary" disabled={loading} aria-busy={loading} onClick={()=>{setLoading(true);void reload();}}><RotateCcw size={16}/> {loading?'Đang thử lại…':'Thử lại'}</button>
        </div> : asset&&archived ? <><button className="text-button back" onClick={()=>navigate('trash')}><ArrowLeft size={16}/> Về Thùng rác</button>
          <div className="page-intro"><div><h1>{asset.name}</h1><p>Đã đưa vào Thùng rác ngày {dateLabel(archived.trashedAt)}.</p></div>
          <div className="button-row"><button className="button primary" disabled={trashBusy} onClick={()=>void changeTrash([asset],true)}><RotateCcw size={16}/> Khôi phục</button>
            <button className="button destructive" disabled={trashBusy} onClick={()=>void permanentlyDelete(asset)}><Trash2 size={16}/> Xóa vĩnh viễn</button></div></div>
          <img className="trashed-preview" src={imageUrl(asset.id)} alt={asset.name}/></>
        : asset ? <ReviewPanel key={asset.id} data={data} ticketDrafts={ticketDrafts.current}
          candidates={section==='approved'?approved.filter(a=>matchesArtGroup(a.kind,activeKind)):section==='queue'?[...new Set(queue.map(entry=>entry.a))].filter(a=>matchesArtGroup(a.kind,activeKind)):visible} asset={asset} selectedFinding={initialRegion} call={call} toast={notify}
          openAsset={openAsset} openLibrary={()=>navigate('library')} uploadVersion={()=>setUpload({parent:asset})} openModel={()=>setModelDialog(true)} trashArtwork={()=>setTrashRequest([asset])}/>
        : section==='library' ? <Library data={data} loading={loading} call={call} kind={activeKind} setKind={setArtFilter} onAsset={openAsset}/>
        : section==='approved' ? <ApprovedCollection assets={approved} closedIds={closedIds} loading={loading}
          query={approvedQuery} setQuery={setApprovedQuery} filter={activeKind} setFilter={setArtFilter} onAsset={openAsset}/>
        : section==='queue' ? <Queue queue={queue} loading={loading} kind={activeKind} setKind={setArtFilter} onAsset={openAsset}/>
        : section==='trash' ? <TrashList assets={latestByGroup} entries={data.trash} loading={loading} busy={trashBusy} kind={activeKind} setKind={setArtFilter} onAsset={openAsset} restore={item=>void changeTrash([item],true)} purge={item=>void permanentlyDelete(item)}/>
        : <>
           <div className="page-intro collection-intro">
             <div><h1>Kho artwork</h1><p>Chọn ảnh để góp ý, so sánh hoặc chốt bản.</p></div>
             <button className="button primary" onClick={()=>setUpload({})}><Upload size={17}/> Tải ảnh lên</button>
          </div>
          <ArtKindFilter kinds={working.map(asset=>asset.kind)} value={kind} onChange={setArtFilter}/>
           <div className="collection artwork-collection"
             onDragOver={e=>{if(e.dataTransfer.types.includes('Files')){e.preventDefault();setDrop(true);}}}
             onDragLeave={e=>{if(!(e.relatedTarget instanceof Node)||!e.currentTarget.contains(e.relatedTarget))setDrop(false);}}
             onDrop={e=>{e.preventDefault();setDrop(false);const files=Array.from(e.dataTransfer.files);if(files.length)setUpload({files});}}>
             <div className="artwork-tools">
               <label className="search-control"><Search size={17}/><input ref={searchRef} placeholder="Tìm artwork…" aria-label="Tìm artwork" value={query} onChange={e=>setQuery(e.target.value)}/>{query?<button aria-label="Xóa tìm kiếm" onClick={()=>{setQuery('');searchRef.current?.focus();}}><X size={14}/></button>:<kbd>Ctrl K</kbd>}</label>
               <details ref={collectionOptions} className="collection-options" onKeyDown={e=>{if(e.key==='Escape'&&e.currentTarget.open){e.preventDefault();e.currentTarget.open=false;e.currentTarget.querySelector('summary')?.focus();}}}>
                 <summary className="button"><SlidersHorizontal size={16}/> Tùy chọn <ChevronDown size={13}/></summary>
                 <div className="collection-options-panel">
                   <Field label="Trạng thái"><select value={stage} onChange={e=>setStage(e.target.value)}><option value="">Tất cả trạng thái</option><option value="awaiting">Chờ duyệt</option><option value="work">Tất cả ca chỉnh sửa</option>{stages.filter(s=>s!=='Đã chốt').map(s=><option key={s}>{s}</option>)}</select></Field>
                   <Field label="Sắp xếp"><select value={sort} onChange={e=>setSort(e.target.value)}><option value="recent">Mới nhất</option><option value="oldest">Cũ nhất</option><option value="name">Tên A–Z</option></select></Field>
                   <div className="settings-row"><span className="view-toggle"><button aria-label="Dạng lưới" title="Dạng lưới" aria-pressed={grid} onClick={()=>setGrid(true)}><Grid2X2 size={16}/></button><button aria-label="Dạng danh sách" title="Dạng danh sách" aria-pressed={!grid} onClick={()=>setGrid(false)}><List size={18}/></button></span>
                     <button className="button compact" disabled={!visible.length&&!selecting} onClick={e=>{const options=e.currentTarget.closest('details');if(options){options.open=false;options.querySelector('summary')?.focus();}setSelecting(!selecting);setSelectedGroups([]);}}><ListChecks size={15}/> {selecting?'Bỏ chọn':'Chọn nhiều'}</button></div>
                 </div>
               </details>
            </div>
             {stageLabel&&<div className="active-filters"><button className="button compact" title="Bỏ lọc trạng thái" aria-label={'Bỏ lọc '+stageLabel} onClick={()=>setStage('')}>{stageLabel}<X size={13}/></button></div>}
             {selecting&&<div className="selection-bar">
              <strong aria-live="polite">Đã chọn {selected.length} artwork</strong>
              <div className="button-row">
                 <button className="button compact" onClick={()=>{setSelecting(false);setSelectedGroups([]);}}>Bỏ chọn</button>
                <button className="button compact" disabled={!visible.length} onClick={()=>setSelectedGroups([...new Set([...selectedGroups,...visible.map(item=>item.groupId)])])}>Chọn mọi kết quả lọc</button>
                {!!demoGroups.length&&<button className="button compact" onClick={()=>setSelectedGroups(demoGroups.map(item=>item.groupId))}>Chọn ảnh demo</button>}
                <button className="button compact destructive" disabled={!selected.length} onClick={()=>setTrashRequest(selected)}><Trash2 size={15}/> Đưa vào Thùng rác</button>
              </div>
             </div>}
            <ScreenPage id="artwork" scope={JSON.stringify([query,kind,stage,sort])} items={visible} layout={grid?'compact-grid':'list'}
              empty={loading?<div className="empty-block"><Layers3 size={28}/><p>Đang tải kho artwork…</p></div>:
                noWork?<div className="empty-block"><ImageIcon size={28}/><h3>Chưa có ca chỉnh sửa</h3>{!!queue.length&&<button className="button compact" onClick={()=>navigate('queue')}>Xem góp ý trong Danh sách sửa</button>}</div>:
                <div className="empty-block"><ImageIcon size={30}/><h3>{working.length?'Không tìm thấy artwork phù hợp':'Chưa có artwork cần review'}</h3>
                  {working.length?<button className="button compact" onClick={()=>{setQuery('');setArtFilter('');setStage('');}}>Xóa bộ lọc</button>:<p>Tải ảnh lên để bắt đầu review.</p>}
                </div>}>
              {page=><div className={grid?'asset-grid screen-grid compact-art-grid':'asset-list screen-list'}>{page.map(item=><AssetCard key={item.id} asset={item} compact={grid}
                selection={selecting?{checked:selectedGroups.includes(item.groupId),toggle:()=>toggleArtwork(item.groupId)}:undefined}
                onOpen={()=>openAsset(item.id)} onTrash={()=>setTrashRequest([item])}/>)}</div>}
            </ScreenPage>
             {drop&&<div className="artwork-drop" role="status"><CloudUpload size={26}/> Thả ảnh để tải lên</div>}
          </div>
        </>}
      </main>
      </PagePositions.Provider>
      {asset&&!archived&&<footer className="review-return"><div className="review-return-inner">
        <button type="button" className="icon-btn" aria-label={'Về '+title} onClick={returnToCollection}><ArrowLeft size={18} aria-hidden="true"/></button>
        <div id="review-decision-slot"/>
      </div></footer>}
      {!asset&&<nav className="mobile-nav" aria-label="Không gian làm việc">
        {sections.filter(item=>item.mobileLabel).map(item=><button key={item.id} className="mobile-nav-item" type="button" aria-current={section===item.id?'page':undefined} onClick={()=>navigate(item.id)}>
          <span className="mobile-nav-icon"><item.icon size={19}/></span><span>{item.mobileLabel}</span>
        </button>)}
        <button className="mobile-nav-item" type="button" aria-current={section==='trash'?'page':undefined} aria-haspopup="dialog" onClick={()=>setWorkspaceMenu('more')}>
          <span className="mobile-nav-icon"><Ellipsis size={21}/></span><span>Thêm</span>
        </button>
      </nav>}
    </div>
    {upload&&<UploadModal options={upload} data={data} busy={busy} close={()=>setUpload(null)} submit={sendUpload}/>}
    {trashRequest&&<Modal title="Đưa vào Thùng rác?" onClose={()=>{if(!trashBusy)setTrashRequest(null);}}>
      <p>Artwork được chọn cùng các phiên bản, góp ý và ảnh gốc sẽ được giữ để bạn khôi phục khi cần.</p>
      <ul className="trash-confirm-list">{trashRequest.map(item=><li key={item.groupId}>{item.name}</li>)}</ul>
      <div className="dialog-actions"><button className="button" disabled={trashBusy} onClick={()=>setTrashRequest(null)}>Hủy</button>
        <button className="button destructive" disabled={trashBusy} onClick={()=>void changeTrash(trashRequest)}><Trash2 size={16}/> {trashBusy?'Đang chuyển…':`Đưa ${trashRequest.length} mục vào Thùng rác`}</button></div>
    </Modal>}
    {modelDialog&&<ModelDialog settings={data.modelSettings || initialModel} call={call} close={()=>setModelDialog(false)}/>}
    {workspaceMenu&&<Modal title={workspaceMenu==='more'?'Thêm':'Cách bắt đầu review artwork'} className={workspaceMenu==='more'?'mobile-more-dialog':'reading-dialog'} onClose={()=>setWorkspaceMenu(null)}>
      {workspaceMenu==='more'?<div className="mobile-more-links">
        {icaLink}
        <button className="nav-item" aria-current={section==='trash'?'page':undefined} onClick={()=>navigate('trash')}><span className="nav-icon"><Trash2 size={17}/></span><span>Thùng rác</span>{data.trash.length>0&&<em>{data.trash.length}</em>}<ChevronRight size={16}/></button>
        <button className="nav-item" onClick={e=>{
          e.currentTarget.closest('dialog')?.querySelector<HTMLButtonElement>('.dialog-head button')?.focus({preventScroll:true});
          setWorkspaceMenu('guide');
        }}><span className="nav-icon"><CircleHelp size={17}/></span><span>Hướng dẫn</span><ChevronRight size={16}/></button>
      </div>:<>
      <div className="guide"><ol>
        <li><strong>Tải ảnh.</strong> Chọn loại art và nhập tên màn hình nếu có.</li>
        <li><strong>Góp ý.</strong> Mở ảnh, chọn vùng và tiêu chí. Bạn có thể viết góp ý hoặc dùng AI.</li>
        <li><strong>Phiếu sửa.</strong> Tích Thêm vào phiếu ở những góp ý cần giao. Bấm Yêu cầu sửa để xem lại rồi lưu vào Danh sách sửa.</li>
        <li><strong>Chốt bản.</strong> Tải bản sửa từ trang artwork, kiểm tra lại rồi bấm <strong>Chốt bản art</strong>.</li>
      </ol><p>Mở <strong>Danh sách sửa</strong> để xem việc đang chờ, <strong>Đã duyệt</strong> để tìm bản đã chốt, hoặc <strong>Thư viện chuẩn art</strong> để tìm mẫu đối chiếu.</p></div>
      <div className="dialog-actions"><button className="button" onClick={()=>setWorkspaceMenu(null)}>Đóng hướng dẫn</button><button className="button primary" onClick={()=>{navigate('assets');setUpload({});}}><Upload size={16}/> Tải ảnh lên</button></div>
      </>}
    </Modal>}
    {toast&&<div className={'toast '+(toast.error?'toast-error':'')} role={toast.error?'alert':'status'}>{toast.error?<CircleHelp size={19}/>:<Check key={toast.approval?'approved':'saved'} className={toast.approval?'approval-check':undefined} size={19}/>}<span>{toast.text}</span><button className="icon-btn" aria-label="Đóng thông báo" onClick={()=>setToast(null)}><X size={15}/></button></div>}
  </div></Notification.Provider>;
}

const connectionLabel: Record<CodexConnection['state'],string> = {
  unchecked:'Chưa kiểm tra', 'signed-out':'Chưa đăng nhập', waiting:'Chờ đăng nhập', ready:'Đã đăng nhập', error:'Chưa kết nối được',
};

function ModelDialog({settings,call,close}: {settings:ReviewModelSettings;call:Call;close:()=>void}) {
  const [provider,setProvider]=useState<ReviewProvider>(settings.provider);
  const [openaiModel,setOpenaiModel]=useState(settings.openaiModel);
  const [codexModel,setCodexModel]=useState(settings.codexModel);
  const [busy,setBusy]=useState('');
  const [authUrl,setAuthUrl]=useState('');
  const {codex}=settings;

  async function check() {
    setBusy('check');
    const checked=await call<CodexConnection>('codexStatus',{});
    if(checked?.state!=='waiting')setAuthUrl('');
    setBusy('');
  }

  async function login() {
    setBusy('login');
    const result=await call<{authUrl:string;connection:CodexConnection}>('codexLogin',{});
    if(result)setAuthUrl(result.authUrl);
    setBusy('');
  }

  async function save(e:FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy('save');
    const chosen=provider==='codex'?{provider,codexModel}:{provider,openaiModel};
    const result=await call('modelSettings',chosen,'Đã lưu model review.');
    setBusy('');
    if(result)close();
  }

  return <Modal title="Model review" onClose={close}>
    <form onSubmit={save}>
      <div className="stack">
        <Field label="Nguồn model"><select value={provider} onChange={e=>setProvider(e.target.value as ReviewProvider)} disabled={!!busy}>
          <option value="openai">OpenAI API</option><option value="codex">Codex cá nhân</option>
        </select></Field>
        {provider==='openai'?<>
          <Field label="Model OpenAI API"><input required maxLength={140} value={openaiModel} onChange={e=>setOpenaiModel(e.target.value)} placeholder="gpt-5.4-mini"/></Field>
          <p className="note"><Sparkles size={15}/>{settings.openaiReady?'Máy chủ đã có API key.':'Máy chủ chưa có API key. Đặt OPENAI_API_KEY trong .env.local để dùng nguồn này.'}</p>
        </>:<>
          <p className="hint">Đăng nhập tài khoản ChatGPT qua Codex trên máy này. Review dùng tài khoản đã kết nối và gửi ảnh đã chọn cùng ảnh đối chiếu cho model.</p>
          <div className="source-head"><strong>Trạng thái kết nối</strong><Badge value={connectionLabel[codex.state]}/></div>
          {codex.detail&&<p className="note">{codex.detail}</p>}
          <div className="button-row">
            <button type="button" className="button" onClick={()=>void check()} disabled={!!busy}>{busy==='check'?'Đang kiểm tra…':'Kiểm tra kết nối'}</button>
            {codex.state!=='ready'&&codex.state!=='waiting'&&<button type="button" className="button" onClick={()=>void login()} disabled={!!busy}>{busy==='login'?'Đang mở đăng nhập…':'Kết nối tài khoản ChatGPT'}</button>}
            {codex.state==='waiting'&&<button type="button" className="text-button" disabled={!!busy} onClick={async()=>{await call('codexCancel',{});setAuthUrl('');}}>Hủy đăng nhập</button>}
          </div>
          {authUrl&&codex.state==='waiting'&&<div className="stack">
            <a href={authUrl} target="_blank" rel="noopener noreferrer" className="button primary">Mở trang đăng nhập <ArrowUpRight size={15}/></a>
            <p className="hint">Hoàn tất trong tab mới rồi quay lại và bấm Kiểm tra kết nối.</p>
          </div>}
          <Field label="Model Codex có hỗ trợ ảnh"><select value={codexModel} disabled={!!busy} onChange={e=>setCodexModel(e.target.value)}>
            <option value="">Mặc định của tài khoản{codex.models.find(m=>m.default)?' · '+codex.models.find(m=>m.default)?.label:''}</option>
            {codexModel&&!codex.models.some(m=>m.id===codexModel)&&<option value={codexModel}>{codexModel} · Đã lưu</option>}
            {codex.models.map(m=><option value={m.id} key={m.id}>{m.label}</option>)}
          </select></Field>
        </>}
      </div>
      <div className="dialog-actions"><button type="button" className="button" onClick={close}>Đóng</button><button className="button primary" disabled={!!busy}>{busy==='save'?'Đang lưu…':'Lưu model'}</button></div>
    </form>
  </Modal>;
}

function AssetCard({asset,status=asset.stage,onOpen,onTrash,selection,compact=false}: {asset:Asset;status?:string;onOpen:()=>void;onTrash?:()=>void;selection?:{checked:boolean;toggle:()=>void};compact?:boolean}) {
  return <article className={'asset-card-wrap'+(selection?.checked?' is-checked':'')}>
    <button className="asset-card" onClick={selection?selection.toggle:onOpen} aria-pressed={selection?.checked}>
      <div className="asset-cover"><img src={thumbnailUrl(asset.id)} alt="" loading="lazy"/><span className="cover-kind" data-art-kind={artGroupFor(asset.kind)}>{asset.kind}</span></div>
      <div className="asset-info"><div className="asset-title-line"><h2 title={asset.name}>{asset.name}</h2><span className="version" title={asset.version}>{asset.version}</span></div>
        {(!compact||asset.screen||asset.game)&&<p>{(asset.screen||!compact)&&<span title={asset.screen}>{asset.screen || 'Chưa gắn màn hình'}</span>}{asset.game&&<>{(asset.screen||!compact)&&<i aria-hidden="true"/>}<span title={asset.game}>{asset.game}</span></>}</p>}
        <div className="asset-foot"><Badge value={status}/><span>{dateLabel(asset.date || asset.created)}</span></div>
      </div>
    </button>
    <div className="asset-card-tools">
      {selection?<label className="asset-check"><input type="checkbox" aria-label={'Chọn '+asset.name} checked={selection.checked} onChange={selection.toggle}/></label>
        :onTrash&&<button className="icon-btn trash-card-button" aria-label={'Đưa '+asset.name+' vào Thùng rác'} title="Đưa vào Thùng rác" onClick={onTrash}><Trash2 size={16}/></button>}
    </div>
  </article>;
}

function ApprovedCollection({assets,closedIds,loading,query,setQuery,filter,setFilter,onAsset}: {
  assets:Asset[];closedIds:Set<string>;loading:boolean;query:string;setQuery:(value:string)=>void;
  filter:ArtFilter;setFilter:(value:ArtFilter)=>void;onAsset:(id:string)=>void;
}) {
  const search=fold(query);
  const matches=assets.filter(asset=>matchesArtGroup(asset.kind,filter)&&(!search||
    fold([asset.name,asset.filename,asset.screen,asset.kind].join(' ')).includes(search)));
  const visible=artGroups.flatMap(group=>matches.filter(asset=>artGroupFor(asset.kind)===group.label));
  const emptyLabel=loading?'Đang tải…':search?'Không tìm thấy artwork phù hợp':
    filter?'Chưa có artwork đã duyệt trong nhóm này':'Chưa có artwork đã duyệt';

  return <>
    <div className="page-intro approved-intro"><div><h1>Đã duyệt</h1><p>Artwork đã chốt và ảnh đã được duyệt làm mẫu chuẩn.</p></div>
      <label className="search-control"><Search size={17}/><input type="search" aria-label="Tìm artwork đã duyệt"
        placeholder="Tìm theo tên artwork hoặc màn hình…" value={query} onChange={e=>setQuery(e.target.value)}/></label>
    </div>
    <ArtKindFilter kinds={assets.map(asset=>asset.kind)} value={filter} onChange={setFilter}/>
    <ScreenPage id="approved" scope={JSON.stringify([filter,search])} items={visible} layout="compact-grid"
      empty={<div className="empty-block" role="status"><CheckCircle2 size={28}/><h3>{emptyLabel}</h3>
        {!loading&&(search||filter)&&<button className="button compact" onClick={()=>{setQuery('');setFilter('');}}>Xóa bộ lọc</button>}
      </div>}>
      {page=><div className="asset-grid screen-grid compact-art-grid approved-grid">{page.map(asset=><AssetCard key={asset.id} asset={asset} compact
        status={closedIds.has(asset.id)?'Đã chốt':'Mẫu chuẩn đã duyệt'} onOpen={()=>onAsset(asset.id)}/>)}</div>}
    </ScreenPage>
  </>;
}

function TrashList({assets,entries,loading,busy,kind,setKind,onAsset,restore,purge}: {
  assets:Asset[];entries:TrashEntry[];loading:boolean;busy:boolean;kind:ArtFilter;setKind:(value:ArtFilter)=>void;
  onAsset:(id:string)=>void;restore:(asset:Asset)=>void;purge:(asset:Asset)=>void;
}) {
  const byGroup=new Map(assets.map(asset=>[asset.groupId,asset]));
  const rows=entries.flatMap(entry=>{
    const asset=byGroup.get(entry.groupId);
    return asset?[{asset,entry}]:[];
  });
  return <>
    <div className="page-intro"><div><h1>Thùng rác</h1><p>Khôi phục hoặc xóa vĩnh viễn từng artwork và các phiên bản của nó.</p></div></div>
    <ArtKindFilter kinds={rows.map(({asset})=>asset.kind)} value={kind} onChange={setKind}/>
    <ScreenPage id="trash" scope={kind} layout="trash" items={rows.filter(({asset})=>matchesArtGroup(asset.kind,kind))}
      empty={<div className="empty-block" role="status"><Trash2 size={27}/><h3>{loading?'Đang tải…':rows.length?'Không có artwork thuộc loại này':'Thùng rác trống'}</h3>
        {!loading&&kind&&<button className="button compact" onClick={()=>setKind('')}>Xóa bộ lọc</button>}
      </div>}>
      {page=><div className="history-list screen-list trash-list">{page.map(({asset,entry})=><div className="history-item" key={asset.id}>
        <img src={thumbnailUrl(asset.id)} alt="" loading="lazy"/><div className="trash-copy"><h2 title={asset.name}>{asset.name}</h2><p>{asset.kind} · Đã chuyển ngày {dateLabel(entry.trashedAt)}</p></div>
        <div className="button-row trash-actions"><button className="button compact" onClick={()=>onAsset(asset.id)}>Xem ảnh</button>
          <button className="button compact" aria-label={'Khôi phục '+asset.name} disabled={busy} onClick={()=>restore(asset)}><RotateCcw size={15}/> Khôi phục</button>
          <button className="button compact destructive" aria-label={'Xóa vĩnh viễn '+asset.name} disabled={busy} onClick={()=>purge(asset)}><Trash2 size={15}/> Xóa vĩnh viễn</button></div>
      </div>)}</div>}
    </ScreenPage>
  </>;
}

function Queue({queue,loading,kind,setKind,onAsset}: {queue:QueueEntry[];loading:boolean;kind:ArtFilter;setKind:(value:ArtFilter)=>void;onAsset:(id:string,finding?:string)=>void}) {
  const [filter,setFilter]=useState('');
  const [query,setQuery]=useState('');
  const [priority,setPriority]=useState('');
  const entries=queue.filter(({a,finding})=>matchesArtGroup(a.kind,kind)&&(!filter||a.stage===filter)
    &&(!priority||finding?.priority===priority)
    &&(!query||fold([a.name,a.screen,a.game,finding?.observation,finding?.action,finding&&criteria[finding.criterion]].join(' ')).includes(fold(query))));
  const filtered=!!(kind||filter||query||priority);
  return <><div className="page-intro"><div><h1>Danh sách sửa</h1><p>Theo dõi các yêu cầu đã xác nhận và phiên bản cần duyệt lại.</p></div></div>
    <ArtKindFilter kinds={queue.map(({a})=>a.kind)} value={kind} onChange={setKind}/>
    <div className="filter-row"><label className="search-control"><Search size={17}/><input aria-label="Tìm trong danh sách sửa" placeholder="Tìm asset, màn hình hoặc vấn đề..." value={query} onChange={e=>setQuery(e.target.value)}/></label>
      <select aria-label="Lọc theo trạng thái" value={filter} onChange={e=>setFilter(e.target.value)}><option value="">Tất cả trạng thái</option>{stages.map(s=><option key={s}>{s}</option>)}</select>
      <select aria-label="Lọc theo mức ưu tiên" value={priority} onChange={e=>setPriority(e.target.value)}><option value="">Tất cả mức ưu tiên</option>{['Cao','Vừa','Thấp'].map(s=><option key={s}>{s}</option>)}</select></div>
    <ScreenPage id="queue" scope={JSON.stringify([kind,filter,query,priority])} layout="queue" items={entries}
      empty={<div className="empty-block"><ClipboardList size={28}/><h3>{loading?'Đang tải…':queue.length?'Không có mục phù hợp với bộ lọc':'Chưa có mục cần xử lý'}</h3>
        {!loading&&!queue.length&&<p>Trong Bàn review, chọn góp ý rồi bấm Yêu cầu sửa để lập phiếu.</p>}
        {!loading&&filtered&&!!queue.length&&<button className="button compact" onClick={()=>{setKind('');setFilter('');setQuery('');setPriority('');}}>Xóa bộ lọc</button>}</div>}>
      {page=><div className="screen-list queue-list">{page.map(({a,finding})=><button className="queue-entry" key={a.id+(finding?.id||'')} onClick={()=>onAsset(a.id,finding?.id)}>
        <img src={thumbnailUrl(a.id)} alt="" loading="lazy"/><span className="queue-asset"><strong title={a.name}>{a.name}</strong><small>{a.screen||'Chưa gắn màn hình'} · {a.version}{a.game?' · '+a.game:''}</small></span>
        <span className="queue-issue">{finding?<><strong>{finding.region?.label || criteria[finding.criterion]}</strong><small title={finding.action||finding.observation}>{finding.action||finding.observation}</small>{finding.resolution&&<small title={finding.resolution}>Duyệt lại · {finding.resolution}</small>}</>:<small>Chưa có góp ý cần sửa</small>}</span>
        <span className="queue-status"><Badge value={a.stage}/>{finding&&<><Badge value={finding.priority}/><small data-review-category={findingCategory(finding)} className="queue-finding-kind" title={finding.state}>{findingCategoryLabels[findingCategory(finding)]}</small></>}</span><ArrowRight size={16} aria-hidden="true"/>
      </button>)}</div>}
    </ScreenPage>
  </>;
}

function UploadModal({options,data,busy,close,submit}: {options:UploadState;data:Workspace;busy:boolean;close:()=>void;submit:(e:FormEvent<HTMLFormElement>,files:File[])=>void}) {
  const [files,setFiles]=useState<File[]>(options.files||[]);
  const [advanced,setAdvanced]=useState(false);
  const parent=options.parent;
  const next=Math.max(0,...data.assets.filter(a=>a.groupId===parent?.groupId).map(a=>a.order))+1;
  return <Modal title={parent?'Tải phiên bản artwork':'Tải artwork lên'} onClose={close} wide>
    <form onSubmit={e=>submit(e,files)}>
      <label className="upload-drop" onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();setFiles(Array.from(e.dataTransfer.files));}}>
        <CloudUpload size={27}/><strong>{files.length?'Đã chọn '+files.length+' ảnh':'Kéo thả ảnh hoặc bấm để chọn tệp'}</strong><small>{files.length?files.map(f=>f.name).join(', '):'PNG, JPG, WEBP, GIF hoặc AVIF · 20 MB/ảnh'}</small>
        <input aria-label="Chọn ảnh tải lên" type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/avif" multiple={!parent} onChange={e=>setFiles(Array.from(e.target.files||[]))}/>
      </label>
      <div className="form-grid">
        <Field label={files.length>1?'Tên lấy từ tên tệp':'Tên artwork'}><input name="name" placeholder="Tên của ảnh" defaultValue={parent?.name} disabled={files.length>1}/></Field>
        <Field label="Loại asset"><select name="kind" defaultValue={parent?.kind || 'Chưa phân loại'}>{kinds.map(k=><option key={k}>{k}</option>)}</select></Field>
        <Field label="Màn hình sử dụng"><input name="screen" placeholder="VD: Cửa hàng" defaultValue={parent?.screen}/></Field>
        <Field label="Phiên bản game"><input name="game" placeholder="VD: 2.4.0" defaultValue={parent?.game}/></Field>
        <Field label="Mục tiêu trên màn" wide><input name="goal" placeholder="VD: Phân biệt giá và số lượng nhận" defaultValue={parent?.goal}/></Field>
        <Field label="Ghi chú" wide><textarea name="notes" rows={2} placeholder="Ngữ cảnh, thay đổi trong lần sửa…"/></Field>
      </div>
      <button type="button" className="text-button" onClick={()=>setAdvanced(!advanced)}>{advanced?<ArrowUp size={15}/>:<ChevronDown size={15}/>} Phiên bản, ngoại lệ và kích thước game</button>
      {advanced&&<div className="form-grid pad-top">
        <Field label="Tên bản art"><input name="version" defaultValue={'v'+next}/></Field><Field label="Thứ tự bản art"><input type="number" name="order" defaultValue={next}/></Field>
        <Field label="Ngày tạo artwork"><input type="date" name="date"/></Field><Field label="Phiên bản style"><input name="style" defaultValue={parent?.style} placeholder="VD: Style 2"/></Field>
        <Field label="Rộng trong game (px)"><input name="displayWidth" type="number" min="0" defaultValue={parent?.displayWidth}/></Field>
        <Field label="Cao trong game (px)"><input name="displayHeight" type="number" min="0" defaultValue={parent?.displayHeight}/></Field>
        <Field label="Mục đích sử dụng"><input name="usage" defaultValue={parent?.usage} placeholder="VD: Portrait, icon trang bị"/></Field><Field label="Ngoại lệ có chủ ý"><input name="exception" defaultValue={parent?.exception} placeholder="VD: Palette riêng cho event"/></Field>
      </div>}
      <div className="dialog-actions"><button type="button" className="button" onClick={close}>Hủy</button><button className="button primary" disabled={busy}><Upload size={16}/>{busy?'Đang lưu ảnh…':'Tải ảnh lên'}</button></div>
    </form>
  </Modal>;
}
