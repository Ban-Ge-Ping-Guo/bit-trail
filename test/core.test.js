const test=require('node:test');
const assert=require('node:assert/strict');
const {evaluate,trace,asC}=require('../core');
const {readFileSync}=require('node:fs');
const examples=['flag','swapped'].map(x=>readFileSync(__dirname+'/../examples/'+x+'.bits','utf8'));
test('the same bit survives one byte order and dies in the other',()=>{
 const [a,b]=examples.map(s=>trace(evaluate(s),'lo:7'));
 assert.deepEqual(a[2].bits,[7]);assert.equal(a[2].hex,'0x1280');
 assert.deepEqual(a[4].bits,[0]);assert.equal(b[3].lost,true);
 assert.equal(b[3].hex,'0x0012');assert.equal(b[4].lost,false);
});
test('toggle every input and compare sensitivity to provenance',()=>{
 for(let bit=0;bit<8;bit++){
  const program=n=>'uint8_t a = '+n+';\nb = concat(a, a);\nc = bswap(b);\nd = c << 2;\ne = d | 0x0050;\nf = e ^ 0xABCD;\ng = f & 0x3333;\nh = g >> 1;';
  const a=evaluate(program(82)),b=evaluate(program(82^(1<<bit)));
  const t=trace(a,'a:'+bit);
  for(let i=0;i<a.length;i++)assert.equal(a[i].value^b[i].value,t[i].bits.reduce((m,k)=>m|(1n<<BigInt(k)),0n));
 }
});
test('64 bit arithmetic and byte swap preserve all bits',()=>{
 const rows=evaluate('uint64_t a=0x8000000000000010;\nb=bswap(a);\nc=a>>63;');
 assert.equal(rows[1].value,0x1000000000000080n);
 assert.equal(rows[2].value,1n);
 assert.match(asC(rows),/PRIX64/);
});
test('rejects unsupported operators, missing operands and truncation',()=>{
 for(const op of ['a + 1','a << a','a >> 8','a & 256','x | 1','1','a && 2'])
  assert.throws(()=>evaluate('uint8_t a=1;\nb='+op));
 assert.throws(()=>evaluate('uint8_t a=257;'));
 assert.throws(()=>evaluate('uint8_t a=1;\nuint8_t b=concat(a,a);'));
 assert.throws(()=>trace(evaluate(examples[0]),'x:7'));
});
