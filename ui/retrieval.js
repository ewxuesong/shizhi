// Local candidate selection. Only the whitelisted text fields are material.
// id / ids are local handles, never part of the model's source text.
const platforms = {xhs:'小红书', bili:'B 站', wx:'微信公众号', x:'X', other:'其他来源'}
const array = x => Array.isArray(x) ? x : []
const plain = x => typeof x === 'string' ? x : ''
const norm = x => plain(x).normalize('NFKC').toLowerCase().replace(/[\s\p{P}\p{S}]+/gu,'')
const cut = (x,n) => x.length<=n ? x : x.slice(0,n).replace(/[\uD800-\uDBFF]$/,'')

export function redact(value){
  return plain(value).normalize('NFKC')
    .replace(/[\u0000-\u0008\u000b-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff]/g,'')
    .replace(/(?:https?(?::|%3a)|(?:ftp|wss?|file|mailto|tel):|www\.|\/\/)[^\s<>"',。！？；、【】]+/gi,' ')
    .replace(/[\w.%+-]{1,128}@[\w.-]{1,200}\.[a-z]{2,24}/gi,' ')
    .replace(/\b(?:[\w-]{1,64}\.){1,12}(?:[a-z]{2,24}(?=[/?#])|com|cn|net|co|app|org|io|ai|me|dev|top|cc|xyz|site|live|tv|video|link|to|so|ly|design|art|info|cloud|tech|shop|online)\b(?:[/?#][^\s<>,。！？；、]*)?/gi,' ')
    .replace(/\b(?:github_pat_|gh[pousr]_|sk[-_]|AIza|xox[baprs]-|AKIA|eyJ[\w-]*\.)[\w./+=-]{4,}/gi,' ')
    .replace(/(?:\bbearer\s+|(?:api[ _-]?key|access[ _-]?token|password|token|secret|cookie|密码|密钥|令牌)["']?\s*[:=]\s*["']?)[^\s,;。！？、"']+/gi,' ')
    .replace(/(?:api[ _-]?key|access[ _-]?token|password|token|secret|密钥|令牌)\s+["']?[\w./+=-]{6,}/gi,' ')
    .replace(/(?:\+?86[\s.-]?)?1[3-9]\d[\s.-]?\d{4}[\s.-]?\d{4}(?!\d)|\+\d{1,3}(?:[ .()-]*\d){8,14}(?!\d)/g,' ')
    .replace(/@[\w.\p{Script=Han}-]+|(?:微信号?|QQ|邮箱|电话|手机|作者|UP主)\s*[:=]\s*[^\s,;。！？、]+/giu,' ')
    .replace(/[ \t]+/g,' ').trim()
}

// Keep tool aliases separate from techniques. A camera pan and an edit
// can complement each other without counting as duplicates.
const concepts = [
  /mid[\s-]?journey|\bmj\b/, /photoshop|\bps\b/, /after\s*effects|\bae\b/,
  /stable\s*diffusion|\bsd(?:xl)?\b/, /comfy\s*ui/, /blender|布兰德/,
  /cinema\s*4d|c4d/, /kling|可灵/, /jimeng|即梦|dreamina/, /seedance|豆包视频/,
  /剪映|capcut/, /premiere|\bpr\b/, /figma|费格玛/, /达芬奇|davinci/,
  /运镜|镜头运动|图生视频|推镜|拉镜|视差|首尾帧|推[进近]镜头|让.{0,8}动起来|camera\s*(?:move|pan)|dolly|parallax|image.to.video/,
  /转场|卡点|剪辑|切点|动作匹配|无缝衔接|match.cut|transition/,
  /分镜|脚本|机位|故事板|对白|镜头表|storyboard/,
  /产品片|广告片|产品短片|产品视频|宣传片|带货|商品视频|卖点|commercial|新品广告|竖屏广告/,
  /图文排版|排版|网格|版式|海报|主视觉|封面|poster|typography|layout/,
  /配色|调色|色板|主色|色卡|色调|色彩|颜色|冷暖|palette|color.grading/,
  /光影|打光|灯光|光源|布光|照明|光向|补光|lighting|relight/,
  /换背景|去背景|抠图|背景融合|替换背景|去背|remove.background/,
  /局部重绘|蒙版|遮罩|局部修改|局部修复|修图|inpaint|masking/,
  /角色一致|保持长相|脸不变|人物统一|同一角色|换装|换姿势|角色稳定|character.consistency/,
  /标志|品牌|logo|branding/, /图标|icon/, /黏土|粘土|软陶|clay/,
  /手办|公仔|三视图|盲盒|玩偶/, /3d|三维|建模|模型渲染|白模/,
  /玻璃|毛玻璃|磨砂|glassmorphism/, /组件|设计系统|自动布局|component/,
  /界面|\bui\b|网页|网站|web.design/, /动效|交互|滚动动画|motion.design/,
  /提示词|提示语|prompt/, /智能体|agent/, /文生图|生图|出图|图像生成|绘图|text.to.image/
]
const generic = /麻烦|帮我|给我|我想|我有|我的|如何|怎么|怎样|可以|想要|一个|一套|一组|一张|一条|一段|一份|制作|做出|做个|做一|生成|设计|创作|方案|方法|梳理|合并|同类|去重|核心|能力|归纳|归并|提炼|总结|分析|整理|所有|全部|内容|收藏夹?|笔记|教程|相关|使用|结合|根据|关于|资料|素材|步骤|需求|直接|执行|输出|参考|一下|提取|帮忙|小红书|公众号|哔哩哔哩|b\s*站|bilibili|抖音|\bai\b|\d+(?:\.\d+)?\s*(?:秒|分钟|s\b|条)/gi
function queryInfo(brief,options){
  const q=redact(brief).toLowerCase().slice(0,1000)
  const selected=concepts.filter(test=>test.test(q))
  const overview=/总结|分析|提炼|归并|整理|梳理|收藏|能力|综述|盘点|归类|归纳|汇总|星标|标星/.test(q)
  const scoped=overview&&!/发布|投放|投流|发到|制作.{0,6}小红书/.test(q)
  const channels=scoped?Object.entries({xhs:/小红书|xhs/,bili:/b\s*站|哔哩哔哩|bilibili/,wx:/公众号|微信/,x:/推特|twitter|\bx平台|\bx的|\bx上/}).filter(([,re])=>re.test(q)).map(([id])=>id):[]
  const filter=(r,kind)=>(!channels.length||kind==='row'&&channels.includes(r.source))&&(!/星标|标星/.test(q)||r.starred)
  const video=/视频|短片|镜头|微电影|广告片|宣传片|短剧|\bvideo\b|(?:秒|竖屏|横屏).{0,12}广告/.test(q)
  const image=/图像|画面|图片|插画|照片|绘画/.test(q)
  const ad=video&&/广告|宣传片|产品|商品|带货/.test(q)
  const clean=q.replace(generic,' ').replace(/通用|主题|我在|不同|平台|大类|哪些|技能|知识|归类|启发|精华|本地|技术|实用|发布|一览|最近|本周|盘点|今天|可复用|跨平台|工作流|汇总|有关|分组|类别|星标|标星|查找|检索|推特|twitter|微信|xhs|多条|条目|按|分类|工具|创意|给出|最可|方向|任务|找出|适合|[零一两二三四五六七八九十\d]+[个张篇秒套条组段]/g,' ')
  const words=new Set(clean.match(/[a-z][a-z0-9]{1,}/g))
  for(const [,pair] of clean.matchAll(/(?=([\p{Script=Han}]{2}))/gu)){
    if(!/[的了和与给请将帮用让做]|我想|帮我|要把|里的|不同|今天|这个|需要|不要|避免|一张/.test(pair))words.add(pair)
  }
  if(ad)words.delete('广告')
  const wide=options.overview===true||(!selected.length&&!words.size&&!!overview)
  if(wide)return {features:[],wide:true,wordCount:0,filter}
  const features=[...words].slice(0,48).map(word=>s=>s.includes(word))
  for(const test of selected)features.push(s=>test.test(s))
  return {features,wide,video,image,ad,wordCount:Math.min(words.size,48),filter}
}

function eligible(r){
  return r&&typeof r.id==='string'&&r.id&&!r.deleted&&!r.deletedAt&&!r.trashed&&!r.hidden&&!r.plan&&r.check!==true&&
    !['hidden','check','hide'].some(x=>[r.status,r.visibility,r.aging,r.timeliness?.status].includes(x))
}
function passages(r,kind,clean){
  const fields=kind==='row'?[r.summary,r.body,...(r.kind==='作者简介'?[]:array(r.points))]:
    [r.lead,...array(r.steps).map(s=>array(s).map(plain).join('，')),...array(r.additions).map(s=>array(s)[1]),r.check]
  const lines=[],seen=new Set([norm(clean(r.title)),norm(clean(r.shortTitle))])
  for(const field of fields){
    const text=clean(field)
    if(!text||seen.has(norm(text)))continue
    for(const line of text.split(/(?<=[。！？!?;])|\n+/)){
      const value=line.trim(),key=norm(value)
      if(key.length<5||seen.has(key)||/^(?:点击|查看|打开)(?:链接|原文|全文)|^待补充/.test(value))continue
      seen.add(key)
      // Limit long transcripts by windows, not by truncating the beginning.
      for(let i=0;i<value.length;i+=160){
        lines.push(cut(value.slice(i),184))
        if(i+184>=value.length)break
      }
    }
  }
  return lines
}
function prepare(r,kind,q,frequency){
  const author=plain(r.author).normalize('NFKC').trim()
  const clean=s=>{
    const text=redact(s)
    return author.length>=2?text.replaceAll(author,'').trim():text
  }
  const title=cut(clean(r.shortTitle)||clean(r.title)||'未命名素材',96)
  const lines=passages(r,kind,clean)
  if(!lines.length)return
  const topic=cut(clean(r.group)||clean(r.topic)||'其他',30)
  const source=kind==='guide'?(r.kind==='field'?'实作课':'创作手册'):
    (Object.hasOwn(platforms,r.source)?platforms[r.source]:platforms.other)
  const titleText=title.toLowerCase()
  const tags=clean([...array(r.tags),...array(r.keywords)].map(plain).join(' ')).toLowerCase()
  const body=lines.join(' ').toLowerCase()
  const weights=q.features.map((test,i)=>{
    const w=(test(titleText)?3:0)+(test(tags)?2.5:0)+(test(body)?1.8:0)
    if(w)frequency[i]++
    return w
  })
  const medium=(q.video&&/视频|动画|分镜|剪辑|短片|运镜/.test(topic+title))||
    (q.image&&/图像|图片|照片|插画|绘画/.test(topic+title))
  const fallback=medium&&(q.ad||q.features.length===q.wordCount)
  if(!q.wide&&!fallback&&!weights.some(Boolean))return
  return {kind,id:r.id,title,source,topic,lines,weights,medium,starred:!!r.starred}
}
function snippet(lines,features,scores,max){
  const ranked=lines.map((value,i)=>{
    const lower=value.toLowerCase()
    let score=features.reduce((n,test,k)=>n+(test(lower)?scores[k]:0),0)
    if(/先|再|检查|保持|调整|固定|对齐|选择|设置|避免|锁定|保留|切换|\d+[%秒帧]/.test(value))score+=.45
    return {value,i,score}
  }).sort((a,b)=>b.score-a.score)
  const picked=[]
  for(const part of ranked){
    if(max<=0)break
    if(picked.length&&part.value.length>max)continue
    picked.push({value:cut(part.value,max),i:part.i})
    max-=part.value.length+1
  }
  return picked.sort((a,b)=>a.i-b.i).map(x=>x.value).join(' ')
}
function signature(text){
  const chars=norm(text),grams=new Set()
  for(let i=0;i<chars.length-2;i++)grams.add(chars.slice(i,i+3))
  return {grams,chars,nums:(text.match(/\d+(?:\.\d+)?%?/g)||[]).join(' ')}
}
function near(a,b){
  if(a.nums!==b.nums)return false
  const size=Math.max(a.grams.size,b.grams.size)
  if(size<3)return a.chars===b.chars
  if(Math.min(a.grams.size,b.grams.size)<.78*size)return false
  let shared=0
  for(const s of a.grams)if(b.grams.has(s))shared++
  return shared>=.78*size
}

export function retrieve(brief,guides,items,options={}){
  const limit=Number.isInteger(options.limit)?Math.max(0,Math.min(options.limit,60)):12
  const max=Number.isInteger(options.maxChars)?Math.max(1,Math.min(options.maxChars,1600)):460
  if(!limit)return []
  const q=queryInfo(brief,options)
  const frequency=q.features.map(()=>0),docs=[],seen=new Set()
  for(const [kind,rows] of [['row',items],['guide',guides]]){
    for(const r of array(rows)){
      if(!eligible(r)||!q.filter(r,kind)||seen.has(kind+r.id))continue
      seen.add(kind+r.id)
      const doc=prepare(r,kind,q,frequency)
      if(doc)docs.push(doc)
    }
  }
  // Inverse document frequency plus matches on technique/tool aliases.
  const scores=frequency.map((f,i)=>(i>=q.wordCount?1.9:1)*(1+Math.log((docs.length+1)/(f+1))))
  for(const doc of docs){
    const relevance=doc.weights.reduce((sum,w,i)=>sum+scores[i]*w,0)
    doc.score=(relevance+(doc.medium?(q.ad?5:2):0)+(q.wide?4:0))*(doc.kind==='row'?1.5:1)*(doc.starred?1.18:1)
  }
  docs.sort((a,b)=>b.score-a.score)
  const threshold=q.wide?0:Math.min(q.ad?5:Infinity,(docs[0]?.score||0)*.09)
  const result=[],topics=new Map(),sources=new Map()
  // Select diverse representatives before computing near-duplicate counts.
  while(result.length<limit){
    let best=null,score=0
    for(const d of docs){
      if(d.used||d.score<threshold)continue
      const adjusted=d.score/(1+(topics.get(d.topic)||0)*(q.wide?1:.12)+(sources.get(d.source)||0)*.1)
      if(adjusted>score){score=adjusted;best=d}
    }
    if(!best)break
    best.used=true
    best.text=snippet(best.lines,q.features,scores,max)
    best.sig=signature(best.text)
    if(result.some(d=>d.kind===best.kind&&near(d.sig,best.sig)))continue
    result.push(best)
    topics.set(best.topic,(topics.get(best.topic)||0)+1)
    sources.set(best.source,(sources.get(best.source)||0)+1)
  }
  for(const d of docs){
    if(result.includes(d)||d.score<threshold)continue
    const sig=d.sig||signature(snippet(d.lines,q.features,scores,max))
    const match=result.find(x=>x.kind===d.kind&&near(x.sig,sig))
    if(match){
      match.duplicates??=[]
      match.duplicates.push(d.id)
      if(!match.source.split('、').includes(d.source))match.source+='、'+d.source
    }
  }
  return result.map(({kind,id,title,text,source,topic,duplicates=[]})=>({kind,id,title,text,source,topic,count:duplicates.length+1,ids:[id,...duplicates]}))
}
