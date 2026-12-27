// Local brief routing. No network, storage, clock or global workspace dependency.
const normal = s => String(s ?? '').normalize('NFKC').toLowerCase().replace(/[\p{P}\p{S}\s]/gu,'')
const clean = (s,n=140) => Array.from(String(s ?? '').replace(/\s+/g,' ').trim()).slice(0,n).join('')
const task = (name,detail,guideId='') => ({name,detail,guideId})
const lookup = {
  'silent-ad': /产品短片|产品广告|卖点|短片广告|开箱|产品片|广告片|宣传片|商品视频|带货/,
  'script-shots': /脚本|对白|对话|分镜|故事板|镜头表|机位|短剧/,
  'camera-flight': /运镜|推镜|推进镜头|电影感镜头|图生视频|单图动画|镜头运动|让.{0,8}动起来|首尾帧/,
  'match-cut': /动作匹配|匹配剪辑|转场|卡点|matchcut|无缝衔接/,
  'narrate-demo': /口播|配音|录屏|字幕|旁白|音画同步/,
  'jump-weight': /动作僵硬|起跳|落地感|跳跃|动作张力|重量感/,
  'editorial-grid': /网格|排版|版式|海报|主视觉|封面/,
  'poster-series': /系列海报|一组海报|系列感|海报套系/,
  'color-script': /配色|色卡|调色|色彩|主色|色板|撞色/,
  'brand-directions': /品牌|标志设计|logo|视觉提案/,
  'product-gallery': /主图|产品图|电商图|详情页|商品图|电商套图|产品套图/,
  'material-type': /立体字|字效|字体|标题字|艺术字|材质字/,
  'lineart-color': /线稿|上色|描线|高清修复/,
  'relight-photo': /换.{0,4}背景|抠图|光影|布光|打光|光向|接触阴影|重绘背景|换场景/,
  'local-edit': /局部|重绘|蒙版|修图|只改|只替换|修补|移除|擦除/,
  'character-wardrobe': /换装|换姿势|换衣|同一.{0,2}角色|人物一致|角色一致|脸不变|变脸/,
  'photo-cutout': /街景|复古插画|转绘|照片转插画/,
  'icon-family': /图标|icons?/,
  'clay-set': /黏土|粘土|软陶|黏土图标/,
  'character-turn': /公仔|手办|三视图|盲盒|玩偶|正侧背|2d转3d/,
  'render-pilot': /样片|渲染耗时|工时|渲染时间|渲染预算/,
  'motion-handoff': /交互动效|滚动|微交互|缓动|动效|网页动画|视差滚动/,
  'search-transition': /一镜到底|搜索框|界面转场/,
  'glass-ui': /磨砂玻璃|毛玻璃|玻璃拟态|玻璃效果/,
  'component-spec': /设计标注|组件标注|标尺寸|工程图|标注图/,
  'figma-components': /组件|设计系统|figma|自动布局|主题切换|设计变量/,
  'brief-state': /状态设计|交互状态|表单|空状态|需求文档|验收用例/,
  'design-briefing': /每日灵感|灵感简报|设计调研|整理灵感|设计日报/,
  'prompt-builder': /提示词模板|生图提示词|提示词表单|复用提示词|批量生图/,
  'agent-team': /智能体|多agent|agent协作|多人协作/,
  'model-test': /模型评测|lora|模型对比|对照测试/
}

function chineseNumber(s){
  if(!s)return 0
  if(/^\d/.test(s))return Number(s)
  const digit = x => x==='两'?2:'零一二三四五六七八九'.indexOf(x)
  const [hi,lo]=s.split('十')
  return lo==null?digit(hi):(hi?digit(hi):1)*10+(lo?digit(lo):0)
}

