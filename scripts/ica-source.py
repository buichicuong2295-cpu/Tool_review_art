"""Package local game resources from one revision, checking Git and LFS hashes."""
import csv, hashlib, io, json, os, pathlib, re, subprocess, sys, zipfile
from pathlib import Path

repo = Path(sys.argv[1])
rev = '5a46fddb6e9de41298529487421c4cdcfef8ba76'
out = Path('data/ica-export')
def git(*args):
    return subprocess.check_output(['git', *args], cwd=repo)

def collect():
    entries = git('ls-tree','-rz',rev,'assets','scenes','shaders','.build').split(b'\0')
    process = subprocess.Popen(['git','cat-file','--batch'],cwd=repo,stdin=subprocess.PIPE,stdout=subprocess.PIPE)
    try:
        for row in entries:
            if not row: continue
            header, raw = row.split(b'\t',1)
            name = raw.decode()
            if name.startswith('.build/') and not name.endswith('.png'): continue
            oid = header.split()[-1]
            process.stdin.write(oid+b'\n')
            process.stdin.flush()
            key,kind,length = process.stdout.readline().split()
            data = process.stdout.read(int(length))
            if process.stdout.read(1)!=b'\n' or key!=oid or kind!=b'blob' or hashlib.sha1(b'blob '+length+b'\0'+data).hexdigest()!=oid.decode():
                raise ValueError(name)
            is_lfs = data.startswith(b'version https://git-lfs.github.com/spec/v1')
            if is_lfs:
                h = re.search(rb'oid sha256:([0-9a-f]{64})',data)[1].decode()
                for f in [repo/name,repo/'.git/lfs/objects'/h[:2]/h[2:4]/h]:
                    if f.is_file():
                        data=f.read_bytes()
                        if hashlib.sha256(data).hexdigest()==h: break
                else: raise ValueError('LFS data unavailable '+name)
            yield name,data,is_lfs
    finally:
        process.stdin.close()
        process.wait()

out.mkdir(parents=True,exist_ok=True)
index=[]
tmp=out/'I_Ca-5a46fddb.tmp'
with zipfile.ZipFile(tmp,'w',zipfile.ZIP_DEFLATED,compresslevel=2) as z:
    for name,b,lfs in collect():
        z.writestr(name,b,compress_type=zipfile.ZIP_STORED if name.lower().endswith(('.png','.mp3','.jpg')) else zipfile.ZIP_DEFLATED)
        index.append(dict(path=name,size=len(b),sha256=hashlib.sha256(b).hexdigest(),lfs=lfs))
        if name.startswith('.build/'):
            target=out/'app-icons'/name[7:]
            target.parent.mkdir(parents=True,exist_ok=True)
            target.write_bytes(b)
with zipfile.ZipFile(tmp) as z:
    if z.testzip() is not None or len(z.namelist())!=len(index): raise ValueError('ZIP verification')
os.replace(tmp,out/'I_Ca-5a46fddb.zip')
with (out/'Nguon.csv').open('w',encoding='utf-8-sig',newline='') as f:
    w=csv.DictWriter(f,fieldnames=['path','size','sha256','lfs'])
    w.writeheader()
    w.writerows(index)
(out/'source.json').write_text(json.dumps(index),encoding='utf8')
print(len(index),'files,',sum(i['lfs'] for i in index),'LFS,',sum(i['size'] for i in index),'bytes')
