// Code flow with PKCE. Only a one-time code crosses the callback boundary.
// Keep the exchanged credential inside this page's closure for its lifetime.
const service='https://openrouter.ai'
export const choices=[
 {id:'z-ai/glm-5.3:free',label:'GLM 5.3',free:true},
 {id:'deepseek/deepseek-v4.1-flash',label:'DeepSeek V4.1 Flash'},
 {id:'openai/gpt-5-mini',label:'GPT-5 mini'}
]
const safeBytes=bytes=>btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
const random=()=>safeBytes(crypto.getRandomValues(new Uint8Array(32)))
const error=message=>{throw Error(message)}
const statusError=status=>({
 400:'模型不支持这次请求，请精简材料或选择其他模型。',
 401:'授权已失效，请重新连接 OpenRouter。',
 402:'此模型需要可用额度，请检查 OpenRouter 账户或改选免费模型。',
 403:'服务拒绝了请求，请检查账号权限、地区和模型使用限制。',
 404:'暂无满足隐私及结构化输出要求的模型服务，请改选其他模型或稍后重试。',
 408:'服务响应超时，请稍后重试。',
 413:'请求内容过长，请减少材料后重试。',
 429:'模型当前限流，请稍后再试。不会自动切换到付费模型。',
 502:'模型暂时不可用，请稍后重试。',
 503:'当前没有可用的推理服务，请稍后再试。'
})[status]||'模型服务暂时无法完成请求，请稍后重试。'
async function post(path,body,key,signal,timeout){
 const ctrl=new AbortController()
 const abort=()=>ctrl.abort()
 const timer=setTimeout(abort,timeout)
 signal?.addEventListener('abort',abort,{once:true})
 try{
  if(signal?.aborted)abort()
  const headers={'Content-Type':'application/json'}
  if(key)headers.Authorization='Bearer '+key
  const res=await fetch(service+'/api/v1/'+path,{method:'POST',body:JSON.stringify(body),headers,
   credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',cache:'no-store',signal:ctrl.signal})
  if(!res.ok)return {status:res.status}
  const raw=await res.text()
  if(raw.length>250000)return {status:502}
  const obj=JSON.parse(raw)
  if(obj?.error)return {status:Number(obj.error.code)||502}
  return {data:obj}
 }catch{
  error(ctrl.signal.aborted?'请求已停止或超时，请按需重试。':'无法连接 OpenRouter，请检查网络或稍后重试。')
 }finally{clearTimeout(timer);signal?.removeEventListener('abort',abort)}
}
export function createRouter(){
 let key='',flow=null
 function cancel(){
  const current=flow;flow=null
  if(current){current.channel?.close();current.controller.abort();clearTimeout(current.alarm)}
 }
 function disconnect(){cancel();key=''}
 async function prepare(){
  cancel()
  const state=random(),verifier=random()
  const attempt={state,verifier,controller:new AbortController(),pending:false}
  flow=attempt
  const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier))
  const callback=new URL('./authorize.html',location.href)
  const url=new URL('/auth',service)
  url.search=new URLSearchParams({callback_url:callback.href,state,code_challenge:safeBytes(new Uint8Array(digest)),code_challenge_method:'S256',
   key_label:'Shizhi',limit:'1',expiration:'1-day'}).toString()
  return {url:url.href,start(notify){
   if(flow!==attempt||attempt.pending)return false
   attempt.pending=true
   attempt.notify=notify
   attempt.alarm=setTimeout(()=>{
    if(flow===attempt){cancel();notify(false,'本次授权已超时，请重新连接。')}
   },600000)
   if(typeof BroadcastChannel!=='undefined'){
    const channel=attempt.channel=new BroadcastChannel('shizhi-auth-v1-'+state)
    channel.onmessage=e=>{if(e.data?.state===state&&e.data?.code)exchange(e.data.state,e.data.code)}
   }
   return true
  }}
 }
 async function exchange(state,code){
  const a=flow
  if(!a?.pending||a.busy||a.state!==state||typeof code!=='string'||!/^[A-Za-z0-9._~-]{10,1024}$/.test(code))return false
  a.busy=true
  a.channel?.postMessage({received:true})
  let message=''
  try{
   const {data,status}=await post('auth/keys',{code,code_verifier:a.verifier,code_challenge_method:'S256'},'',a.controller.signal,35000)
   if(flow!==a)return false
   if(status||!/^sk-or-[A-Za-z0-9_-]{12,}$/.test(data?.key||''))message='授权码失效或未获授权，请重新连接。'
   else key=data.key
  }catch(e){message=e.message}
  if(flow!==a)return false
  cancel();a.notify(!!key,message)
  return true
 }
 async function complete(model,messages,schema,signal){
  const option=choices.find(x=>x.id===model)
  if(!option||!key)error('请先授权 OpenRouter。')
  const {data,status}=await post('chat/completions',{
    model,messages,stream:false,max_tokens:4800,
    response_format:{type:'json_schema',json_schema:{name:'creative_plan',strict:true,schema}},
    provider:{require_parameters:true,data_collection:'deny',zdr:true}
  },key,signal,150000)
  if(status===401)disconnect()
  if(status)error(statusError(status))
  const result=data?.choices?.[0]
  if(result?.finish_reason==='length')error('输出长度超限，请减少材料或缩小需求后再试。')
  if(!result||result.finish_reason!=='stop'||result.message?.refusal||typeof result.message?.content!=='string')error('模型未完成生成，请调整目标或稍后重试。')
  return result.message.content
 }
 return {connected:()=>!!key,prepare,exchange,disconnect,cancel,complete}
}