function measures(brief){
  const q=brief.normalize('NFKC').toLowerCase()
  const time=q.match(/(\d+(?:\.\d+)?|[一二三四五六七八九两十]{1,3})\s*(分钟?半|分钟?\s*\d+\s*秒|分钟|秒钟?|s\b|min\b)/)
  const transition=q.match(/(\d{1,4})\s*(?:毫秒|ms\b)/)
  const seconds=time?chineseNumber(time[1])*(/^分|min/.test(time[2])?60:1)+(/半/.test(time[2])?30:Number(time[2].match(/\d+/)?.[0]||0)):0
  const duration=seconds>0&&seconds<=86400?seconds:0
  const ratio=q.match(/\b([1-9]\d{0,3})\s*[:∶比x×]\s*([1-9]\d{0,3})\b/)
  const platform=q.match(/小红书|抖音|视频号|b\s*站|哔哩哔哩|bilibili|公众号|youtube|tiktok|instagram/i)?.[0]||''
  const aspect=ratio?ratio[1]+(+ratio[1]>99||+ratio[2]>99?'×':':')+ratio[2]:
    /横版|横屏|宽屏/.test(q)?'16:9':/竖版|竖屏/.test(q)?'9:16':/正方形|方图/.test(q)?'1:1':''
  const framing=aspect||(/b\s*站|哔哩|bilibili|youtube/i.test(platform)||!platform&&/风景|横幅|全景/.test(q)?'16:9':'9:16')
  return {duration,framing,aspect,transition:transition?transition[1]+' 毫秒':duration?duration+' 秒':'240 毫秒'}
}

// These are proposed timings. Last boundaries always end on the requested duration.
function intervals(total,fractions){
  const ends=[0,...fractions.map(f=>Number((total*f).toFixed(total>=10?0:2))),total]
  return ends.slice(1).map((end,i)=>ends[i]+'–'+end+' 秒')
}

