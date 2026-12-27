// Pure, seekable visual lessons. All examples are drawn from primitives.
// The caller owns the animation clock, pixel ratio, narration and UI.
const ink='#0c1423', panel='#192941', line='#364d69', white='#fff8eb', paper='#fce6cb',
      orange='#ff602e', blue='#70c8ff', ice='#c6e5fb', pale='#a0b9cf', deep='#194c73',
      navy='#123150', green='#71e5bd', sun='#ffb259', tau=2*Math.PI
const clamp=x=>Math.min(1,Math.max(0,x))
const smooth=x=>(x=clamp(x),x*x*(3-2*x))
const mix=(a,b,k)=>a+(b-a)*k

export function drawScene(ctx,width,height,guide,index,t) {
  if(!ctx||!(width>0&&height>0))return
  const id=guide?.id||'', s=Math.max(0,Math.min(2,index|0)), time=clamp(+t||0), c=ctx
  const ease=(start=0,end=1)=>smooth((time-start)/(end-start))
  const u=ease(.05,.88), phase=Math.min(2,Math.floor(time*3))
  function save(f){c.save();try{f()}finally{c.restore()}}
  function at(x,y,k,fn){save(()=>{c.translate(x,y);c.scale(k,k);fn()})}
  function rect(x,y,w,h,r,fill,edge,weight=2){
    if(w<=0||h<=0)return
    c.beginPath()
    if(c.roundRect)c.roundRect(x,y,w,h,Math.min(r,w/2,h/2))
    else c.rect(x,y,w,h)
    if(fill){c.fillStyle=fill;c.fill()}
    if(edge){c.strokeStyle=edge;c.lineWidth=weight;c.stroke()}
  }
  function dot(x,y,r,color,h=r){
    if(!(r>0&&h>0))return
    c.fillStyle=color;c.beginPath();c.ellipse(x,y,r,h,0,0,tau);c.fill()
  }
  function path(coords,color,w=3,dash=false){
    c.beginPath()
    coords.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y))
    if(!w){c.closePath();c.fillStyle=color;c.fill();return}
    c.strokeStyle=color;c.lineWidth=w
    if(dash)c.setLineDash([6,8])
    c.stroke();if(dash)c.setLineDash([])
  }
  const ln=(x,y,a,b,...args)=>path([[x,y],[a,b]],...args)
  function label(str,x,y,color=white,sz=26,max=700,align='center',bold=600){
    c.fillStyle=color;c.font=bold+' '+sz+'px -apple-system,"PingFang SC","Microsoft YaHei",sans-serif'
    c.textAlign=align;c.textBaseline='middle';c.fillText(str,x,y,max)
  }
  function under(str){label(str,400,402,ice,26,730)}
  function arrow(x,y,a,b,color=orange,progress=1){
    const k=Math.atan2(b-y,a-x)
    a=mix(x,a,progress);b=mix(y,b,progress)
    ln(x,y,a,b,color,3,true)
    at(a,b,1,()=>{c.rotate(k);path([[-13,-7],[0,0],[-13,7]],color,4)})
  }
  function guideLine(y,l=53,r=747){ln(l,y,r,y,blue,1.8,true)}
  function row(labels,draw,focus=phase,wide=225){
    const count=labels.length,step=744/count,w=Math.min(wide,step-18)
    labels.forEach((name,i)=>{
      const x=28+step*(i+.5), active=i===focus
      const k=ease(i*.24,.4+i*.24)
      rect(x-w/2,58,w,269,16,panel,active?orange:line,active?3:1.5)
      save(()=>{
        c.clip()
        at(x,192,w/225,()=>draw(i,k,active))
      })
      label(name,x,367,active?white:pale,27,w)
      if(active){
        const q=clamp(time*count-i), x0=x-w*.31
        ln(x0,404,x+w*.31,404,line,3)
        ln(x0,404,x0+w*.62*q,404,orange,3)
        dot(x0+w*.62*q,404,4,orange)
      }
    })
  }
  function ring(x,y,r,col,w=3,f=1){
    c.beginPath();c.arc(x,y,r,-tau/4,tau*(f-.25));c.strokeStyle=col;c.lineWidth=w;c.stroke()
  }
  function sphere(x,y,r,col=blue,l=-1){
    const g=c.createRadialGradient(x+l*r*.43,y-r*.52,0,x,y,r)
    g.addColorStop(0,white);g.addColorStop(.32,col);g.addColorStop(.8,col===orange?'#c83a1e':deep);g.addColorStop(1,navy)
    dot(x,y,r,g)
  }
  function badge(str,x,y,col=ice){
    const w=Math.max(72,str.length*23+30)
    rect(x-w/2,y-21,w,42,12,ink+'ee')
    label(str,x,y,col,22,w-12)
  }

  // A paper terrain scene, reused only where the lesson needs a picture.
  function vista(x,y,w,h,k=1,a=ice,b=blue,d=navy,grain=false,sunColor=sun){
    save(()=>{
      rect(x,y,w,h,5,a);c.clip();c.translate(x,y);c.scale(w/200,h/160)
      dot(148,49,23,sunColor,23*w*160/(h*200))
      path([[0,123],[0,88],[47,30],[102,90],[126,65],[215,112],[215,190],[0,190]],b,0)
      path([[0,79],[64,113],[117,85],[166,108],[203,62],[203,185],[0,185]],d,0)
      for(let j=0;j<4;j++){
        const X=24+j*6
        path([[X-8,131],[X,90+j*4],[X+8,131]],d,0)
      }
      path([[83,164],[115,123],[102,114],[118,99],[110,115],[128,123],[117,164]],paper,0)
      if(grain)for(let j=0;j<400;j++)dot(j*119.3%200,j*j*3.35%160,.67,'#fff4')
      if(k<1)rect(0,0,200*(1-k),160,0,'#09152190')
    })
  }
  function can(x,y,k=1,col=orange,light=-1){
    at(x,y,k,()=>{
      dot(-light*26,60,76,'#03112758',11)
      const g=c.createLinearGradient(-45*light,0,45*light,0)
      g.addColorStop(0,'#0b1a2780');g.addColorStop(.35,'#131a1c10');g.addColorStop(.78,'#ffffff64');g.addColorStop(1,'#f3d6aa13')
      rect(-44,-57,88,116,12,col)
      rect(-44,-57,88,116,12,g)
      dot(0,-51,44,white,11);dot(0,-50,34,paper,7)
      ring(0,1,18,ink,6)
      ln(-19,32,19,32,ink,4)
    })
  }
  // Rig in local coordinates. Feet are pinned through anticipation and landing.
  function puppet(x,y,k=1,body=orange,bend=0,arm=0,turn=0){
    at(x,y,k,()=>{
      const hip=-68+28*bend,neck=hip-66+14*bend,X=15*bend
      const profile=Math.abs(turn)===1
      dot(0,4,57,'#0003',6)
      for(const side of [-1,1]){
        const foot=side*(profile?10:23)
        path([[side*12,hip],[side*(profile?6:16)+25*bend,hip/2],[foot,-5]],side===1?ice:'#7a9bb7',18)
        ln(foot-3,-3,foot+10,-3,white,10)
      }
      ln(0,hip-6,X,neck,body,profile?37:47)
      for(const d of [-1,1]){
        const ax=X+d*(profile?5:17),ay=neck+7
        const elbow=ax+d*((profile?8:15)+arm*10)-bend*22,handY=ay+43-arm*85
        const handX=elbow+d*(profile?4:10)-bend*20
        path([[ax,ay],[elbow,ay+24-arm*28],[handX,handY]],body,14)
        dot(handX,handY,7,paper)
      }
      const yy=neck-35
      dot(X,yy,26,turn===2?ink:paper)
      dot(X,yy-15,27,ink,14)
      if(turn===2){
        path([[X-11,neck+36],[X,neck+23],[X+11,neck+36]],ink,4)
      }else{
        const f=turn===1?1:turn===-1?-1:0
        if(f)dot(X+26*f,yy+2,6,paper,4)
        else dot(X-10,yy,3,ink,5)
        dot(X+(f?14*f:10),yy,3,ink,5)
        dot(X-10,yy+10,3.5,orange)
      }
      rect(X-23,yy-31,46,14,7,sun)
    })
  }

  function motion(){
    if(id==='jump-weight'){
      const labels=['腾空轨迹','预备动作与落地缓冲','关键帧检查']
      label(labels[s],400,57,white,28)
      ln(56,332,744,332,line,3);ln(400,321,400,340,white,4)
      if(s===2){
        ;['下蹲','蹬地','触地','站稳'].forEach((name,i)=>{
          const x=115+190*i,active=Math.min(3,Math.floor(4*time))===i
          puppet(x,329-[0,64,28,0][i],.94,active?orange:deep,[1,0,.5,0][i],[0,1,.6,0][i])
          label(name,x,385,active?white:pale)
        })
        return
      }
      const h=s?ease(.25,.78):u
      const squash=s?(ease(.02,.18)-ease(.21,.32))+(ease(.72,.82)-ease(.84,.99))*.82:0
      const flight=Math.sin(h*Math.PI),x=150+500*h
      path(Array.from({length:33},(_,j)=>[150+500*j/32,265-110*Math.sin(j/32*Math.PI)]),blue,2,true)
      dot(x,331,64-32*flight,'#0a0e19',8)
      puppet(x,329-flight*110,.82,orange,squash,flight*.94,1)
      under(s?time<.26?'压低重心，双脚留在原地':time<.78?'蹬伸，向前腾空':'先屈膝吸收冲击，再站直':'固定机位，记录离地和触地的位置')
      return
    }
    if(id==='script-shots'){
      if(s===0){
        guideLine(156);puppet(187,325,1,blue,0,0,1);puppet(613,325,1,orange,0,0,-1)
        arrow(245,154,370,154,blue,u);arrow(554,154,430,154,sun,u)
        dot(559,244,10,sun);badge('道具',480,245)
        under('同侧拍摄，保持人物左右关系')
      }else{
        row(s===1?['交代关系','递出线索','切到反应']:['前一镜末帧','下一镜首帧','检查视线'],(i,k)=>{
          if(i===0&&s===1){puppet(-55,85,.73,blue,0,0,1);puppet(55,85,.73,orange,0,0,-1);return}
          if(i===2){puppet(-5,237,1.75,blue,0,0,1);return}
          ln(124,-23,35,-15,orange,54);ln(35,-15,-12,-9,paper,30)
          ln(-15,-5,-15,61,sun,9);ring(-15,-6,15,sun,8);ln(-15,51,3,51,sun,8)
          ring(-15,23,30+27*k,blue,2)
        })
        if(s===2)guideLine(212,95,455)
      }
      return
    }
    if(id==='match-cut'){
      const v=2*u, ballX=v<1?150+250*v:400+250*(v-1)
      rect(51,52,698,286,12,panel)
      if(s!==2||v<1){guideLine(193);ln(400,52,400,338,blue,2,true)}
      if(s===0){ring(400,193,64,orange,3);dot(mix(182,400,u),193,62,blue)}
      else{
        if(s===2&&v>=1)vista(51,52,698,286)
        dot(ballX,193,62,s===2&&v>1?orange:sun)
        if(s===1)arrow(115,285,660,285,white,u)
      }
      under(['先让两个主体的中心和半径重合','保持运动方向和速度','经过中心时换场，动作继续'][s])
      return
    }
    const recording=id==='narrate-demo'
    const names=recording?['定位','点击','完成']:['困境','操作','效果','片尾']
    const stops=recording?[0,4,7,12]:[0,2,6,9,12]
    const pos=time*12, which=names.findIndex((_,i)=>pos<stops[i+1])
    const selected=which<0?names.length-1:which
    if(recording){
      rect(125,44,550,137,15,panel)
      rect(325,80,150,65,12,pos<6?orange:green)
      label(pos<6?'添加':'已添加',400,113,ink)
      const x=mix(177,452,ease(0,.39)),y=mix(62,118,ease(0,.39))
      path([[x,y],[x+5,y+40],[x+15,y+30],[x+35,y+25]],white,0)
      if(pos>4&&pos<6)ring(452,118,(pos-4)*35+4,orange)
    }else{
      rect(170,37,460,146,14,panel)
      const lit=pos>=5
      const glow=c.createRadialGradient(392,106,4,392,106,147)
      glow.addColorStop(0,'#ffdf815c');glow.addColorStop(1,'#ffdb8500')
      if(lit)dot(392,106,147,glow,73)
      ln(313,159,475,159,white,6);ln(445,157,445,64,ice,8);ln(445,64,389,64,ice,8)
      dot(389,97,17,lit?sun:line)
      path([[356,94],[376,62],[403,62],[419,94]],orange,0)
      if(selected===1){dot(445,134,10,white);ring(445,134,14+(pos-2)*6,sun,2)}
      if(s===1&&lit)badge('点亮',545,126)
    }
    const X=n=>70+55*n
    names.forEach((name,i)=>{
      const x=X(stops[i])
      rect(x,223,X(stops[i+1])-x-4,54,8,i===selected?orange:deep)
      label(name,(x+X(stops[i+1]))/2,251,white,24)
    })
    stops.forEach(v=>label(v+'s',X(v),203,pale,21))
    if(s){
      if(recording&&s===1){
        for(let j=0;j<103;j++){let h=5+12*Math.abs(Math.sin(j*j));ln(75+6.3*j,315-h,75+6.3*j,315+h,blue,3)}
      }else if(recording||s===1){
        for(const [a,b,k] of recording?[[1,4,'添加'],[7,12,'已完成']]:[[5,9,'灯光亮起'],[9,12,'产品名称']]){
          rect(X(a),293,X(b)-X(a)-4,45,7,ice);label(k,(X(a)+X(b))/2,316,ink,23)
        }
      }else label('已关闭声音与字幕',400,314,pale,24)
    }
    ln(X(pos),217,X(pos),347,white,3);dot(X(pos),217,5,white)
    under((recording?['保留入口、动作、结果三个时刻','按操作时长安排讲解','操作前提示入口，完成后确认结果']:['按时间线划分四段','动作先发生，字幕再解释','关掉提示后，还能看出发生了什么吗？'])[s])
  }

  function image(){
    if(id==='character-turn'||id==='character-wardrobe'){
      const spin=id==='character-turn'
      row((spin?[['正面','侧面','背面'],['面部轮廓','肩线厚度','背部结构'],['正面','斜侧','背面']]:[['发际线','脸部轮廓','识别点'],['橙色','蓝色','米白'],['基准','抬手','转身']])[s],(i,k)=>{
        const turn=spin?(s===1?[1,1,2][i]:i):(s===2&&i===2?1:0)
        const body=spin?(s===2?ice:orange):(s===1?[orange,blue,white][i]:blue)
        puppet(0,104,1.14,body,0,!spin&&s===2&&i===1?k:0,turn)
        if(!s&&!spin)ring([-1,0,-11][i],[-115,-88,-78][i],[31,39,14][i],sun,3,k)
        if(spin&&s===1)ring([28,21,0][i],[-89,-44,-10][i],27,blue,3,k)
      })
      if(!s&&spin)for(const y of [73,104,140,214,296])guideLine(y)
      return
    }
    if(id==='relight-photo'){
      row(s===0?['参考物投影','反推光源']:s===1?['左侧光','右侧光']:['匹配色温','检查轮廓'],(i,k)=>{
        const d=s===1&&i===1?1:-1
        rect(-113,20,226,130,1,deep)
        dot(-d*54,54,64,'#0c172c91',13)
        sphere(0,3,51,s===2&&i===0?sun:ice,d)
        dot(81*d,-80,12,sun)
        if(s===0&&i===1)arrow(71,65,-63,-71,orange,k)
        else if(s===2&&i===1)ring(0,3,54,orange,4,k)
        else arrow(67*d,-68,36*d,-39,sun,.2+.8*k)
      },time<.5?0:1,310)
      return
    }
    if(id==='lineart-color'){
      row([['暖色底稿','冷色底稿'],['检查溢色','收紧色块'],['放大前','放大后']][s],(i,k)=>{
        rect(-120,-110,240,220,3,paper)
        dot(0,0,s===2?92:73,!s&&i?blue:orange)
        for(let j=0;j<7;j++){
          const a=j*tau/7,x=Math.sin(a)*46,y=Math.cos(a)*46
          dot(x+(i===0&&s===1?10:0),y,26,s===0&&i?deep:sun)
          ring(x,y,26,ink,3.5,s===1?k:1)
        }
        dot(0,0,30,white);ring(0,0,30,ink,s===2&&i?2:4)
        if(s===2&&i===1){ring(0,0,35,ink,1.5);ring(0,0,42,blue,2,k)}
      },time<.5?0:1,313)
      return
    }
    if(id==='local-edit'){
      const stage=(x,k,second)=>{
        at(x,195,k,()=>{
          rect(-170,-120,340,240,6,paper)
          rect(-170,21,340,99,0,'#efbd88')
          label('A',-125,-76,ink,35)
          ln(-148,-44,-102,-44,ink,3)
          for(let j=0;j<3;j++)ln(-148,j*9-24,-96,j*9-24,ink,2)
          can(19,0,second ? .94 : 1,second?blue:orange)
          if(!s){
            rect(-53,-84,175,179,24,'#3477aa55',deep)
            ring(-126,-72,30,orange,3,u)
          }
          if(s===2){
            for(const x of [-128,133]){ln(x-7,80,x+7,80,navy);ln(x,73,x,87,navy)}
          }
        })
      }
      if(s===1){stage(215,.95,false);stage(585,.95,true);ring(time<.5?232:603,252,34,white,3)}
      else{stage(400,1.27,false);if(s===2)save(()=>{rect(332,88,223*u,227,6);c.clip();stage(400,1.27,true)})}
      under(['框住主体和投影，避开文字','并排检查接触点与比例','对齐底片，保留选区外的细节'][s]);return
    }
    if(id==='photo-cutout'){
      if(s===2){
        row(['同一组色样','改变前景'],(i,k)=>{
          vista(-115,-110,230,220,1,paper,blue,navy,true)
          if(i)dot(108,125,100*k,deep)
        },time<.5?0:1,310)
      }else{
        vista(150,45,500,303,1,paper,blue,navy)
        if(!s){
          ;[[268,109],[520,138],[421,300]].forEach(([x,y],i)=>ring(x,y,33,orange,4,ease(i*.25,.4+i*.25)))
          under('保留山峰、太阳与小径的轮廓')
        }else{
          ;[paper,blue,navy].forEach((col,i)=>{
            rect(40,70+i*93,80,61,7,col,i===phase?orange:line,3)
            label(['远','中','近'][i],80,101,i===2?white:ink)
          })
          under('浅色留给天空，深色落在近景')
        }
      }
      return
    }
    if(id==='color-script'){
      const cols=[ice,navy,orange]
      if(s===0){
        vista(75,57,439,291,1,ice,blue,navy,false,orange)
        ;[[243,101],[273,295],[399,146]].forEach(([x,y],i)=>{
          const k=ease(i*.22,.45+i*.22),dest=112+i*94
          ring(x,y,12,white)
          dot(mix(x,638,k),mix(y,dest,k),12+24*k,cols[i]);ring(638,dest,36,white,2)
        })
      }else if(s===1){
        let x=70
        ;[60,30,10].forEach((n,i)=>{
          const w=n*6.6
          rect(x,96,w-3,197,4,cols[i])
          label(n+'%',x+w/2,193,i===1?white:ink,i===2?24:36,w-5)
          if(i===phase)ln(x,313,x+w-3,313,orange,7)
          x+=w
        })
      }else{
        for(let i=0;i<2;i++){
          rect(60+i*350,72,330,246,12,ice)
          label('光与海',225+i*350,181,i?navy:'#96c6db',62)
          rect(174+i*350,232,102,12,5,i?orange:'#b7d6ef')
        }
        ln(83+350*u,334,369+350*u,334,orange,4)
      }
      under(['从同一张画面提取三种颜色','分配底色、辅助色与强调色','相同字号，检查明暗反差'][s])
    }
  }

  function design(){
    if(id==='material-type'){
      const g=c.createLinearGradient(280,0,520,0)
      ;[sun,orange,white,sun,orange].forEach((col,i)=>g.addColorStop(i/4,col))
      const col=s===0?white:s===1?'#737f91':g
      path([[264,314],[391,85],[536,314]],col,59)
      ln(292,235,492,235,s===1?white:col,47)
      if(!s)ring(395,189,49,orange,4,u)
      else if(s===1){ring(308,234,45,orange,3,u);ring(482,234,45,orange,3,u)}
      else dot(352+u*125,225,10,white)
      under(['标出最窄的负空间','用灰度区分前后笔画','控制高光，保留字形'][s])
      return
    }
    const product=id==='product-gallery', brief=id==='design-briefing', brand=id==='brand-directions'
    const compare=(id==='poster-series'||brand)&&s===1||brief&&s===2
    const labels=product?[['版心','主体','光向'],['完整外观','结构细节','使用场景'],['统一视角','统一投影','统一基线']]:
      brand?[['使用者','关键动作','视觉气质'],['冷色硬光','暖色柔光'],['标准色','主标题','主按钮']]:
      brief?[['使用位置','受众','可变项'],['标题置顶','标题置顶','图形优先'],['标题居上','标题居下']]:
      id==='editorial-grid'?[['六列网格','边距','基线'],['一级标题','主体图形','说明文字'],['同一版式','替换图案','统一编号']]:
      [['圆形','同心轮廓','水波'],['冷色方案','暖色方案'],['固定布局','局部替换','成组检查']]
    row(labels[s],(i,k)=>{
      const grid=id==='editorial-grid', cold=compare&&i===0&&!brief
      const bg=cold?ice:paper
      rect(-113,-136,226,272,0,bg)
      const Y=brief&&(s===2&&i===1||s===1&&i===2)?89:-89
      const ac=cold?deep:orange
      if(product||brand){
        if(i===2&&s===1)vista(-118,-135,236,270)
        if(brand&&s===0&&i===0)puppet(0,64,.72,deep)
        else can(0,0,product&&s===1&&i===1?1.9:1,s===0&&i===0?white:ac)
        if(i===2&&!s)arrow(-83,-73,-54,-32,deep,k)
        if(brand){
          rect(-52,74,104,28,12,ac)
          label('了解',0,88,white,18)
          if(s!==1){
            const j=s===0?[0,2,1][i]:i
            rect([-53,-98,-60][j],[-67,-108,68][j],[106,118,120][j],[137,34,40][j],8,null,deep,2)
          }
        }
      }else{
        const d=compare?0:i
        dot(0,0,70,cold?deep:orange)
        if(grid||brief){
          if(grid&&s===2&&i===1)for(let v=0;v<3;v++)ln(-84,11+23*v,84,11+23*v,navy,16)
          else if(grid&&s===2&&i===2||brief&&s===1&&i===1)dot(0,25,45,navy)
          else path([[-97,56],[7,-38],[97,52],[90,63],[-97,63]],navy,0)
          dot(-30,26,16,ice)
        }else for(let j=0;j<4;j++)ring(d===2?j*5:0,d===2?j*5:0,14+j*15,d===1?ink:paper,3,k)
      }
      if(product||brand)rect(-86,Y-8,104,14,1,ink)
      else label(grid?'山与海':brief?'青山茶':'回响',-86,Y,ink,25,110,'left',800)
      label('0'+(i+1),66,Y,ac,24)
      if(!brand)rect(-86,-Y-3,115,6,2,navy)
      if(grid&&!s&&i===1)rect(-88,-104,176,208,0,null,deep,3)
      else if(grid&&s===1){
        const y=[-108,-73,78][i],h=[34,146,22][i]
        rect(-96,y,192,h,3,null,deep,2)
        ln(-96,y,-96+192*k,y,blue,5)
      }else if(!s&&!brand){
        const a=grid?(i===0?6:0):2
        if(a)for(let j=0;j<=a;j++)ln(-88+176*j/a,-118,-88+176*j/a,-118+235*k,'#21547688',1.6,true)
        for(let j=0;j<3;j++)ln(-112,104*(j-1),-112+224*k,104*(j-1),'#21547688',1.6,true)
      }
    },compare?+(time>.5):phase,compare?254:217)
    if(s===2&&!compare)guideLine(86)
  }

  function object(){
    const render=id==='render-pilot', clay=id==='clay-set'
    if(render&&s===2){
      ;[['静帧',3,40],['运动',5,60],['反射',8,20]].forEach(([name,n,m],i)=>{
        const y=81+i*97
        label(name,104,y,pale)
        rect(172,y-20,n*m*1.27*ease(i*.16,i*.16+.49),40,8,[blue,orange,ice][i])
        label(m+' 帧 × '+n+' 秒',668,y,white,24)
      });under('示例估时：120 + 300 + 160 = 580 秒')
      return
    }
    const labels=render?[['起点','转向','终点'],['静帧','运动','反射']]:
      clay?[['球体','圆角方块','圆柱'],['硬边','圆角','柔和材质'],['主光','补光','轮廓光']]:
      [['外边界','轮廓','留白'],['剪影','雾面','亮面'],['同一视角','同一材质','同一投影']]
    row(labels[s],(i,k)=>{
      if(render){
        can(!s?-36+36*i:i===1?60*k-30:0,0,1.16,!s?white:blue,i===2?1:-1)
        if(s)badge([3,5,8][i]+' 秒',0,104)
        return
      }
      if(!s&&!clay){rect(-73,-73,146,146,12,ink,blue);rect(-53,-53,106,106,4,null,line)}
      const flat=!clay&&!s||!clay&&s===1&&i===0
      if(!flat)dot(6,68,69,'#07162899',12)
      if(clay&&s===1||clay&&s===0&&i===1||!clay&&s===2&&i===1){
        const g=c.createLinearGradient(0,-70,36,60)
        g.addColorStop(0,white);g.addColorStop(.2,blue);g.addColorStop(1,deep)
        rect(-57,-56,114,112,clay&&s===1?i*21:24,i===2||s===2?g:blue)
      }else if(s!==1&&i===2&&!flat&&!(clay&&s===2))can(0,0,1,blue)
      else if(flat&&i===1)rect(-36,-36,72,72,14,white)
      else if(flat&&i===2)path([[0,-41],[44,36],[-44,36]],white,0)
      else if(flat)dot(0,0,40,white)
      else if(!clay&&s===1&&i===1){
        const g=c.createLinearGradient(-37,-58,34,60)
        g.addColorStop(0,sun);g.addColorStop(1,orange)
        dot(0,0,61,g)
      }
      else sphere(0,0,61,!clay&&s===2?blue:orange,clay&&s===2?i-1:-1)
      if(clay&&s===2){dot(70*(i-1),-99,9+4*k,sun);if(i===2)ring(0,0,61,white,3,k)}
      if(!s&&!clay)ln(-53,87,-53+106*k,87,orange)
    })
  }
  function uiMotion(){
    if(id==='search-transition'){
      const move=s===2?ease(0,.78):ease(0,.58), k=s?move:0
      const search=(x,y,w,ghost)=>{
        rect(x,y,w,69,34,ghost?panel:ice,ghost?blue:ice)
        ring(x+36,y+32,12,navy,4);ln(x+45,y+41,x+54,y+50,navy,5)
        if(!ghost)label(s===2?'冬天日落时的海边':'海边',x+77,y+36,ink,27,w-98,'left')
      }
      if(!s){
        search(156,52,488,true)
        ln(156,88,644,88,blue,2,true);arrow(400,215,400,137,orange,.35+u*.65)
      }else for(let j=0;j<3;j++){
        const f=smooth((move-.72-j*.056)/.164), y=142+j*72+24*(1-f)
        save(()=>{c.globalAlpha=f
          rect(156,y,488,58,12,panel)
          vista(166,y+5,64,48,1,j===1?paper:ice)
          rect(257,y+15,228-j*40,9,4,white);rect(257,y+35,330,6,3,line)
        })
      }
      search(218-k*62,240-188*k,364+124*k,false)
      if(!s){guideLine(276,72,728);ln(156,52,156,318,blue,2,true);ln(218,235,218,318,blue,2,true)}
      under(['对齐终点位置和文本基线','搜索框先移动，列表依次出现','换成长词，放慢速度再看一次'][s])
      return
    }
    if(id==='motion-handoff'){
      if(s===2){
        ;['匀速','减速'].forEach((name,i)=>{
          const y=134+i*156
          label(name,98,y,pale);ln(175,y,668,y,line,3)
          for(let j=0;j<=8;j++)dot(175+493*j/8,y,4,ice)
          can(175+493*(i?1-(1-u)**3:u),y,.81,i?orange:blue)
        })
        under('相同用时，观察最后一段距离')
      }else{
        save(()=>{
          rect(180,56,440,265,19,ice);c.clip()
          can(400-440*(s?u:0),181,1.43)
          if(s)can(840-440*u,181,1.43,blue)
          else rect(332,86,136,202,12,null,deep,3)
        })
        for(const d of [-1,1]){
          const x=400+d*280
          path([[x-d*11,168],[x+d*11,190],[x-d*11,212]],d===1?orange:line,6)
        }
        if(!s)ln(180+440*u,56,180+440*u,321,deep,2,true)
        under(s?'前一张向左离场，后一张从右侧进入':'保留左右按钮，框定主体范围')
      }
      return
    }
    if(id==='glass-ui'){
      const b=c.createLinearGradient(0,40,500,350)
      b.addColorStop(0,deep);b.addColorStop(1,ink)
      rect(53,37,694,310,25,b)
      dot(257,178,136,blue);dot(564,203,109,orange);dot(426,107,54,sun)
      if(s){
        save(()=>{
          rect(171,98,458,194,23);c.clip()
          rect(171,98,458,194,23,b)
          for(const [x,y,r,col] of [[257,178,136,blue],[564,203,109,orange],[426,107,54,sun]]){
            const glow=c.createRadialGradient(x,y,0,x,y,r*1.4)
            glow.addColorStop(0,col);glow.addColorStop(.4,col+'dc');glow.addColorStop(1,col+'00')
            dot(x,y,r*1.4,glow)
          }
          rect(171,98,458,194,23,s===1?'#ffffff36':'rgba(9,28,51,'+(.09+.66*u)+')')
        })
        rect(171,98,458,194,23,null,'#ffffffb0',2)
        if(s===1)ln(198,99,198+404*u,99,white,4)
        if(s===2){label('海岸计划',327,172,white,38);label('12 张图片',305,227,white,24);ring(540,189,32,white);arrow(526,189,554,189,white)}
      }else ring(257,178,136,white,2,u)
      under(['在亮暗交界处放置卡片','柔化卡片内部的背景，勾出亮边','加深文字背后的底色'][s])
      return
    }
    if(id==='component-spec'){
      if(s===2){
        for(let i=0;i<4;i++){
          const y=198+u*(139-92*i)
          if(i<2)rect(142,y-39,313,78,14,i?null:blue,i?white:null,3)
          if(i===2){ring(212,y,13,white);ln(205,y,219,y,white)}
          if(i===3)label('移除',312,y,white,28)
          if(u>.18){ln(467,y,536,y,blue,2);label(['底色','轮廓','符号','文字'][i],604,y,ice)}
        }
        return
      }
      for(let j=0;j<2;j++){
        const x=214+362*j,h=100+20*j,y=269-h
        rect(x-112,y,224,h,18,j?orange:deep)
        ring(x-60,y+h/2,13,white);ln(x-68,y+h/2,x-52,y+h/2,white)
        label('移除',x+25,y+h/2)
        ln(x-132,y,x-132,269,ice,2);for(const v of [y,269])ln(x-140,v,x-124,v,ice,2)
        label((40+j*8)+' px',x,98,j?orange:ice,32)
      }
      if(!s)ln(104+u*362,309,324+u*362,309,orange,4)
      else guideLine(269,45,60+686*u)
      under(s?'底部对齐，控件高度增加 8 px':'按同一比例比较高度')
      return
    }
    const state=id==='brief-state'
    const labels=state?[['输入内容','确认提交','写入列表'],['等待','成功','失败'],['正常提交','断网后重试','连续点击']]:
      [['基础色','浅色主题','深色主题'],['主组件','列表实例','搜索实例'],['保留原样','改单个实例','保留原样']]
    row(labels[s],(i,k)=>{
      if(!s&&!state&&!i){
        ;[ice,deep,white,ink,orange].forEach((col,j)=>rect(-76,-105+j*44,152*k,32,9,col))
        return
      }
      const dark=state||!s&&i===2||s===2&&time>.5, alter=s===2&&i===1&&k>.5
      const fg=dark?white:ink
      rect(-91,-106,182,212,16,dark?ink:white)
      if(state){
        const result=s===0?['未提交','提交','已完成']:s===1?['提交中','已完成','重试']:['共 1 条',k>.45?'共 1 条':'已暂存','共 1 条']
        if(s===1&&!i||s===0&&i===1)ring(0,-64,17,blue,4,time*.95)
        else if(s===1&&i===2)label('!',0,-63,orange,42)
        else if(i===2||s)path([[-16,-62],[-6,-52],[16,-77]],green,5)
        else ln(-53,-65,53,-65,pale)
        rect(-59,-19,118,9,3,ice);rect(-59,2,80,6,2,pale)
        rect(-68,33,136,51,10,s===1&&i===2?orange:deep)
        label(result[i],0,59,white,23)
      }else{
        if(alter)rect(-63,-80,28,28,6,orange)
        else dot(-49,-66,14,blue)
        label(alter?'新建相册':'我的作品',0,-14,fg,25)
        rect(-65,31,130,49,10,dark?orange:deep)
        label('打开',0,56,white,22)
      }
    })
  }
  function workflow(){
    if(id==='prompt-builder'){
      if(s===2){
        row(['蓝罐','橙罐','白罐'],(i,k)=>{can(0,0,1.4,[blue,orange,white][i]);ln(-75,103,-75+150*k,103,orange)})
        return
      }
      if(!s){
        ;['主体','构图','材质','光线'].forEach((title,j)=>{
          const x=151+j*166
          label(title,x,82,j===1?blue:ice)
          for(let i=0;i<3;i++){
            const y=154+70*i
            rect(x-75,y-27,150,54,9,j===1?deep:panel,j!==1&&i===phase?orange:null)
            label([['茶杯','茶壶','瓷碗'][i],'居中',['白瓷','玻璃','陶土'][i],['柔光','侧光','背光'][i]][j],x,y,white,24)
          }
        })
        under('蓝色列固定，其他列按需求替换')
      }else{
        ;['玻璃壶','居中','左侧柔光'].forEach((v,i)=>{
          const x=169+231*i
          rect(x-95,81,190,68,12,panel,i===phase?orange:line)
          label(v,x,116)
          arrow(x,165,mix(x,400,.35),233,blue,ease(i*.17,.45+i*.17))
        })
        rect(91,252,618,82,14,ice);label('玻璃壶放在画面中央，柔光从左侧照入。',400,293,ink,27)
      }
      return
    }
    if(id==='model-test'){
      if(!s){
        for(let j=0;j<6;j++){
          const x=95+122*j
          rect(x-55,76,110,212,14,j<4?panel:deep,Math.floor(5.99*time)===j?orange:line)
          if(j===5)vista(x-52,88,104,190)
          if(j===4)dot(x-33,106,13,sun)
          puppet(x,256,j===2 ? .48 : .75,orange,0,j===3?1:0,j===1?1:0)
          label(['正面','侧面','远景','动作','换光','换景'][j],x,323,j<4?white:blue,24)
        }
        under('先测前四项，最后两项留作复核')
      }else if(s===1){
        ;['文字描述','加入参考图'].forEach((name,i)=>{
          const y=126+i*135
          label(name,149,y,white,25)
          for(let j=0;j<4;j++){
            const x=293+89*j,pass=j<1+i*2
            ring(x,y,24,pass?green:line,3)
            if(pass&&time>(j+4*i)/10)path([[x-11,y],[x-2,y+10],[x+12,y-11]],green,4)
          }
          label((1+2*i)+' / 4',670,y,ice,31)
        })
        under('示例记录 · 相同题目下的可用数量')
      }else{
        row(['目标动作','姿势偏差','身份偏差'],(i,k)=>{
          puppet(0,109,1.02,orange,0,i===1?0:1)
          if(i===1)ring(42,25,30,blue,4,k)
          if(i===2){dot(0,-71,32,ink);ring(0,-71,39,orange,4,k)}
        })
      }
      return
    }
    if(id==='agent-team'){
      if(s===2){
        row(['方案一','方案二'],(i,k)=>{
          ;['受众','品牌','交付规格'].forEach((v,j)=>{
            const y=-64+j*64
            label(v,-24,y,ice,20)
            if(k>j*.24){
              if(j===i)label('?',62,y,sun,30)
              else path([[50,y],[60,y+8],[75,y-9]],green,4)
            }
          })
        },time<.5?0:1,310)
        return
      }
      rect(57,88,233,230,18,panel,line)
      label('共同约束',174,140,white,30)
      ;['人群','目标','素材'].forEach((v,i)=>label(v,174,196+i*39,i===phase?sun:pale,23))
      for(let i=0;i<2;i++){
        const y=114+i*182
        arrow(299,195+24*i,441,y,blue,ease(i*.25,.62+.25*i))
        rect(457,y-73,281,146,14,panel,i===Number(time>=.5)?orange:line)
        if(s){
          if(!i)vista(477,y-54,120,108)
          else can(540,y,.8)
        }
        label((s?['场景','结构']:['设计师 A','设计师 B'])[i],s?660:598,y,white)
      }
      under(s?'两条路径分别出稿，保留各自依据':'相同要求，明确各自负责的方案')
      return
    }

    // New user-created guides can still be opened before they have a custom diagram.
    const steps=Array.isArray(guide?.steps)?guide.steps:[]
    const start=Math.max(0,(index|0)-2)
    const names=steps.length?steps.slice(start,start+3).map(a=>String(a?.[0]||'')):['准备','操作','检查']
    const focus=Math.min((index|0)-start,names.length-1)
    names.forEach((name,i)=>{
      const x=400+(i-(names.length-1)/2)*246
      if(i)arrow(x-165,178,x-80,178,line)
      ring(x,178,60,line)
      ring(x,178,60,i===focus?orange:blue,6,i<focus?1:i===focus?time:0)
      label(String(start+i+1),x,178,i===focus?white:pale,46)
      const chars=Array.from(name)
      label(chars.slice(0,8).join(''),x,295,i===focus?white:pale,24,218)
      label(chars.slice(8,16).join('')+(chars.length>16?'…':''),x,331,i===focus?white:pale,24,218)
    })
  }

  save(()=>{
    c.scale(width/800,height/450)
    c.lineCap='round';c.lineJoin='round'
    const bg=c.createLinearGradient(70,45,380,460)
    bg.addColorStop(0,'#101f34');bg.addColorStop(1,'#09111f')
    rect(0,0,800,450,0,bg)
    c.clip()
    for(let x=0;x<=800;x+=40)ln(x,0,x,450,'#c6e5fb0a',1)
    for(let y=25;y<=450;y+=40)ln(0,y,800,y,'#c6e5fb0a',1)
    switch(id){
      case 'silent-ad':case 'script-shots':case 'jump-weight':case 'narrate-demo':case 'match-cut':motion();break
      case 'character-turn':case 'character-wardrobe':case 'relight-photo':case 'lineart-color':case 'local-edit':case 'photo-cutout':case 'color-script':image();break
      case 'poster-series':case 'material-type':case 'editorial-grid':case 'product-gallery':case 'brand-directions':case 'design-briefing':design();break
      case 'render-pilot':case 'icon-family':case 'clay-set':object();break
      case 'search-transition':case 'motion-handoff':case 'figma-components':case 'component-spec':case 'brief-state':case 'glass-ui':uiMotion();break
      default:workflow()
    }
  })
}
