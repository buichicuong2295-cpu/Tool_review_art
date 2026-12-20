// Nạp kinh nghiệm review từ docs/review/review-knowledge.json vào Art Studio đang chạy.
// Dùng: npm run local (cửa sổ khác), rồi: node tools/import-knowledge.mjs
import { readFileSync } from 'node:fs';
const url = process.env.STUDIO_URL || 'http://127.0.0.1:3000/api/studio';
const items = JSON.parse(readFileSync(new URL('../docs/review/review-knowledge.json', import.meta.url), 'utf8'));
const post = body => fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
let ok = 0;
for (const { active, ...e } of items) {
  const r = await post({ action: 'saveReviewKnowledge', ...e });
  if (!r.ok) { console.log('LỖI', e.id, r.status); continue; }
  if (active === false) await post({ action: 'setReviewKnowledgeActive', id: e.id, active: false });
  ok++;
}
console.log(`Đã nạp ${ok}/${items.length} mục.`);