function videoPlan(key,q,v){
  const shot=key==='camera-flight', cut=key==='match-cut', voice=key==='narrate-demo'
  const story=key==='script-shots'
  const d=v.duration||(shot||cut?6:15)
  const [a,b,c]=intervals(d,shot?[.2,.8]:cut?[.4,.6]:[.2,.75])
  const spec=(v.duration?'':'先试 ')+d+' 秒，'+(v.aspect?'':'建议 ')+v.framing+' 画幅。'
  const silent=/无声|静音|无配音/.test(q)
  const captions=/无字幕|不要字幕|不加字幕|纯画面/.test(q)
  const notes=(silent?'不要配音。':'')+(captions?'不要字幕，靠动作传达信息。':'给字幕留出空间，避免遮挡动作主体。')
  const finish='逐镜写出起止秒数、景别、主体动作和转场，所有镜头时长相加必须等于 '+d+' 秒。'+notes
  if(shot){
    const move=/拉远|拉镜|后退/.test(q)?'缓慢后拉，逐步交代环境':/向左|左移/.test(q)?'向左横移，前景向右滑过':/向右|右移/.test(q)?'向右横移，前景向左滑过':/环绕/.test(q)?'小角度环绕，保持主体居中':'缓慢向主体推进'
    return {
    title:'给静帧设计一段镜头运动',
    intro:spec+'先确定镜头的落点，只让一件事牵引视线。',
    tasks:[
      task('标出三层空间',a+'建立画面。圈出最近的遮挡物、主角和最远的轮廓，锁住地平线与主体外形。',key),
      task('让远近拉开差距',b+move+'。近景位移最明显，远景几乎不动。用首尾帧检查主体是否变形。',key),
      task('收住镜头',c+'逐渐减速，让主体停在选好的位置。对照首帧检查边缘拉伸和背景闪烁。',key)
    ],
    instruction:'以参考图为首帧生成 '+d+' 秒、'+v.framing+' 的单镜头视频。'+a+'保持初始构图并缓慢启动，'+b+move+'。前景移动较快，中景缓移，远景几乎静止。'+c+'平滑减速至定格。全程保持地平线水平、主体轮廓和光向稳定，避免形变、闪烁、切镜和画面露边。'+notes,
    direct:true
    }
  }
  if(cut)return {
    title:'把前后两镜接成一个动作',
    intro:spec+'先在两段素材里找一个轮廓和运动方向相近的瞬间。',
    tasks:[
      task('固定视觉锚点',a+'建立起始镜头，在监视器上标出主体的位置、大小和运动方向。',key),
      task('对齐切点',b+'叠放两镜的匹配帧，调整位置与速度，在轮廓最接近时切换。',key),
      task('单帧检查反跳',c+'沿原方向完成动作。来回拖动切点前后几帧，去掉重复姿势和方向突变。',key)
    ],
    instruction:'列出前后两镜的锚点、运动轨迹、剪切瞬间和试剪检查表。'+finish
  }
  if(voice)return {
    title:'让讲解跟得上画面',
    intro:spec+'先用样片测语速，把动作发生的时刻作为讲解的基准。',
    tasks:[
      task('先展示变化',a+'并排展示操作前后，开场只提出一个观众能看懂的问题。',key),
      task('把解释落到动作上',b+'每次只演示一个操作。在关键动作完成时给出对应说明，留出观察时间。',key),
      task('回看是否能跟做',c+'停在结果页，指出成功标记。试播一遍，删掉画面已经说清的重复解释。',key)
    ],
    instruction:'制作一份演示时间表，逐段列出画面、操作、说明和停顿，避免讲解抢在画面之前。'+finish
  }
  if(story)return {
    title:'把脚本拆成可拍的连续镜头',
    intro:spec+'先写镜头结束时观众知道了什么，再决定景别。',
    tasks:[
      task('交代人物和位置',a+'用一个全景交代空间关系，标出主角朝向和关键道具位置。',key),
      task('用动作替代解释',b+'将最重要的信息拆成动作与反应，同一动作前后保持视线和道具连续。',key),
      task('把变化拍清楚',c+'用近景交代结果，拼接上一镜尾帧和这一镜首帧，检查是否跳轴。','match-cut')
    ],
    instruction:'给出可拍摄的分镜表，标出每镜首帧、末帧及衔接方式。没有提供完整对白时请标出待补台词。'+finish
  }
  const scene=/咖啡|拿铁|美式|冻饮|奶茶|饮料|果汁/.test(q)?
    ['贴近杯口拍摄，侧逆光勾出杯沿，杯子在画面中下部。','沿杯壁缓缓倒入饮品，用近景拍液面升高与涟漪扩散。','等液面平静，手将杯子轻移至产品旁，镜头停稳。']:
    /口红|唇膏|护肤|面霜|精华/.test(q)?
    ['从瓶盖和手指接触的细节开始，给出打开包装的动作。','侧光微距捕捉少量产品在手背上推开的过程，保留真实纹理。','保留手背上的质地，焦点移回包装正面。']:
    ['拍清使用前的情境，第一帧让手与物体同时入画。','用近景展示一次完整的使用动作，再接同角度的结果镜头。','并排展示产品和使用结果，保持包装正面清晰。']
  return {
    title:'把一个卖点拍成一条短片',
    intro:spec+'先找一个能直接拍到的变化，围绕它设计开头、演示和收尾。',
    tasks:[
      task('拍一个开场细节',a+scene[0],'script-shots'),
      task('让卖点看得见',b+scene[1]+'动作最关键的瞬间不要切走。','silent-ad'),
      task('留住产品印象',c+scene[2]+'静音回看，检查主角是否突出。','silent-ad')
    ],
    instruction:'制作 '+d+' 秒、'+v.framing+' 的产品短片。'+a+scene[0]+b+scene[1]+c+scene[2]+'全程保持产品造型、包装文字和光线方向一致，不虚构功效或品牌标识。'+notes,
    direct:true
  }
}

