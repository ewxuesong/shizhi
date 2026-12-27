'use strict'
const $ = s => document.querySelector(s)
const $$ = s => [...document.querySelectorAll(s)]
const icon = id => '<svg class="ico" aria-hidden="true"><use href="#'+id+'"/></svg>'
const platforms = {bili:'B 站',xhs:'小红书',wx:'微信公众号',x:'X'}
const hosts = {bili:'b23.tv',xhs:'xiaohongshu.com',wx:'mp.weixin.qq.com',x:'x.com'}
const logo = key => '<svg aria-hidden="true"><use href="#'+key+'"/></svg>'
const header = $('header'), menu = $('.menu'), nav = $('#nav')
const navLinks = $$('nav a')
function setNav(open){
  menu.setAttribute('aria-expanded',String(open))
  menu.setAttribute('aria-label',open?'收起导航':'展开导航')
  nav.classList.toggle('shown',open)
}
menu.addEventListener('click',()=>setNav(!nav.classList.contains('shown')))
document.addEventListener('click',e=>{if(!menu.contains(e.target))setNav(false)})
document.addEventListener('keydown',e=>{
  if(e.key==='Escape' && nav.classList.contains('shown')){setNav(false);menu.focus()}
})
header.addEventListener('focusout',e=>{if(e.relatedTarget&&!header.contains(e.relatedTarget))setNav(false)})
function updateNav(){
  header.classList.toggle('raised',window.scrollY>6)
  const atEnd = scrollY+innerHeight>=document.documentElement.scrollHeight-2
  const active = atEnd?navLinks.at(-1):navLinks.filter(a=>$(a.hash).getBoundingClientRect().top<=header.offsetHeight+50).at(-1)
  navLinks.forEach(a=>{
    if(a===active)a.setAttribute('aria-current','location')
    else a.removeAttribute('aria-current')
  })
}
window.addEventListener('scroll',updateNav,{passive:true})
window.addEventListener('resize',updateNav)


// Fictional inputs and independently written exercises. No private content or API requests.
const examples = [
  {
    id:'silent-ad',group:'视频与动画',tag:'视频创作',art:'film',title:'让一条开箱短片静音也能看懂',
    clips:[
      ['xhs','产品短片的卖点','先把产品卖点拆成三个能拍出来的动作。'],
      ['bili','产品短片怎么切镜','建议先把产品卖点拆成三个能拍出来的动作。每个镜头只展示一个动作，切镜前留出半秒。'],
      ['wx','产品短片的字幕位置','不要让字幕挡住手和产品的接触位置。']
    ],
    steps:[
      ['选动作','以折叠台灯为例，依次拍打开灯臂、轻触开关、旋转调光。'],
      ['排镜头','每个动作给一个近景，在结果出现后停半秒再切镜。'],
      ['静音验收','先遮住字幕试播。看清手的动作后，再把短字幕放到画面空处。']
    ],
    prompt:'为折叠台灯设计一条 9 秒无声开箱短片。用三个近景分别展示展开、点亮、调光。逐镜写出时长、手部动作、结束画面和字幕位置。每次切镜前保留半秒静止画面。'
  },
  {
    id:'poster-series',group:'平面与品牌',tag:'平面设计',art:'poster',title:'用一个版式做出三张系列海报',
    clips:[
      ['bili','系列海报的网格','先固定标题位置和四周留白。'],
      ['xhs','展览海报的配色','建议先固定标题位置和四周留白。每张图只换一个主色和一种主体。'],
      ['x','系列海报预览','缩成手机缩略图，检查标题是否依然清晰。']
    ],
    steps:[
      ['搭母版','用 4∶5 画布，上方四分之一留给标题，左右各留 8% 空白。'],
      ['换主角','依次用纸鹤、纸船和纸飞机做主图，分别配蓝、橙、绿三种主色。'],
      ['并排检查','把三张图缩到手机宽度，核对标题基线、视觉重心和边距。']
    ],
    prompt:'为「纸的旅行」展览规划三张 4∶5 系列海报。固定米白纸纹、柔和侧光和主图占比，顶部四分之一留空排标题。分别用蓝色纸鹤、橙色纸船和绿色纸飞机做主体，逐张给出构图和光线说明。'
  },
  {
    id:'relight-photo',group:'图像生成',tag:'图像生成',art:'photo',title:'给人像换背景，先把光线对齐',
    clips:[
      ['wx','人像换背景的光向','先看鼻影方向，确认主光从哪边来。'],
      ['x','换背景后的接触阴影','建议先看鼻影方向，确认主光从哪边来。脚底应有贴地的短阴影，向远处逐渐变淡。'],
      ['xhs','户外人像的光影匹配','不要改动人物的五官和发型。']
    ],
    steps:[
      ['读原图','鼻影向右下方时，把新场景的主光安排在左上方。'],
      ['补接触阴影','只处理鞋底和地面相接的位置，让阴影从近处的实边过渡到远处的虚边。'],
      ['对照细节','切回原图检查五官、发丝边缘和衣服纹理，去掉残留的背景色边。']
    ],
    prompt:'保留原人物的五官、姿势、发型和服装纹理。把背景替换成傍晚的草坡，光源从左上方照入，方向与原图一致。在鞋底添加自然的接触阴影，减弱发丝边缘的旧背景色，不磨皮。'
  }
]
for(const item of examples){
  const raw=item.clips.map(([key,title,body],i)=>({title,body,url:'https://'+hosts[key]+'/shizhi-demo/'+i}))
  item.rows=InboxIO.parse(JSON.stringify(raw)).map((row,i)=>({...row,id:'demo-'+i,group:item.group}))
}

