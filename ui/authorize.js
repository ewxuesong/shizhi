(()=>{
 const params=new URL(location.href).searchParams
 history.replaceState(null,'',location.pathname)
 const state=params.get('state'),code=params.get('code')
 const title=document.querySelector('h1'),detail=document.querySelector('p'),button=document.querySelector('button'),input=document.querySelector('input')
 let channel,retry,fallback,expiration
 function finish(heading,note){
  clearInterval(retry);clearTimeout(fallback);clearTimeout(expiration)
  title.textContent=heading;detail.textContent=note
  input.hidden=button.hidden=true;input.value='';button.onclick=null
  channel?.close()
 }
 if(window.top!==window.self||!/^[\w-]{43}$/.test(state||'')||!/^[A-Za-z0-9._~-]{10,1024}$/.test(code||'')){
  finish('未完成授权','请返回原工作台，重新点击「连接 OpenRouter」。');return
 }
 if(typeof BroadcastChannel!=='undefined'){
  channel=new BroadcastChannel('shizhi-auth-v1-'+state)
  channel.onmessage=e=>{
   if(!e.data?.received)return
   finish('已交回授权码','请回到原工作台查看连接状态。确认参考材料后再发送。')
   setTimeout(()=>window.close(),900)
  }
  const relay=()=>channel.postMessage({state,code})
  retry=setInterval(relay,1500);relay()
 }
 fallback=setTimeout(()=>{
  title.textContent='返回原工作台'
  detail.textContent='若工作台尚未自动连接，请复制一次性授权码，在原来的「拾知助手」中粘贴。请勿分享给他人。'
  button.hidden=false
  button.onclick=async()=>{
   const text=state+'.'+code
   try{await navigator.clipboard.writeText(text);button.textContent='已复制，请返回拾知'}
   catch{input.value=text;input.hidden=false;input.select();button.textContent='请手动复制已选中的文字'}
  }
 },3500)
 expiration=setTimeout(()=>finish('授权码已过期','请返回工作台重新授权。'),600000)
 window.addEventListener('pagehide',()=>finish('授权已结束','请返回工作台。'))
})()