function staticPlan(key,q,v){
  const frame=v.aspect?'画布用 '+v.aspect+'。':/小红书/.test(q)?'可先用 3:4 竖版。':''
  const festival=/音乐节|演唱会|音乐会/.test(q)
  if(['editorial-grid','poster-series'].includes(key))return {
    title:key==='poster-series'?'用一张母版统一系列海报':'把海报排出清楚的阅读顺序',
    intro:frame+'先看缩略图。第一眼读到什么，比用了几种字体更值得先决定。',
    tasks:[
      task('划出版心','四边先留约 8% 空白，画四栏网格，把主图和标题分别贴齐一条栏线。','editorial-grid'),
      task('只留一个视觉焦点',festival?'先放大活动名，再排日期和场地。艺人名单用两种字重区分，保留一条共同基线。':'优先放大主标题或主体图形，辅助信息退到次级。试着遮掉装饰，确认主旨仍然清楚。','color-script'),
      task('验证版式能否复用','替换一张构图差异大的主图，保留网格、字号和对齐。缩到手机宽度，检查标题是否依然醒目。','poster-series')
    ],
    instruction:'生成'+(key==='poster-series'?'一组':'一张')+'适合后期排字的海报主图。'+frame+'按四栏网格构图，四边预留约 8% 安全区。主体放在右下，轮廓干净，视觉重心偏下。'+(festival?'用舞台轮廓和光束表现节拍，底部留出演出日期和场地的位置。':'')+'左上约三分之一保留低对比背景用于标题。用一种强调色突出主体，控制装饰密度。不要生成文字、水印或边框。'+(key==='poster-series'?'各张沿用同样的留白和主体比例，只更换主图。':''),
    direct:true
  }
  if(key==='icon-family'&&!/3d|三维/.test(q))return {
    title:'让一套图标共用同一套规则',
    intro:'先画一个圆形和一个方形图标，用它们确定整组图标的视觉重量。',
    tasks:[
      task('固定画布','以 24 × 24 像素为起点，四边留出 2 像素，主轮廓贴齐像素网格。',key),
      task('统一线条','先用 2 像素描边，固定端点与转角样式。把圆形略放大，与方形比较视觉重量。',key),
      task('缩小检查','在真实按钮里逐个查看，优先去掉挤在一起的细线，再调整图标之间的留白。',key)
    ],
    instruction:'生成一套单色矢量图标，使用 24 × 24 画布、2 像素描边、统一的圆角和端点。每个图标只保留一个清楚的主轮廓。逐个输出独立的 SVG 代码。',direct:true
  }
  if(['clay-set','icon-family','character-turn','render-pilot'].includes(key))return {
    title:'把三维造型做成统一的一组',
    intro:'先完成一个样件，锁定尺度、材质和光源后再扩展。',
    tasks:[
      task('从剪影开始','用方块、圆柱和球体搭出大轮廓。关掉材质预览，缩小后检查主体是否可辨。',key),
      task('做出统一质感','设定基准圆角和粗糙度，先用灰色材质试一盏主灯和一盏补光。记录相机角度。','clay-set'),
      task('换一个样件复测','保持相机、灯光和接地阴影不变，替换第二个主体。把两张预览并排比较尺度与边缘。','icon-family')
    ],
    instruction:'制作统一的三维样件。'+frame+'从略微俯视的四分之三视角拍摄，主体占画面约 75%。'+(/黏土|粘土|软陶/.test(q)?'使用哑光软陶材质，保留轻微手作纹理。':'保留主体材质，避免过度锐化。')+'圆角半径一致，左前方设置大面积柔光，右侧弱补光，底部保留短而柔和的接地阴影。背景干净，同组样件的视角、尺度与灯光固定。',
    direct:true
  }
  if(['glass-ui','figma-components','brief-state','component-spec','motion-handoff','search-transition'].includes(key)) {
    const motion=key==='motion-handoff'||key==='search-transition'
    const glass=key==='glass-ui'
    return {
      title:motion?'把交互动效写成可复现的状态':'从一个场景验证组件可用性',
      intro:motion?'先做一个触发动作的原型，验证信息的去向和返回路径。':'先用主操作和最难读的内容搭一屏，检查极端状态。',
      tasks:[
        task('写清操作前后','用两张静帧展示起点和结果，标记用户操作、内容变化以及焦点应该停留的位置。','brief-state'),
        task(motion?'拆出运动轨迹':glass?'分离玻璃与内容':'建立可变组件',motion?'把位移、缩放和透明度分开记录，先试 '+v.transition+'，反复切换验证中途打断。':glass?'只模糊背景层，先试 16 像素模糊和 65% 不透明度的底色。在浅色和高细节图片前对照，确保文字与按钮边界清楚。':'将字色、间距和圆角设为共用变量，用真实长文本检查换行和边界。',key),
        task('试一次异常路径',motion?'在动画未结束时再次点击，确认只触发一次。关闭动效后，最终状态仍需可辨。':'模拟加载失败、空内容和长标题。键盘操作一次，确认焦点可见且能返回或重试。','component-spec')
      ],
      instruction:'请给出交互规格表，逐项写明触发条件、视觉反馈、恢复路径和验收办法。'+(motion?'标出起止属性、时长、缓动和减少动态效果时的替代方案。':'同时给出移动端、键盘操作和失败重试的表现。')
    }
  }
  if(['local-edit','relight-photo','character-wardrobe','lineart-color','photo-cutout'].includes(key))return {
    title:'让改图前后的变化可控',
    intro:frame+'准备原图和目标参考，先列出必须保留的细节，再限制可改区域。',
    tasks:[
      task('固定原图特征','标出主体轮廓、视角、色温和纹理。保留一张原始尺寸的对照图。','local-edit'),
      task('单独处理变化',key==='relight-photo'?'根据鼻影或物体投影判断原图光向。让新背景主光与它一致，在接触面补上短阴影。':'只选择需要变化的区域，沿轮廓留一圈过渡。第一次试图只改变一个参数。',key),
      task('检查接缝','切换原图和新图，放大看边缘、细线和反光。若其他区域也有变化，缩小选区重试。',key)
    ],
    instruction:'编辑所附原图。'+frame+'只改变目标指定的区域，保留其余轮廓、材质、透视和纹理。'+(key==='relight-photo'?'按主体受光面推断主光方向，统一新背景的投影角度，补足接触面的短阴影。':'选区边缘与相邻区域自然衔接，不留下高亮描边。')+'放大检查细线、反射和遮挡关系，不增加额外文字或无关物体。',
    direct:true
  }
  if(!['color-script','prompt-builder','material-type','product-gallery','brand-directions'].includes(key))return missing(false)
  const palette=/咖啡|可可|秋日|烘焙/.test(q)?'燕麦白 #EFE0CA、深咖 #482D26、琥珀 #DD8139':
    /科技|夜景|赛博/.test(q)?'午夜蓝 #102138、灰蓝 #6287AD、电光青 #43F8DD':
    /山林|森林|自然|春日/.test(q)?'雾白 #EBEDE3、松绿 #315641、橙黄 #FA9037':''
  const suggestion=palette?'可依次尝试 '+palette+'。':''
  return {
    title:'把视觉方向变成可比较的样稿',
    intro:frame+'先选一张参考图，锁定主体和镜头，只变化光色，便于判断风格。',
    tasks:[
      task('提取主色','从参考图的背景、主体和最醒目的局部各取一个颜色，记录它们的明度关系。','color-script'),
      task('做一组对照','固定构图和主体，先以 60%、30%、10% 分配底色、辅助色和强调色。'+suggestion+'第二版只换强调色。','prompt-builder'),
      task('用灰度判断层次','并排缩小两版，临时转成灰度。若主体和背景融在一起，先拉开明度再调整饱和度。','color-script')
    ],
    instruction:'生成两张构图一致的视觉样稿。'+frame+'将主光放在主体斜上方，使用约 60% 的底色、30% 的辅助色和 10% 的强调色。'+suggestion+'用明度差将主体与背景分开，强调色集中在视觉焦点。第二张只调整强调色，主体、视角、材质、光向和构图保持不变。',
    direct:true
  }
}

