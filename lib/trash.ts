import { unlinkSync } from 'node:fs';
import { basename, dirname, resolve } from 'node:path';
import { all, db, imageDir, isArtworkTrashed, save, transaction } from './db';
import type { Asset, Finding, Rule } from './domain';
import { InputError, idOf } from './input';

export function reapArtworkFiles() {
  const queued=db().prepare('SELECT filename FROM pending_image_deletes').all();
  if (!queued.length) return 0;
  return transaction(()=>{
    const used=new Set(all('assets').map(asset=>asset.filename));
    const done=db().prepare('DELETE FROM pending_image_deletes WHERE filename=?');
    let pending=0;
    for (const row of queued) {
      const filename=String(row.filename);
      const path=resolve(imageDir,filename);
      if (!used.has(filename) && basename(filename)===filename && dirname(path)===imageDir) {
        try {
          unlinkSync(path);
        } catch (error) {
          if ((error as NodeJS.ErrnoException).code!=='ENOENT') {
            pending++;
            continue;
          }
        }
      }
      done.run(filename);
    }
    return pending;
  });
}

export function purgeArtwork(group:unknown, confirmed:unknown) {
  const groupId=idOf(group);
  if (!groupId || confirmed!==true) throw new InputError('Hãy xác nhận xóa vĩnh viễn artwork đã chọn.');

  const count=transaction(()=>{
    if (!isArtworkTrashed(groupId)) throw new InputError('Artwork phải ở trong Thùng rác để xóa vĩnh viễn.',409);
    const assets=all('assets');
    const removed=assets.filter(asset=>asset.groupId===groupId);
    const assetIds=new Set(removed.map(asset=>asset.id));
    const rules=all('rules');
    const ruleIds=new Set(rules.filter(rule=>assetIds.has(rule.afterId)).map(rule=>rule.id));
    const keepLinks=(context:Asset)=>{
      const relations=context.relations.filter(link=>!assetIds.has(link.assetId));
      return relations.length===context.relations.length?context:{...context,relations};
    };
    const keepSources=(ids:string[])=>ids.filter(id=>!ruleIds.has(id));
    const cleanRule=(rule:Rule)=>{
      const sourceIds=keepSources(rule.sourceIds);
      if (assetIds.has(rule.beforeId)) return {...rule,beforeId:'',beforeRegion:null,sourceIds};
      return sourceIds.length===rule.sourceIds.length?rule:{...rule,sourceIds};
    };
    const cleanFinding=(finding:Finding)=>{
      const sourceIds=keepSources(finding.sourceIds);
      if (assetIds.has(finding.resolvedOn)) return {...finding,resolvedOn:'',resolution:'',sourceIds};
      return sourceIds.length===finding.sourceIds.length?finding:{...finding,sourceIds};
    };

    const removeAsset=db().prepare('DELETE FROM assets WHERE id=?');
    const queueFile=db().prepare('INSERT OR IGNORE INTO pending_image_deletes (filename) VALUES (?)');
    for (const asset of removed) {
      removeAsset.run(asset.id);
      queueFile.run(asset.filename);
    }
    for (const asset of assets) {
      if (assetIds.has(asset.id)) continue;
      const cleaned=keepLinks(asset);
      if (cleaned!==asset) save('assets',cleaned);
    }
    const removeRule=db().prepare('DELETE FROM rules WHERE id=?');
    for (const rule of rules) {
      if (ruleIds.has(rule.id)) removeRule.run(rule.id);
      else {
        const cleaned=cleanRule(rule);
        if (cleaned!==rule) save('rules',cleaned);
      }
    }
    const removeReview=db().prepare('DELETE FROM reviews WHERE id=?');
    for (const review of all('reviews')) {
      if (assetIds.has(review.assetId)) {
        removeReview.run(review.id);
        continue;
      }
      const context=review.context&&keepLinks(review.context);
      const findings=review.findings.map(cleanFinding);
      const references=review.references.filter(rule=>!assetIds.has(rule.afterId)).map(cleanRule);
      if (context!==review.context || findings.some((f,i)=>f!==review.findings[i]) ||
          references.length!==review.references.length || references.some((rule,i)=>rule!==review.references[i])) {
        save('reviews',{...review,context,findings,references});
      }
    }
    const removeApproval=db().prepare('DELETE FROM approvals WHERE id=?');
    for (const approval of all('approvals')) {
      if (assetIds.has(approval.assetId)) {
        removeApproval.run(approval.id);
        continue;
      }
      const context=keepLinks(approval.context);
      const beforeId=assetIds.has(approval.beforeId)?'':approval.beforeId;
      const resolved=approval.resolved.map(cleanFinding);
      if (context!==approval.context || beforeId!==approval.beforeId || resolved.some((f,i)=>f!==approval.resolved[i])) {
        save('approvals',{...approval,context,beforeId,resolved});
      }
    }
    db().prepare('DELETE FROM asset_trash WHERE groupId=?').run(groupId);
    return removed.length;
  });

  return {count,pendingFiles:reapArtworkFiles()};
}
