// 独自の模式図。測る向きの両端が 0 と 100 になるようにする。
// 色・模様と奥行きの表現は認識のための手がかり。写真は使わない。
const axisX = new Set(['dna','light']);
const glyph = {
 home:'M3 10 12 3l9 7v10h-6v-7H9v7H3Z',
 guide:'M15 20v-2a6 6 0 0 0-12 0v2M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0M17 4a3.5 3.5 0 0 1 0 6.8M18 13q3 1 3 6',
 book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5Q17 3 12 6v14',
 flag:'M5 21V4q3-3 7-1t8 0v10q-4 2-8 0t-7 1',
 next:'m9 5 7 7-7 7',close:'m5 5 14 14M5 19 19 5',plus:'M4 12h16M12 4v16',minus:'M4 12h16',
 expand:'M4 9V4h5M4 4l6 6m10 5v5h-5m5 0-6-6M17 4a3 3 0 1 0 .01 0M7 14a3 3 0 1 0 .01 0',
 target:'M12 2v4m0 12v4M2 12h4m12 0h4M20 12a8 8 0 1 1-16 0 8 8 0 0 1 16 0M14 12a2 2 0 1 1-4 0 2 2 0 0 1 4 0',
 check:'m4 12 5 5L20 6',again:'M4 11a8 8 0 1 1 1 6M4 4v7h7'
};
const icon = id=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+glyph[id]+'"/></svg>';
const dots=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
const dot=(x,y,r,c,o=1)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" opacity="${o}"/>`;
const orb=(x,y,r,c)=>dot(x,y,r,'url(#'+c+')');
const path=(d,c)=>`<path d="${d}" fill="${c}"/>`;
const line=(d,c,w,o=1)=>`<path d="${d}" stroke="${c}" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="${w}" opacity="${o}"/>`;
function gradients(){
 const colors={
   pearl:['#fff','#e5f1ef','#7c9cb5'],cell:['#fffeef','#b8d6ff','#768bc2'],purple:['#e4b8ff','#8e5dd4','#4c327e'],
   gold:['#fff0ac','#c27835','#6f3926'],grain:['#fff9da','#f6d797','#c68744'],silver:['#fcffff','#cadadf','#7595af'],
   aqua:['#dfffe9','#53dfca','#147f96'],blue:['#d5f5ff','#70afea','#245491'],pink:['#ffe3e0','#fa7587','#8f265a'],
   ruby:['#ffb9ab','#d44c55','#832445'],ink:['#91a7c1','#364255','#172030'],graphite:['#738295','#425064','#1d2939']
 };
 let g=Object.entries(colors).map(([id,c])=>`<radialGradient id="${id}" cx=".32" cy=".23" r=".79"><stop stop-color="${c[0]}"/><stop offset=".64" stop-color="${c[1]}"/><stop offset="1" stop-color="${c[2]}"/></radialGradient>`).join('');
 const ramps={
 skin:['#ffac76','#ffddb0','#ffbd86','#f89068','#d55c48'],skin2:['#fff0ce','#ffd99d','#ffab77','#f5885b'],
 strand:['#321926','#945039','#ebad68','#a15d3d','#613229','#321728','#71382b'],
 paperTone:['#f4f5ed','#c9dde7','#e0e7ed','#b0c8d5'],rod:['#202634','#8b99a6','#37465a','#131d2a','#425869'],
 microbe:['#1b8b8a','#9affde','#44d7b7','#0d7b83']
 };
 for(const [id,cols] of Object.entries(ramps))g+=`<linearGradient id="${id}" x2="${id==='skin'||id==='skin2'?'.9':'0'}" y2="${id==='skin'?'.4':'1'}">${cols.map((c,i)=>'<stop offset="'+i/(cols.length-1)+'" stop-color="'+c+'"/>').join('')}</linearGradient>`;
 return g+`<radialGradient id="disk"><stop stop-color="#ffa995"/><stop offset=".36" stop-color="#ec5e59"/><stop offset=".68" stop-color="#b52945"/><stop offset=".87" stop-color="#ff7465"/><stop offset="1" stop-color="#af263b"/></radialGradient>
 <radialGradient id="cloud"><stop stop-color="#f7ffff"/><stop offset=".12" stop-color="#b0fafa"/><stop offset=".42" stop-color="#54e5fd" stop-opacity=".6"/><stop offset=".8" stop-color="#43b8ed" stop-opacity=".2"/><stop offset="1" stop-color="#6cc1ff" stop-opacity="0"/></radialGradient>`;
}
function palm(){
 const outline='M35 100Q35 96 30 91Q23 86 18 75L5 51C2 45 8 42 13 46Q19 49 24 59Q27 63 28 57L20 20C18 11 28 9 31 16L40 44Q41 46 42 43L40 7C39.5 -2 51 -3 52 6L55 42Q56 44 57 42L61 12C62 3 73 5 72 14L69 46Q69 49 71 47L80 26C83 18 92 22 90 30L82 57Q81 66 79 74Q76 84 70 91Q67 95 68 100Z';
 return path(outline,'url(#skin)')+
  '<clipPath id="inside"><path d="'+outline+'"/></clipPath><g clip-path="url(#inside)">'+
  path('M4 45Q8 43 12 49L29 74Q24 73 18 64L5 51ZM20 14L24 12 34 47Q29 44 27 39ZM40 2L45 0 46.5 42Q43 37 42 32ZM62 7L67 6 62 40 60 40ZM84 21L87 20 75 53 72 52Z','#ffe0b2')+
  path('M52 6L55 43Q54 50 49 46Q52 37 50 6M31 15L40 44Q41 50 36 48L35 40ZM72 10L69 45L64 47L66 34ZM91 26L87 26L77 54Q75 80 65 88L64 95L34 96L35 101H89Z','#ed8864')+
  path('M28 61Q42 56 58 62Q74 67 72 73Q68 88 55 90Q41 90 28 77Z','url(#skin2)')+
  line('M27 59Q46 62 47 84M37 67Q48 55 70 58M71 54Q54 48 36 53M39 93Q51 96 64 93','#c9664b',1.3,.69)+
  line('M31 73Q33 79 40 82M52 64Q59 61 66 62M24 20L26 28M44 8L44.4 19M65 12L64 20M83 27L81 32','#fff6d5',1.65,.74)+
  line('M26 29l4-1m-2 6 4-1m13-9h4m-4 4h4m13-2 4 1m-4 3 4 1m12 7 4 2M14 59l5-3','#c56047',1.1,.54)+'</g>'+
  line(outline,'#ffdda1',.45,.65);
}
// C60 は正二十面体の各辺の三等分点を結び、奥の線を先に描く。
function cage(){
 const v=[],p=(1+Math.sqrt(5))/2;
 for(const i of [-1,1])for(const j of [-p,p])v.push([0,i,j],[i,j,0],[j,0,i]);
 const dist=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
 const pts=v.flatMap(a=>v.filter(b=>Math.abs(dist(a,b)-2)<1e-5).map(b=>a.map((x,i)=>(x*2+b[i])/3)));
 const r=Math.hypot(...pts[0]);
 const plot=pts.map(([x,y,z])=>[50+50*x/r,50+50*y/r,z]);
 const edges=[];
 pts.forEach((a,i)=>pts.slice(0,i).forEach((b,j)=>{
  if(dist(a,b)<.67)edges.push([plot[i],plot[j]]);
 }));
 const links=back=>edges.filter(([a,b])=>(a[2]+b[2]<0)===back).map(([a,b])=>line('M'+a.slice(0,2)+'L'+b.slice(0,2),back?'#517495':'#a0cbe5',1.4)).join('');
 return dot(50,50,50,'#183151')+links(true)+links(false)+plot.sort((a,b)=>a[2]-b[2]).map(([x,y,z])=>orb(x,y,z<0?1.3:3,z<0?'graphite':'silver')).join('');
}
function makeArt(){
 const grain=dots(92,i=>{let t=i*2.4,r=46*Math.sqrt(i/92);return dot(50+r*Math.cos(t),50+r*Math.sin(t),.35+i%5*.24,'#50396d',.26)});
 const dna=dots(16,i=>{
  const y=-28+10*i,x=46*Math.cos((y-50)*Math.PI/85);
  return line('M'+(50-x)+' '+y+'h'+2*x,i%2?'#fff0a8':'#ffbd78',3.6);
 });
 const wave=(s)=>Array.from({length:171},(_,i)=>(i?'L':'M')+(50+s*46*Math.cos((i-85)*Math.PI/85))+' '+(i-35)).join('');
 const images={
 hand:palm(),
 human:`<g stroke-linecap="round" stroke-linejoin="round">${line('M39 22L33 47M61 22L67 47','#edab79',6)}${line('M39 23L35 39M61 23L65 39','#2ab5ad',8)}${line('M41 97H45V50M59 97H55V50','#f5f6dd',6)}${line('M43 92L43 68L45 48H55L57 68L57 92','#294569',10)}${path('M39 19Q50 14 61 19L63 51H37Z','#54dfbd')}${path('M39 19L45 17Q50 25 55 17L61 19L60 24L39 47Z','#96f2dc')}${dot(50,9,7,'#ffbe8b')}${path('M42 10Q40 0 49 0T57 11L54 5L44 8Z','#3e2c35')}</g>`,
 ball:orb(50,50,50,'pearl')+line('M8 24Q30 76 97 65','#7298aa',.6,.32),
 coin:orb(50,50,50,'silver')+dot(50,50,46,'#82949a')+orb(50,50,44,'silver')+line('M40 35L52 24V73M38 74H66','#6a8190',8)+line('M39 34L51 23V72M37 73H65','#ebf3f7',6),
 rice:path('M47 0C10 1 21 103 54 100S85 0 47 0','url(#grain)')+line('M41 10Q27 36 41 68','#fff8d4',5)+path('M61 98Q54 78 74 72Q73 93 61 98','#c79446'),
 seed:orb(50,50,50,'gold')+grain+path('M68 39Q75 31 80 42Q92 67 68 78Q51 82 63 71Q76 63 68 39','#613c29')+line('M63 37Q65 56 53 68','#e3a35e',3),
 lead:'<rect x="-16" width="132" height="100" rx="8" fill="url(#rod)"/><ellipse cx="109" cy="50" rx="14" ry="49" fill="url(#graphite)"/>'+line('M-11 20H92','#edefff',1,.6),
 sand:path('M28 10L54 0L78 14L94 42L86 80L68 100L33 95L4 60L8 24Z','url(#grain)')+path('M8 24L54 0L38 28L4 60Z','#fff6cc')+path('M38 28L78 14L94 42L74 65Z','#ffdf91')+path('M4 60L41 72L68 100L33 95Z','#ba7543')+path('M41 72L74 65L86 80L68 100Z','#db9454'),
 paper:'<rect x="-13" y="0" width="126" height="100" fill="url(#paperTone)" rx="2"/>'+dots(77,i=>line('M'+(i*7%112-9)+' '+(i*27%96+2)+'l'+(4+i%13)+' '+(i%7-3),i%2?'#7b9da8':'white',.68,.55)),
 hair:'<rect x="-17" width="134" height="100" rx="5" fill="url(#strand)"/>'+dots(7,i=>line('M'+(i*20-14)+' 1q14 16 8 28t0 32t-7 38','#351728',1.1,.55))+dots(18,i=>line('M-16 '+(i*5+4)+'h130','#ffdda6',.32,.44)),
 white:orb(50,50,50,'cell')+grain+line('M29 35Q12 58 39 65T66 38','#6946a1',6)+orb(29,35,16,'purple')+orb(43,66,17,'purple')+orb(68,41,17,'purple'),
 red:orb(50,50,50,'disk')+line('M8 46Q12 18 39 10','#ffb9af',4,.66)+line('M32 55Q37 69 54 67','#983551',3,.55),
 yogurt:'<rect x="40" width="20" height="100" rx="10" fill="url(#aqua)"/>'+dots(20,i=>dot(45+(i*3)%10,8+i*4,.6+i%3*.63,'#135e6b',.58))+line('M44 10V83','#d9ffea',1.5,.68),
 light:line('M-15 48H115','#ebffff',.75,.6)+line('M-16 37Q-8 20 0 20C21 20 29 76 50 76S79 20 100 20Q108 20 116 37','#9cf780',5)+dot(0,20,3,'#fff')+dot(100,20,3,'#fff'),
 rhino:orb(50,50,50,'gold')+dots(76,i=>{const t=i*2.399,r=45*Math.sqrt(i/76);return orb(50+r*Math.cos(t),50+r*Math.sin(t),5.1,'grain')}),
 ribosome:orb(32,37,29,'purple')+orb(63,35,35,'purple')+orb(48,65,22,'purple')+orb(26,71,21,'aqua')+orb(48,77,23,'aqua')+orb(75,69,19,'aqua'),
 hemoglobin:orb(29,30,28,'ruby')+orb(71,28,28,'pink')+orb(70,71,27,'ruby')+orb(31,71,29,'pink')+dots(4,i=>line('M'+(12+i%2*40)+' '+(31+Math.floor(i/2)*41)+'q14-25 20-3t14 4','#ffd6b6',3,.7)),
 dna:dna+line(wave(1),'#59f4df',8)+line(wave(-1),'#669dfb',8)+line(wave(-1),'#b8daff',2)+line(wave(1),'#c4ffdf',2),
 fullerene:cage(),
 atom:orb(50,50,50,'cloud')+dots(530,i=>{const r=50*(i/530)**1.5,a=i*2.4;return dot(50+Math.cos(a)*r,50+Math.sin(a)*r,.38,'white',.7-r*.012)})
 };
 return gradients()+Object.entries(images).map(([id,body])=>`<symbol overflow="visible" id="art-${id}" viewBox="0 0 100 100">${body}</symbol>`).join('');
}
function thumb(id){
 return '<svg viewBox="-23 -23 146 146" aria-hidden="true"><use href="#art-'+id+'" width="100" height="100"/></svg>';
}