const list = value => Array.isArray(value)?value:[]
const usable = row => typeof row?.id==='string' && row.id && !row.hidden && !row.deleted && row.visibility!=='hide'
const has = (text,term) => term.length>=2 && text.includes(term)
const sourceNames={xhs:/小红书|小红薯|xhs/,bili:/b站|哔哩哔哩|bilibili/,wx:/微信公众号|公众号|微信/,x:/推特|twitter|x平台|x(?=上|的|收藏|笔记)/}

function lookupIntent(q){
  if(/搜索框|搜索栏|搜索页/.test(q)&&!/收藏|笔记|摘录/.test(q))return
  if(!/(?:找|搜|检索|查找|看下|列出|看看|翻出|有什么|有哪些|有没有|收藏过|我记过|我的笔记|星标|标星|未读|已读|^笔记|^收藏)/.test(q))return
  if(!/收藏|笔记|摘录|星标|标星|未读|已读|^找|^搜|^检索|^查找|^帮我找|^帮我搜|^帮我查找/.test(q))return
  const sources=Object.entries(sourceNames).filter(([,re])=>re.test(q))
  let term=q
  for(const [,re] of sources)term=term.replace(re,'')
  term=term.replace(/帮我|给我|我想|请|搜索|查找|查看|找找|找出|搜搜|翻出|检索|看下|列出|看看|搜一下|找一下|有没有|有哪些|有什么|关于|以前|之前|一下|所有|全部|有关|相关|写过|记过|星标|标星|未读|已读|有笔记|做过笔记|收藏过|收藏夹|收藏|笔记|摘录|里面|我|的|过|找|搜/g,'')
  term=term.replace(/那个|那条|那篇|这篇|那些|之前|曾经|做过|记录|下列/g,'').replace(/^[在里中上有和与下]+|[吗呢里中]+$/g,'')
  return {term, filter(row){
    return (!sources.length || sources.some(([id])=>row.source===id)) &&
      (!/星标|标星/.test(q) || row.starred) && (!/已读/.test(q) || row.read) && (!/未读/.test(q) || !row.read) &&
      (!/笔记/.test(q) || !!clean(row.note))
  }}
}

