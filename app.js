(()=>{
'use strict';
const {norm,nextQuantity,quantityText,checklistRows,legacyDetail}=OperCheck;
const $=id=>document.getElementById(id), out=$('view'), msg=$('msg'), key='vtoolka-opercheck-v1';
const clone=x=>JSON.parse(JSON.stringify(x)), uid=()=>crypto.randomUUID?.()??Math.random().toString(36).slice(2)+Date.now();
const blank=()=>({id:uid(),name:'',qty:''});
let s={templates:[],pick:[],done:{}}, view='case', draft=null, previewMode=false, previewZoom='100';
try{const x=JSON.parse(localStorage.getItem(key));if(x&&Array.isArray(x.templates)&&Array.isArray(x.pick)&&x.done)s=x}catch{say('Хранилище браузера недоступно.')}
if(s.templates.some(t=>t.demo===true)){
 const ids=new Set(s.templates.filter(t=>t.demo===true).map(t=>t.id));
 s.templates=s.templates.filter(t=>!ids.has(t.id));s.pick=s.pick.filter(id=>!ids.has(id));save();
}
function say(x){msg.textContent=x;msg.hidden=!x}
function save(){try{localStorage.setItem(key,JSON.stringify(s));return true}catch{say('Не удалось сохранить в браузере. Не закрывайте страницу.');return false}}
function e(tag,t,p){const x=document.createElement(tag);if(t!=null)x.textContent=t;return Object.assign(x,p)}
function b(t,f,primary=false){return e('button',t,{type:'button',onclick:f,className:primary?'primary':''})}
function group(...x){const d=e('div',null,{className:'actions'});d.append(...x);return d}
function info(id){
 for(const [button,block] of [['help','guide'],['about','project']]){
  const open=button===id && $(block).hidden;
  $(block).hidden=!open;$(button).setAttribute('aria-expanded',String(open));
 }
}
$('help').onclick=()=>info('help');$('about').onclick=()=>info('about');
function go(v){info(null);view=v;render()}
$('case').onclick=()=>go('case');$('library').onclick=()=>go('library');
const label=t=>[t.name,t.surgeon,t.venue].filter(Boolean).join(' · ');
function check(t,on,change,disabled=false){const c=e('input',null,{type:'checkbox',checked:on,disabled,onchange:()=>change(c.checked)}),l=e('label',null,{className:'check'});if(typeof t==='string')t=e('span',t);l.append(t,c);return l}
function add(){previewMode=false;draft={id:uid(),name:'',items:[blank()]};go('library')}
function render(){
 out.replaceChildren();$('case').setAttribute('aria-pressed',view==='case');$('library').setAttribute('aria-pressed',view==='library');
 if(view==='case')showCase();else if(draft)edit();else library();
}
function removeTemplate(t){
 const before=s;
 const templates=s.templates.filter(x=>x.id!==t.id);
 const pick=s.pick.filter(id=>id!==t.id);
 const done=pick.length===s.pick.length?s.done:Object.fromEntries(
  checklistRows(pick.map(id=>templates.find(x=>x.id===id)).filter(Boolean)).filter(row=>s.done[row.key]&&!row.conflict).map(row=>[row.key,true])
 );
 s={...s,templates,pick,done};
 if(!save()){s=before;return}
 if(draft?.id===t.id)draft=null;
 render();say('Шаблон «'+t.name+'» удалён.');
}
function removeButton(t,container,title='Удалить шаблон'){
 let trigger;
 trigger=b(title,()=>{
  out.querySelector('.delete-confirm')?.remove();
  const panel=e('div',null,{className:'delete-confirm'});
  panel.setAttribute('role','group');panel.setAttribute('aria-label','Подтверждение удаления');
  const cancel=b('Не удалять',()=>{panel.remove();trigger.focus()});
  const yes=b('Да, удалить',()=>removeTemplate(t));yes.classList.add('danger','danger-solid');
  panel.append(e('p','Удалить «'+t.name+'» из этого браузера?'),group(cancel,yes));
  container.append(panel);cancel.focus();
 });
 trigger.classList.add('danger');
 if(title==='Удалить')trigger.setAttribute('aria-label','Удалить шаблон «'+t.name+'»');
 return trigger;
}
function library(){
 const card=e('section',null,{className:'card'});card.append(e('h2','Шаблоны'),group(b('Создать шаблон',add,true)));
 for(const t of s.templates){const row=e('div',null,{className:'entry'});row.append(e('strong',label(t)),e('small',t.items.length+' пунктов'),group(b('Редактировать',()=>{previewMode=false;draft=clone(t);render()}),b('Скачать Word',()=>downloadWord(label(t),checklistRows([t]))),removeButton(t,row,'Удалить')));card.append(row)}
 if(!s.templates.length)card.append(e('p','Создайте первый шаблон. Например: «Ринопластика».',{className:'empty-hint'}));
 out.append(card)
}
const cleanItems=items=>items.filter(x=>norm(x.name)).map(x=>({...x,name:x.name.trim()}));
const wordRows=rows=>rows.map(r=>({name:r.conflict?'Уточнить: '+r.name:r.name,quantity:quantityText(r),detail:legacyDetail(r)}));
function previewRows(template){
 return wordRows(checklistRows([{...template,items:cleanItems(template.items)}]));
}
function edit(){
 const sec=e('section',null,{className:'template-editor'}),form=e('form',null,{className:'card editor-form',id:'template-fields'});
 const editing=s.templates.some(t=>t.id===draft.id);
 const heading=e('div',null,{className:'editor-heading'});
 heading.append(e('h2',editing?'Редактировать шаблон':'Создать шаблон'));
 const layout=e('div',null,{className:'editor-layout'});
 const review=e('aside',null,{className:'card word-preview',id:'word-preview'});
 review.setAttribute('aria-labelledby','word-preview-title');
 const previewHeader=e('h3','Как будет в Word',{id:'word-preview-title'});
 const paper=e('div',null,{className:'paper-a4'});
 const paperName=e('p',null,{className:'paper-name'});
 const paperLines=e('div',null,{className:'paper-lines'});
 paper.append(e('p','Чек-лист подготовки',{className:'paper-title'}),paperName,paperLines);
 const viewport=e('div',null,{className:'paper-viewport',tabIndex:0});
 viewport.setAttribute('aria-label','Лист А4, область прокрутки');
 viewport.append(paper);
 const zoom=e('select',null,{className:'preview-zoom'});
 const zoomLabel=e('label','Масштаб',{className:'preview-scale'});
 for(const [value,text] of [['100','По ширине'],['125','125%'],['150','150%'],['200','200%']]){
  zoom.append(e('option',text,{value}));
 }
 zoom.value=previewZoom;
 function scalePaper(){paper.style.width=previewZoom+'%';paper.style.padding=(6*Number(previewZoom)/100)+'% '+(9*Number(previewZoom)/100)+'%'}
 zoom.onchange=()=>{previewZoom=zoom.value;scalePaper();viewport.scrollLeft=0};scalePaper();
 zoomLabel.append(zoom);
 const tools=e('div',null,{className:'preview-tools'});tools.append(previewHeader,zoomLabel);
 review.append(tools,e('p','А4 · пустые квадраты для отметок от руки',{className:'preview-caption'}),viewport);
 function updatePreview(){
  const name=label({...draft,name:draft.name.trim()});
  paperName.textContent=name||'Название шаблона';
  paperName.classList.toggle('is-placeholder',!name);
  paperLines.replaceChildren();
  const rows=previewRows(draft);
  if(!rows.length){
   paperLines.append(e('p','Здесь появятся пункты шаблона',{className:'paper-empty'}));return;
  }
  for(const r of rows){
   const name=e('span',r.name,{className:'paper-item'});
   if(r.detail)name.append(e('small',r.detail));
   const box=e('span',null,{className:'paper-square'});box.setAttribute('aria-hidden','true');
   const row=e('div',null,{className:'paper-line'});
   row.append(name,e('span',r.quantity,{className:'paper-quantity'}),box);
   paperLines.append(row);
  }
 }
 const toggle=b('',()=>{previewMode=!previewMode;syncPreviewMode()},true);
 toggle.classList.add('preview-toggle');toggle.setAttribute('aria-controls','word-preview');
 function syncPreviewMode(){
  layout.dataset.preview=String(previewMode);
  toggle.textContent=previewMode?'Вернуться к редактированию':'Предпросмотр Word';
  toggle.setAttribute('aria-expanded',String(previewMode));
 }
 heading.append(toggle);syncPreviewMode();
 const title=e('input',null,{type:'text',value:draft.name,maxLength:150,required:true,placeholder:'Например: Ринопластика',oninput:ev=>{draft.name=ev.target.value;updatePreview()}});
 const titleField=e('label','Название шаблона',{className:'field'});titleField.append(title);form.append(titleField);
 if(draft.surgeon||draft.venue)form.append(e('small',[draft.surgeon,draft.venue].filter(Boolean).join(' · ')));
 const rowIntro=e('div',null,{className:'rows-intro'});
 rowIntro.append(e('h3','Пункты'),e('small','Количество можно оставить пустым.'));
 form.append(rowIntro);
 const rows=e('div',null,{className:'editor'});
 for(const [i,x] of draft.items.entries()){
  const row=e('div',null,{className:'editor-row'}),input=e('input',null,{type:'text',value:x.name,maxLength:150,placeholder:'Что подготовить или сделать',oninput:ev=>{x.name=ev.target.value;updatePreview()}});
  input.setAttribute('aria-label','Пункт '+(i+1));
  const count=e('output',quantityText(x),{className:'quantity'});count.setAttribute('aria-label','Количество для пункта '+(i+1));count.setAttribute('aria-live','polite');
  const step=(delta)=>{x.qty=nextQuantity(x.qty,delta);count.textContent=quantityText(x);updatePreview()};
  const minus=b('−',()=>step(-1)),plus=b('+',()=>step(1)),del=b('×',()=>{draft.items.splice(i,1);if(!draft.items.length)draft.items.push(blank());render()});
  minus.setAttribute('aria-label','Уменьшить количество для пункта '+(i+1));plus.setAttribute('aria-label','Увеличить количество для пункта '+(i+1));del.setAttribute('aria-label','Удалить пункт '+(i+1));
  row.append(input,e('div',null,{className:'counter'}));row.lastChild.append(minus,count,plus,del);rows.append(row);
 }
 const commands=group(e('button','Сохранить',{type:'submit',className:'primary'}),b('Отмена',()=>{draft=null;render()}));
 if(editing)commands.append(removeButton(s.templates.find(t=>t.id===draft.id),form));
 const addLine=b('+ Добавить строку',()=>{draft.items.push(blank());render();out.querySelector('.editor-row:last-child input')?.focus()});
 addLine.classList.add('add-line');commands.classList.add('editor-actions');
 form.append(rows,addLine,commands);
 form.onsubmit=event=>{
  event.preventDefault();const rows=cleanItems(draft.items);
  if(!norm(draft.name)||!rows.length){say('Введите название шаблона и хотя бы одну строку.');return}
  draft.name=draft.name.trim();draft.items=rows;
  const a=s.templates.findIndex(t=>t.id===draft.id);
  if(a<0)s.templates.push(draft);else{s.templates[a]=draft;s.done={}}
  draft=null;if(save())say('Шаблон сохранён.');render();
 };
 updatePreview();layout.append(form,review);sec.append(heading,layout);out.append(sec);
}
function downloadWord(title,rows){
 let url;
 try{
  const bytes=OperCheckWord.create(title,wordRows(rows));
  url=URL.createObjectURL(new Blob([bytes],{type:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'}));
  const filename=title.replace(/[<>:"/\\|?*\u0000-\u001F]/g,' ').trim().replace(/[. ]+$/,'').slice(0,90)||'Подготовка к операции';
  const link=e('a',null,{href:url,download:filename+'.docx'});
  link.hidden=true;document.body.append(link);
  try{link.click()}finally{link.remove()}
 }catch{say('Не удалось создать Word. Можно распечатать чек-лист из браузера.')}
 finally{if(url)setTimeout(()=>URL.revokeObjectURL(url),60000)}
}
async function copy(value){
 try{await navigator.clipboard.writeText(value);say('Чек-лист скопирован.')}
 catch{out.querySelector('.copy')?.remove();const a=e('textarea',value,{rows:10,readOnly:true,className:'copy'});a.setAttribute('aria-label','Текст для копирования');out.append(a);a.focus();a.select();say('Текст выделен. Скопируйте его вручную.')}
}
function showCase(){
 const picks=e('section',null,{className:'card no-print'});picks.append(e('h2','Выберите шаблоны'));
 if(!s.templates.length){picks.append(e('p','Создайте первый шаблон, чтобы собрать чек-лист.'),group(b('Создать шаблон',add,true)));out.append(picks);return}
 const ts=s.pick.map(id=>s.templates.find(t=>t.id===id)).filter(Boolean),first=ts[0];
 for(const t of s.templates)picks.append(check(label(t),s.pick.includes(t.id),c=>{s.pick=c?[...s.pick,t.id]:s.pick.filter(z=>z!==t.id);s.done={};save();render()},!!first&&!s.pick.includes(t.id)&&(ts.some(q=>q.venue&&t.venue&&(norm(q.venue)!==norm(t.venue)||norm(q.surgeon)!==norm(t.surgeon))))));
 out.append(picks);if(!first)return;
 const rows=checklistRows(ts), sec=e('section',null,{className:'card'}), meter=e('small');
 const title=ts.map(label).join(' + ');
 const progress=()=>meter.textContent='Готово: '+rows.filter(r=>!r.conflict&&s.done[r.key]).length+'/'+rows.filter(r=>!r.conflict).length;
 const line=r=>[r.conflict?'Уточнить: '+r.name:r.name,legacyDetail(r),quantityText(r)].filter(Boolean).join(' · ');
 progress();sec.append(e('h2','Чек-лист подготовки'),e('p',title,{className:'subtitle'}),meter);
 const lines=()=>['Чек-лист подготовки',title,...rows.map(r=>(s.done[r.key]?'[x] ':'[ ] ')+line(r))].filter(Boolean).join('\n');
 const menu=group(b('Скачать Word',()=>downloadWord(title,rows),true),b('Скопировать',()=>copy(lines())),b('Печать',()=>window.print()),b('Сбросить отметки',()=>{s.done={};save();render()}));menu.classList.add('no-print');sec.append(menu);
 for(const r of rows){
  const body=e('span',null,{className:'item-label'}),name=e('span',r.conflict?'Уточнить: '+r.name:r.name,{className:'item-name'}),qty=quantityText(r),detail=legacyDetail(r);
  body.append(name);if(qty)body.append(e('span',qty,{className:'qty-badge'}));if(detail)name.append(e('small',detail));
  sec.append(check(body,!!s.done[r.key],c=>{if(c)s.done[r.key]=true;else delete s.done[r.key];save();progress()},!!r.conflict));
 }
 out.append(sec)
}
function showImport(){
 const prefix='#templates=';
 if(!location.hash.startsWith(prefix))return;
 const clear=()=>history.replaceState(null,'',location.pathname+location.search);
 const raw=location.hash.slice(prefix.length);
 let templates;
 try{
  if(!/^[A-Za-z0-9_-]{1,18000}$/.test(raw))throw Error();
  const bytes=Uint8Array.from(atob(raw.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
  const payload=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
  if(!Array.isArray(payload)||!payload.length||payload.length>12)throw Error();
  const names=new Set();
  templates=payload.map(t=>{
   if(typeof t?.name!=='string'||!t.name.trim()||t.name.length>150||names.has(norm(t.name))||!Array.isArray(t.items)||!t.items.length||t.items.length>80)throw Error();
   names.add(norm(t.name));
   return {id:uid(),name:t.name.trim(),items:t.items.map(name=>{
    if(typeof name!=='string'||!name.trim()||name.length>150)throw Error();
    return {...blank(),name:name.trim()};
   })};
  });
 }catch{clear();say('Ссылка на шаблоны повреждена.');return}
 const pane=e('section',null,{className:'card no-print'});
 pane.append(e('h2','Добавить шаблоны из ссылки'),e('p','Они сохранятся только в этом браузере. Шаблоны с такими же названиями не будут заменены.'));
 for(const t of templates){
  const ul=e('ul');for(const x of t.items)ul.append(e('li',x.name));
  pane.append(e('strong',t.name),ul);
 }
 pane.append(group(b('Добавить в мои шаблоны',()=>{
  const fresh=templates.filter(t=>!s.templates.some(x=>norm(x.name)===norm(t.name)));
  const previous=s.templates;s.templates=[...previous,...fresh];
  if(!save()){s.templates=previous;return}
  pane.remove();clear();draft=null;go('library');
  say(!fresh.length?'Такие шаблоны уже есть. Ничего не заменено.':fresh.length===templates.length?'Шаблоны добавлены.':'Новые шаблоны добавлены. Совпадающие по названию не заменены.');
 },true),b('Не добавлять',()=>{pane.remove();clear()})));
 out.before(pane);
}
render();
showImport();
})();
