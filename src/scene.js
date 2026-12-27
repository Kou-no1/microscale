// 横並びの観察台。s だけから構図を再現し、進む向きや直前の選択に依存しない。
const Scene = (() => {
  const scale = typeof module === 'undefined' ? Scale : require('./model.js');
  // 模式図の中心から左右端までの余白込みの距離を、計測する長さに対する比で指定。
  // 大きさの換算には使わない。紙や髪の絵は横長、光は山から山まで、DNAは太さ。
  const extent = {
    human:.25, hand:.47, rice:.31, yogurt:.12, light:.69,
    lead:.75, paper:.64, hair:.68, dna:.51, fullerene:.54
  };
  const half = obj => extent[obj.id] ?? .51;
  const mix = (a,b,t) => a+(b-a)*t;
  function layout(items,s,width,height) {
    const L=scale.meters(s);
    const reference=Math.min(width*.286,(height-88)*.70);
    const gap=Math.max(20,Math.min(width*.073,82));
    const margin=Math.min(13,width*.032);
    const mid=width/2, y=height/2-5;
    const rows=items.map((item,index)=>{
      const d=scale.size(item,s,reference);
      return {id:item.id,index,d,halfWidth:d*half(item),x:0};
    });
    // ある物にぴったり合わせたとき、すぐ左の小さな物も画面に入れる。
    function anchor(i) {
      const obj=items[i], next=items[i+1];
      if(!next)return mid;
      const left=reference*(half(obj)+2*half(next)*next.m/obj.m)+gap+margin;
      return Math.max(mid,left);
    }
    let i=items.findLastIndex(obj=>obj.m>=L);
    if(i<0) { i=0; rows[0].x=anchor(0); }
    else if(i===items.length-1) rows[i].x=anchor(i);
    else {
      // 2つの図のすき間をカメラの目印にする。両端は各対象への直行位置と厳密に一致。
      // 選択が移る瞬間にも両方の全幅を見せるため、すき間の通過点だけを調整する。
      const a=items[i], b=items[i+1];
      const t=Math.log(a.m/L)/Math.log(a.m/b.m);
      const cross=Math.log(scale.focusLimit)/Math.log(a.m/b.m);
      const start=anchor(i)-reference*half(a)-gap/2;
      const end=anchor(i+1)+reference*half(b)+gap/2;
      const left=margin+gap/2+2*half(b)*reference*scale.focusLimit*b.m/a.m;
      const right=width-margin-gap/2-2*half(a)*reference*scale.focusLimit;
      const via=Math.max(left, Math.min(right, mix(start,end,cross)));
      const edge=t<cross ? mix(start,via,t/cross) : mix(via,end,(t-cross)/(1-cross));
      rows[i].x=edge+gap/2+rows[i].halfWidth;
    }
    // すべての図が同じ 1 m あたりの画素数を共有。はみ出す物は画面の端で切り取る。
    for(let n=i-1;n>=0;n--)rows[n].x=rows[n+1].x+rows[n+1].halfWidth+gap+rows[n].halfWidth;
    for(let n=i+1;n<rows.length;n++)rows[n].x=rows[n-1].x-rows[n-1].halfWidth-gap-rows[n].halfWidth;
    for(const row of rows){
      row.visible=row.d>=1 && row.x+row.halfWidth>0 && row.x-row.halfWidth<width;
    }
    return {width,height,reference,y,gap,rows};
  }
  return {layout};
})();
if(typeof module!=='undefined')module.exports=Scene;
