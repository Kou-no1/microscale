import {readFileSync,writeFileSync} from 'node:fs';
const read=f=>readFileSync(new URL(f,import.meta.url),'utf8');
const data=JSON.parse(read('./src/data.json'));
const script=['model','scene','art','viewport','app'].map(x=>read('./src/'+x+'.js')).join('\n');
const html=read('./src/page.html').replace('/*STYLES*/',()=>read('./src/style.css')+read('./src/observation.css'))
 .replace('/*SCRIPT*/',()=>'"use strict";\nconst DATA='+JSON.stringify(data).replaceAll('<','\\u003c')+';\n'+script);
writeFileSync(new URL('index.html',import.meta.url),html);
