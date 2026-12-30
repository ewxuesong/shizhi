import { openStore } from './github.js'
import { remember, recall, forget } from './session.js'
const $=id=>document.getElementById(id)
const field=$('password'), button=$('submit'), message=$('error'), form=$('login')
const launchView=['collector','classroom','plans','guide','all'].find(key=>new URL(location.href).searchParams.has(key))||'today'
const launchAssistant=new URL(location.href).searchParams.has('assistant')
const mountPath=new URL('./',location.href)
const prompt={
  signin:'无法打开私有仓库。请确认令牌有效，并且只授权了 shizhi-data。',
  permission:'权限不足。请检查 shizhi-data 的 Contents 是否为 Read and write。',
  public:'数据仓库的私有状态异常，为保护收藏已停止连接。',
  rate:'GitHub 请求过于频繁，请稍后再试。',
  storage:'此浏览器无法保持登录。请取消勾选后重试。',
  invalid:'请使用以 github_pat_ 开头的 GitHub 细粒度令牌。',
  server:'连接 GitHub 失败。请检查网络，稍后再试。'
}
const changes=typeof BroadcastChannel!=='undefined'?new BroadcastChannel('shizhi-login-v1'):null
if(changes)changes.onmessage=e=>{if(e.data==='logout')location.replace(mountPath.href+'?login')}
async function signOut(){
  try {await forget()} catch {
    if($('syncInfo'))$('syncInfo').textContent='未能清除设备登录信息。请在浏览器中清除此网站的数据。'
    return
  }
  changes?.postMessage('logout')
  location.replace(mountPath.href+'?login')
}
function showIcons(raw){
  // Only simple paths and shapes are allowed in the app's SVG sprite.
  const root=new DOMParser().parseFromString('<svg xmlns="http://www.w3.org/2000/svg">'+raw+'</svg>','image/svg+xml').documentElement
  if(root.localName!=='svg')throw Error('server')
  for(const el of root.querySelectorAll('*')){
    if(!['symbol','path','circle','rect','polyline','polygon','line','ellipse'].includes(el.localName))throw Error('server')
    for(const attr of [...el.attributes]){
      if(!/^(id|viewBox|d|r|x|y|cx|cy|rx|ry|x1|x2|y1|y2|width|height|points|transform|stroke-width|stroke-linecap|stroke-linejoin|fill-rule)$/.test(attr.name))el.removeAttributeNode(attr)
    }
    if(el.id&&!/^i[A-Za-z0-9]+$/.test(el.id))throw Error('server')
  }
  root.style.display='none'
  root.setAttribute('aria-hidden','true')
  return document.importNode(root,true)
}
let busy=false
async function enter(token,save,auto=false,local=false){
  if(busy)return
  busy=true
  button.disabled=true
  const text=button.querySelector('span')
  text.textContent='正在连接…'
  message.textContent=''
  try{
    if(!local&&!/^github_pat_[A-Za-z0-9_]{20,}$/.test(token))throw Error('invalid')
    const store=local?localStore():openStore(token)
    const [{seed,icons},{mount}]=await Promise.all([store.bootstrap(),import('./desk.js?v=video210')])
    if(!local){
      const {fieldGuides}=await import('./fieldbook.js')
      const ids=new Set(seed.guides.map(g=>g.id))
      seed.guides.push(...fieldGuides.filter(g=>!ids.has(g.id)))
    }
    const symbols=showIcons(icons)
    if(!auto&&save){
      try {await remember(token)} catch {throw Error('storage')}
    }
    field.value=''
    const css=document.createElement('link')
    css.rel='stylesheet'
    css.href='./ui/desk.css?v=video210'
    css.media='not all'
    await new Promise((resolve,reject)=>{
      css.onload=resolve
      css.onerror=()=>reject(Error('server'))
      document.head.append(css)
    })
    document.querySelector('link[href$="/login.css"]')?.remove()
    document.title='拾知 · AI 创作工作台'
    document.body.innerHTML='<div class="shade" data-do="menu"></div><aside id="sidebar"></aside><main><header id="topbar"></header><div class="wrap" id="view"><h2>正在载入你的工作台…</h2></div></main><dialog id="modal"></dialog><div id="toast" role="status" aria-live="polite"></div>'
    document.body.prepend(symbols)
    css.media='all'
    window.scrollTo(0,0)
    window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
    if(!local)history.replaceState(null,'',mountPath.href)
    document.body.classList.toggle('local',local)
    mount(seed,store.requestSync,local?()=>location.assign(mountPath.href+($('modal')?.open&&$('modal').classList.contains('planner')?'?login&assistant':$('view')?.dataset.view==='collector'?'?login&collector':'?login')):signOut,mountPath.href,local,launchAssistant,launchView)
  }catch(e){
    if(auto&&['signin','permission','public','invalid'].includes(e.message))await forget().catch(()=>{})
    message.textContent=prompt[e.message]||prompt.server
    if(e.message==='invalid'||e.message==='signin')field.setAttribute('aria-invalid','true')
    button.disabled=false
    text.textContent='进入工作台'
  }finally{busy=false}
}
function localStore(){
  const key='shizhi-local-desk-v2'
  return {
    async bootstrap(){
      const [{sampleRows,fieldGuides,sampleAreas},{default:icons}]=await Promise.all([import('./fieldbook.js'),import('./icons.js')])
      return {seed:{rows:sampleRows,guides:fieldGuides,areas:sampleAreas,paths:[],name:'本机体验空间'},icons}
    },
    async requestSync(revision,payload){
      function transact(){
        const current=JSON.parse(localStorage.getItem(key)||'null')||{revision:0,data:null}
        if(!payload)return current
        if(revision!==current.revision)return {conflict:true}
        const updated={revision:revision+1,data:payload}
        localStorage.setItem(key,JSON.stringify(updated))
        return updated
      }
      return navigator.locks?navigator.locks.request(key,transact):transact()
    }
  }
}
if(window.top!==window.self){
  field.disabled=button.disabled=true
  message.textContent='请直接在浏览器中打开工作台。'
}else{
  form.addEventListener('submit',e=>{
    e.preventDefault()
    enter(field.value.trim(),$('remember').checked)
  })
  const params=new URL(location.href).searchParams
  const saved=params.has('local')?'':await recall().catch(()=>'')
  if(saved&&!field.value&&!busy)await enter(saved,false,true)
  else if(!params.has('login'))await enter('',false,false,true)
}
if($('waiting')){
  $('waiting').remove()
  document.querySelector('main').style.display=''
}
