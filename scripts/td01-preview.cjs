const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const dir=path.resolve(__dirname,'../work/TD01');
const png=name=>'data:image/png;base64,'+fs.readFileSync(path.join(dir,name+'.png')).toString('base64');
const html=`<!doctype html><html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Túi đồ · TD01</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#252628;color:#fff;font:16px/1.5 system-ui;display:grid;place-items:center;min-height:100dvh;padding:14px}
main{display:flex;align-items:center;gap:clamp(24px,6vw,95px)}section{max-width:312px}
small{color:#8ee6eb;font-weight:700;letter-spacing:1px}h1{font-size:32px;line-height:1.22;margin:8px 0 22px}
nav{display:flex;background:#171819;border-radius:18px;padding:4px}button{font:inherit;color:inherit;cursor:pointer;border:none;background:none;font-weight:600}nav button{flex:1;border-radius:15px;padding:11px 4px}button[aria-pressed=true]{background:#fafafa;color:#18191a}
p{color:#dbdee2;margin:18px 0 0}button:focus-visible{outline:3px solid #55e6ff;outline-offset:2px}
figure{position:relative;width:min(450px,calc((100dvh - 32px)*.5625),48vw);margin:0}img{width:100%;display:block;border-radius:18px}figure button{position:absolute;left:5%;top:24.5%;width:13%;height:7%;border-radius:10px}#dismiss{inset:0;width:100%;height:100%;cursor:pointer}
@media(max-width:710px){main{flex-direction:column;gap:14px}section,figure{width:min(100%,410px);max-width:100%}h1{font-size:22px;margin:3px 0 10px}p{margin:8px 0 0;font-size:14px}}
</style>
<main><section><small>I_CA　 /　 TÚI ĐỒ　 /　 TD01</small><h1>Gợi ý cách nhận vật phẩm</h1>
<nav aria-label="So sánh phiên bản"><button id="before">Bản cũ</button><button id="after">Bản đề xuất</button></nav>
<p id="help" aria-live="polite"></p></section>
<figure><img width="450" style="aspect-ratio:9/16" alt="Túi đồ đang chọn vật phẩm Bomb"><button id="plus" aria-label="Xem cách nhận"></button><button id="dismiss" aria-label="Đóng gợi ý"></button></figure></main>
<script>
const images=${JSON.stringify([png('inventory_tip'),png('open'),png('closed')])};
let version=1,shown=true;
const el=id=>document.getElementById(id);
function draw(){
 document.querySelector('img').src=images[shown?version:2];
 el('before').setAttribute('aria-pressed',version===0);el('after').setAttribute('aria-pressed',version===1);
 el('dismiss').hidden=!shown;el('plus').hidden=shown;
 el('help').textContent=shown?(version?'Gợi ý nằm gọn dưới tên vật phẩm. ':'Bong bóng che một phần mô tả. ')+'Chạm vào màn hình game để đóng gợi ý.':'Bấm dấu cộng xanh dưới hình vật phẩm ở góc trên bên trái để xem cách nhận.';
}
el('before').onclick=()=>{version=0;shown=true;draw()};el('after').onclick=()=>{version=1;shown=true;draw()};
el('plus').onclick=()=>{shown=true;draw();el('dismiss').focus({preventScroll:true})};
el('dismiss').onclick=()=>{shown=false;draw();el('plus').focus({preventScroll:true})};
document.onkeydown=e=>{if(e.key==='Escape'&&shown)el('dismiss').click()};draw();</script></html>`;
fs.writeFileSync(path.join(dir,'TD01.html'),html);
http.createServer((req,res)=>{if(req.url!=='/'){res.writeHead(404);res.end();return}res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});res.end(html)}).listen(3018,'127.0.0.1',()=>console.log('TD01 ready'));
