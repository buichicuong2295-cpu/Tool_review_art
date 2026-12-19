import {readFile, writeFile, access} from 'node:fs/promises';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';

const root=resolve('data/ica-export'), library=resolve(root,'Thu_vien');
const index=resolve(library,'I_Ca.md');
const {scenes}=JSON.parse(await readFile(resolve(library,'Lien_ket.json'),'utf8'));
const original=await readFile(index,'utf8');
const fixed=original.replaceAll('(<an_hinh/','(<Man_hinh/');
const links=[...fixed.matchAll(/\]\(<([^>]+)>\)/g)].map(m=>resolve(library,m[1]));
assert.deepEqual(links,scenes.flatMap(s=>[resolve(root,s.screen),resolve(root,s.sheet)]));
await Promise.all(links.map(file=>access(file)));
if(original!==fixed)await writeFile(index,fixed);
console.log(links.length,'verified links');
