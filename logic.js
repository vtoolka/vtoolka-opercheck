(function(g){
'use strict';
const norm=x=>String(x??'').normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase().replace(/ё/g,'е');
const qty=x=>{const s=norm(x).replace(',','.');return /^\d+(\.\d+)?$/.test(s)?String(Number(s)):s};
const cats={equipment:'Инструменты и оборудование',supplies:'Расходники',tasks:'Действия'};
const modes={ready:'Подготовить',sealed:'Оставить закрытым',open:'Вскрыть',act:'Выполнить'};
const text=x=>[modes[x.mode],[x.qty,x.unit].filter(Boolean).join(' '),x.role&&'Кто: '+x.role,x.when&&'Когда: '+x.when,x.condition&&'Если: '+x.condition].filter(Boolean).join(' · ');
function merge(templates){
 const groups=new Map(), rows=[];
 for(const t of templates) for(const x of t.items){
  const sig=JSON.stringify([x.category,x.mode,qty(x.qty),norm(x.unit),norm(x.role),norm(x.when),norm(x.condition)]);
  if(!x.shared){rows.push({...x,sources:[t.name],key:JSON.stringify([t.id,x.id,sig])});continue}
  const key=JSON.stringify([norm(t.surgeon),norm(t.venue),norm(x.name)]);
  if(!groups.has(key)){const r={...x,key,variants:[],sources:[]};groups.set(key,r);rows.push(r)}
  const r=groups.get(key);let v=r.variants.find(y=>y.sig===sig);
  if(!v){v={...x,sig,sources:[]};r.variants.push(v)}
  if(!v.sources.includes(t.name))v.sources.push(t.name);
  if(!r.sources.includes(t.name))r.sources.push(t.name);
 }
 return rows.map(r=>r.variants?{...r,conflict:r.variants.length>1,key:JSON.stringify([r.key,r.variants.map(v=>v.sig).sort()])}:r)
}
function nextQuantity(value,delta){
 const number=Number(value), current=Number.isFinite(number)&&number>0?number:0;
 const result=current+delta;
 return result>0 ? String(result):'';
}
function quantityText(row){
 const value=String(row.qty??'').trim();
 return value?value+' '+(row.unit||'шт.'):'';
}
function legacyDetail(row){
 return [modes[row.mode],row.role&&'Кто: '+row.role,row.when&&'Когда: '+row.when,row.condition&&'Если: '+row.condition].filter(Boolean).join(' · ');
}
function checklistRows(templates){
 return merge(templates).flatMap(row=>row.conflict?row.variants.map(variant=>({
 ...variant,conflict:true,name:row.name+' ('+variant.sources.join(', ')+')',
 key:JSON.stringify([row.key,variant.sig])
 })):row);
}
const api={norm,cats,modes,text,merge,nextQuantity,quantityText,legacyDetail,checklistRows};
if(typeof module==='undefined') g.OperCheck=api;else module.exports=api;
})(globalThis);