// A matching method can raise a source, but never resurrect a hidden item.
function rank(items,phrase,guide,key,find){
  const links=new Set([...list(guide?.sources),...list(guide?.extraIDs),...list(guide?.refs).map(r=>r?.id)])
  const words=new Set(phrase.match(/[a-z][a-z0-9]{1,}/g))
  for(const [,gram] of phrase.matchAll(/(?=([\p{Script=Han}]{2}))/gu)){
    if(!/如何|一个|一张|我的|我想|帮我|制作|设计|生成|需要|什么|做一|一组|我要|怎么|给我|小红|红书|一些|发布|上市|可以|图片|想做|使用|想要|关于|视频/.test(gram))words.add(gram)
  }
  const hits=text=>Array.from(words).filter(w=>text.includes(w)).length
  return items.filter(row=>!find||find.filter(row)).map(row=>{
    const head=normal([row.title,row.shortTitle,row.tags,row.author].join(' '))
    const note=normal(row.note)
    const body=normal([row.summary,row.points,row.body].join(' '))
    const exact=phrase&&(head.includes(phrase)?90:note.includes(phrase)?80:body.includes(phrase)?50:0)
    const titleHits=hits(head),noteHits=hits(note),bodyHits=hits(body)
    const similar=Object.hasOwn(lookup,key)&&(lookup[key].test(head)||lookup[key].test(note))
    const related=links.has(row.id)
    const broad=related||similar||titleHits>0||noteHits>0||bodyHits>1
    const match=exact || (find||!key?!phrase||hits(head+note+body)>=Math.max(1,Math.ceil(words.size*.6)):broad)
    return {row,score:match?1+(exact||0)+titleHits*12+noteHits*9+bodyHits*3+(related?16:0)+(similar?8:0):0}
  }).filter(x=>x.score>0).sort((a,b)=>b.score-a.score).slice(0,3).map(x=>x.row)
}

