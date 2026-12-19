export const kinds = ['Nhân vật', 'Vật thể', 'Icon', 'Background', 'Art Effect', 'Font / Text', 'UI thuần', 'UI có nhân vật', 'Gameplay hỗn hợp', 'Chưa phân loại'] as const;
export const stages = ['Chưa review', 'Chờ xác nhận', 'Cần sửa', 'Đang sửa', 'Chờ duyệt lại', 'Đã chốt'] as const;
export const outcomes = ['Đạt', 'Cần xem lại', 'Thiếu ngữ cảnh', 'Chưa có chuẩn nội bộ'] as const;
export const findingCategories = ['keep', 'fix', 'suggestion', 'unclassified'] as const;
export type FindingCategory = typeof findingCategories[number];
export const findingCategoryLabels: Record<FindingCategory, string> = {
  keep: 'Điểm tốt · Giữ nguyên',
  fix: 'Cần chỉnh sửa',
  suggestion: 'Đề xuất thay đổi',
  unclassified: 'Cần thêm căn cứ',
};
export const priorities = ['Cao', 'Vừa', 'Thấp'] as const;
export const ruleStates = ['Đề xuất', 'Đã duyệt', 'Ngừng áp dụng'] as const;
export const relationRoles = ['Screenshot ngữ cảnh', 'Background', 'Layer liên quan'] as const;
export type Kind = typeof kinds[number];
export type Stage = typeof stages[number];
export type Outcome = typeof outcomes[number];
export type Priority = typeof priorities[number];
export type RuleState = typeof ruleStates[number];

export function reviewKind(assetKind: Kind, regionKind?: Kind): Kind {
  return !regionKind || regionKind === 'Chưa phân loại' ? assetKind : regionKind;
}

export function artReviewScope(kind: Kind) {
  if (kind === 'Nhân vật' || kind === 'Icon' || kind === 'Art Effect') return 'standalone';
  if (kind === 'UI thuần' || kind === 'UI có nhân vật' || kind === 'Background' || kind === 'Font / Text') return 'contextual';
}

export const criteria = {
  shape: 'Cấu trúc, shape và silhouette',
  perspective: 'Tỷ lệ, pose và phối cảnh',
  detail: 'Phân cấp khối và mật độ chi tiết',
  render: 'Render, ánh sáng và chất liệu',
  icon: 'Nhận diện icon khi thu nhỏ',
  layout: 'Bố cục, căn lề và phân cấp chữ',
  economy: 'Giá, tiền tệ và phần thưởng',
  interaction: 'Hành động và trạng thái UI',
  event: 'Banner và nút tham gia',
  contrast: 'Xung đột nền, VFX và UI',
  color: 'Vai trò màu và cách phối màu',
} as const;
export type Criterion = keyof typeof criteria;

export const guidance: Record<Criterion, string> = {
  shape: 'Đọc silhouette, nhóm shape lớn và nhỏ, sự rõ ràng của cấu trúc.',
  perspective: 'Kiểm tra khớp, tỷ lệ, pose, góc nhìn và phối cảnh.',
  detail: 'Kiểm tra phân cấp khối, vùng gom hoặc giản lược chi tiết.',
  render: 'Đối chiếu dấu hiệu chất liệu, hướng sáng, cạnh bóng và highlight.',
  icon: 'Xem hình dáng, đường viền và chi tiết chính còn dễ nhận ra đến đâu khi thu nhỏ icon. Để xem icon trên nền hoặc trong ô vật phẩm, review ảnh màn hình ở mục UI hoặc Background.',
  layout: 'Kiểm tra lề, hàng/cột, nhịp khoảng cách, phần tử lặp lại, phân cấp chữ và mục tiêu màn.',
  economy: 'Phân biệt giá mua, giá bán, loại tiền, lượng nhận và giảm giá. Chỉ đúng vùng dễ nhầm.',
  interaction: 'Xét khả năng nhận ra nút, trạng thái chọn, thông báo, cảnh báo và phần thưởng có thể nhận.',
  event: 'Xét banner và thứ tự chú ý của nút tham gia trên toàn màn.',
  contrast: 'Xét toàn màn và vùng ngay sau thành phần. Tìm điểm sáng, cạnh nền, VFX che silhouette hoặc chi tiết quanh chữ. Đối chiếu các layer nếu có.',
  color: 'Xét vai trò màu, sáng tối, bão hòa, ấm lạnh, diện tích điểm nhấn và vùng cần nhường chú ý.',
};

