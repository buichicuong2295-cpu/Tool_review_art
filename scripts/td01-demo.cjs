const fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process');
const root=path.resolve(__dirname,'../work/ICA-5a46fddb');
const dst=path.resolve(__dirname,'../work/TD01');
fs.mkdirSync(dst,{recursive:true});
if(require(path.join(root,'config_env.json')).ServerConnect!=='local')throw Error('offline only');
const test=fs.readFileSync(path.join(root,'tests/scene/test_inventory.gd'),'utf8');
const point='await _shot("inventory_tip")';
if(!test.includes(point))throw Error('Test changed');
const demo=String.raw`
	inv._tip.visible = false
	await _shot("closed")
	var info_box: Control = tab.ui("_imgBaseInfo")
	var des: Control = tab.ui("_scrollViewDes")
	des.hide()
	var hint := Panel.new()
	info_box.add_child(hint)
	hint.z_index = 8
	hint.position = Vector2(3,57)
	hint.size = Vector2(info_box.size.x-6,info_box.size.y-61)
	var skin := StyleBoxFlat.new()
	skin.bg_color = Color("133d72")
	skin.set_corner_radius_all(15)
	skin.border_color = Color("65e3ff")
	skin.set_border_width_all(2)
	hint.add_theme_stylebox_override("panel",skin)
	var font = (tab.ui("_txtName") as Label).label_settings.font
	for i in range(3):
		var label := Label.new()
		label.add_theme_font_override("font",font)
		label.add_theme_font_size_override("font_size",[24,22,19][i])
		label.add_theme_color_override("font_color",[Color("ffed71"),Color.WHITE,Color("a6edff")][i])
		label.text = ["Cách nhận","Chỉ có trong sự kiện đặc biệt.","Chạm để xem lại mô tả"][i]
		label.position = Vector2(7,[9,52,108][i])
		label.size = Vector2(hint.size.x-14,[34,40,30][i])
		label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		label.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
		hint.add_child(label)
	await get_tree().process_frame
	await _shot("open")
	hint.queue_free()
	des.show()
	await get_tree().process_frame
	await _shot("restored")
`;
fs.writeFileSync(path.join(root,'tests/scene/demo_td01.gd'),test.replace(point,point+demo));
const r=spawnSync('E:/Ica/Gun_animation/godot/Godot_v4.7.2-stable_win64.exe',['--path',root,'--resolution','450x800','--disable-vsync','--fixed-fps','30','--audio-driver','Dummy','--log-file',path.join(dst,'game.log'),'res://tests/runner.tscn','--','res://tests/scene/demo_td01.gd',dst.replaceAll('\\','/')],{cwd:root,timeout:50000,windowsHide:true,stdio:'ignore',env:{...process.env,RUNNER_WINDOW:'450x800'}});
console.log(r.status,r.error,fs.readFileSync(path.join(dst,'game.log'),'utf8').slice(-550));
if(r.status!==0)process.exit(1);
console.log('Restored',fs.readFileSync(path.join(dst,'closed.png')).equals(fs.readFileSync(path.join(dst,'restored.png'))));