function notesPlan(found,methods,find){
  if(!found.length&&!methods.length)return missing(true)
  const tasks=[
    ...found.map(x=>task(clean(x.title||x.shortTitle||'已保存的内容',27),clean(x.note||x.summary||x.body||'仅保存了标题，暂时没有可提炼的正文。'))),
    ...methods.map(g=>task(clean(g.title,27),clean(g.note),g.id))
  ].slice(0,3)
  if(tasks.length<3)tasks.push(task('提取能复用的操作','把笔记中可以照做的部分单独列出，注明需要的素材和适用场景。'))
  if(tasks.length<3)tasks.push(task('留下一项验收标准','补一句说明，写清出现什么变化时就说明操作成功。'))
  return {
    title:'从收藏中找回创作线索',
    intro:(find.term?'与「'+clean(find.term,20)+'」相关的':'')+'匹配结果已列在下方。复制整理指令时不会带上笔记原文。',
    tasks,
    instruction:'请只依据我另外粘贴的笔记，合并重复做法并列出操作步骤、适用条件和检查方式。没有提供笔记时，先请我补充原文。'
  }
}

function missing(search){
  return {
    title:search?'暂时没找到相符的笔记或收藏':'还需要一个具体的创作目标',
    intro:search?'当前可见收藏和笔记里没有命中这些条件。可以先去掉平台或星标限制。':'目前没有匹配到合适的方法。补充要做的成品、手头素材和限制，方便挑出合适的做法。',
    tasks:search?[
      task('缩短关键词','只保留内容里可能出现的词，例如「运镜」或「配色」。'),
      task('放宽范围','先查全部收藏，再加平台、星标或笔记条件。'),
      task('检查时效状态','如果内容曾被隐藏，可在时效管理里确认它的状态。')
    ]:[
      task('明确成品','例如一张活动海报、一段产品短片或一个可点击的交互原型。'),
      task('列出现有素材','写出已有照片、文案和必须保留的内容。'),
      task('补充交付条件','例如发布平台、画幅、时长和希望观众记住的重点。')
    ],
    instruction:search?'请把查找目标拆成三个可以分别搜索的关键词，不推测任何实际收藏记录。':'请围绕目标先问我三个最重要的问题，确认成品、素材和验收标准后再拟定执行步骤。'
  }
}

function guidePlan(g,fix){
  const steps=(list(g.steps).length?g.steps:list(g.additions)).filter(s=>Array.isArray(s)&&s[0]&&s[1])
  const tasks=steps.slice(0,4).map(([name,detail])=>task(clean(name,25),clean(detail,200),g.id))
  if(!tasks.length)tasks.push(task('提炼要点',clean(g.lead)||'先列出目标，选择一个最容易验证的变化。',g.id))
  if(tasks.length<3)tasks.push(task('做一次小范围测试',clean(g.input)||'保留原版，只调整一个参数，记录调整前后的区别。',g.id))
  if(tasks.length<3)tasks.push(task('验收结果',clean(g.check)||'对照最初目标，保留效果稳定且可重复的步骤。',g.id))
  return {
    title:clean(g.title||'从已有方法开始',27),
    intro:clean(fix?.[1]||g.lead||g.input||'先用一份小样验证，再扩展到完整作品。',180),
    tasks,
    instruction:fix?'请围绕目标中的具体问题拟定排查顺序，每次只改一个变量，说明预期效果与验证方式。':'请按目标拆解操作步骤，说明需要的输入、每一步的输出和常见问题的修正方式。',privateText:true
  }
}