export function reviewCriterion(kind: Kind, criterion: Criterion) {
  return kind === 'Art Effect' && criterion === 'contrast'
    ? {label:'Tương phản trong hiệu ứng',hint:'Xem vùng sáng chính, đường bao và độ tách giữa các lớp của hiệu ứng.'}
    : {label:criteria[criterion],hint:guidance[criterion]};
}
const character: Criterion[] = ['shape', 'perspective', 'detail', 'render', 'color'];
const ui: Criterion[] = ['layout', 'economy', 'interaction', 'event', 'contrast', 'color'];
export function criteriaFor(kind: Kind): Criterion[] {
  if (kind === 'Nhân vật' || kind === 'Vật thể') return character;
  if (kind === 'Icon') return ['icon', 'shape', 'render', 'color'];
  if (kind === 'Background') return ['contrast', 'perspective', 'detail', 'color'];
  if (kind === 'Art Effect') return ['contrast', 'shape', 'render', 'color'];
  if (kind === 'Font / Text') return ['layout', 'contrast', 'color'];
  if (kind === 'UI thuần') return ui;
  return Array.from(new Set([...ui, ...character]));
}
export function orderVersions(a: Asset, b: Asset) { return b.order - a.order || b.date.localeCompare(a.date) || b.created.localeCompare(a.created); }
export const fold = (v: string) => v.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '').replace(/đ/g, 'd').trim();
export type Box = { x: number; y: number; w: number; h: number };
export type FindingDemoPlan = { label:string; source:Box; target:Box; shape:'rectangle'|'rounded'; note:string; alignment?:{anchor:Box;axis:number;gap:number} };
export type FindingDemoResult = { plan:FindingDemoPlan|null; reason:string };
export type Region = Box & { id: string; label: string; kind: Kind };
export type Swatch = { id: string; x: number; y: number; hex: string; role: string };
export type Distance = { id: string; x1:number; y1:number; x2:number; y2:number; px:number; label:string };
export type Relation = { assetId: string; role: typeof relationRoles[number] };
export type Asset = {
  id: string; groupId: string; name: string; filename: string; width: number; height: number; kind: Kind;
  screen: string; game: string; style: string; date: string; notes: string; goal: string; exception: string;
  usage: string; stage: Stage; version: string; order: number; displayWidth: number; displayHeight: number;
  created: string; regions: Region[]; colors: Swatch[]; distances: Distance[]; relations: Relation[];
};
export type Rule = {
  id: string; familyId: string; revision: number; state: RuleState; title: string; criterion: Criterion;
  kind: Kind; scope: string; screen: string; goal: string; style: string; exception: string; notes: string;
  lesson: string; authorNote: string; afterId: string; beforeId: string; region: Region | null;
  beforeRegion: Region | null; colors: Swatch[]; sourceIds: string[]; created: string; approvalId: string;
};
export function hasStandaloneSubject(asset: Pick<Asset, 'kind'> | undefined, region: Region | null, kind: Kind) {
  return !!asset && (asset.kind === kind || region?.kind === kind);
}
export type Finding = {
  id: string; criterion: Criterion; outcome: Outcome; priority: Priority; region: Region | null;
  category?: FindingCategory;
  inTicket?: boolean;
  demoPlan?: FindingDemoPlan;
  observation: string; hypothesis: string; impact: string; action: string; verify: string; sourceIds: string[];
  state: 'Đề xuất AI' | 'Góp ý thủ công' | 'Đã xác nhận' | 'Đã bác'; reason: string;
  resolution: string; resolvedOn: string;
};
export const comparisonRubric = {
  criterion: { label:'Đáp ứng tiêu chí', max:50 },
  reference: { label:'Bám quy tắc của mẫu chuẩn', max:30 },
  inGame: { label:'Độ rõ trong ngữ cảnh game', max:20 },
} as const;
export const defaultComparisonThreshold = 85;
export const standaloneIconPreviewSize = 64;
export type ComparisonPoints = Record<keyof typeof comparisonRubric,number>;
export type ComparisonEvidence = Record<keyof typeof comparisonRubric,string>;
export type ComparisonScope = 'standalone-icon' | 'standalone-art';
export type ComparisonScore = { threshold:number; total:number|null; points:ComparisonPoints|null; summary:string; guide?:string; evidence?:ComparisonEvidence; scope?:ComparisonScope };
export function comparisonLabel(key:keyof typeof comparisonRubric,scope?:ComparisonScope) {
  if(key!=='inGame'||!scope)return comparisonRubric[key].label;
  return scope==='standalone-icon'?'Độ rõ khi thu nhỏ':'Độ rõ của artwork';
}
export function findingCategory(finding: Finding): FindingCategory {
  if (finding.state === 'Đã bác') return 'unclassified';
  if (finding.category) return finding.category;
  if (finding.outcome === 'Đạt') return 'keep';
  if (finding.outcome === 'Cần xem lại') return 'fix';
  if (finding.outcome === 'Chưa có chuẩn nội bộ' && finding.action) return 'suggestion';
  return 'unclassified';
}
export function canRequestFix(f:Finding) {
  return !f.resolvedOn && ['fix','suggestion'].includes(findingCategory(f));
}
export function requestedFix(f:Finding) {
  return canRequestFix(f) && (f.inTicket ?? (f.state==='Đã xác nhận' && f.outcome==='Cần xem lại'));
}
export type ReviewProvider = 'openai' | 'codex';
export type CodexModel = { id: string; label: string; default: boolean };
export type CodexConnection = { state: 'unchecked' | 'signed-out' | 'waiting' | 'ready' | 'error'; models: CodexModel[]; detail: string };
export type ReviewModelSettings = {
  provider: ReviewProvider; openaiModel: string; codexModel: string; openaiReady: boolean; codex: CodexConnection;
};
export const providerLabel = (provider: ReviewProvider) => provider === 'codex' ? 'Codex cá nhân' : 'OpenAI API';
export type Review = { id: string; assetId: string; region: Region | null; criterion: Criterion; findings: Finding[]; references: Rule[]; created: string; origin: 'AI' | 'Thủ công'; model: string; context?: Asset; provider?: ReviewProvider; comparison?: ComparisonScore };
export type Approval = { id: string; assetId: string; beforeId: string; reason: string; context: Asset; resolved: Finding[]; created: string };
export type TrashEntry = { groupId: string; trashedAt: string };
export type ReviewKnowledge = {
  id:string; title:string; lesson:string; scope:string; kinds:Kind[]; criteria:Criterion[]; screen:string;
  groupId:string; source:'Chat'|'Review'; active:boolean; updated:string; projectWide?:boolean;
};
export type Workspace = { assets: Asset[]; rules: Rule[]; reviews: Review[]; approvals: Approval[]; trash: TrashEntry[]; knowledge?:ReviewKnowledge[]; ai: boolean; model: string; modelSettings?: ReviewModelSettings };

