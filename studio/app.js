const samples=['uint8_t hi = 0x12;\nuint8_t lo = 0x80;\nword = concat(hi, lo);\nflag = word & 0x00FF;\nout = flag >> 7;','uint8_t hi = 0x12;\nuint8_t lo = 0x80;\nword = concat(lo, hi);\nflag = word & 0x00FF;\nout = flag >> 7;','uint8_t raw = 0xAC;\ntwice = concat(raw, raw);\nreverse = bswap(twice);\nout = reverse ^ 0xF000;','uint32_t raw = 0xABC00102;\nnet = bswap(raw);\nheader = net >> 8;\nout = header & 0xFFFF;'];
let src,rows,presetIndex=0,selected='',fixed='',rev=false,angled=false,flipMode=false,history=[],trace;
const title='位追踪';
begin(title,'BIT TRAIL','<select id="preset" aria-label="表达式样例"><option>读取标志位</option><option>交换高低字节</option><option>复制与异或</option><option>32 位网络序</option><option disabled>自己的表达式</option></select>'+btn('load','导入 .bits')+btn('save','保存源码 ↓')+btn('c','生成 C99 ↓'),
 '<main><section><div class="bar"><div><small>当前探针　/　输入 → 最后一行</small><h1 id="probe"></h1></div><div class="row">'+btn('angle','立体展开')+btn('order','高位在左')+'</div></div><div id="board"></div><button id="magnify">放大细看　＋</button><div class="bar"><small><em>● 跟踪源位</em>　 <b>● 1</b>　 ○ 0　 <strong>× 依赖中断</strong></small><div class="row">'+btn('mode','点输入直接翻位')+btn('flip','翻转所选位','primary')+'</div></div></section><aside><div class="bar"><h2>无符号表达式</h2>'+btn('undo','↶ 撤销')+'</div><p>一行一次运算。修改源码后重新计算，或点图中的任意输出位，沿电缆找回输入。</p><textarea id="code" spellcheck="false" aria-label="无符号表达式"></textarea><div class="bar"><small id="status"></small>'+btn('run','逐行计算','primary')+'</div><div id="detail"></div><div class="bar"><small>最终输出</small><b id="out"></b></div></aside></main><footer class="bar"><p>支持 uint8/16/32/64_t　·　concat　·　bswap　·　&amp;　|　^　&lt;&lt;　&gt;&gt;</p>'+btn('json','导出追踪 JSON ↓')+'</footer>',
 svg(36,32,arr(4,i=>line('M'+(2+i*7)+' 1v8q0 7 5 7t5 7v8',['#f5784e','#ffb74d','#8fd5ff','#ffb74d'][i],3))))
