const $=id=>document.getElementById(id);
function report(message=''){
  $('error').textContent=message;
  if(message)$('error').scrollIntoView({block:'nearest'});
}
function run(fn){
  report();
  try{return fn()}catch(e){report(e.message)}
}
function save(name,data){
  const url=URL.createObjectURL(new Blob([data],{type:'application/octet-stream'}));
  const link=document.createElement('a');
  link.download=name;link.href=url;link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function onFile(id,maxSize,load){
  $(id).onchange=async e=>{
    const file=e.target.files[0];e.target.value='';
    if(!file)return;
    if(file.size>maxSize)return report('文件过大，限制为 '+maxSize+' 字节');
    try{const data=await file.text();run(()=>load(data))}catch(err){report(err.message)}
  }
}
function el(tag,text,cls=''){
  const item=document.createElement(tag);
  item.textContent=text;item.className=cls;
  return item;
}
