import { randomUUID } from 'node:crypto';
import { criteria, findingCategories, kinds, outcomes, priorities, type Box, type Criterion, type Finding, type FindingDemoPlan, type Region } from './domain';

export class InputError extends Error {
  constructor(message: string, public status = 400) { super(message); }
}
export type Fields = Record<string, unknown>;
export function fields(value: unknown): Fields {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new InputError('Dữ liệu gửi lên không hợp lệ.');
  return value as Fields;
}
export const str = (value: unknown, max = 4000) => typeof value === 'string' ? value.trim().slice(0, max) : '';
export const num = (value: unknown, fallback = 0) => typeof value === 'number' && Number.isFinite(value) ? value : fallback;
export const list = (value: unknown, max = 60) => Array.isArray(value) ? value.slice(0, max) : [];
export const now = () => new Date().toISOString();
export const one = <T extends string>(value: unknown, options: readonly T[], fallback: T) => options.includes(value as T) ? value as T : fallback;
export const criterionOf = (value: unknown): Criterion => one(value, Object.keys(criteria) as Criterion[], 'layout');
export const idOf = (value: unknown) => str(value, 120);
export const unit = (value: unknown) => Math.min(1, Math.max(0, num(value)));
export function box(value: Fields): Box {
  const x = unit(value.x);
  const y = unit(value.y);
  const w = Math.min(1 - x, unit(value.w));
  const h = Math.min(1 - y, unit(value.h));
  if (w < 0.002 || h < 0.002) throw new InputError('Vùng đánh dấu quá nhỏ.');
  return {x,y,w,h};
}
function demoBox(input:unknown):Box {
  const proposed=fields(input);
  const [x,y,w,h]=['x','y','w','h'].map(key=>num(proposed[key],-1));
  if (x<0||y<0||w<=0||h<=0||x+w>1.005||y+h>1.005) throw new InputError('Vùng demo nằm ngoài artwork.');
  return box(proposed);
}
export function findingDemoOf(input:unknown):FindingDemoPlan {
  const raw=fields(input);
  const source=demoBox(raw.source);
  const label=str(raw.label,80);
  if(!label)throw new InputError('Hãy đặt tên cho phần tử trong demo.');

  let alignment:FindingDemoPlan['alignment'];
  let target:Box;
  if(raw.alignment==null){
    target=demoBox(raw.target);
  }else{
    const relation=fields(raw.alignment);
    const anchor=demoBox(relation.anchor);
    const axis=relation.axis==null?anchor.x+anchor.w/2:num(relation.axis,-1);
    const gap=relation.gap==null?source.h*.36:num(relation.gap,-1);
    if(axis<anchor.x||axis>anchor.x+anchor.w||gap<=0)throw new InputError('Trục căn hoặc khoảng hở của demo chưa hợp lệ.');
    target=demoBox({x:axis-source.w/2,y:anchor.y+anchor.h+gap,w:source.w,h:source.h});
    alignment={anchor,axis,gap};
  }
  if((['x','y','w','h'] as const).every(key=>Math.abs(source[key]-target[key])<.002)) {
    throw new InputError('Demo chưa có thay đổi vị trí hoặc kích thước.');
  }
  return {label,source,target,shape:one(raw.shape,['rectangle','rounded'] as const,'rectangle'),note:str(raw.note,300),alignment};
}
export function regionOf(input: unknown): Region {
  const value = fields(input);
  return { id: idOf(value.id) || randomUUID(), label: str(value.label, 100) || 'Vùng mới', kind: one(value.kind,kinds,'Chưa phân loại'), ...box(value) };
}
export function findingOf(input: unknown, criterion: Criterion, region: Region | null, allowed: Set<string>, ai = false): Finding {
  const v = fields(input);
  const observation = str(v.observation);
  if (!observation) throw new InputError('Hãy ghi điều quan sát được.');
  const sourceIds = Array.from(new Set(list(v.sourceIds, 8).map(idOf).filter(id => allowed.has(id))));
  return {
    id: randomUUID(), criterion, region, sourceIds,
    category: one(v.category, findingCategories, '') || undefined,
    observation, hypothesis: str(v.hypothesis), impact: str(v.impact), action: str(v.action), verify: str(v.verify),
    priority: one(v.priority,priorities,'Vừa'), outcome: one(v.outcome,outcomes,'Cần xem lại'),
    state: ai ? 'Đề xuất AI' : 'Góp ý thủ công', reason:'', resolution:'', resolvedOn:'',
  };
}
