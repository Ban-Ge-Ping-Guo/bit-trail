'use strict';
const $=s=>document.getElementById(s), put=(s,t)=>$(s).innerHTML=t, esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),
btn=(key,title,cls='',off=false)=>'<button class="'+cls+'" data-do="'+esc(key)+'" '+(off?'disabled':'')+'>'+title+'</button>',
arr=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join(''), clip=(n,l,h)=>Math.min(h,Math.max(l,n)),
svg=(w,h,inner)=>'<svg viewBox="0 0 '+w+' '+h+'" xmlns="http://www.w3.org/2000/svg">'+inner+'</svg>',
txt=(x,y,t,c='currentColor',size=15,align='middle')=>'<text x="'+x+'" y="'+y+'" text-anchor="'+align+'" font-size="'+size+'" fill="'+c+'">'+esc(t)+'</text>',
line=(d,c,w=1,ext='')=>'<path d="'+d+'" fill="none" stroke="'+c+'" stroke-width="'+w+'" '+ext+'/>',
dot=(x,y,r,c,s='none',w=1)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'" stroke="'+s+'" stroke-width="'+w+'"/>',
fmt=n=>Number(n.toPrecision(6)),set=(id,t)=>$(id).textContent=t;
function begin(brand,id,tools,ui,logo){
 document.title=brand;
 document.body.innerHTML='<header><div class="brand">'+logo+brand+'<small>'+id+'</small></div><div class="row">'+tools+'</div></header>'+ui+'<dialog id="modal"></dialog><div id="alert" role="alert" hidden></div>';
}
function save(file,data){
 const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([data],{type:'text/plain;charset=utf-8'}));a.download=file;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
}
let alertTimer;
function warn(t){set('alert',t);$('alert').hidden=false;clearTimeout(alertTimer);alertTimer=setTimeout(()=>$('alert').hidden=true,3800)}
function edit(title,source,hint,apply,extra='',label='应用修改',limit=100000){
 const m=$('modal');
 m.innerHTML='<div class="row"><h2>'+esc(title)+'</h2><button id="esc">关闭 ×</button></div><p>'+hint+'</p>'+extra+'<textarea id="draft" spellcheck="false" aria-label="文本内容"></textarea><div id="err" role="alert"></div><div class="row"><label class="file">从文件读入<input type="file" id="upload" hidden></label><button id="apply" class="primary">'+label+'</button></div>';
 $('draft').value=source;
 $('upload').onchange=async e=>{try{let f=e.target.files[0];if(!f)return;if(f.size>limit)throw Error('文件超出 '+limit+' 字节');$('draft').value=await f.text();set('err','')}catch(ex){set('err',ex.message)}};
 $('esc').onclick=()=>m.close();
 $('apply').onclick=()=>{try{apply($('draft').value);m.close()}catch(ex){set('err',ex.message)}};
 m.showModal()
}
function act(fn){
 document.addEventListener('click',e=>{let t=e.target.closest('[data-do]');if(!t)return;try{fn(...t.dataset.do.split('|'))}catch(ex){warn(ex.message)}})
 document.addEventListener('keydown',e=>{if(['Enter',' '].includes(e.key)&&e.target.matches('g[data-do]')){e.preventDefault();e.target.dispatchEvent(new MouseEvent('click',{bubbles:true}))}})
}
function group(key,label,art){return '<g role="button" tabindex="0" aria-label="'+esc(label)+'" data-do="'+esc(key)+'"><title>'+esc(label)+'</title>'+art+'</g>'}

