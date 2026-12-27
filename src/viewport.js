// レンズ内は 1 SVG 単位 = 1 CSS px。図は毎フレーム差し替えず、同じ要素を移動・拡大する。
function makeViewport(items, scope, label) {
  const node = id => scope.querySelector('#'+id);
  const figures=node('specimens'), captions=node('captions');
  figures.innerHTML=items.map(x=>
    `<use data-item="${x.id}" href="#art-${x.id}" width="100" height="100" display="none"/>`
  ).join('');
  const uses=Array.from(figures.children);
  captions.innerHTML=items.map(x=>
    `<g data-for="${x.id}" display="none"><path/><text text-anchor="middle">${label(x)}</text></g>`
  ).join('');
  const tags=Array.from(captions.children);
  const grids=['gridA','gridB'].map((id,i)=>({pattern:node(id),rect:node('field').children[i]}));
  let width=0,height=0,active,layout;
  function resize(){
    width=scope.clientWidth;
    height=scope.clientHeight;
    if(active)draw(...active);
  }
  // 寸法線の両端は測定軸に一致する。図の見かけの横幅と測る長さを混同しない。
  function measure(row,y,gap) {
    const {id,x,d,halfWidth}=row;
    if(axisX.has(id)){
      const cy=id==='light'?y-.30*d:y;
      return `M${x-d/2} ${cy-5}v10m0 -5h${d}m0 -5v10`;
    }
    const end=Math.min(width-6,x+halfWidth+Math.min(12,gap*.42));
    return `M${end-4} ${y-d/2}h8m-4 0v${d}m-4 0h8`;
  }
  function drawGrid(s,y,still){
    // 目盛りの交代点で大きい格子と小さい格子が重なる。格子は背景の動きだけを示す。
    const phase=still?0:Math.floor(s)+1-s;
    const base=Math.max(27,Math.min(50,width*.07));
    grids.forEach(({pattern,rect},i)=>{
      const pitch=base*10**(phase-i);
      pattern.setAttribute('patternTransform',`translate(${width/2} ${y}) scale(${pitch})`);
      pattern.firstElementChild.setAttribute('d','M0 1V0H1');
      pattern.firstElementChild.setAttribute('stroke-width',1.8/pitch);
      rect.setAttribute('opacity',.17*(i?phase:1-phase));
    });
  }
  function captionsFor(index) {
    const {rows,y}=layout;
    const fs=width<540?12:14;
    const baseline=height-14;
    for(const tag of tags)tag.setAttribute('display','none');
    // 主対象と両隣の名前を先に確保する。狭い画面では引き出し線を傾けて分ける。
    function candidate(i){
      const row=rows[i];
      if(!row?.visible)return;
      const left=Math.max(0,row.x-row.halfWidth),right=Math.min(width,row.x+row.halfWidth);
      if(i!==index && right-left<Math.min(3,row.halfWidth))return;
      const half=(label(items[i]).length*fs+12)/2;
      const target=Math.min(width-6,Math.max(6,(left+right)/2));
      return {row,target,half};
    }
    function place({row,target,half},center){
      const {id,d}=row, selected=row.index===index;
      const tag=tags[row.index], [line,text]=tag.children;
      tag.setAttribute('display','inline');
      tag.classList.toggle('chosen',selected);
      text.setAttribute('x',center);
      text.setAttribute('y',baseline);
      text.setAttribute('font-size',fs);
      const bottom=y+d*({light:.26,dna:.89}[id]??.5);
      const tip=Math.min(baseline-fs-11,bottom+6);
      line.setAttribute('d',`M${target} ${tip} L${center} ${baseline-fs-5}`);
    }
    const main=candidate(index), left=candidate(index+1), right=candidate(index-1);
    const low=main.half+3+2*(left?.half??0);
    const high=width-main.half-3-2*(right?.half??0);
    const center=Math.max(low,Math.min(high,main.target));
    place(main,center);
    function side(item,sign){
      if(!item)return;
      const at=(c,limit)=>Math.max(c.half+3,Math.min(width-c.half-3,
        sign<0?Math.min(c.target,limit-c.half):Math.max(c.target,limit+c.half)));
      const x=at(item,center+sign*main.half);
      if(Math.abs(x-center)<main.half+item.half-0.01)return;
      place(item,x);
      const extra=candidate(index-2*sign);
      if(!extra)return;
      const ex=at(extra,x+sign*item.half);
      if(sign*(ex-x)>=item.half+extra.half && Math.abs(ex-extra.target)<fs*2)place(extra,ex);
    }
    side(left,-1);
    side(right,1);
  }
  function draw(s,index,still){
    active=[s,index,still];
    if(width<1||height<90)return;
    layout=Scene.layout(items,s,width,height);
    const {y,rows,reference,gap}=layout;
    drawGrid(s,y,still);
    for(const row of rows){
      const el=uses[row.index];
      if(!row.visible){
        if(el.getAttribute('display')!=='none')el.setAttribute('display','none');
        continue;
      }
      el.setAttribute('display','inline');
      el.setAttribute('transform',`translate(${row.x-row.d/2} ${y-row.d/2}) scale(${row.d/100})`);
    }
    node('dimension').setAttribute('d',measure(rows[index],y,gap));
    node('reference').setAttribute('d',`M${(width-reference)/2} 17v10m0 -5h${reference}m0 -5v10`);
    captionsFor(index);
  }
  function hit(clientX,clientY){
    const bounds=scope.getBoundingClientRect();
    const x=clientX-bounds.left,y=clientY-bounds.top;
    if(!layout)return;
    for(const row of layout.rows){
      if(!row.visible)continue;
      const tag=tags[row.index];
      if(tag.getAttribute('display')!=='none'&&y>height-37&&
        Math.abs(x-Number(tag.lastElementChild.getAttribute('x'))) < tag.lastElementChild.getComputedTextLength()/2+6)return items[row.index];
      if(Math.abs(x-row.x)<=row.halfWidth+6 && Math.abs(y-layout.y)<=row.d*(row.id==='dna'?.89:.5)+8)return items[row.index];
    }
  }
  function describe(){
    if(!layout)return '';
    return layout.rows.filter(r=>r.visible&&r.index!==active[1]&&Math.abs(r.index-active[1])===1)
      .map(r=>(r.index>active[1]?'左に':'右に')+label(items[r.index])+'、約'+Scale.fmt(items[r.index].m)).join('。');
  }
  resize();
  new ResizeObserver(resize).observe(scope);
  return {draw,hit,describe};
}
