'use strict';
const BitTrail=(()=>{
  const widthMask=n=>(1n<<BigInt(n))-1n;
  const hex=(v,w)=>'0x'+v.toString(16).toUpperCase().padStart(w/4,'0');
  const literal=/^(0[xX][a-fA-F0-9]+|0[bB][01]+|[0-9]+)$/;

  function evaluate(text){
    if(typeof text!=='string'||text.length>12000)throw Error('表达式过长，最多 12000 字符');
    const rows=[],byName=new Map();
    for(const [line,raw] of text.split(/\r?\n/).entries()){
      const code=raw.split('//')[0].trim().replace(/;$/,'').trim();
      if(!code)continue;
      const fail=msg=>{throw Error('第 '+(line+1)+' 行 · '+msg)};
      const match=/^(?:uint(8|16|32|64)_t\s+)?([A-Za-z_]\w{0,23})\s*=\s*(.+)$/.exec(code);
      if(!match)fail('需要 name = 操作，每行一个赋值');
      const [,decl,name,rhs]=match;
      if(byName.has(name)||rows.length>=64)fail('名称重复或超过 64 个赋值');
      function get(id){
        const ref=byName.get(id);
        if(!ref)fail('没有定义 '+id);
        return ref;
      }
      let width,value,origins,deps=[],input=false,c;
      const pair=/^concat\(\s*(\w+)\s*,\s*(\w+)\s*\)$/.exec(rhs);
      const swap=/^bswap\(\s*(\w+)\s*\)$/.exec(rhs);
      const expr=/^(\w+)\s*(<<|>>|&|\||\^)\s*(\w+)$/.exec(rhs);
      if(literal.test(rhs)){
        width=Number(decl);
        if(!width)fail('输入常量必须指定 uint8_t、uint16_t、uint32_t 或 uint64_t');
        value=BigInt(rhs);
        if(value>widthMask(width))fail('输入超过位宽');
        input=true;
        origins=Array.from({length:width},(_,k)=>name+':'+k);
        c='UINT64_C('+hex(value,width)+')';
      }else if(pair){
        const a=get(pair[1]),b=get(pair[2]);
        deps=[a,b];width=a.width+b.width;
        if(width>64)fail('拼接结果超过 64 位');
        origins=[...b.origins,...a.origins];
        value=(a.value<<BigInt(b.width))|b.value;
        c='(('+a.ref+' << '+b.width+') | '+b.ref+')';
      }else if(swap){
        const a=get(swap[1]);
        deps=[a];width=a.width;
        value=0n;origins=[];const terms=[];
        for(let k=0;k<width;k+=8){
          const src=width-k-8;
          value|=((a.value>>BigInt(src))&255n)<<BigInt(k);
          origins.push(...a.origins.slice(src,src+8));
          terms.push('((('+a.ref+' >> '+src+') & UINT64_C(255)) << '+k+')');
        }
        c='('+terms.join(' | ')+')';
      }else if(expr&&literal.test(expr[3])){
        const a=get(expr[1]),op=expr[2],n=BigInt(expr[3]);
        deps=[a];width=a.width;
        if(op==='<<'||op==='>>'){
          if(n>=BigInt(width))fail('移位量必须小于源位宽');
          const offset=Number(n)*(op==='<<'?-1:1);
          origins=a.origins.map((_,i)=>a.origins[i+offset]??null);
          value=(op==='<<'?a.value<<n:a.value>>n)&widthMask(width);
        }else{
          if(n>widthMask(width))fail('掩码超过位宽');
          origins=a.origins.map((v,i)=>{
            const on=(n>>BigInt(i))&1n;
            return op==='&'&&!on||op==='|'&&on?null:v;
          });
          value=op==='&'?a.value&n:op==='|'?a.value|n:a.value^n;
        }
        c='('+a.ref+' '+op+' UINT64_C('+hex(n,width)+'))';
      }else fail('只支持 concat、bswap、常量移位及常量 & | ^。复杂表达式请拆行');
      if(decl&&Number(decl)!==width)fail('声明位宽与结果不符，不做隐式截断');
      const row={name,width,value,origins,input,rhs,ref:'v'+rows.length,c,deps:deps.map(d=>d.name)};
      rows.push(row);byName.set(name,row);
    }
    if(!rows.length)throw Error('请先输入表达式');
    return rows;
  }

  function trace(rows,selection){
    if(!rows.some(r=>r.input&&r.origins.includes(selection)))throw Error('请选择一个输入位');
    const active=new Set();
    return rows.map(r=>{
      const bits=r.origins.flatMap((o,i)=>o===selection?[i]:[]);
      const lost=!bits.length&&r.deps.some(d=>active.has(d));
      if(bits.length)active.add(r.name);
      return {name:r.name,width:r.width,hex:hex(r.value,r.width),bits,lost};
    });
  }
  function asC(rows){
    const out=['#include <stdint.h>','#include <inttypes.h>','#include <stdio.h>','','int main(void) {'];
    for(const r of rows){
      out.push('    const uint64_t '+r.ref+' = ('+r.c+') & UINT64_C('+hex(widthMask(r.width),r.width)+');');
      out.push('    printf("'+r.name+' = 0x%0'+r.width/4+'" PRIX64 "\\n", '+r.ref+');');
    }
    return [...out,'    return 0;','}',''].join('\n');
  }
  return {evaluate,trace,asC,hex};
})();
if(typeof module!=='undefined')module.exports=BitTrail;
