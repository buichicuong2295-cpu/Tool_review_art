'use client';

import { Box, Check, ChevronDown, CircleHelp, Gamepad2, Grid2X2, Mountain, PanelsTopLeft, Shapes, Sparkles, Type, UserRound } from 'lucide-react';
import type { Kind } from '../lib/domain';

export const artGroups = [
  {label:'UI',icon:PanelsTopLeft},
  {label:'Icon',icon:Shapes},
  {label:'Nhân vật',icon:UserRound},
  {label:'Background',icon:Mountain},
  {label:'Art Effect',icon:Sparkles},
  {label:'Font / Text',icon:Type},
  {label:'Vật thể',icon:Box,optional:true},
  {label:'Gameplay hỗn hợp',icon:Gamepad2,optional:true},
  {label:'Chưa phân loại',icon:CircleHelp,optional:true},
] as const;

type ArtGroup = typeof artGroups[number]['label'];
export type ArtFilter = '' | ArtGroup;
export const artGroupFor = (kind:Kind):ArtGroup => kind==='UI thuần'||kind==='UI có nhân vật'?'UI':kind;
export const matchesArtGroup = (kind:Kind,filter:ArtFilter) => !filter||artGroupFor(kind)===filter;

export function ArtKindFilter({kinds,value,onChange}:{kinds:Kind[];value:ArtFilter;onChange:(filter:ArtFilter)=>void}) {
  const counts=new Map<ArtGroup,number>();
  for(const kind of kinds){const group=artGroupFor(kind);counts.set(group,(counts.get(group)||0)+1);}
  const groups=artGroups.filter(group=>!('optional' in group)||counts.has(group.label)||value===group.label);
  return <div className="art-kind-toolbar">
    <div className="art-kind-buttons" role="group" aria-label="Lọc theo loại art">
      <button className="button art-kind-button" aria-pressed={!value} onClick={()=>onChange('')}>
        {value?<Grid2X2 size={15} aria-hidden="true"/>:<Check size={15} strokeWidth={2.7} aria-hidden="true"/>} Tất cả <span className="total">{kinds.length}</span>
      </button>
      {groups.map(group=><button className="button art-kind-button" key={group.label} aria-pressed={value===group.label} onClick={()=>onChange(group.label)}>
        {value===group.label?<Check size={15} strokeWidth={2.7} aria-hidden="true"/>:<group.icon size={15} aria-hidden="true"/>} {group.label} <span className="total">{counts.get(group.label)||0}</span>
      </button>)}
    </div>
    <label className="select-control art-kind-select" data-filtered={!!value}>{value&&<Check size={15} strokeWidth={2.7} aria-hidden="true"/>}<select aria-label="Lọc theo loại art" value={value} onChange={e=>onChange(e.target.value as ArtFilter)}>
      <option value="">Tất cả ({kinds.length})</option>{groups.map(group=><option key={group.label} value={group.label}>{group.label} ({counts.get(group.label)||0})</option>)}
    </select><ChevronDown size={14}/></label>
  </div>;
}
