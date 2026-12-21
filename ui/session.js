// The default session only lives in this page. Persistent sign-in is opt-in.
// Non-extractable local keys protect against casual inspection of saved data.
// Like any browser session, a trusted device and a trusted site origin are required.
const database='shizhi-login-v1', item='desk-credential'
async function entry(action, value) {
  const db = await new Promise((resolve,reject)=>{
    const req = indexedDB.open(database,1)
    req.onupgradeneeded=()=>req.result.createObjectStore('account')
    req.onsuccess=()=>resolve(req.result)
    req.onerror=req.onblocked=()=>reject(Error('storage'))
  })
  try {
    return await new Promise((resolve,reject)=>{
      const tx=db.transaction('account',action==='get'?'readonly':'readwrite')
      const account=tx.objectStore('account')
      const req=action==='put'?account.put(value,item):account[action](item)
      tx.oncomplete=()=>resolve(req.result)
      tx.onabort=tx.onerror=()=>reject(Error('storage'))
    })
  }finally{db.close()}
}
export async function remember(token){
  const iv=crypto.getRandomValues(new Uint8Array(12))
  const key=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt'])
  const body=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,new TextEncoder().encode(token))
  await entry('put',{iv,key,body})
}
export async function recall(){
  const stored=await entry('get')
  if(!stored)return ''
  const {key,iv,body}=stored
  return new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv},key,body))
}
export const forget=()=>entry('delete')
