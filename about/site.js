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
  if(open)navLinks[0].focus({preventScroll:true})
}
menu.addEventListener('click',()=>setNav(!nav.classList.contains('shown')))
document.addEventListener('click',e=>{if(!menu.contains(e.target))setNav(false)})
document.addEventListener('keydown',e=>{
  if(e.key==='Escape' && nav.classList.contains('shown')){setNav(false);menu.focus()}
})
header.addEventListener('focusout',e=>{if(e.relatedTarget&&!header.contains(e.relatedTarget))setNav(false)})
function updateNav(){
  header.classList.toggle('raised',window.scrollY>6)
  const atEnd = scrollY>0 && scrollY+innerHeight>=document.documentElement.scrollHeight-2
  const active = atEnd?navLinks.at(-1):navLinks.filter(a=>$(a.hash).getBoundingClientRect().top<=Math.max(header.offsetHeight+50,innerHeight*.34)).at(-1)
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
    id:'silent-ad',group:'视频与动画',tag:'视频创作',art:'film',title:'9 秒折叠台灯开箱短片',
    clips:[
      ['xhs','产品短片的卖点','先把产品卖点拆成三个能拍出来的动作。'],
      ['bili','产品短片怎么切镜','建议先把产品卖点拆成三个能拍出来的动作。每个镜头只展示一个动作，切镜前留出半秒。'],
      ['wx','产品短片的字幕位置','不要让字幕挡住手和产品的接触位置。']
    ],
    steps:[
      ['选动作','0–3 秒展开灯臂，3–6 秒轻触点亮，6–9 秒旋钮调光。'],
      ['排镜头','每个近景留 2.5 秒做动作，最后半秒展示结果再切镜。'],
      ['静音验收','先遮住字幕试播。看清手的动作后，再把短字幕放到画面空处。']
    ],
    edit:'改成 6 秒',
    revision:{
      edit:'恢复 9 秒',title:'6 秒折叠台灯快剪',
      steps:[
        ['选动作','0–2 秒展开灯臂，2–4 秒轻触点亮，4–6 秒旋钮调光。'],
        ['排镜头','从手指接触灯具开始拍，动作压到 1.5 秒，留半秒看结果。'],
        ['静音验收','只留「展开」「点亮」「调光」三个短词，放在手部动作上方。']
      ],
      brief:'把折叠台灯开箱剪成 6 秒无声短片，给出精确到半秒的分镜。',
      prompts:['展开灯臂、触摸点亮、旋钮调光各占 2 秒。','每个近景从触碰开始，1.5 秒完成动作，停半秒再切。','每镜只放两个字的字幕，避开手与灯具的接触处。']
    },
    brief:'为折叠台灯写一条 9 秒的无声开箱短片分镜，标出每镜时长和结束画面。',
    prompts:['分三镜拍展开灯臂、触摸点亮和旋钮调光，每镜 3 秒。','每个近景只拍一个动作，切镜前停半秒。','标出字幕位置，避开手指与灯具的接触处。']
  },
  {
    id:'poster-series',group:'平面与品牌',tag:'平面设计',art:'poster',title:'「纸的旅行」系列展览海报',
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
    edit:'改成 9∶16',
    revision:{
      edit:'恢复 4∶5',title:'「纸的旅行」竖屏封面',
      steps:[
        ['搭母版','改用 1080 × 1920 画布。标题顶边距 240 像素，左右留白 96 像素。'],
        ['换主角','蓝色纸鹤、橙色纸船和绿色纸飞机各占一张，主体统一放在竖屏的中央。'],
        ['并排检查','在手机上预览三张封面，检查底部界面有没有遮住作品信息。']
      ],
      brief:'为「纸的旅行」设计三张 9∶16 手机封面，逐张描述画面。',
      prompts:['在 1080 × 1920 画布上统一标题位置，上边距 240、左右 96 像素。','三张图分别用蓝色纸鹤、橙色纸船和绿色纸飞机，主体居中。','叠加手机界面预览，确保底部信息清晰可读。']
    },
    brief:'为「纸的旅行」展览规划三张 4∶5 海报，逐张写出主题、构图和光线。',
    prompts:['固定米白纸纹和柔和侧光，上方四分之一排标题，左右各留白 8%。','主图分别用蓝色纸鹤、橙色纸船和绿色纸飞机，保持主体占比一致。','缩到手机宽度并排预览，检查标题可读性和对齐。']
  },
  {
    id:'relight-photo',group:'图像生成',tag:'图像生成',art:'photo',title:'把人像背景换成傍晚的草坡',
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
    edit:'换成雪地',
    revision:{
      edit:'换回草坡',title:'把人像背景换成清晨雪地',
      steps:[
        ['读原图','沿鼻影的反方向布置晨光，给下巴和衣摆补一点来自雪面的冷色反光。'],
        ['补接触阴影','鞋底压出两处浅凹，边缘加一点灰蓝短影，越远越淡。'],
        ['对照细节','把原图和雪景并排，保留五官和碎发，检查发梢有没有残留的旧背景色。']
      ],
      brief:'把全身人像的背景换成清晨雪地。',
      prompts:['按鼻影还原主光方向，用雪地的冷色反射轻微提亮下巴与衣摆。','在鞋底压出浅凹，添加近实远虚的灰蓝短影。','保持五官、发型和衣服纹理，去掉发梢残留的背景色。']
    },
    brief:'把全身人像的背景换成傍晚的草坡。',
    prompts:['根据原图鼻影确定光线方向，若鼻影向右下，则让阳光从左上方照入。','在鞋底补上贴地的短阴影，从近到远逐渐变淡、变柔。','保留五官、发型和服装纹理，去掉发丝边缘残留的旧背景色，不磨皮。']
  }
]
for(const item of examples){
  const raw=item.clips.map(([key,title,body],i)=>({title,body,url:'https://'+hosts[key]+'/shizhi-demo/'+i}))
  item.rows=InboxIO.parse(JSON.stringify(raw)).map((row,i)=>({...row,id:'demo-'+i,group:item.group}))
}

