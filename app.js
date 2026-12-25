'use strict';
const sample="uint8_t hi = 0x12;\nuint8_t lo = 0x80;\nword = concat(hi, lo);\nflag = word & 0x00FF;\nout = flag >> 7;";
const fork='uint8_t a = 0x2A;\nuint8_t b = 0x80;\npacket = concat(a,b);\ndup = concat(packet,packet);\nwire = bswap(dup);\nflags = wire & 0x00008000;';
let rows,selection,reversed=false;
function generate(code,preferred){
  const next=BitTrail.evaluate(code);
  rows=next;
  selection=rows.some(r=>r.input&&r.origins.includes(preferred))?preferred:rows[0].origins.at(-1);
  $('code').value=code;$('draft').textContent='';
  $('input').replaceChildren(...rows.filter(r=>r.input).map(r=>new Option(r.name,r.name)));
  render();
}
function render(){
  const [name,k]=selection.split(':');
  const input=rows.find(r=>r.name===name);
  $('input').value=name;
  $('index').replaceChildren(...input.origins.map((_,i)=>new Option('bit '+i,i)).reverse());
  $('index').value=k;
  $('reverse').textContent=reversed?'高位在左':'低位在左';
  $('order').textContent=reversed?'LSB 在左 · 字节内位号递增':'MSB 在左 · 字节内位号递减';
  $('selected').textContent=name+' ['+k+'] = '+Number((input.value>>BigInt(k))&1n);
  const trace=BitTrail.trace(rows,selection);
  const last=trace.at(-1);
  $('message').textContent=last.bits.length?'末行 '+last.name+' 的 bit '+last.bits.join(', '):'所选位未传到最后一行';
  $('trace').replaceChildren();
  rows.forEach((r,i)=>{
    const info=trace[i];
    const panel=el('article','','box codeRow '+(info.lost?'lost':info.bits.length?'active':''));
    const top=el('div','','line');
    top.append(el('code',r.name+' = '+r.rhs),el('b',info.hex,'outcome'));
    if(info.lost)top.append(el('span','× 消除','warn'));
    else if(info.bits.length)top.append(el('strong','◆ '+info.bits.join(', ')));
    panel.append(top);
    const register=el('div','','register');
    let byte;
    for(let n=0;n<r.width;n++){
      if(n%8===0){byte=el('div','','byte');register.append(byte)}
      const bit=reversed?n:r.width-1-n,origin=r.origins[bit];
      const value=Number((r.value>>BigInt(bit))&1n);
      const b=el('button','',origin===selection?'lit':origin?'':'fixed');
      b.append(el('small',bit),el('span',value));
      b.dataset.bit=r.name+':'+bit;
      b.title=r.name+'['+bit+'] = '+value+' · '+(origin||'常量');
      b.setAttribute('aria-label',b.title);
      b.onclick=()=>{
        if(!origin){$('message').textContent=r.name+'['+bit+'] 已固定为 '+value+'，无输入来源';return}
        selection=origin;render();
        $('trace').querySelector('[data-bit="'+b.dataset.bit+'"]').focus({preventScroll:true});
      };
      byte.append(b);
    }
    panel.append(register);$('trace').append(panel);
  });
}
$('input').onchange=()=>{
  const input=rows.find(r=>r.name===$('input').value);
  selection=input.origins.at(-1);render();
};
$('index').onchange=()=>{selection=$('input').value+':'+$('index').value;render()};
$('reverse').onclick=()=>{reversed=!reversed;render()};
$('code').oninput=()=>$('draft').textContent='草稿未计算';
$('apply').onclick=()=>run(()=>generate($('code').value,selection));
$('normal').onclick=()=>run(()=>generate(sample,'lo:7'));
$('swap').onclick=()=>run(()=>generate(sample.replace('hi, lo','lo, hi'),'lo:7'));
$('fork').onclick=()=>run(()=>generate(fork,'b:7'));
$('open').onclick=()=>$('file').click();
onFile('file',50000,text=>generate(text,selection));
function checked(){
  if($('draft').textContent)throw Error('请先计算新表达式');
}
$('source').onclick=()=>run(()=>{checked();save('source.bits',$('code').value)});
$('c').onclick=()=>run(()=>{checked();save('verify.c',BitTrail.asC(rows))});
$('json').onclick=()=>run(()=>{
  checked();
  save('bits.json',JSON.stringify({selection,source:$('code').value,trace:BitTrail.trace(rows,selection)},null,2));
});
generate(sample,'lo:7');
