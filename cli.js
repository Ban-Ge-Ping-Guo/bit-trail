'use strict';
const {readFileSync}=require('node:fs');
const {evaluate,trace,asC}=require('./core');
try{
  const [path,selection]=process.argv.slice(2);
  if(!path)throw Error('node cli.js file.bits [name:bit | --c]');
  const rows=evaluate(readFileSync(path,'utf8'));
  if(selection==='--c')process.stdout.write(asC(rows));
  else console.log(JSON.stringify(trace(rows,selection||rows[0].name+':0'),null,2));
}catch(e){console.error(e.message);process.exitCode=1}
