const $=id=>document.getElementById(id);
const byId=id=>DATA.find(x=>x.id===id);
const {min,max,fmt,itemScale,meters,bound,pos}=Scale;
const simple=x=>x.name.replace(/（.+?）/g,'');
const ruby=x=>x.name.replace(/([一-龠]+)（(.+?)）/g,'<ruby>$1<rt>$2</rt></ruby>');
const nice=n=>Number(n.toPrecision(3)).toLocaleString('ja-JP',{maximumSignificantDigits:3});
const key='manabitane-s08-micro-v1', tasks=['hair','red','yogurt','rhino','atom','rice','dna','hand','light','sand'];
let s=itemScale(byId('hand')), seen=new Set(), saved=true, fresh=true;
let lastRead=null;
let current,phase='explore',taskNo=0,guess=s,previous=null;
let pending=0,frame=0,dest=s,expiry=0;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
function readLocal(){
 try{
  const raw=localStorage.getItem(key);
  lastRead=raw;
  if(raw===null)return;
  const x=JSON.parse(raw);
  if(x?.schemaVersion!==1 || !Number.isFinite(x.s) || x.s!==bound(x.s) ||
    !Array.isArray(x.seen) || !x.seen.every(id=>byId(id)))throw Error();
  seen=new Set(x.seen);s=x.s;fresh=false;
 }catch{saved=false}
}
function remember(){
 clearTimeout(pending);
 if(!saved)return;
 try{
   // 他のタブが変更した記録、読めない記録、将来版の記録を上書きしない。
   if(localStorage.getItem(key)!==lastRead){saved=false;return}
   const raw=JSON.stringify({schemaVersion:1,seen:[...seen],s});
   if(raw!==lastRead){localStorage.setItem(key,raw);lastRead=raw}
 }catch{saved=false}
}
function init(){
 readLocal();
 if(!location.hash.startsWith('#at=') && !fresh)$('hint').innerHTML=icon('again')+'つづきから';
 const start=byId(location.hash.slice(4));
 if(location.hash.startsWith('#at=')&&start){s=itemScale(start);fresh=false;$('hint').hidden=true;}
 dest=s;
 $('symbols').innerHTML=makeArt();
 document.querySelectorAll('[data-icon]').forEach(el=>el.outerHTML=icon(el.dataset.icon));
 $('ticks').setAttribute('d',dots(120,i=>{
   const a=Math.PI*i/60,k=i%5===0?184:189;
   return 'M'+(200+k*Math.cos(a))+','+(200+k*Math.sin(a))+'L'+(200+195*Math.cos(a))+','+(200+195*Math.sin(a));
 }));
 $('specks').innerHTML=dots(77,i=>dot(i*173%400,i*i*43%399,.6+(i%5)*.44,'#b7fcff',.08+(i%7)/32));
 $('marks').innerHTML=dots(104,i=>{
   const x=pos(min+i/10)+'%';
   return `<line x1="${x}" x2="${x}" y1="${i%10===0?0:(i%5===0?10:15)}" y2="29"
     stroke="${i%10===0?'#a0dfed':'#56839a'}" stroke-width="${i%10===0?2:1}"/>`;
 });
 $('labels').innerHTML=[-9,-6,-3,0].map(exp=>`<span style="left:${pos(exp)}%">${fmt(10**exp)}</span>`).join('');
 render();game();
 if(!fresh)expiry=setTimeout(()=>{$('hint').hidden=true},1750);
}
function say(msg){$('live').textContent=msg}
function hideHint(){clearTimeout(expiry);$('hint').hidden=true}
function indicate(msg){
 clearTimeout(expiry);$('hint').hidden=false;$('hint').textContent=msg;
 expiry=setTimeout(()=>{$('hint').hidden=true},3000);
}
function dimension(id,d) {
 // 両端を示す独立した寸法線。縦の図と横の図を分ける。
 const width={human:.26,hand:.5,rice:.33,yogurt:.12,paper:.69,hair:.72,lead:.7,atom:.42};
 const low=200-d/2, hi=200+d/2;
 if(axisX.has(id)){
   const y=id==='light'?200-d*.30:200;
   return `M${low} ${y-6}v12m0 -6h${d}m0 -6v12`;
 }
 const offset=Math.min((width[id]??.5)*d+14,Math.sqrt(175**2-(d/2)**2)-7);
 const x=200+offset;
 return `M${x-6} ${low}h12m-6 0V${hi}m-6 0h12`;
}
function neighbor(btn,obj,label){
 btn.disabled=!obj;
 btn.querySelector('.sample').innerHTML=obj?thumb(obj.id):icon('minus');
 btn.setAttribute('aria-label',obj?label+'、'+simple(obj):'ここがはし');
}
function markSeen(){
 if(phase==='guess')return;
 seen.add(current.id);
 $('count').textContent=seen.size+' / '+DATA.length;
 clearTimeout(pending);pending=setTimeout(remember,200);
}
function render(moving=false){
 const obj=Scale.find(DATA,s), changed=obj!==current;
 if(changed){
   current=obj;
   const index=DATA.indexOf(current);
   $('name').innerHTML=ruby(obj);
   $('name').classList.toggle('long',simple(obj).length>6);
   $('kind').textContent=['atom','light','fullerene'].includes(obj.id)?'概念図':'模式図';
   $('measure').textContent=obj.measure;
   $('size').innerHTML='<small>約</small> '+fmt(obj.m);
   $('figure').setAttribute('href','#art-'+obj.id);
   $('lens').setAttribute('aria-label',simple(obj)+'をズーム。'+obj.measure+'は約'+fmt(obj.m));
   neighbor($('smaller'),DATA[index+1],'小さいほうへ');
   neighbor($('bigger'),DATA[index-1],'大きいほうへ');
 }
 const d=400*Scale.size(obj,s);
 $('figure').setAttribute('transform',`translate(${200-d/2} ${200-d/2}) scale(${d/100})`);
 $('dimension').setAttribute('d',dimension(obj.id,d));

 updateRail();
 if(!moving){
   markSeen();
   say(simple(obj)+'、'+obj.measure+'は約'+fmt(obj.m)+'。ものさしは'+fmt(meters(s)));
 }
}
function updateRail(){
 const picking=phase==='guess', z=picking?guess:s;
 const label=fmt(meters(z),3),source=$('range');
 source.value=z;
 source.setAttribute('aria-label',picking?'予想の旗。左ほど小さい':'見る長さ。左へ動かすと小さい世界へ');
 source.setAttribute('aria-valuetext',label);
 $('ruleText').textContent=picking?'予想の旗':'ものさし';
 $('scaleLabel').textContent=label;
 $('plus').disabled=z<=min+1e-10;
 $('minus').disabled=z>=max-1e-10;
 $('plus').setAttribute('aria-label',picking?'予想の長さを10分の1にする':'10倍にズーム。見る長さを10分の1にする');
 $('minus').setAttribute('aria-label',picking?'予想の長さを10倍にする':'10分の1にひく。見る長さを10倍にする');
 $('pin').hidden=phase==='explore';
 $('goal').hidden=phase!=='result';
 $('pin').style.left=pos(guess)+'%';
 $('goal').style.left=pos(itemScale(byId(tasks[taskNo])))+'%';
}
function halt(){
 cancelAnimationFrame(frame);frame=0;dest=s;
}
function go(z,animate=false,moving=false){
 hideHint();
 if(!Number.isFinite(z))return;
 z=bound(z);
 if(phase==='guess'){guess=z;updateRail();return}
 if(phase==='result'){phase='explore';game()}
 const from=s;
 halt();dest=z;
 const finish=()=>{
   s=dest;frame=0;render(moving);
   if(moving)return;
   if(phase==='result')return;
   if(current.id==='rhino')indicate('ふつうの光のけんび鏡では 形が見えないよ');
   else if(from>-6&&s<=-6)indicate('1 mm の1000分の1が 1 μm！');
   else if(from>-9&&s<=-9)indicate('1 μm の1000分の1が 1 nm！');
 };
 if(!animate||reduced.matches||Math.abs(from-z)<.08){finish();return}
 const t0=performance.now(),duration=Math.min(440,170+Math.abs(z-from)*100);
 function run(t){
   const u=Math.min(1,Math.max(0,(t-t0)/duration));
   if(u===1){finish();return}
   s=from+(z-from)*u*(2-u);render(true);
   frame=requestAnimationFrame(run);
 }
 frame=requestAnimationFrame(run);
}
function step(stops){go(Scale.zoom(phase==='guess'?guess:dest,stops),true)}
function jump(x){
 if(!x)return;
 if(phase==='guess'){phase='explore';game()}
 go(itemScale(x),true);
}
function neighborStep(n){jump(DATA[DATA.indexOf(Scale.find(DATA,dest))+n])}
$('plus').onclick=()=>step(1);
$('minus').onclick=()=>step(-1);
$('home').onclick=()=>jump(byId('hand'));
$('smaller').onclick=()=>neighborStep(1);
$('bigger').onclick=()=>neighborStep(-1);
$('range').oninput=e=>go(Number(e.currentTarget.value),false,true);
$('range').onchange=e=>go(Number(e.currentTarget.value));
$('range').onkeydown=e=>{
 const deltas={ArrowLeft:-.02,ArrowRight:.02,ArrowDown:-.02,ArrowUp:.02,PageUp:1,PageDown:-1};
 const z=phase==='guess'?guess:dest;
 if(Object.hasOwn(deltas,e.key)){e.preventDefault();go(z+deltas[e.key])}
};
document.addEventListener('keydown',e=>{
 if($('sheet').open||e.altKey||e.metaKey||e.ctrlKey)return;
 if(e.key==='+'||e.key==='='){step(1);e.preventDefault()}
 if(e.key==='-'){step(-1);e.preventDefault()}
 if(e.key==='Escape'&&phase!=='explore'){phase='explore';game();$('range').focus()}
});
const pointers=new Map();
let moved=false, anchor;
const lens=$('lens');
function distance(){const [a,b]=[...pointers.values()];return Math.hypot(a.x-b.x,a.y-b.y)}
lens.onpointerdown=e=>{
 if(e.button!==0||phase==='guess')return;
 if(!pointers.size)moved=false;
 lens.setPointerCapture(e.pointerId);
 pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(pointers.size===2){halt();moved=true;anchor={s,d:Math.max(1,distance())}}
};
lens.onpointermove=e=>{
 if(!pointers.has(e.pointerId))return;
 pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(pointers.size!==2)return;
 go(Scale.pinch(anchor.s,Math.max(1,distance())/anchor.d),false,true);
};
lens.onpointerup=lens.onlostpointercapture=lens.onpointercancel=e=>{
 if(!pointers.delete(e.pointerId))return;
 if(moved&&pointers.size===1)go(s);
 if(pointers.size===2)anchor={s,d:Math.max(1,distance())};
};
lens.onclick=e=>{
 if(e.detail&&moved)return;
 step(s<=min+1e-10?-1:1);
};
lens.addEventListener('wheel',e=>{
 if(e.ctrlKey&&e.deltaY!==0){e.preventDefault();go(s+Math.sign(e.deltaY)*.15)}
},{passive:false});
window.addEventListener('pagehide',remember);
function comparison(a,b){
 const r=Math.max(a,b), row=(label,n,c)=>{
    const w=n/r;
    return `<div class="row"><b>${label}</b><div class="bartrack"><span style="width:${w*100}%;background:${c}"></span></div><strong>${fmt(n,3)}</strong></div>`;
 };
 return row('予想',a,'var(--yellow)')+row('目安',b,'var(--mint)');
}
function initialGuess(){
 const exact=itemScale(byId(tasks[taskNo]));
 return Math.abs(exact-s)>.4?s:bound(exact+(exact<-5?2:-2));
}
function game(){
 const x=byId(tasks[taskNo]),picking=phase==='guess';
 document.body.classList.toggle('picking',picking);
 $('challenge').hidden=!picking;
 if(picking){
   $('challenge').innerHTML='<span>'+thumb(x.id)+'</span><strong>'+ruby(x)+'の'+x.measure+'は？</strong><div class="tip">左ほど 小さく、右ほど 大きく</div>';
   say(simple(x)+'の'+x.measure+'を予想しよう');
 }
 $('range').setAttribute('aria-describedby',picking?'challenge':'live');
 $('plus').querySelector('span').textContent=picking?'小さく':'10倍';
 $('minus').querySelector('span').textContent=picking?'大きく':'1/10';
 for(const b of ['lens','info','album','bigger','smaller'])$(b).inert=picking;
 let html;
 if(phase==='explore'){
   html=`<button class="invite" data-do="try">${icon('flag')}<span>${ruby(x)}は どのへん？</span><strong>予想する ${icon('next')}</strong></button>`;
 }else if(picking){
   html=`<p>ものさしに 旗をおこう</p><div class="actions"><button data-do="end">やめる</button><button class="primary" data-do="check">たしかめる</button></div>`;
 }else{
   const diff=Scale.gap(guess,itemScale(x));
   const result=diff<1.005?'ぴったり！':diff<1.1?'とても近い！':(guess>itemScale(x)?'予想が大きい':'予想が小さい');
   const score=diff<1.1?'':'（約'+nice(diff)+'倍）';
   const hint=previous!==null&&diff<previous?'近づいた！ ': '';
   const sub=x.id==='rhino'?'ふつうの光のけんび鏡では、形まで見えないよ。':'';
   html=`<div class="feedback"><p>${hint}${result}${score}</p>${comparison(meters(guess),x.m)}${sub?'<p>'+sub+'</p>':''}</div>
   <div class="actions"><button data-do="end">おわる</button><button data-do="again">もう１回</button><button data-do="next" class="primary">つぎへ</button></div>`;
   previous=diff;
 }
 $('game').innerHTML=html;updateRail();
}
$('game').onclick=e=>{
 const act=e.target.closest('button')?.dataset.do;if(!act)return;
 halt();hideHint();
 if(act==='try'||act==='again'){
   if(act==='try'){guess=initialGuess();previous=null}
   phase='guess';game();$('range').focus();say(simple(byId(tasks[taskNo]))+'の大きさを予想しよう');
 }else if(act==='check'){
   phase='explore';go(itemScale(byId(tasks[taskNo])));hideHint();
   phase='result';game();say($('game').innerText);$('game').querySelector('[data-do=again]').focus();
 }else{
   if(act==='next')taskNo=(taskNo+1)%tasks.length;
   previous=null;
   if(act==='next'){guess=initialGuess();phase='guess';game();$('range').focus();say(simple(byId(tasks[taskNo]))+'の大きさを予想しよう')}
   else{phase='explore';game();$('game').querySelector('button').focus()}
 }
};
function modal(title,body){
 $('heading').textContent=title;
 $('content').innerHTML=body;
 $('sheet').showModal();$('sheet').scrollTop=0;
}
$('close').onclick=()=>$('sheet').close();
$('sheet').onclick=e=>{const r=$('sheet').getBoundingClientRect();if(e.target===$('sheet')&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))$('sheet').close()};
function tile(x,attr){
 return `<button class="tile" ${attr}="${x.id}">${thumb(x.id)}<span>${ruby(x)}</span>${seen.has(x.id)?'<i role="img" aria-label="見つけた">'+icon('check')+'</i>':''}</button>`;
}
$('album').onclick=()=>modal('みつけた　'+seen.size+' / 20','<div class="tiles">'+DATA.map(x=>tile(x,'data-jump')).join('')+'</div>');
const other={human:'hand',hand:'coin',coin:'rice',ball:'coin',rice:'seed',seed:'sand',lead:'hair',sand:'hair',paper:'hair',hair:'red',white:'red',red:'yogurt',yogurt:'rhino',light:'rhino',rhino:'yogurt',ribosome:'dna',hemoglobin:'dna',dna:'atom',fullerene:'atom',atom:'dna'};
let inspecting;
function pair(a,b){
 const [big,small]=a.m>b.m?[a,b]:[b,a],ratio=big.m/small.m;
 const bars=[big,small].map(x=>`<div class="pair">${thumb(x.id)}<div><strong>${ruby(x)}</strong>　${x.measure}　約${fmt(x.m)}<div class="bartrack"><span style="width:${100*x.m/big.m}%"></span></div></div></div>`).join('');
 const sub=ratio>140?'<p>小さいほうの線は、短すぎて見えないことがあるよ。</p>':'';
 $('compare').innerHTML=`<h3>棒の長さで くらべる</h3>${bars}
 <p>上の長さは、下の長さの<strong>約${nice(ratio)}倍</strong>。</p>${sub}
 <button class="muted" data-jump="${b.id}">${simple(b)}へ ${icon('next')}</button>`;
}
$('info').onclick=()=>{
 halt();const x=current;inspecting=x;
 const micro=x.id==='rhino'?'<p>ふつうの光のけんび鏡では、形までは見えないよ。</p>':'';
 modal(simple(x),`<p class="tip">${x.tip}</p>${micro}<div id="compare"></div>
   <details><summary>くらべるものをかえる</summary><div class="tiles">${DATA.filter(v=>v!==x).map(v=>tile(v,'data-pair')).join('')}</div></details>
   <details><summary>単位をかえてみる</summary>
    <p>1 mm の1000分の1が 1 μm（マイクロメートル）。<br>1 μm の1000分の1が 1 nm（ナノメートル）。</p>
    <div class="units">${Scale.units.map(([f,u])=>'<div>'+Number((x.m/f).toPrecision(6)).toLocaleString('ja-JP',{maximumFractionDigits:13})+' '+u+'</div>').join('')}</div>
    <p>指数で表すと　${Scale.exponent(x.m)}</p></details>
   <button class="muted" data-jump="${x.id}">${icon('target')} この大きさに合わせる</button>`);
 pair(x,byId(other[x.id]));
};
$('content').onclick=e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.jump){$('sheet').close();jump(byId(b.dataset.jump))}
 if(b.dataset.pair){
  pair(inspecting,byId(b.dataset.pair));
  b.closest('details').open=false;
  $('compare').querySelector('button').focus();$('sheet').scrollTop=0;
 }
};
$('adults').onclick=()=>{
 const items=DATA.map(x=>`<article><h4>${simple(x)}　${x.measure}　約${fmt(x.m)}</h4>
 <div>${x.lo===null?'単一の目安・規格値':fmt(x.lo,6)+' ～ '+fmt(x.hi,6)}</div>
 <p>${x.note}</p><a href="${x.url}" rel="noopener noreferrer" target="_blank">${x.source} ↗</a></article>`).join('');
 modal('おとなの方へ',`<h3>1目盛り進むと、どうなる？</h3>
 <p>＋で見る長さが10分の1になり、同じものは10倍に拡大されます。両端では残りの範囲だけ動きます。タップや2本指でもズームできます。丸い小窓を押すと、隣の対象の大きさに合わせます。</p>
 <p>黄色い線は対象の寸法です。水色の基準線（レンズ外径の58％）が、ものさしに表示される長さです。絵と名前が切り替わったら別の対象です。中に入っている関係を表しません。</p>
 <p>見つけたものは、本のボタンから選べます。「もっと知る」の棒は同一縮尺です。小窓と一覧の絵は識別用で、縮尺が異なります。予想は代表値と比べます。両者の長さがほぼ同じ場合は「ぴったり！」と表示します。</p>
 <details><summary>家庭での観察と授業の例</summary>
 <p>紙を10枚重ね、ものさしで測りましょう。1枚なら何mmでしょう。予想した髪の太さと比べ、ルーペで紙の断面と抜けた髪を観察します。</p>
 <p>45分の例　身近な物を予想する5分 → ものさしを動かす10分 → 紙と髪を比べる10分 → 細菌とウイルスの長さを比べる10分 → 単位をかえて説明する10分。</p>
 <p>以下は授業の入口の例です。学年・単元は目安です。</p>
 <div class="shortcuts"><button data-jump="paper">小学校　長さと小数</button><button data-jump="red">中学校　細胞の観察</button><button data-jump="atom">高校　指数と対数</button></div></details>
 <details><summary>図・ものさしの考え方と出典</summary>
 <p>すべて独自の模式図または概念図です。顕微鏡写真は試料の像を記録したものです。ここでは比較のために色や細部を簡略化しました。通常の光学顕微鏡の横方向の分解能は約200 nmが目安です。小さな点の検出と形を見分けることは区別します。</p>
 <p><a href="https://www.microscope.healthcare.nikon.com/en_EU/applications/life-sciences/nano-scale-imaging" target="_blank" rel="noopener noreferrer">Nikon　光学顕微鏡の分解能 ↗</a>　<a href="https://www.bipm.org/en/committees/cg/cgpm/11-1960/resolution-12" target="_blank" rel="noopener noreferrer">BIPM　SI接頭語 ↗</a></p>
 <p>確認日　2026年12月27日。各例の範囲は統計上の区間や規格などで意味が異なります。</p>${items}</details>
 <details><summary>操作と記録</summary><p>Tabで移動し、EnterやSpaceで決定します。＋と−で1目盛り、ものさしでは左右キーで微調整、PageUpとPageDownで1目盛り移動します。Escで画面を閉じられます。</p>
 <p>${saved?'見つけた対象と最後に見た位置をこのブラウザーに保存します。':'保存が使えないため、この画面だけで遊べます。既存の記録は上書きしません。'} 氏名や答えは記録しません。外部の出典を開くときだけ各サイトへ移動します。</p></details>
 <p class="ver">まなびたね　ミクロスケール v0.1.0　内部試作</p>`);
};
init();
