(function(g){
'use strict';
const enc=new TextEncoder(), ns='http://schemas.openxmlformats.org/', head='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const esc=s=>String(s??'').replace(/[^\u0009\u000A\u000D\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu,'').replace(/[&<>]/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[x]));
const ct=Array.from({length:256},(_,i)=>{for(let j=0;j<8;j++)i=(i>>>1)^((i&1)?0xedb88320:0);return i>>>0});
function pkt(len,small,large){
 const a=new Uint8Array(len),v=new DataView(a.buffer);
 for(const [k,n] of small)v.setUint16(k,n,true);
 for(const [k,n] of large)v.setUint32(k,n,true);
 return a;
}
function zip(entries){
 const local=[],central=[];let off=0,size=0;
 for(const [path,value] of entries){
  const name=enc.encode(path),data=enc.encode(value),n=name.length,m=data.length;
  let c=0xffffffff;for(const b of data)c=(c>>>8)^ct[(c^b)&255];c=(c^0xffffffff)>>>0;
  local.push(pkt(30,[[4,20],[6,2048],[12,33],[26,n]],[[0,0x04034b50],[14,c],[18,m],[22,m]]),name,data);
  central.push(pkt(46,[[4,20],[6,20],[8,2048],[14,33],[28,n]],[[0,0x02014b50],[16,c],[20,m],[24,m],[42,off]]),name);
  off+=30+n+m;size+=46+n;
 }
 const end=pkt(22,[[8,entries.length],[10,entries.length]],[[0,0x06054b50],[12,size],[16,off]]);
 const out=new Uint8Array(off+size+22);let i=0;
 for(const p of [...local,...central,end]){out.set(p,i);i+=p.length}return out;
}
function p(text,size=23,align='left',bold=false,after=0){
 return '<w:p><w:pPr>'+(bold?'<w:keepNext/>':'')+'<w:spacing w:after="'+after+'"/><w:jc w:val="'+align+'"/></w:pPr><w:r><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial"/>'+(bold?'<w:b/>':'')+'<w:sz w:val="'+size+'"/></w:rPr><w:t xml:space="preserve">'+esc(text)+'</w:t></w:r></w:p>';
}
const cell=(width,body)=>'<w:tc><w:tcPr><w:tcW w:w="'+width+'" w:type="dxa"/><w:vAlign w:val="center"/></w:tcPr>'+body+'</w:tc>';
// A bordered 6 mm cell is a real printed square, independent of installed fonts.
const box='<w:tbl><w:tblPr><w:tblW w:w="340" w:type="dxa"/><w:jc w:val="center"/><w:tblBorders>'+['top','left','bottom','right'].map(k=>'<w:'+k+' w:val="single" w:sz="8" w:color="000000"/>').join('')+'</w:tblBorders><w:tblLayout w:type="fixed"/></w:tblPr><w:tblGrid><w:gridCol w:w="340"/></w:tblGrid><w:tr><w:trPr><w:trHeight w:val="340" w:hRule="exact"/></w:trPr><w:tc><w:p/></w:tc></w:tr></w:tbl><w:p><w:pPr><w:spacing w:after="0" w:line="20" w:lineRule="exact"/></w:pPr></w:p>';
function create(title,rows){
 const items=rows.map(r=>'<w:tr><w:trPr><w:cantSplit/><w:trHeight w:val="500" w:hRule="atLeast"/></w:trPr>'+cell(7950,p(r.name)+(r.detail?p(r.detail,19):''))+cell(1150,p(r.quantity,21,'right'))+cell(650,box)+'</w:tr>').join('');
 const table='<w:tbl><w:tblPr><w:tblW w:w="9750" w:type="dxa"/><w:tblBorders><w:bottom w:val="single" w:sz="4" w:color="CCCCCC"/><w:insideH w:val="single" w:sz="4" w:color="CCCCCC"/></w:tblBorders><w:tblLayout w:type="fixed"/></w:tblPr><w:tblGrid><w:gridCol w:w="7950"/><w:gridCol w:w="1150"/><w:gridCol w:w="650"/></w:tblGrid>'+items+'</w:tbl>';
 const doc=head+'<w:document xmlns:w="'+ns+'wordprocessingml/2006/main"><w:body>'+p('Чек-лист подготовки',34,'left',true,100)+p(title,27,'left',true,220)+table+'<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1020" w:right="1078" w:bottom="1020" w:left="1078" w:header="500" w:footer="500" w:gutter="0"/></w:sectPr></w:body></w:document>';
 return zip([
  ['[Content_Types].xml',head+'<Types xmlns="'+ns+'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>'],
  ['_rels/.rels',head+'<Relationships xmlns="'+ns+'package/2006/relationships"><Relationship Id="rId1" Type="'+ns+'officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'],
  ['word/document.xml',doc]
 ]);
}
if(typeof module==='undefined')g.OperCheckWord={create};else module.exports={create};
})(globalThis);