function apply(s,choice='',idx=4,record=true){
 let next=BitTrail.evaluate(s)
 if(record&&src!==undefined&&s!==src){history.push([src,selected,presetIndex]);if(history.length>64)history.shift()}
 src=s;presetIndex=idx;rows=next;fixed='';$('code').value=s;$('preset').selectedIndex=idx;
 selected=next.some(r=>r.input&&r.origins.includes(choice))?choice:next[0].origins[7];
 set('status',rows.length+' 行已计算');draw()
}
function toggle(){
 if(!selected)return
 let [name,i]=selected.split(':'),row=rows.find(r=>r.name===name),hex=BitTrail.hex(row.value^(1n<<BigInt(i)),row.width);
 let s=src.replace(new RegExp('^(\\s*uint(?:8|16|32|64)_t\\s+'+name+'\\s*=\\s*)\\w+','m'),(_,a)=>a+hex)
 apply(s,selected)
}
function draw(){
 trace=BitTrail.trace(rows,selected||rows[0].origins[0])
 let last=trace.at(-1),lost=trace.find(t=>t.lost),result=last.bits.length?last.name+'['+last.bits.join(', ')+']':lost?lost.name+' 处中断':'未送入 '+last.name;
 put('probe',selected?'<em>'+selected+'</em> <span>→</span> '+result:'<strong>'+fixed+'</strong> 无输入依赖')
 set('out',last.hex)
 let hint=selected?(lost?lost.name+' 的运算丢弃了这根线。':'')+(last.bits.length?'翻转该位会改变最终输出，即使当前位值为 0。':'翻转该位不会改变最终输出。'):'此处被掩码固定，或被移位补零。点其他接点继续追踪。'
 put('detail','<p>'+hint+'</p><div id="trail">'+(selected?trace.map((t,i)=>'<button data-do="focus|'+i+'"><span>'+t.name+'</span>'+(t.bits.length?'<em>['+t.bits.join(', ')+']</em>':t.lost?'<strong>× 截断</strong>':'<small>无关</small>')+'</button>').join(''):'')+'</div>')
 for(let [k,on,label] of [['mode',flipMode,'点输入直接翻位'],['angle',angled,angled?'平面布线':'立体展开'],['order',rev,rev?'低位在左':'高位在左']]){
  let b=document.querySelector('[data-do="'+k+'"]');b.classList.toggle('on',on);b.textContent=label
 }
 document.querySelector('[data-do="undo"]').disabled=!history.length
 document.querySelector('[data-do="flip"]').disabled=!selected
 document.querySelector('[data-do="json"]').disabled=!selected
 board()
}
function board(){
 let color=['#f88058','#85c6f5','#f4d8a4','#9dcbcc'];
 const active='#ffc14b',source=rows.filter(r=>r.input),derived=rows.filter(r=>!r.input);
 let layers=[source,...derived.map(r=>[r])],width=Math.max(...layers.map(l=>l.reduce((a,r)=>a+r.width,0))),dx=width<=16?43:30,
 W=Math.max(920,width*dx+(width>16?544:236)),dy=layers.length<=4?135:108,H=Math.max(280,dy*(layers.length-1)+157);
 let coord=new Map(),art='',wires='',glow='';
 for(let [level,layer] of layers.entries()){
  let y=level*dy+92,start=(W-100-layer.reduce((a,r)=>a+r.width,0)*dx)/2+30;
  for(let r of layer){
   const pos=i=>start+dx*((rev?i:r.width-1-i)+.5)
   let j=rows.indexOf(r),tone=r.input?color[source.indexOf(r)%4]:'#bdd1db',w=dx*r.width;
   coord.set(r.name,Array.from({length:r.width},(_,i)=>[pos(i),y]))
   let tag=r.input?r.name+'  '+trace[j].hex:r.name;
   if(!r.input){
    art+=txt(W-12,y-7,tag,'#cad6e1',17,'end')+txt(W-12,y+18,trace[j].hex,trace[j].bits.length&&selected?active:'#93a3b3',16,'end')
    let o=r.rhs.split(/\s+/),symbol=o[0].includes('(')?o[0].split('(')[0]:o.slice(1).join(' ');
    art+=txt(6,y-28,symbol,'#a2b2bf',15,'start')
   }else art+=txt(start+w/2,y-53,tag,tone,18)
   if(angled)art+='<path d="M'+(start-17)+' '+(y+21)+'l34 -42h'+w+'l-34 42Z" fill="#142733" stroke="#667d8f"/>'+line('M'+(start-17)+' '+(y+26)+'h'+w+'l34 -42','#526776',3)
   for(let i=0;i<r.width;i++){
    let x=pos(i),origin=r.origins[i],value=Number(r.value>>BigInt(i)&1n),on=selected&&origin===selected,marked=fixed===r.name+':'+i,
     c=on?active:marked?'#ff845f':!origin?'#43505b':r.input?tone:color[source.findIndex(s=>s.name===origin.split(':')[0])%4];
    if(!r.input){
     let deps=r.deps.map(n=>rows.find(v=>v.name===n)),dep=deps[0],k=i;
     if(deps.length===2){if(i<deps[1].width)dep=deps[1];else k-=deps[1].width}
     else if(r.rhs.startsWith('bswap('))k=(r.width/8-1-Math.floor(i/8))*8+i%8;
     else{let a=/([<>]{2})\s*(\w+)/.exec(r.rhs);if(a)k+=Number(a[2])*(a[1]==='>>'?1:-1)}
     let prev=coord.get(dep.name)[k]
     if(prev){
      let [u,v]=prev,mid=(y+v)/2,blocked=selected&&dep.origins[k]===selected&&!on,lit=blocked||on;
      let d='M'+u+' '+v+' C'+u+' '+mid+' '+x+' '+mid+' '+x+' '+(blocked?y-30:y);
      if(lit)glow+=line(d,active,13,'opacity=".09"')+line(d,active,3.8)+line(d,'#fff',2,'class="travel"')+(blocked?txt(x,y-19,'×','#fa7347',28):'')
      else if(origin)wires+=line(d,c,1.5,'opacity=".45"')
     }
    }
    let label=r.name+'['+i+'] = '+value+' · '+(origin||'无输入依赖');
    let cell=angled?'<path d="M'+(x-dx/2-12)+' '+(y+16)+'l24 -32h'+(dx-2)+'l-24 32Z" stroke="'+c+'" fill="'+(on?active:value?c:'#14212a')+'"/>':dot(x,y,dx<40?11:15,on?active:value?c:'#12191f',c,on?2:1.3);
    art+=group('pick|'+j+'|'+i,label,(on&&!angled?dot(x,y,20,'none',active+'77'):'')+cell+txt(x,y+5,value,on||value?'#17212d':origin?'#c8d3df':'#7d8994',16)+txt(x+(angled?18:0),y-27,i,on?active:'#91a3b1',13)+dot(x,y,18,'transparent'))
   }
   start+=w
  }
 }
 let host=$('board')
 host.style.setProperty('--boardW',W>950?W+'px':'690px');host.style.setProperty('--boardH',layers.length>4?H+'px':'355px')
 put('board',svg(W,H,wires+glow+art))
}
function draftGuard(){if($('code').value!==src)throw Error('有尚未计算的改动，请先逐行计算。')}
act((k,a,b)=>{
 if(['flip','undo','save','c','json','load'].includes(k))draftGuard();
 if(k==='run')return apply($('code').value,selected)
 if(k==='undo')return apply(...history.pop(),false)
 if(k==='pick'){
  let r=rows[a]; if(r.input&&flipMode)draftGuard();selected=r.origins[b]||'';fixed=selected?'':r.name+':'+b
  if(r.input&&flipMode)return toggle()
 }
 if(k==='flip')return toggle()
 if(k==='mode')flipMode=!flipMode
 if(k==='angle')angled=!angled
 if(k==='order')rev=!rev
 if(k==='focus'){
  draftGuard()
  let lines=src.split('\n'),index=lines.findIndex(l=>new RegExp('^\\s*(?:uint\\d+_t\\s+)?'+rows[a].name+'\\s*=').test(l)),p=lines.slice(0,index).reduce((s,v)=>s+v.length+1,0)
  $('code').focus();$('code').setSelectionRange(p,p+lines[index].length);$('code').scrollTop=Math.max(0,index-2)*25;return
 }
 if(k==='load')return edit('导入位运算表达式',src,'每行一个赋值。常量输入必须标注无符号类型，派生结果可省略类型。',s=>apply(s))
 if(k==='save')return save('register.bits',src)
 if(k==='c')return save('verify.c',BitTrail.asC(rows))
 if(k==='json')return save('bit-trace.json',JSON.stringify({selection:selected,source:src,trace},null,2))
 draw()
})
$('code').oninput=()=>set('status',$('code').value===src?'已计算':'待计算 · 仍显示上次结果')
$('preset').onchange=e=>{let i=e.target.selectedIndex;if($('code').value!==src){e.target.selectedIndex=samples.includes(src)?samples.indexOf(src):4;return warn('请先逐行计算，避免丢失改动。')}apply(samples[i],i<2?'lo:7':'',i)}
apply(samples[0],'lo:7',0)
const canvasPanel=$('magnify').previousElementSibling;
$('magnify').onclick=()=>{
 let expanded=canvasPanel.classList.toggle('expanded')
 $('magnify').textContent=expanded?'适应窗口　−':'放大细看　＋'
}
