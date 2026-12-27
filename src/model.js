// s は、レンズの基準線が表す長さ（m）の常用対数。小さな世界へは左に進む。
const Scale = (() => {
  const min = -10, max = Math.log10(2);
  const bound = s => Math.min(max, Math.max(min, s));
  const pos = s => (bound(s)-min)/(max-min)*100;
  const meters = s => 10 ** bound(s);
  const itemScale = x => Math.log10(x.m);
  const zoom = (s, stops) => bound(s-stops);
  const pinch = (s, ratio) => zoom(s, Math.log10(ratio));
  // 基準線の1.31倍まで入る、いちばん大きな対象。正確なジャンプに必要な間隔はテストで確認。
  const focusLimit = 1.31;
  const find = (list, s) => list.find(x=>x.m <= focusLimit*meters(s)) ?? list.at(-1);
  const size = (x,s,reference=0.58) => reference * x.m / meters(s);
  const gap = (a,b) => 10 ** Math.abs(a-b);
  const units = [[1,'m'],[1e-3,'mm'],[1e-6,'μm'],[1e-9,'nm']];
  function fmt(m,precision=4) {
    const clean = Number(m.toPrecision(precision));
    const [factor,unit] = units.find(([factor])=>clean>=factor)||units[3];
    return Number((clean/factor).toPrecision(precision))+' '+unit;
  }
  function exponent(m) {
    const e=Math.floor(Math.log10(m));
    return Number((m/10**e).toPrecision(5))+' × 10<sup>'+String(e).replace('-', '−')+'</sup> m';
  }
  return {min,max,focusLimit,bound,pos,meters,itemScale,zoom,pinch,find,size,gap,fmt,exponent,units};
})();
if(typeof module!=='undefined') module.exports=Scale;