let current=0, copyTimer
function selectExample(index){
  current=index
  const ex=examples[index]
  $$('[data-example]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.example===index)))
  $('#sources').innerHTML=ex.rows.map(r=>'<div class="note"><div class="source-name">'+logo(r.source)+platforms[r.source]+'</div><p>'+r.body+'</p></div>').join('')
  $('#lesson').innerHTML='<div class="case-head"><div class="pic '+ex.art+'"></div><div><span class="byline">创作手册 · '+ex.tag+'</span><h3>'+ex.title+'</h3></div></div><ol class="steps">'+ex.steps.map(([action,body])=>'<li><b>'+action+'</b>'+body+'</li>').join('')+'</ol>'
  $('#prompt').textContent=ex.prompt
  $('#copyPrompt span').textContent='复制提示词'
  clearTimeout(copyTimer)
}
$$('[data-example]').forEach(b=>b.addEventListener('click',()=>selectExample(+b.dataset.example)))
$('#copyPrompt').addEventListener('click',async()=>{
  const label=$('#copyPrompt span'), id=current
  try {
    await navigator.clipboard.writeText(examples[id].prompt)
    if(id!==current)return
    label.textContent='已复制'
  }catch{
    const range=document.createRange()
    range.selectNodeContents($('#prompt'))
    const selection=window.getSelection()
    selection.removeAllRanges()
    selection.addRange(range)
    label.textContent='已选中，请手动复制'
  }
  clearTimeout(copyTimer)
  copyTimer=setTimeout(()=>{label.textContent='复制提示词'},2600)
})
selectExample(0)
updateNav()

// Each operation runs in memory, with the same rules as the personal workspace.
const dialog=$('dialog'), demo=$('#demo'), next=$('#next'), prev=$('#prev')
const titles=['跨平台归集','同类内容提炼','每日重点','时效筛选']
const nextLabels=['提炼所选内容','看每日重点','看时效筛选','试读创作手册']
let stage, picked, interest, mode
function openDemo(step){
  picked=new Set(examples[current].rows.map(r=>r.id))
  interest=current
  mode='auto'
  showStep(step)
  dialog.showModal()
  $('#demo-heading').focus({preventScroll:true})
}
function demoBody(description,content){
  demo.innerHTML='<h2 id="demo-heading" tabindex="-1">'+titles[stage]+'</h2><p class="summary">'+description+'</p>'+content
}
function updatePicked(){
  $('#selected').textContent='已选 '+picked.size+' 条'
  next.disabled=!picked.size
}
function showStep(index){
  const ex=examples[current]
  stage=index
  prev.disabled=stage===0
  next.disabled=false
  next.innerHTML=nextLabels[stage]+icon('right')
  $('#counter').textContent=(stage+1)+' / '+titles.length
  if(stage===0){
    demoBody('粘贴分享文字，或批量导入收藏文件。拾知会识别来源，供你预览和挑选。',
      '<div class="minibar"><b>'+ex.tag+'示例</b><span aria-live="polite" id="selected"></span></div>'+
      '<div class="sample">'+ex.rows.map(r=>'<label class="source-row">'+logo(r.source)+'<span>'+platforms[r.source]+' · '+r.title+'<small>'+r.body+'</small></span><input type="checkbox" value="'+r.id+'" '+(picked.has(r.id)?'checked':'')+'></label>').join('')+'</div>'+
      '<p class="notice">试着取消一条收藏，再看提炼结果。演示材料只在当前页面使用。</p>')
    updatePicked()
  }else if(stage===1){
    const rows=ex.rows.filter(r=>picked.has(r.id))
    const groups=Supplements.collect(rows,[ex])
    const points=groups.flatMap(g=>g.points)
    const rawCount=rows.reduce((count,r)=>count+r.body.split('。').filter(Boolean).length,0)
    demoBody('围绕「'+ex.title+'」这个任务，从材料中找出关键句。相似的说法只保留一条，涉及不同数字或否定条件的内容分开保留。',
      '<div class="minibar"><b>'+rows.length+' 条收藏，'+rawCount+' 句话 → '+points.length+' 个要点</b><button class="link" data-back>重选材料</button></div>'+
      '<div class="sample">'+points.map(([type,content])=>'<div class="point"><b>'+type+'</b>'+content+'</div>').join('')+'</div>'+
      '<p class="notice">'+(rawCount>points.length?'前两条收藏中重复的建议只出现了一次。':'所选文字没有重复观点。')+'这些要点可以补充到对应手册中。</p>')
  }else if(stage===2){
    demoBody('换个关注方向，看看今天的首选如何变化。拾知还会参考已读、星标和最近两天的推荐记录。',
      controls(examples.map(x=>x.tag),interest,'关注方向')+'<div class="sample" aria-live="polite"></div>'+
      '<p class="notice">这里用三篇示例演示排序。工作台每天最多可选 3、5、8 或 10 条。</p>')
    rank()
  }else{
    demoBody('标题和收藏时间能提示哪些内容可能过时。比较两种模式，看看限时体验、安装教程和构图方法分别会怎样处理。',
      controls(['自动隐藏','仅加标签'],mode==='auto'?0:1,'时效模式')+'<div class="sample" aria-live="polite"></div>'+
      '<p class="notice">隐藏的收藏仍可找回。有星标或笔记的内容会保留在列表中，待核实和已隐藏的内容不进简报。</p>')
    age()
  }
  dialog.scrollTop=0
  if(dialog.open)$('#demo-heading').focus({preventScroll:true})
}
function controls(names,index,title){
  return '<div class="toolset" role="group" aria-label="'+title+'">'+names.map((name,i)=>'<button aria-pressed="'+(index===i)+'" data-option="'+i+'">'+name+'</button>').join('')+'</div>'
}
function rank(){
  const candidates=examples.map(ex=>({...ex,extraIDs:[]}))
  const sorted=Studio.daily(candidates,new Date().toISOString().slice(0,10),{interests:[examples[interest].group],limit:3})
  $('#demo .sample').innerHTML=sorted.map((g,i)=>'<div class="daily-row"><div class="pic '+g.art+'"></div><div><strong>'+g.title+'</strong><small>'+g.tag+(i===0?' · 优先关注':'')+'</small></div></div>').join('')
}
function age(){
  const samples=[
    ['AI 视频工具限时体验',38,'限时体验可能已经结束'],
    ['图像模型安装教程',201,'安装环境可能已改变'],
    ['镜头构图的留白技巧',400,'通用创作方法，不受天数限制']
  ]
  const date=new Date()
  $('#demo .sample').innerHTML=samples.map(([title,days,reason])=>{
    const savedAt=new Date(date.getTime()-days*86400000)
    const result=Timeliness.evaluate({title,savedAt},{date,mode})
    const labels={hidden:'已隐藏',check:'待核实',normal:'保留'}
    return '<div class="age-row"><div><strong>'+title+'</strong><small>'+days+' 天前 · '+reason+'</small></div><span class="status '+result.status+'">'+labels[result.status]+'</span></div>'
  }).join('')
}
$$('[data-stage]').forEach(button=>button.addEventListener('click',()=>openDemo(+button.dataset.stage)))
$('#compare').addEventListener('click',()=>openDemo(1))
$('.close').addEventListener('click',()=>dialog.close())
prev.addEventListener('click',()=>showStep(stage-1))
next.addEventListener('click',()=>{
  if(stage<3){showStep(stage+1);return}
  dialog.close()
  selectExample(interest)
  location.hash='cases'
  $('#cases').scrollIntoView()
  $('[data-example="'+interest+'"]').focus({preventScroll:true})
})
demo.addEventListener('change',e=>{
  if(!e.target.matches('input'))return
  if(e.target.checked)picked.add(e.target.value)
  else picked.delete(e.target.value)
  updatePicked()
})
demo.addEventListener('click',e=>{
  if(e.target.closest('[data-back]')){showStep(0);return}
  const option=e.target.closest('[data-option]')
  if(!option)return
  $$('#demo [data-option]').forEach(b=>b.setAttribute('aria-pressed',String(option===b)))
  if(stage===2){interest=+option.dataset.option;rank()}
  if(stage===3){mode=+option.dataset.option?'label':'auto';age()}
})
dialog.addEventListener('click',e=>{
  if(e.target!==dialog)return
  const r=dialog.getBoundingClientRect()
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()
})