let current=0, revised=false, copyTimer
function selectExample(index){
  current=index
  revised=false
  const ex=examples[index]
  $$('[data-example]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.example===index)))
  $('#sources').innerHTML=ex.rows.map(r=>
    '<label class="note"><span class="source-name">'+logo(r.source)+platforms[r.source]+
    '<input type="checkbox" value="'+r.id+'" checked></span><span class="excerpt">'+r.body+'</span></label>').join('')
  renderPlan()
}
const selectionIDs=()=>new Set($$('#sources input:checked').map(box=>box.value))
function renderPlan(){
  const ex=examples[current]
  const plan=revised?ex.revision:ex
  const ids=selectionIDs()
  const rows=ex.rows.filter(r=>ids.has(r.id))
  const points=Supplements.collect(rows,[ex]).flatMap(g=>g.points)
  // In each public exercise, rows 0 and 1 share the first technique.
  // Row 1 adds its own technique. Row 2 provides the final one.
  const evidence=[[0,1],[1],[2]].map(group=>group.map(i=>ex.rows[i]).filter(r=>ids.has(r.id)))
  const steps=plan.steps.map(([action,body],i)=>{
    if(!evidence[i].length)return ''
    const source=evidence[i].map(r=>platforms[r.source]).join('、')
    return '<li><b>'+action+'</b>'+body+'<small>来自'+source+'</small></li>'
  }).join('')
  $('#toggleAll').textContent=ids.size===ex.rows.length?'取消全选':'全选'
  $('#compare').disabled=$('#copyPrompt').disabled=!ids.size
  $('.case-head .pic').className='pic '+ex.art
  $('.case-head .byline').textContent='已选 '+ids.size+' 条 · '+points.length+' 个要点'
  $('.case-head h3').textContent=plan.title
  $('#revise').disabled=!ids.size
  $('#revise span').textContent=plan.edit
  $('#lesson').innerHTML=(steps?'<ol class="steps">'+steps+'</ol>':'<p class="empty">勾选一条收藏，看看它如何变成具体的创作步骤。</p>')
  $('#prompt').textContent=steps?plan.brief+plan.prompts.filter((_,i)=>evidence[i].length).join(''):'选好材料后，这里会显示对应的提示词。'
  $('#copyPrompt span').textContent='复制提示词'
  clearTimeout(copyTimer)
}
$('#sources').addEventListener('change',renderPlan)
$('#revise').addEventListener('click',()=>{
  revised=!revised
  renderPlan()
})
$('#toggleAll').addEventListener('click',()=>{
  const all=$$('#sources input')
  const reselect=selectionIDs().size<all.length
  all.forEach(box=>{box.checked=reselect})
  renderPlan()
})
$$('[data-example]').forEach(b=>b.addEventListener('click',()=>selectExample(+b.dataset.example)))
$('#copyPrompt').addEventListener('click',async()=>{
  const label=$('#copyPrompt span'), content=$('#prompt').textContent
  try {
    await navigator.clipboard.writeText(content)
    if(content!==$('#prompt').textContent)return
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
const nextLabels=['提炼所选内容','看每日重点','看时效筛选','看创作方案']
let stage, picked, interest, mode
function openDemo(step,selected){
  picked=selected??new Set(examples[current].rows.map(r=>r.id))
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
      '<p class="notice">隐藏的收藏仍可找回。星标和笔记能防止自动隐藏。待核实和已隐藏的内容不进简报。</p>')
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
  const now=new Date()
  const today=new Date(now.getTime()-now.getTimezoneOffset()*60000).toISOString().slice(0,10)
  const sorted=Studio.daily(candidates,today,{interests:[examples[interest].group],limit:3})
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
$('#compare').addEventListener('click',()=>openDemo(1,selectionIDs()))
$('.close').addEventListener('click',()=>dialog.close())
prev.addEventListener('click',()=>showStep(stage-1))
next.addEventListener('click',()=>{
  if(stage<3){showStep(stage+1);return}
  dialog.close()
  if(interest!==current)selectExample(interest)
  else{
    for(const box of $$('#sources input'))box.checked=picked.has(box.value)
    renderPlan()
  }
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
