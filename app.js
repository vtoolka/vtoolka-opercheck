(()=>{
'use strict';
const {norm,cats,modes,text,merge}=OperCheck;
const $=id=>document.getElementById(id), out=$('view'), msg=$('msg'), key='vtoolka-opercheck-v1';
const clone=x=>JSON.parse(JSON.stringify(x)), uid=()=>crypto.randomUUID?.()??Math.random().toString(36).slice(2)+Date.now();
const blank=()=>({id:uid(),name:'',category:'equipment',mode:'ready',qty:'',unit:'',role:'',when:'',condition:'',shared:false});
let s={templates:[],pick:[],done:{}}, view='case', draft=null;
try{const x=JSON.parse(localStorage.getItem(key));if(x&&Array.isArray(x.templates)&&Array.isArray(x.pick)&&x.done)s=x}catch{say('Хранилище браузера недоступно.')}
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
const label=t=>[t.name,t.surgeon,t.venue].join(' · ');
const match=(a,b)=>norm(a.surgeon)===norm(b.surgeon)&&norm(a.venue)===norm(b.venue)&&Boolean(a.demo)===Boolean(b.demo);
function check(t,on,change,disabled=false){const c=e('input',null,{type:'checkbox',checked:on,disabled,onchange:()=>change(c.checked)}),l=e('label',null,{className:'check'});if(typeof t==='string')t=e('span',t);l.append(c,t);return l}
function add(){draft={id:uid(),name:'',venue:'',surgeon:'',items:[blank()]};go('library')}
function demo(){if(s.templates.some(t=>t.demo)){if(!confirm('Открыть пример? Текущие отметки будут сброшены.'))return;s.pick=s.templates.filter(t=>t.demo).map(t=>t.id);s.done={};save();go('case');return} const make=(name,extra)=>({id:uid(),name,surgeon:'Учебный профиль',venue:'Учебный зал',demo:true,items:[{...blank(),name:'Демонстрационная стойка',shared:true,qty:'1',unit:'шт.'},{...blank(),name:'Учебная задача '+extra,category:'tasks',mode:'act'}]});const a=[make('Учебный шаблон А','А'),make('Учебный шаблон Б','Б')];s.templates.push(...a);s.pick=a.map(t=>t.id);s.done={};save();go('case')}
function render(){
 out.replaceChildren();$('case').setAttribute('aria-pressed',view==='case');$('library').setAttribute('aria-pressed',view==='library');
 if(view==='case')showCase();else if(draft)edit();else library();
}
function library(){
 const card=e('section',null,{className:'card'});card.append(e('h2','Шаблоны'),group(b('Новый шаблон',add,true),b('Открыть учебный пример',demo)));
 for(const t of s.templates){const row=e('div',null,{className:'entry'});row.append(e('strong',label(t)),e('small',t.items.length+' пунктов'),b('Редактировать',()=>{draft=clone(t);render()}));card.append(row)}
 if(!s.templates.length)card.append(e('p','Начните с одной операции и одной площадки.'));
 out.append(card)
}
function field(parent,title,model,k,{options,required=false,placeholder=''}={}){
 const l=e('label',title,{className:'field'});let n;
 if(options){n=e('select');for(const [v,t] of Object.entries(options))n.append(e('option',t,{value:v}))}
 else n=e('input',null,{type:'text',maxLength:150,placeholder});
 n.value=model[k]??'';n.required=required;n.setAttribute('aria-label',title);n.oninput=()=>model[k]=n.value;l.append(n);parent.append(l);return n
}
function edit(){
 const sec=e('section',null,{className:'card'}),form=e('form'), grid=e('div',null,{className:'grid'});
 sec.append(e('h2','Шаблон подготовки'));form.append(grid);
 for(const [title,k] of [['Хирург','surgeon'],['Площадка','venue'],['Вмешательство','name']])field(grid,title,draft,k,{required:true});
 for(const [i,x] of draft.items.entries()){
  const f=e('fieldset'),g=e('div',null,{className:'grid'});f.append(e('legend','Пункт '+(i+1)),g);
  field(g,'Название пункта',x,'name',{required:true});field(g,'Категория',x,'category',{options:cats});field(g,'Что сделать',x,'mode',{options:modes});
  for(const [title,k] of [['Количество','qty'],['Единица','unit'],['Кто','role'],['К какому моменту','when'],['Условие','condition']])field(g,title,x,k);
  f.append(check('Общий пункт на весь случай',x.shared,c=>x.shared=c),b('Удалить пункт',()=>{draft.items.splice(i,1);render()}));form.append(f)
 }
 const commands=group(e('button','Сохранить',{type:'submit',className:'primary'}),b('Отмена',()=>{draft=null;render()}));
 if(s.templates.some(t=>t.id===draft.id))commands.append(b('Удалить шаблон',()=>{if(confirm('Удалить этот шаблон?')){s.templates=s.templates.filter(t=>t.id!==draft.id);release();draft=null;save();render()}}));
 const release=()=>{s.pick=s.pick.filter(z=>z!==draft.id);s.done={}};
 form.append(b('Добавить пункт',()=>{draft.items.push(blank());render();[...out.querySelectorAll('input[aria-label="Название пункта"]')].at(-1)?.focus()}),commands);
 form.onsubmit=event=>{event.preventDefault();if(!draft.items.length||[draft.surgeon,draft.venue,draft.name,...draft.items.map(x=>x.name)].some(x=>!norm(x))){say('Укажите хирурга, площадку, вмешательство и хотя бы один пункт.');return} const a=s.templates.findIndex(t=>t.id===draft.id);if(a<0)s.templates.push(draft);else{s.templates[a]=draft;release()}draft=null;if(save())say('Шаблон сохранён.');render()};
 sec.append(form);out.append(sec)
}
async function copy(value){
 try{await navigator.clipboard.writeText(value);say('Чек-лист скопирован.')}
 catch{out.querySelector('.copy')?.remove();const a=e('textarea',value,{rows:10,readOnly:true,className:'copy'});a.setAttribute('aria-label','Текст для копирования');out.append(a);a.focus();a.select();say('Текст выделен. Скопируйте его вручную.')}
}
function showCase(){
 const picks=e('section',null,{className:'card no-print'});picks.append(e('h2','Выберите вмешательства'));
 if(!s.templates.length){picks.append(e('p','Составьте свой шаблон или попробуйте вымышленный пример.'),group(b('Создать шаблон',add,true),b('Открыть учебный пример',demo)));out.append(picks);return}
 const ts=s.pick.map(id=>s.templates.find(t=>t.id===id)).filter(Boolean),first=ts[0];
 for(const t of s.templates)picks.append(check(label(t),s.pick.includes(t.id),c=>{s.pick=c?[...s.pick,t.id]:s.pick.filter(z=>z!==t.id);s.done={};save();render()},!!first&&!s.pick.includes(t.id)&&!match(first,t)));
 if(first)picks.append(e('small','В одну карту входят шаблоны одного хирурга и площадки.'));
 out.append(picks);if(!first)return;
 const rows=merge(ts),ready=rows.filter(r=>!r.conflict), disputed=rows.filter(r=>r.conflict), sec=e('section',null,{className:'card'}), meter=e('small');
 const title=ts.map(t=>t.name).join(' + '), context=[first.surgeon,first.venue].join(' · '), demoText=first.demo?'Учебный пример. Не для клинического применения.':'';
 const progress=()=>meter.textContent='Готово: '+ready.filter(r=>s.done[r.key]).length+'/'+ready.length+(disputed.length?' · Уточнить: '+disputed.length:'');
 progress();sec.append(e('h2','Чек-лист подготовки'),e('p',title,{className:'subtitle'}),e('small',context),meter);
 if(demoText)sec.append(e('p',demoText,{className:'alert'}));
 const lines=()=>['Чек-лист подготовки',title,context,demoText,...rows.map(r=>r.conflict?'УТОЧНИТЬ: '+r.name+'\n'+r.variants.map(v=>'  '+v.sources.join(', ')+': '+text(v)).join('\n'):(s.done[r.key]?'[x] ':'[ ] ')+r.name+' · '+text(r))].filter(Boolean).join('\n');
 const menu=group(b('Скопировать',()=>copy(lines()),true),b('Печать',()=>window.print()),b('Сбросить отметки',()=>{s.done={};save();render()}));menu.classList.add('no-print');sec.append(menu);
 if(disputed.length){sec.append(e('h3','Уточнить у команды'));for(const r of disputed){const z=e('div',null,{className:'alert'});z.append(e('strong',r.name));const list=e('ul');for(const v of r.variants)list.append(e('li',v.sources.join(', ')+': '+text(v)));z.append(list);sec.append(z)}}
 for(const [id,title] of Object.entries(cats)){const list=ready.filter(r=>r.category===id);if(!list.length)continue;sec.append(e('h3',title));
  for(const r of list){const body=e('span');body.append(e('strong',r.name),e('small',text(r)+(r.sources.length>1?' · '+r.sources.join(', '):'')));sec.append(check(body,!!s.done[r.key],c=>{if(c)s.done[r.key]=true;else delete s.done[r.key];save();progress()}))}
 }
 out.append(sec)
}
render();
})();
