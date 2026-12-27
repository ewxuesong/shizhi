// Three independently zoomable plates. Paint them just once at the display
// resolution so scrubbing is repeatable, even with thousands of grass blades.
const cache = new WeakMap()
const W = 800, H = 450, cx = 473, cy = 265, tau = Math.PI * 2
const clamp = x => Math.max(0, Math.min(1, x))
const smooth = x => (x = clamp(x), x*x*(3-2*x))

function painter(c) {
  let seed = 782
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647
  function grad(x,y,a,b,...stops) {
    const g = c.createLinearGradient(x,y,a,b)
    stops.forEach((v,i) => g.addColorStop(i/(stops.length-1),v))
    return g
  }
  const vertical = (y,b,...stops) => grad(0,y,0,b,...stops)
  function path(d,fill,stroke,w=1) {
    const p = new Path2D(d)
    if (fill) { c.fillStyle = fill; c.fill(p) }
    if (stroke) { c.lineWidth = w; c.strokeStyle = stroke; c.stroke(p) }
  }
  function ellipse(x,y,r,h,fill) {
    c.beginPath(); c.ellipse(x,y,r,h,0,0,tau)
    c.fillStyle = fill; c.fill()
  }
  function paint(fill,y=0,h=H) { c.fillStyle=fill; c.fillRect(0,y,W,h) }
  // Each bank has a cool underside, a sunlit crown and drifting wisps.
  function cloud(x,y,k) {
    c.save(); c.translate(x,y); c.scale(k,k)
    const puffs = [[-105,-6,36,8],[-76,-15,35,16],[-46,-23,28,24],[-15,-39,32,34],[12,-45,30,40],[32,-30,25,27],[63,-19,29,20],[90,-10,34,10]]
    const fill = vertical(-74,4,'#fffef0','#fffdfa','#dcf2ff','#aad5f2')
    for(const [a,b,r,h] of puffs) {
      ellipse(a,b,r,h,fill)
      for(let i=0;i<12;i++) {
        const theta = Math.PI*(1+rnd()), s = 2+rnd()*r*.34
        ellipse(a+r*Math.cos(theta),b+h*Math.sin(theta),s,s*.87,fill)
      }
    }
    ellipse(2,-7,113,12,fill)
    for(let i=0;i<30;i++) {
      const a = rnd()*172-86
      ellipse(a,-6-rnd()*(39-Math.abs(a)*.35),rnd()*29+8,rnd()*11+2,'#b6d9fc50')
    }
    for(let i=0;i<17;i++) ellipse(rnd()*230-115,rnd()*15-3,15+rnd()*39,rnd()*2,'#ffffff9e')
    c.restore()
  }
  function ridge(y,k,fill,facets) {
    const pts = []
    for(let x=-8;x<=816;x+=4) {
      const n = 23*Math.sin(x/57)+13*Math.sin(x/27)+7*Math.sin(x/12)+2*Math.sin(x/3)
      pts.push([x,y+k*(n+rnd()*4)])
    }
    const d = 'M'+pts.join(' L')+' L816 450 H-8 Z'
    path(d,fill)
    if(facets) {
      c.save(); c.clip(new Path2D(d))
      for(const [x,b] of pts) {
        if(rnd()>.35) continue
        path('M'+x+' '+b+'l-23 22 4 -2 -20 29 55 -46Z',rnd()>.5?'#d6f4ff2b':'#1359a51c')
      }
      c.restore()
    }
  }
  function distance() {
    paint(vertical(0,266,'#0963ce','#3f9bf3','#88d5fc','#e4f9ff'))
    const glow = c.createRadialGradient(51,55,1,51,55,283)
    glow.addColorStop(0,'#b0f4ff62'); glow.addColorStop(1,'#82e8ff00')
    paint(glow)
    path('M0 35 L304 83 L123 57 Z M210 21 L401 64 L319 48Z','#d9f8ff9c')
    path('M800 40 L652 78 L729 60 Z M440 102 L486 91 L516 83 Z','#f2fffead')
    cloud(66,151,1.32); cloud(183,162,.68); cloud(239,166,.34)
    cloud(770,131,1.16); cloud(675,139,.44); cloud(474,155,.39)
    ridge(178,.58,vertical(158,220,'#84b7df','#d9e8f6'))
    ridge(200,.86,vertical(164,242,'#508ac3','#a6d6ef'),true)
    path('M146 224 L207 172 224 176 248 153 256 156 282 126 292 136 303 139 329 168 339 164 354 184 364 178 423 222Z',vertical(126,232,'#33689f','#5394c7','#b5dcf1'))
    path('M150 223 L207 172 224 176 248 153 256 156 282 126 269 156 275 152 258 178 260 166 239 192 240 184 211 207 222 183Z M305 189 L339 164 329 183 319 184Z','#96bfe0')
    path('M225 176 L248 153 256 156 282 126 292 136 303 139 320 158 297 147 303 155 285 142 289 152 281 147 270 163 274 149 251 170 249 164Z','#eaf8ff')
    path('M282 126 L292 136 303 139 319 157 299 146 304 155 284 141 289 151 278 146Z','#c2e1f6')
    cloud(631,236,.79); cloud(92,233,.77); cloud(197,246,.52)
    ridge(252,.79,vertical(216,290,'#2666a6','#6eade1'),true)
    for(let x=-24;x<885;x+=84) cloud(x,282+rnd()*23,.43+rnd()*.47)
    // Raised, backlit white ring with a subtly shaded inner edge.
    c.beginPath(); c.arc(628,195,135,0,tau)
    c.lineWidth=28; c.strokeStyle=grad(550,24,651,319,'#faffff','#a2cdf1','#6194ca'); c.stroke()
    c.beginPath(); c.arc(623,191,135,0,tau)
    c.lineWidth=25; c.strokeStyle=grad(536,29,642,300,'#fffef7','#ffffff','#f9feff','#c5e8ff'); c.stroke()
    path('M365 89 Q370 87 375 93 Q379 87 385 87 M391 76 Q395 75 397 79 Q402 75 405 76 M345 78 Q349 77 352 81 Q355 77 359 77',null,'#174880',1.7)
    cloud(811,272,.95)
  }
  function blades(x,y,k,colors,count,spread) {
    for(let i=0;i<count;i++) {
      const a=x+rnd()*spread, b=y+rnd()*7*k, h=(2+rnd()*12)*k
      const lean=(rnd()-.3)*h, w=(.25+rnd()*1.52)*k
      c.fillStyle = colors[Math.floor(rnd()*colors.length)]
      c.beginPath(); c.moveTo(a,b)
      c.quadraticCurveTo(a+w,b-h*.56,a+lean,b-h)
      c.quadraticCurveTo(a+w*2,b-h*.5,a+w,b)
      c.closePath(); c.fill()
    }
  }
  function hiker() {
    // Coordinates relative to the centre of the jacket.
    c.save(); c.translate(cx,cy)
    ellipse(21,106,54,4,'#214b2cb5')
    path('M-21 33 L20 34 21 67 24 103 9 104 5 80 0 53 -9 77 -12 104 -26 104 -24 87 -24 70Z',grad(-23,40,17,72,'#30414a','#142236','#253045','#08182d'))
    path('M-21 38 L-16 50 -19 73 -12 68 -21 84 -23 99 -26 99 -24 70Z M8 48 L10 63 16 77 11 75 12 90 7 73 1 57Z','#506072')
    path('M-26 97 L-12 97 -11 108 -32 108 -31 104 -27 102Z M10 97 L24 97 25 103 30 105 30 108 10 108Z','#101d2a')
    path('M-32 107 H-11 M11 107 H30',null,'#d38d4b',1.8)
    path('M-24 19 L-24 39 -28 43 -34 39 -32 23Z M22 23 L26 43 31 43 33 39 31 22Z','#152637')
    path('M-13 -24 Q-26 -21 -29 -14 L-32 4 -31 11 -35 30 -24 33 -17 4 19 13 23 32 34 30 31 7 27 -14 Q23 -21 12 -24Z',grad(-28,-16,30,16,'#ffd23b','#ff7904','#fa5506','#c33213','#ef550d'))
    path('M-22 -17 L-19 3 -21 16 -20 22 -24 36 Q-2 43 23 36 L20 21 21 15 18 8 21 -19 5 -26Z',grad(-19,0,22,11,'#ff9910','#ff7304','#ff5403','#d8360b'))
    path('M-20 -11 L-19 10 -15 18 -19 27 -12 23 -19 34 6 35 -3 32 17 31 -1 26 17 20 10 19 19 10 20 19 23 36 Q-2 43 -24 36 L-20 22 -21 16Z M-32 4 L-25 13 -31 11 -28 16 -35 30 -30 15Z M25 2 L29 13 24 21 29 17 27 23 32 29 23 32 19 10Z','#af2b106e')
    path('M-24 34 L-18 11 -21 -14 M-32 4 L-28 -13 -20 -20 0 -25 M-33 27 L-30 15 M-16 -7 L-4 -3',null,'#ffcb4c',1.6)
    path('M-21 -17 L-19 4 -20 14 -7 20 M19 -17 L17 5 19 14 9 20 M-21 34 Q2 39 21 34 M-33 26 L-25 29 M24 27 L33 25',null,'#9b330e',1.1)
    path('M-21 -17 L-13 -21 19 17 17 24 12 21Z','#242d33')
    path('M-15 -16 L13 16',null,'#596068',1)
    path('M-16 -26 Q-20 -40 -14 -49 Q-10 -56 0 -55 Q15 -55 16 -41 L15 -30 20 -23 13 -15 -4 -10 -21 -20Z',grad(-12,-54,8,-14,'#ffc431','#ff8614','#fa5404','#a52b0e'))
    path('M-16 -30 Q-21 -50 -5 -54 L3 -54 Q-13 -52 -16 -30 M-17 -25 Q-8 -32 5 -28 L-7 -27 -19 -20Z','#ffda5f')
    path('M-20 -20 Q-3 -21 12 -26 L19 -23 -5 -12 -17 -17 0 -17Z','#ff6811')
    path('M2 -53 Q8 -36 6 -30 M-12 -24 Q-6 -30 9 -29',null,'#c23e0d')
    path('M5 8 L20 14 21 25 17 29 3 26 0 19Z','#172537')
    path('M4 10 L20 15 18 20 3 17Z','#344453')
    path('M10 16 L14 17 13 21 9 20Z','#dae3da')
    c.restore()
  }
  function middle() {
    path('M0 289 Q83 262 226 300 Q310 321 434 313 C534 303 619 261 800 242 V450 H0Z',vertical(251,355,'#97d739','#75b630','#498d36'))
    path('M0 297 Q102 271 255 318 Q384 361 574 278 Q458 359 298 364 H0Z','#28783d')
    path('M380 340 Q480 280 800 269 V450 H0 V330 Q149 369 380 340Z',grad(544,278,575,406,'#abde37','#79b428','#489320','#235f27'))
    for(let x=0;x<800;x+=12) {
      const y=313-64*clamp((x-430)/345)+10*Math.sin(x/84)
      if(x>456) blades(x,y+3,.37,['#8eca2b','#b8e43d','#afd539'],24,18)
      if(x<237) blades(x,280+Math.pow((x-85)/35,2)+2,.25,['#76b832','#8ebb21','#8dbc29'],12,18)
    }
    for(let i=0;i<1700;i++) {
      const x=800*rnd(),y=346+rnd()*98-61*clamp((x-372)/400)
      blades(x,y,(y-250)/121,['#b7dd3e','#91c72e','#458729','#43852f','#78a423','#b1cd28'],3,8)
      if (rnd()<.062) ellipse(x,y-3,rnd()*1.7+.65,1.2,'#fff5bf')
    }
    hiker()
  }
  function front() {
    const crest = x => 388 - 56*Math.pow((x-425)/362,2)+8*Math.sin(x*.03)
    const pts = []
    for(let x=-10;x<820;x+=4) pts.push([x,crest(x)])
    path('M'+pts.join(' L')+' L820 450 H-10 Z',vertical(343,449,'#5c9314','#256118','#083e28'))
    for(let x=-40;x<820;x+=9) {
      const y=crest(x)
      blades(x,y,.84+Math.abs(x-cx)/200,['#d2e943','#cbe634','#a1c32c','#6ea41d','#678e0e'],17,11)
      blades(x,y+8,1.63+Math.abs(x-cx)/334,['#b3d822','#6e941e','#75ae15','#408217'],27,15)
      blades(x,y+44,3.33,['#b2d128','#8db519','#4b8d18','#286e1f','#30751c','#427c10'],24,12)
      blades(x,456,4.35,['#7ba216','#679115','#246d29','#164922','#0f5529','#236320'],13,21)
    }
    blades(433,383,1.54,['#97cc2f','#a4ce25','#6ca823'],58,26)
    for(let i=0;i<44;i++) {
      const x = rnd()*800, y = crest(x)+rnd()*40-12, k = .5+rnd()*.85
      if(Math.abs(x-cx)<67)continue
      c.save(); c.translate(x,y); c.scale(k,k)
      path('M0 0 Q-8 17 -8 45',null,'#a5cb45',1.35)
      for(let j=0;j<6;j++) {
        c.rotate(tau/6); ellipse(0,-3,1.55,3.6,'#fffbdc')
      }
      ellipse(0,0,2.45,2.1,'#ffb517')
      c.restore()
    }
  }
  return [distance,middle,front]
}

