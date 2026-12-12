'use client';

import { useRef, useState, type PointerEvent } from 'react';
import { Download, RotateCcw, X } from 'lucide-react';
import type { Asset, Box, FindingDemoPlan } from '../lib/domain';
import { imageUrl } from './studio';

const position = ({x,y,w,h}:Box) => ({left:x*100+'%',top:y*100+'%',width:w*100+'%',height:h*100+'%'});
const clamp = (value:number, maximum:number) => Math.max(0,Math.min(value,maximum));

export function FindingDemo({asset,plan,close,onExport,exporting}:{
  asset:Asset;plan:FindingDemoPlan;close:()=>void;onExport:(target?:Box)=>void;exporting:boolean;
}) {
  const [showOriginal,setShowOriginal]=useState(false);
  const [target,setTarget]=useState(plan.target);
  const canvas=useRef<HTMLDivElement>(null);
  const drag=useRef<{id:number;dx:number;dy:number}|null>(null);
  const src=imageUrl(asset.id);
  const {source}=plan;
  const rounded=plan.shape==='rounded'?' rounded':'';
  const anchorBottom=plan.alignment?plan.alignment.anchor.y+plan.alignment.anchor.h:0;

  function move(x:number,y:number) {
    setTarget(current=>({...current,x:clamp(x,1-current.w),y:clamp(y,1-current.h)}));
  }

  function point(event:PointerEvent<HTMLButtonElement>) {
    const b=canvas.current!.getBoundingClientRect();
    return {x:(event.clientX-b.left)/b.width,y:(event.clientY-b.top)/b.height};
  }

  return <div className="finding-demo">
    <div className="demo-controls">
      <div className="button-row" role="group" aria-label="Chế độ xem demo">
        <button type="button" className={'button compact '+(showOriginal?'selected':'')} aria-pressed={showOriginal} onClick={()=>setShowOriginal(true)}>Ảnh gốc</button>
        <button type="button" className={'button compact '+(!showOriginal?'selected':'')} aria-pressed={!showOriginal} onClick={()=>setShowOriginal(false)}>Bản demo</button>
      </div>
      <div className="button-row">
        <button type="button" className="button compact" disabled={exporting} onClick={()=>onExport(showOriginal?undefined:target)}><Download size={14}/> Tải ảnh chú thích</button>
        {!showOriginal&&<button type="button" className="button compact" onClick={()=>setTarget(plan.target)}><RotateCcw size={14}/> Đặt lại vị trí</button>}
        <button type="button" className="button compact" onClick={close}><X size={14}/> Thoát demo</button>
      </div>
    </div>
    <div className="art-viewport">
      <div className="art-canvas demo-canvas" ref={canvas} style={{width:`min(100%, ${100*asset.width/asset.height}cqh)`,aspectRatio:`${asset.width}/${asset.height}`}}>
        <img src={src} alt={asset.name} draggable={false}/>
        {!showOriginal&&<>
          <span className={'demo-origin'+rounded} style={position(source)} aria-hidden="true"><small>Vị trí cũ</small></span>
          {plan.alignment&&target.y>anchorBottom&&<i className="demo-alignment" aria-hidden="true"
            style={{left:plan.alignment.axis*100+'%',top:anchorBottom*100+'%',height:(target.y-anchorBottom)*100+'%'}}/>}
          <button type="button" className={'demo-element'+rounded} style={position(target)} aria-label={`Di chuyển ${plan.label} trong demo`}
            onPointerDown={event=>{
              if(event.button!==0)return;
              const p=point(event);
              drag.current={id:event.pointerId,dx:p.x-target.x,dy:p.y-target.y};
              event.currentTarget.setPointerCapture(event.pointerId);
            }}
            onPointerMove={event=>{
              if(drag.current?.id!==event.pointerId)return;
              const p=point(event);
              move(p.x-drag.current.dx,p.y-drag.current.dy);
            }}
            onLostPointerCapture={()=>{drag.current=null;}}
            onKeyDown={event=>{
              const step=event.shiftKey ? .02 : .005;
              const directions:Record<string,[number,number]>={ArrowLeft:[-step,0],ArrowRight:[step,0],ArrowUp:[0,-step],ArrowDown:[0,step]};
              const delta=directions[event.key];
              if(!delta)return;
              event.preventDefault();
              move(target.x+delta[0],target.y+delta[1]);
            }}>
            <img src={src} alt="" draggable={false} style={{width:100/source.w+'%',height:100/source.h+'%',
              left:-100*source.x/source.w+'%',top:-100*source.y/source.h+'%'}}/>
          </button>
        </>}
      </div>
    </div>
    <div className="demo-caption">
      {plan.note&&<p>{plan.note}</p>}
      <p className="hint">Kéo phần tử hoặc dùng phím mũi tên để thử vị trí. Vùng cũ được che để minh họa bố cục.</p>
    </div>
  </div>;
}