const videoKeys=['script-shots','camera-flight','match-cut','silent-ad','narrate-demo']
const staticKeys=['editorial-grid','poster-series','color-script','clay-set','glass-ui','motion-handoff','figma-components','search-transition','relight-photo','local-edit']
function route(q){
  if(/运镜|镜头运动|图生视频|单图动画|推进镜头/.test(q))return 'camera-flight'
  if(/交互动效|微交互|滚动视差/.test(q))return 'motion-handoff'
  if(/产品|新品|商品|广告|带货|咖啡/.test(q)&&/短片|广告|短视频|宣传片/.test(q))return 'silent-ad'
  if(/系列|一组|一套/.test(q)&&/海报|封面|主视觉/.test(q))return 'poster-series'
  if(/黏土|粘土|软陶|(?:3d|三维).{0,6}图标/.test(q))return 'clay-set'
  if(/界面转场|搜索框/.test(q))return 'search-transition'
  if(/玻璃|磨砂/.test(q)&&/组件|ui|界面|卡片|面板/.test(q))return 'glass-ui'
  if(/转场|匹配剪辑|matchcut/.test(q))return 'match-cut'
  if(/配色|色板|色卡|调色|主色|色调/.test(q))return 'color-script'
  if(/海报|排版|封面|主视觉/.test(q))return 'editorial-grid'
  if(/视差|电影感/.test(q)&&/风景|秒|动起来|视频/.test(q))return 'camera-flight'
  const key=Object.keys(lookup).find(id=>lookup[id].test(q))
  if(key)return key
  if(/视频|短片|拍摄|微电影|纪录片|动画片|vlog/.test(q))return 'script-shots'
  if(/网页|网站|交互|界面|ui设计|原型|app设计/.test(q))return 'figma-components'
  if(/三维|3d|建模|blender|c4d|渲染/.test(q))return 'clay-set'
  if(/图像|插画|绘画|生图|出图|文生图|画一|风格图|摄影|图片|一张图/.test(q))return 'color-script'
  return ''
}

export function planBrief(brief,guides=[],items=[]){
  const goal=clean(brief,600),q=normal(goal)
  const available=list(guides).filter(usable)
  const byId=new Map(available.map(g=>[g.id,g]))
  const find=lookupIntent(q)
  const exact=available.find(g=>has(q,normal(g.title)))
  const problem=available.flatMap(g=>list(g.fixes).filter(Array.isArray).map(f=>({g,f}))).find(({f})=>has(q,normal(f[0]))||q.length>=4&&normal(f[0]).includes(q))
  const inferred=route(q)
  const keyword=available.find(g=>list(g.keywords).some(w=>has(q,normal(w))&&normal(w).length>=3))
  const guide=problem?.g||exact||byId.get(inferred)||(!inferred?keyword:null)
  const key=guide?.id||inferred
  const values=measures(goal)
  const found=q?rank(list(items).filter(usable),find?find.term:q,guide,key,find):[]
  const methods=find?available.filter(g=>clean(g.note)&&find.filter(g)&&normal([g.title,g.note].join(' ')).includes(find.term)):[]
  let plan
  if(find)plan=notesPlan(found,methods,find)
  else if(guide&&(problem||q===normal(guide.title)||!videoKeys.includes(key)&&!staticKeys.includes(key)))plan=guidePlan(guide,problem?.f)
  else if(videoKeys.includes(key))plan=videoPlan(key,q,values)
  else if(key)plan=staticPlan(key,q,values)
  else if(found.length)plan=notesPlan(found,[],{term:q})
  else plan=missing(false)
  const {title,intro,tasks,instruction}=plan
  const linkedIds=new Set()
  const linked=tasks.map(t=>{
    const id=byId.has(t.guideId)?t.guideId:find?'':guide?.id||''
    const guideId=linkedIds.has(id)?'':id
    linkedIds.add(id)
    return {...t,guideId}
  })
  const explain=key&&!find&&!plan.privateText&&!plan.direct
  const example=exact?.kind==='field'&&q===normal(exact.title)&&!find&&clean(exact.prompt,800)
  const prompt=example||[goal?'我的目标是「'+goal+'」。':'',instruction,...(explain?[intro,...tasks.map((t,i)=>(i+1)+'. '+t.name+'。'+t.detail)]:[])].filter(Boolean).join('\n')
  return {title,intro,tasks:linked,prompt,refs:found.map(x=>x.id)}
}
