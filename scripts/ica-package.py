"""Pack validated PNG frames and the context index alongside the original I_Ca archive."""
import csv
import hashlib
import json
import re
import zipfile
from collections import defaultdict
from pathlib import Path

out = Path('data/ica-export')
def load(name):
    return json.loads((out/name).read_text(encoding='utf8'))

art = load('art-map.json')
links = load('Thu_vien/Lien_ket.json')
contexts = defaultdict(set)
scenes = defaultdict(set)
for screen in links['scenes']:
    for use in screen['uses']:
        contexts[use['path'].removeprefix('res://')].add(screen['prefix'])

with zipfile.ZipFile(out/'I_Ca-5a46fddb.zip') as original:
    for name in original.namelist():
        if name.endswith('.tscn'):
            for path in re.findall(rb'path="res://(assets/[^"]+)"',original.read(name)):
                scenes[path.decode()].add(name)

tmp = out/'Sprite-5a46fddb.tmp'
count = 0
with zipfile.ZipFile(tmp,'w') as pack, (out/'Tra_cuu_art.csv').open('w',encoding='utf-8-sig',newline='') as f, (out/'Vung_cat.csv').open('w',encoding='utf-8-sig',newline='') as g:
    writer, issues = csv.writer(f), csv.writer(g)
    writer.writerow(['Nguồn','Phân loại','Ảnh trong ZIP sprite','Màn QA quan sát được','Cảnh tham chiếu trực tiếp','Atlas','Vùng cắt x y w h','SHA-256 ảnh'])
    issues.writerow(['Nguồn ngoài khung','Atlas','Cỡ atlas','Vùng x y w h','Có trong frame_index','Đường dẫn cùng tên trong frame_index (tham khảo)'])
    for row in art:
        source = row['source']
        kind = 'Ảnh gốc'
        image = ''
        if row.get('status') == 'invalid-region':
            kind = 'Vượt khung atlas'
            issues.writerow([source,row['sheet'],row['atlasSize'],row['region'],row['indexed'],row.get('indexedSource','')])
        elif 'sheet' in row:
            kind = 'Trong frame_index' if row['indexed'] else 'Ngoài frame_index'
            image = ('frame_index/' if row['indexed'] else 'ngoai_frame_index/') + source.removeprefix('assets/markets/vn/texture/sheet/').removesuffix('.tres')
            data = (out.parent/row['path']).read_bytes()
            if not data.startswith(b'\x89PNG\r\n\x1a\n') or hashlib.sha256(data).hexdigest()!=row['id']:
                raise ValueError(source)
            pack.writestr(image,data)
            count += 1
        writer.writerow([source,kind,image,' | '.join(sorted(contexts.get(source,()))),' | '.join(sorted(scenes.get(source,()))),row.get('sheet',''),row.get('region',''),row.get('id','')])
    f.flush()
    g.flush()
    for name in ['Tra_cuu_art.csv','Vung_cat.csv']:
        pack.write(out/name,name,compress_type=zipfile.ZIP_DEFLATED)
with zipfile.ZipFile(tmp) as pack:
    if len(set(pack.namelist()))!=count+2 or pack.testzip() is not None:
        raise ValueError('Sprite archive verification failed')
tmp.replace(out/'Sprite-5a46fddb.zip')
print(count,'PNG sprites,',len(contexts),'observed paths,',len(art),'art rows')
