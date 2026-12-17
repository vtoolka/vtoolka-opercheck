import {readFileSync as read,writeFileSync as write} from 'node:fs';
const str=p=>read(p,'utf8');
write('index.html', str('shell.html').replace('{{CSS}}',()=>str('style.css')).replace('{{LOGIC}}',()=>str('logic.js')).replace('{{WORD}}',()=>str('docx.js')).replace('{{APP}}',()=>str('app.js')));
