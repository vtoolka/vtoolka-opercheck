const {test}=require('node:test');const a=require('node:assert/strict'), {merge}=require('./logic.js');
const item={id:'1',name:'Стойка',category:'equipment',mode:'ready',qty:'1',unit:'шт.',shared:true};
const t=(id,x={},meta={})=>({id,name:id,surgeon:'S',venue:'V',items:[{...item,...x}],...meta});
test('общее объединяется, источники остаются',()=>{const r=merge([t('А'),t('Б',{name:' стойка ',qty:'1,0'})]);a.equal(r.length,1);a.deepEqual(r[0].sources,['А','Б']);a.equal(r[0].conflict,false)});
test('разные требования не объединяются молча',()=>{for(const x of [{qty:'2'},{unit:'набор'},{mode:'open'},{mode:'sealed'},{condition:'По запросу'},{role:'Сестра'},{when:'При входе'}]){const [r]=merge([t('А'),t('Б',x)]);a.equal(r.conflict,true);a.equal(r.variants.length,2)}});
test('пункты на каждую операцию остаются отдельными',()=>{const r=merge([t('А',{shared:false}),t('Б',{shared:false})]);a.equal(r.length,2);a.notEqual(r[0].key,r[1].key)});
test('площадки и профили разделены',()=>{a.equal(merge([t('А'),t('Б',{}, {venue:'W'}),t('В',{}, {surgeon:'Q'})]).length,3)});

test('two clicks show two units, minus to zero hides quantity',()=>{
 const {nextQuantity,quantityText}=require('./logic.js');
 a.equal(quantityText({qty:''}),'');
 const two=nextQuantity(nextQuantity('',1),1);
 a.equal(quantityText({qty:two}),'2 шт.');
 a.equal(nextQuantity(nextQuantity(two,-1),-1),'');
 a.equal(nextQuantity('',-1),'');
});
test('simple rows preserve order, quantities and distinct checkboxes',()=>{
 const {checklistRows,quantityText}=require('./logic.js');
 const rows=checklistRows([{id:'t',name:'Рино',items:[{id:'a',name:'Подготовить пьезо',qty:''},{id:'b',name:'ПДС',qty:'2'}]}]);
 a.deepEqual(rows.map(x=>[x.name,quantityText(x)]),[['Подготовить пьезо',''],['ПДС','2 шт.']]);
 a.notEqual(rows[0].key,rows[1].key);
});