function plates(c,width) {
  const old = cache.get(c)
  const size = Math.min(1920, Math.max(800, c.canvas?.width || width))
  if(old?.size === size) return old.layers
  const layers = [0,1,2].map(i => {
    const sheet = c.canvas?.ownerDocument?.createElement('canvas')
      || (typeof OffscreenCanvas === 'function' && new OffscreenCanvas(size,Math.round(size*H/W)))
    if(!sheet) return null
    sheet.width = size
    sheet.height = Math.round(size*H/W)
    const ctx = sheet.getContext('2d')
    ctx.scale(sheet.width/W,sheet.height/H)
    painter(ctx)[i]()
    return sheet
  })
  cache.set(c,{size,layers})
  return layers
}

export function drawFlight(ctx,width,height,index,t) {
  if(!ctx || !(width>0 && height>0)) return
  const c=ctx, s=Math.max(0,Math.min(2,index|0)), time=clamp(+t||0)
  const sec=time*6, slow=clamp(sec-4)
  // Constant velocity for 4 s, linearly taper to zero at 5 s, then hold.
  const travel=s===0 ? 0 : s===1 ? time : (Math.min(sec,4)+slow-slow*slow/2)/4.5
  const zoom=[.03,.08,.16].map(z=>1+travel*z)
  const fade=1-smooth((time-.78)/.22)
  const isolate=[0,1,2].map(i=>smooth((time-i*.25)*12)*fade)
  const layerIdx = Math.min(2,Math.floor(time*4))
  const layers = plates(c,width)
  const dark='#061b36ed', pop='#ff8338', white='#fafcfe'
  function text(str,x,y,size,fill=white,bold=600) {
    c.fillStyle=fill; c.textAlign='left'; c.textBaseline='middle'
    c.font=bold+' '+size+'px -apple-system,"PingFang SC","Microsoft YaHei",sans-serif'
    c.fillText(str,x,y)
  }
  function box(x,y,w,h,r,color) {
    c.beginPath()
    if(c.roundRect)c.roundRect(x,y,w,h,r)
    else c.rect(x,y,w,h)
    c.fillStyle=color; c.fill()
  }
  function stroke(points,color,w=1.7) {
    c.beginPath()
    points.forEach(([x,y],i)=> i?c.lineTo(x,y):c.moveTo(x,y))
    c.strokeStyle=color;c.lineWidth=w;c.stroke()
  }
  function mark(x,y,r,fill) {
    c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=fill;c.fill()
  }
  c.save()
  try {
    c.scale(width/W,height/H)
    c.beginPath();c.rect(0,0,W,H);c.clip()
    c.lineCap='round';c.lineJoin='round'
    for(let i=0;i<3;i++) {
      c.save()
      const k=zoom[i]
      c.translate(cx,cy)
      c.scale(k,k)
      c.translate(-cx,-cy)
      if(s===0 && i>0) c.translate(0,[0,9,29][i]*(isolate[0]-isolate[i]))
      if(layers[i]) c.drawImage(layers[i],0,0,W,H)
      else painter(c)[i]()
      c.restore()
      if(!s && i<2) {
        c.fillStyle='rgba(7,25,57,'+(.31*isolate[i+1])+')'
        c.fillRect(0,0,W,H)
      }
    }

    if(s<2) {
      const targets=[[281,133],[cx,cy],[359,388]]
      const labels=['远山','人物','草叶']
      const ys=[94,212,330]
      for(let i=0;i<3;i++) {
        const active=s===0 && i===layerIdx && time<.8
        const [x0,y0]=targets[i]
        const x=cx+(x0-cx)*zoom[i], y=cy+(y0-cy)*zoom[i]
        const yy=ys[i], end=s===0?168:197
        const reveal=s===0&&i>0?smooth((time-i*.25)*10):1
        c.save()
        c.globalAlpha=reveal
        const leader=[[end,yy],[end+(x-end)*.43,yy],[x,y]]
        stroke(leader,'#06245673',4)
        stroke(leader,white,1.55)
        mark(x,y,5.3,white); mark(x,y,3.3,pop)
        box(24,yy-21,end-24,42,10,dark)
        if(active)box(24,yy-14,4,28,2,pop)
        text(labels[i],38,yy+1,21)
        const info=s===0?['背景','中景','前景'][i]:Math.round(zoom[i]*100)+'%'
        text(info,100,yy+1,21,active||s===1?'#ffb56c':'#b5dafa')
        c.restore()
      }
      if(s===1) {
        for(const a of [-1,1]) for(const b of [-1,1]) {
          const x=cx+a*33, y=cy+b*30
          stroke([[x-a*11,y],[x,y],[x,y-b*11]],white,2.3)
        }
        for(const a of [-1,1]) {
          const x=cx+a*(148+122*time),y=405
          stroke([[x-a*38,y],[x,y],[x-a*11,y-8],[x,y],[x-a*11,y+8]],white,2.5)
        }
      }
    } else {
      box(23,292,284,137,15,dark)
      text(['匀速推进','逐渐减速','停稳定格'][sec<4?0:sec<5?1:2],42,321,22)
      text(sec.toFixed(1)+' s',216,321,21,'#ffb56c')
      const x=n=>47+n*38, y=n=>346+36*clamp(n-4)
      const line=[[x(0),346],[x(4),346],[x(5),382],[x(6),382]]
      stroke([[x(0),382],[x(6),382]],'#51647b',1)
      stroke(line,'#8fa8bc',2)
      c.save()
      c.beginPath();c.rect(0,0,x(sec),H);c.clip()
      stroke(line,pop,3.8)
      c.restore()
      mark(x(sec),y(sec),5,white)
      for(const i of [0,4,5,6]) text(i+'',x(i)-5,406,17,'#cee4f9')
      text('速度',84,365,15,'#cee4f9',500)
    }
  } finally { c.restore() }
}