export function activeAssets(assets: Asset[], trash: TrashEntry[]) {
  const hidden = new Set(trash.map(entry=>entry.groupId));
  return assets.filter(asset=>!hidden.has(asset.groupId));
}

export function suitableRules(rules: Rule[], asset: Asset, kind: Kind, criterion: Criterion) {
  const tokens = (value: string) => fold(value).split(/[^a-z0-9]+/).filter(part => part.length > 2);
  const common = (a: string, b: string) => tokens(a).filter(t => tokens(b).includes(t)).length;
  return rules.filter(r => r.state === 'Đã duyệt' && r.criterion === criterion &&
    r.afterId !== asset.id && (!r.style || fold(r.style) === fold(asset.style)) &&
    (!r.screen || fold(asset.screen) === fold(r.screen) || fold(asset.screen).startsWith(fold(r.screen) + ' ')) &&
    (r.kind === kind || r.kind === 'Chưa phân loại'))
    .map(r => ({ r, score: (r.kind === kind ? 8 : 0) + (r.style ? 5 : 0) +
      (r.screen && fold(r.screen) === fold(asset.screen) ? 10 : common(r.screen, asset.screen)) +
      common(r.goal, asset.goal) + common(r.scope, [asset.screen, asset.goal, asset.usage].join(' ')) }))
    .sort((a, b) => b.score - a.score || b.r.created.localeCompare(a.r.created)).map(item => item.r);
}
