import {createHash} from 'node:crypto';
import {existsSync} from 'node:fs';
import {mkdir,readFile,writeFile,readdir,rename} from 'node:fs/promises';
import {resolve,basename,dirname,relative,sep} from 'node:path';
import sharp from 'sharp';

const groups = {
  inventory:'Túi đồ', inventory_aquarium:'Hồ cá', quest:'Nhiệm vụ', medal_shop:'Shop danh vọng',
  event01:'Nạp tích lũy', guild_quest_shop:'Làng chài · Chợ và cống hiến',event30:'Tiệm phở Sao Vàng',
  map_saga:'Sảnh và các đảo',pinball:'Bắn bi',streak:'Giữ lửa',member_ship:'Hội viên',
  minigame_nocindex:'Nóc Index',guild_lobby:'Làng chài · Thành viên',minigame_latca:'Lật Cá',
  minigame_bingo:'Bingo',event36:'Lặn biển',friend_submenu:'Bạn bè',lobby_wheel:'Sảnh · Bắn bi',
  quick_inventory:'Phòng chơi · Túi đồ nhanh',gun_skin_preview:'Xem trước Gun Skin',
  room_items:'Phòng chơi · Vật phẩm',room_overlay_order:'Phòng chơi · Lớp hiển thị',
  fish_lib:'Sổ cá',room_skills:'Phòng chơi · Hiệu ứng'
};
const terms = {
  quick_inventory:'Mở túi',quick_inventory_changed:'Đổi ngoại trang',
  gun_skin_medal_buy_popup:'Shop danh vọng',gun_skin_guild_buy_popup:'Chợ làng',gun_skin_item_hint_0:'Thông tin trang phục 1',
  gun_skin_item_hint_1:'Thông tin trang phục 2',gun_skin_event15_effect:'Hiệu ứng sự kiện',
  level_up:'Lên cấp',items_bar:'Thanh vật phẩm',buy_tip:'Gợi ý mua',items_freeze:'Đóng băng',items_using:'Đang sử dụng',items_super:'Trạng thái đặc biệt',items_tracker:'Hồng tâm',items_bomb:'Hiệu ứng vật phẩm',items_jackpot:'Jackpot',items_collecter:'Thu thập',items_summary:'Tổng kết',
  overlay_boards:'Bảng trong phòng',overlay_interact:'Tương tác',overlay_popups:'Mở popup',overlay_after_popups:'Sau khi đóng popup',
  fishlib_tut1:'Hướng dẫn 1',fishlib_tut2:'Hướng dẫn 2',fishlib_tut3:'Hướng dẫn 3',fishlib_list:'Danh sách cá',
  skill_phoenix_fox:'Phượng hoàng và cáo',skill_auras:'Hào quang',skill_eel:'Lươn điện',skill_pegasus:'Thiên mã 1',skill_pegasus2:'Thiên mã 2',skill_nets:'Lưới',
  inventory_blind_box_info:'Xem quà trong túi mù',inventory_consumable:'Danh sách vật phẩm',inventory_tip:'Gợi ý từ nút cộng',
  inventory_equipable:'Chọn ngoại trang',aquarium_default:'Hồ mặc định',aquarium_background:'Chọn nền hồ',aquarium_fish:'Chọn biến thể cá',
  quest_empty:'Đã làm hết nhiệm vụ',quest_empty_vip:'Đã hoàn thành · VIP',quest_hint:'Gợi ý quà tuần',quest_weekly_gift:'Nhận quà tuần',quest_layer:'Danh sách nhiệm vụ',
  medal_shop_buy_popup:'Chọn số lượng',medal_shop_equipment:'Chọn ngoại trang',medal_shop_items:'Danh sách vật phẩm',medal_shop_online_gold:'Vàng online',medal_shop_quick:'Mua nhanh',medal_shop_quick_fly:'Nhận vật phẩm',
  event01_popup:'Danh sách mốc',event01_hint:'Xem thời hạn quà',event30_turn:'Nấu và mở món',claim_item_layer:'Nhận vật phẩm',item_hint:'Xem thông tin vật phẩm',inbox_reward_layer:'Nhận quà từ thư',
  event36_dive_open:'Mở rương',event36_free_dive:'Lượt lặn miễn phí',event36_out_of_token:'Hết lượt lặn',event36_grand_prize_tokens:'Mốc tích lũy',
  guild_contribute_after:'Sau cống hiến',guild_contribute_popup:'Chọn mức cống hiến',guild_contribute_success_popup:'Kết quả cống hiến',
  guild_shop_buy_eternal:'Mua vĩnh viễn',guild_shop_buy_popup:'Xác nhận mua',guild_shop_popup:'Chợ làng',guild_shop_after_buy:'Sau khi mua',guild_lobby:'Sảnh làng',
  guild_quest_icon_completed:'Biểu tượng hoàn tất',guild_quest_icon_doing:'Biểu tượng đang làm',guild_quest_contribute_popup:'Chọn nhiệm vụ',guild_quest_contribute_popup_2:'Nhiệm vụ còn lại',
  guild_quest_completed_popup:'Hoàn thành nhiệm vụ',guild_quest_failed_popup:'Nhiệm vụ thất bại',guild_quest_popup:'Nhiệm vụ làng',guild_quest_progress_popup:'Tiến độ nhiệm vụ',
  guild_detail_mine:'Thông tin làng của mình',guild_detail_other:'Thông tin làng khác',guild_mail_forms:'Mẫu thư',guild_mail_invite:'Thư mời',guild_member_card:'Thẻ thành viên',guild_member_card_leader:'Thẻ trưởng làng',guild_member_card_promoted:'Thẻ sau thăng cấp',
  guild_weekly_destroyed:'Giải tán',guild_weekly_failed:'Kết quả tuần',guild_weekly_members:'Thành viên tuần',guild_weekly_member_card:'Thẻ tuần',guild_weekly_warning:'Cảnh báo tuần',
  map_saga_dragon_record:'Kỷ lục Long Cung',map_saga_info_aquarium:'Thông tin Hồ Thủy Sinh',map_saga_info_dragon:'Thông tin Long Cung',map_saga_info_vip:'Thông tin đảo VIP',map_saga_main:'Bản đồ',map_saga_lock:'Đảo đang khóa',map_saga_unlock:'Mở đảo',map_saga_trial:'Chơi thử',map_saga_pegasus:'Thiên mã',
  pinball:'Bàn chơi',pinball_after:'Sau lượt chơi',pinball_ball:'Bi đang di chuyển',pinball_milestones_final:'Mốc cuối',streak:'Chuỗi ngày',streak_daily_reward:'Thưởng ngày',streak_daily_reward_info:'Thông tin thưởng ngày',streak_restore:'Khôi phục chuỗi',streak_up:'Tăng chuỗi',streak_vip_collect:'Nhận thưởng VIP',streak_milestone_collect:'Nhận thưởng mốc',streak_milestone_reward:'Xem thưởng mốc',
  friend_submenu_hidden:'Thu gọn',friend_submenu_shown:'Mở danh sách',lobby_wheel_tip:'Gợi ý bắn bi',
  member_ship_benefit_box:'Ô quyền lợi',member_ship_coming_soon:'Sắp ra mắt',member_ship_congrat_than_long:'Chúc mừng Thần Long',member_ship_extend:'Gia hạn',member_ship_leveling:'Tăng hạng',member_ship_leveling_than_long:'Tăng hạng Thần Long',member_ship_name_effect:'Hiệu ứng tên',member_ship_not_available:'Chưa khả dụng',member_ship_popup:'Đã kích hoạt',member_ship_popup_inactive:'Chưa kích hoạt',member_ship_popup_than_long:'Thần Long',member_ship_rating:'Đánh giá hạng',member_ship_rating_insured:'Bảo lưu hạng',member_ship_reset:'Đặt lại',member_ship_take_vouchers:'Nhận phiếu',
};
const common = {
  lobby:'Sảnh',lobby_menu:'Lối vào ở sảnh',menu:'Menu',tutorial:'Hướng dẫn',ranking:'Xếp hạng',ranking_phase:'Giai đoạn xếp hạng',
  popup:'Màn chính',reward_milestone:'Thưởng mốc',reward_special:'Thưởng đặc biệt',milestones:'Quà tích lũy',hint:'Gợi ý',
  detector:'Máy dò',diving:'Đang lặn',fail:'Thất bại',success:'Thành công',enter:'Vào bàn',betting:'Chọn mức',bets:'Đã chọn',open:'Mở kết quả',win:'Thắng',chat:'Trò chuyện',chat_titles:'Danh hiệu chat',interact:'Tương tác',emo:'Biểu cảm',titles:'Danh hiệu',tickets:'Vé',calling:'Gọi số',
  market:'Thị trường',tick:'Cập nhật giá',news:'Tin tức',ranking_cheat:'Xếp hạng thử',ranking_few_players:'Bảng ít người',funding:'Gọi vốn',suggest:'Gợi ý',free_candle:'Nến miễn phí',ranking_rewards:'Quà xếp hạng',result:'Kết quả',welcome:'Chào mừng',grant:'Quà ban đầu',price_up:'Giá tăng',sold:'Đã bán',reward:'Phần thưởng',reward_popup:'Thông báo thưởng',claim:'Nhận thưởng',resume_market:'Trở lại thị trường',icon:'Biểu tượng',confirm:'Xác nhận',message_box:'Thông báo'
};
function state(name,key){
  if(terms[name])return terms[name];
  if(name.includes('grand_prize_'))return 'Tiến độ '+name.split('_').at(-1);
  if(name.startsWith('medal_shop_buy_'))return (name.includes('many')?'Mua nhiều':'Mua một')+' · '+name.split('_').at(-1);
  const short=name.slice((key==='minigame_nocindex'?'noc':key==='minigame_latca'?'lc':key==='minigame_bingo'?'bingo':key).length+1).replace(/^(offer_)?\d+[bc]?_(tut_)?/,'');
  return (name.includes('_tut_')?'Hướng dẫn · ':name.includes('_offer_')?'Ưu đãi · ':'')+(common[short]||short.replaceAll('_',' '));
}
const hash=b=>createHash('sha256').update(b).digest('hex');
const fileName=p=>basename(p).replace(/(\.png|\.jpg|\.webp|\.tres)+$/ig,'');
const type=(p)=>{
  const n=fileName(p).toLowerCase();
  if(/^(background|bgr)_/.test(n)&&!n.includes('icon')&&!p.includes('/frames/'))return 'Background';
  if(/(^|_)(icon|ico)(_|$)|^common_(small_)?(gold|diamond|medal)$/.test(n)||/\/frames\/(item-\d|icon|currency)\//.test(p))return 'Icon';
  return 'UI_UX';
};
const toJson=async(p,o)=>{const tmp=p+'.'+process.pid;await writeFile(tmp,JSON.stringify(o));await rename(tmp,p)};
const readJson=async p=>JSON.parse(await readFile(p,'utf8'));

const base=resolve(process.env.ART_DATA_DIR||'data','ica-export');
const root=resolve('work/ICA-5a46fddb');
const rel=file=>relative(base,file).split(sep).join('/');
const library=resolve(base,'Thu_vien');
const previews=resolve(base,'../ica-audit');
const raw=resolve(base,'raw');
const manifest={version:'5a46fddb',features:[],scenes:[],resources:[]};
const items=[],documents=[];
const registry=new Map(),sheetCache=new Map();
const input=p=>{
  if(!p.startsWith('res://assets/')||p.includes('..')||p.includes('\\'))throw Error(p);
  return resolve(root,p.slice(6));
};
async function extract(p){
  if(registry.has(p))return registry.get(p);
  const name=fileName(p);
  let img,region,atlas,margin;
  if(p.endsWith('.tres')){
    const t=await readFile(input(p),'utf8');
    atlas=t.match(/path="(res:\/\/assets\/[^"]+)"/)?.[1];
    const rect=key=>t.match(new RegExp(key+' = Rect2[(]([^)]+)[)]'))?.[1].split(',').map(Number);
    region=rect('region');margin=rect('margin')||[0,0,0,0];
    const [left,top,width,height]=region;
    if(!sheetCache.has(atlas)){
      if(sheetCache.size>5)sheetCache.delete(sheetCache.keys().next().value);
      sheetCache.set(atlas,await sharp(input(atlas)).ensureAlpha().raw().toBuffer({resolveWithObject:true}));
    }
    const {data,info}=sheetCache.get(atlas);
    const [l,t0,x,y]=margin;
    img=sharp(data,{raw:info}).extract({left,top,width,height});
    if(x||y)img.extend({left:l,top:t0,right:x-l,bottom:y-t0,background:'#00000000'});
  }else img=sharp(input(p));
  const b=await img.png().toBuffer();
  const id=hash(b);
  const dest=resolve(library,'Art',type(p),name+'-'+id.slice(0,10)+'.png');
  await mkdir(dirname(dest),{recursive:true});
  await writeFile(dest,b);
  const {width,height}=await sharp(b).metadata();
  const asset={id,kind:type(p),name,source:p,file:rel(dest),width,height,atlas,region,margin};
  manifest.resources.push(asset);
  registry.set(p,asset);
  return asset;
}
async function add(file,kind,group,title,content,known){
  const b=await readFile(file),id=known?.id||hash(b);
  const {width,height}=known||await sharp(b).metadata();
  const webp=resolve(previews,id+'.webp');
  if(!existsSync(webp))await writeFile(webp,await sharp(b).webp({lossless:true}).toBuffer());
  const doc=documents.length;
  const path='ica-export/'+rel(file);
  documents.push({path,content,names:[title]});
  items.push({id,kind,source:'game',path,group,title,doc,width,height,origin:'offline-5a46fddb'});
}
async function contact(screen,unique,dest){
  const cols=6, cell=124, h=Math.max(840,Math.ceil(unique.length/cols)*cell+40);
  const layers=[{input:screen,left:20,top:20}];
  for(const [i,res] of unique.entries()){
    const thumb=await sharp(resolve(base,res.file)).resize(110,110,{fit:'contain',background:'#00000000',withoutEnlargement:true}).png().toBuffer({resolveWithObject:true});
    layers.push({input:thumb.data,left:490+i%cols*cell+Math.floor((cell-thumb.info.width)/2),top:20+Math.floor(i/cols)*cell+Math.floor((cell-thumb.info.height)/2)});
  }
  await sharp({create:{width:1254,height:h,channels:3,background:'#263042'}}).composite(layers).png().toFile(dest);
}
await mkdir(previews,{recursive:true});
if(process.argv.includes('--append')){
  const previous=await readJson(resolve(base,'catalog-extra.json'));
  Object.assign(manifest,await readJson(resolve(library,'Lien_ket.json')));
  items.push(...previous.items);
  documents.push(...previous.documents);
  for(const resource of manifest.resources)registry.set(resource.source,resource);
}
let ordinal=0;
for(const [key,feature] of Object.entries(groups)){
  const code='QA'+String(++ordinal).padStart(2,'0');
  if(manifest.features.some(f=>f.key===key))continue;
  const folder=resolve(raw,key);
  const ready=resolve(folder,'ready.json');
  if(!existsSync(ready))continue;
  const group=code+' · '+feature;
  const target=resolve(library,'Man_hinh',group);
  await mkdir(target,{recursive:true});
  const shots=(await readJson(ready)).sort((a,b)=>a.localeCompare(b,'en',{numeric:true}));
  let i=0;
  const usage=new Map();
  for(const shot of shots){
    const name=shot.slice(0,-4);
    const prefix=code+'-'+String(++i).padStart(2,'0');
    const title=prefix+' · '+state(name,key);
    const rows=await readJson(resolve(folder,name+'.json'));
    const frame=resolve(target,prefix+'_'+name+'.png');
    const screen=await readFile(resolve(folder,shot));
    await writeFile(frame,screen);
    const unique=new Map(),uses=[],texts=new Set();
    for(const [path,node,box,label] of rows){
      if(label)texts.add(label.replace(/\[\/?[^\]]*\]/g,'').trim());
      if(!path||box[2]<1||box[3]<1)continue;
      const asset=await extract(path);
      unique.set(asset.id,asset);
      uses.push({id:asset.id,path,node,box});
      if(!usage.has(asset.id))usage.set(asset.id,{asset,states:new Map()});
      const per=usage.get(asset.id).states;
      if(!per.has(title))per.set(title,[]);
      per.get(title).push(box);
    }
    const list=[...unique.values()];
    const info=group+' · Bản thử offline 5a46fddb\n'+list.length+' ảnh thành phần · '+prefix+'\n'+[...texts].filter(Boolean).join(' · ');
    await add(frame,'Screen_game',group,title,info);
    const sheet=resolve(target,prefix+'_Art.png');
    await contact(screen,list,sheet);
    await add(sheet,'UI_UX','Art theo màn · '+group,title,info+'\n\nTừ trái sang phải, từ trên xuống dưới\n'+list.map((a,j)=>(j+1)+'. '+a.name).join('\n'));
    manifest.scenes.push({prefix,title,key,feature,screen:rel(frame),sheet:rel(sheet),uses});
  }
  manifest.features.push({code,key,feature,count:i,assets:usage.size});
  for(const {asset,states} of usage.values()){
    const text=[group+' · '+asset.name, ...[...states].map(([s,boxes])=>s+' · '+boxes.map(([x,y,w,h])=>'('+x+', '+y+') '+w+'×'+h).join(' / ')), 'Vị trí tính từ góc trên trái màn 450 × 800 px. Khung có thể nằm dưới lớp phủ.',asset.source].join('\n');
    const file=resolve(base,asset.file);
    const previous=items.find(x=>x.path==='ica-export/'+asset.file);
    if(previous){
      documents[previous.doc].content+='\n\n'+text;
      continue;
    }
    await add(file,asset.kind,group,asset.name.replaceAll('_',' '),text,asset);
  }
  console.log(group,i,usage.size);
}
const idx=['# I_Ca · Art theo ngữ cảnh','', 'Bản Godot 5a46fddb · QA offline · 450 × 800 px','',
  'Mở mã màn để xem ảnh gốc hoặc chọn **Art** để xem các ảnh thành phần bên cạnh màn game. Cùng một ảnh có thể được dùng ở nhiều nơi.','',
  'Ảnh thành phần được tách từ tài nguyên 2D của các lớp đang bật, kể cả lớp nằm sau popup. Cảnh động, hiệu ứng và nhân vật ghép nhiều lớp có thể chỉ hiện đầy đủ trong ảnh toàn màn.',''];
for(const f of manifest.features){
  idx.push('## '+f.code+' · '+f.feature,'');
  for(const s of manifest.scenes.filter(x=>x.key===f.key)){
    const local=file=>file.replace(/^Thu_vien\//,'');
    idx.push('- ['+s.title+'](<'+local(s.screen)+'>) · [Art](<'+local(s.sheet)+'>)');
  }
  idx.push('');
}
if(!manifest.scenes.length)throw Error('No verified scenes');
await writeFile(resolve(library,'I_Ca.md'),idx.join('\n'));
await toJson(resolve(library,'Lien_ket.json'),manifest);
await toJson(resolve(base,'catalog-extra.json'),{items,documents});
console.log('Scenes',manifest.scenes.length,'assets',registry.size,'board',items.length);
