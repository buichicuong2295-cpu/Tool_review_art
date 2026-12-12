'use client';

import { createContext, useContext, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export type PagePosition = {scope:string;offset:number};
export const PagePositions = createContext<Map<string,PagePosition>|null>(null);

const gap=10;
const gridLayouts={
  grid:{columnWidth:170,maxColumns:5,rowHeight:176},
  'compact-grid':{columnWidth:160,maxColumns:6,rowHeight:162},
  'reference-grid':{columnWidth:248,maxColumns:4,rowHeight:104},
};
type PageLayout=keyof typeof gridLayouts|'list'|'trash'|'queue';

export function ScreenPage<T>({id,scope='',items,layout='grid',empty,children}: {
  id:string;scope?:string;items:T[];layout?:PageLayout;empty:ReactNode;
  children:(page:T[])=>ReactNode;
}) {
  const positions=useContext(PagePositions);
  const [position,setPosition]=useState(()=>positions?.get(id)||{scope,offset:0});
  const [space,setSpace]=useState({width:0,height:0});
  const results=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    if(!results.current)return;
    const observer=new ResizeObserver(([entry])=>{
      const {width,height}=entry.contentRect;
      setSpace({width,height});
    });
    observer.observe(results.current);
    return ()=>observer.disconnect();
  },[]);
  useEffect(()=>{
    if(position.scope===scope)return;
    const first={scope,offset:0};
    positions?.set(id,first);
    setPosition(first);
    if(results.current)results.current.scrollTop=0;
  },[scope,id,position.scope,positions]);

  const config={...gridLayouts,list:{rowHeight:82},queue:{rowHeight:space.width<550?104:76},trash:{rowHeight:space.width<490?104:66}}[layout];
  const columns='columnWidth' in config?Math.max(1,Math.min(config.maxColumns,Math.floor((space.width+gap)/(config.columnWidth+gap)))):1;
  const minHeight=config.rowHeight;
  const rows=Math.max(1,Math.floor((space.height+gap)/(minHeight+gap)));
  const perPage=rows*columns;
  const pages=Math.max(1,Math.ceil(items.length/perPage));
  const page=Math.min(Math.floor((position.scope===scope?position.offset:0)/perPage),pages-1);
  const start=page*perPage;
  const end=Math.min(start+perPage,items.length);
  const usedRows=Math.max(1,Math.ceil((end-start)/columns));
  const itemHeight=layout==='grid'?Math.max(minHeight,Math.min(234,Math.floor((space.height-gap*(usedRows-1))/usedRows))):minHeight;

  function go(next:number) {
    const updated={scope,offset:next*perPage};
    positions?.set(id,updated);
    setPosition(updated);
    if(results.current)results.current.scrollTop=0;
  }

  return <div className="screen-page" style={{'--screen-columns':columns,'--screen-item-height':itemHeight+'px','--screen-min-height':minHeight+'px','--screen-gap':gap+'px'} as CSSProperties}>
    <div className="screen-results" ref={results}>{items.length?children(items.slice(start,end)):empty}</div>
    {!!items.length&&<nav className="screen-pagination" aria-label="Chuyển trang kết quả">
      <span role="status">{start+1}–{end} / {items.length} mục</span>
      {pages>1&&<div className="screen-steps">
        <button className="button compact" aria-label="Trang trước" title="Trang trước" disabled={!page} onClick={()=>go(page-1)}><ChevronLeft size={17}/></button>
        <span aria-live="polite">Trang {page+1} / {pages}</span>
        <button className="button compact" aria-label="Trang sau" title="Trang sau" disabled={page+1===pages} onClick={()=>go(page+1)}><ChevronRight size={17}/></button>
      </div>}
    </nav>}
  </div>;
}
