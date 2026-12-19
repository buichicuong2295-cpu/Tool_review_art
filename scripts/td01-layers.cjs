const fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process');
const inset=process.argv.includes('--inset');
const root=path.resolve(__dirname,'../work/ICA-5a46fddb'), dst=path.resolve(__dirname,inset?'../work/TD01/Can-le/layers':'../work/TD01/layers');
fs.mkdirSync(dst,{recursive:true});
if(require(path.join(root,'config_env.json')).ServerConnect!=='local')throw Error('offline only');
let test=fs.readFileSync(path.join(root,'tests/scene/demo_td01.gd'),'utf8');
if(inset){
  const nested=String.raw`
	# Bottom corners share a center, measured from the outer edge of each panel.
	const R_OUT := 26
	const GAP := 12
	const HEADER := 56
	var outer := Panel.new()
	info_box.self_modulate.a = 0
	info_box.add_child(outer)
	outer.name = "outer_panel"
	outer.position = Vector2(-17,0)
	outer.size = info_box.size + Vector2(32,0)
	var frame_style := StyleBoxFlat.new()
	frame_style.bg_color = Color("3659ba")
	frame_style.set_corner_radius_all(R_OUT)
	frame_style.set_border_width_all(2)
	frame_style.border_color = Color("72d5ff")
	frame_style.corner_detail = 16
	outer.add_theme_stylebox_override("panel",frame_style)
	var title: Label = tab.ui("_txtName")
	title.position = outer.position + Vector2(0,0)
	title.size = Vector2(outer.size.x,HEADER)
	title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	title.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	title.z_index = 7
	hint.position = outer.position + Vector2(GAP,HEADER)
	hint.size = outer.size - Vector2(GAP*2,HEADER+GAP)
`;
  test=test.replace(/\thint\.position = [^\n]+\n\thint\.size = [^\n]+/,nested)
    .replace('skin.set_corner_radius_all(15)','skin.set_corner_radius_all(R_OUT-GAP)\n\tskin.corner_detail = 16')
    .replace('[9,52,108]','[8,49,99]');
}
const capture=String.raw`
	print("TD_FONT ",font.resource_path," ",font.get_font_name())
	var bg := get_viewport().transparent_bg
	get_viewport().transparent_bg = true
	des.show()
	inv._tip.visible = true
	hint.name = "td01_hint"
	for j in range(3):
		hint.get_child(j).name = "line"+str(j)
	var buckets := {}
	var previous := {}
	for n in inv.find_children("*","CanvasItem",true,false):
		if not n.is_visible_in_tree():
			continue
		var p := str(n.get_path())
		var k := "bg"
		if inv._tip.is_ancestor_of(n) or inv._tip == n:
			k = "old_text" if n is Label else "old_frame"
		elif des.is_ancestor_of(n) or des == n:
			k = "description"
		elif "/td01_hint" in p:
			k = "hint" if n==hint else str(n.name)
		elif "/_imgBgBottom" in p:
			k = "nav"
		elif "/_title" in p:
			k = "title"
		elif "/_imgBgPreview" in p:
			k = "bg_preview"
		elif "/_pnlInfo" in p:
			k = "info"
			for key in ["_btnTry","_btnFindMore","_txtName","_imgIconBase","_imgIconBase/_imgIcon"]:
				if key in p:
					k = key.get_file()
		elif "/_tab/" in p:
			k = "grid"
			if "/item_" in p:
				k = "card_"+p.split("/item_")[1].split("/")[0]
				if "/_imageIcon" in p:
					k += "_icon"
				elif "/_btnAdd" in p:
					k += "_add"
				elif "/_frameNotAvailable" in p:
					k += "_cover"
				elif "/_frameAmount" in p:
					k += "_count"
				elif "/_textName" in p:
					k += "_label"
		if not buckets.has(k):
			buckets[k] = []
		buckets[k].append(n)
		previous[n] = n.self_modulate
		n.self_modulate.a = 0
	for k in buckets:
		for n in buckets[k]:
			n.self_modulate = previous[n]
		await get_tree().process_frame
		await _shot("part_"+k)
		for n in buckets[k]:
			n.self_modulate.a = 0
	for n in previous:
		n.self_modulate = previous[n]
	get_viewport().transparent_bg = bg
	inv._tip.visible = false
`;
const variant=inset?'layers_td01_inset':'layers_td01';
fs.writeFileSync(path.join(root,'tests/scene/'+variant+'.gd'),test.replace('hint.queue_free()',capture+'\n\thint.queue_free()'));
const r=spawnSync('E:/Ica/Gun_animation/godot/Godot_v4.7.2-stable_win64.exe',['--path',root,'--resolution','450x800','--disable-vsync','--fixed-fps','30','--audio-driver','Dummy','--log-file',path.join(dst,'game.log'),'res://tests/runner.tscn','--','res://tests/scene/'+variant+'.gd',dst.replaceAll('\\','/')],{cwd:root,timeout:120000,windowsHide:true,stdio:'ignore',env:{...process.env,RUNNER_WINDOW:'450x800'}});
console.log(r.status,fs.readFileSync(path.join(dst,'game.log'),'utf8').slice(-700));
