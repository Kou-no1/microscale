'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {layout} = require('../src/scene.js');
const {min, max, find, focusLimit} = require('../src/model.js');
const items = require('../src/data.json');

// 端末の幅ではなく、余白を除いた観察台の寸法。縦横比の異なる組合せも含める。
const widths = [300, 352, 366, 470, 706, 776, 1024, 1090];
const heights = [170, 220, 340, 510];
const sizes = widths.flatMap(w => heights.map(h => [w, h]));
const epsilon = 1e-8;
const left = row => row.x - row.halfWidth;
const right = row => row.x + row.halfWidth;

function assertInView(scene, i, label) {
  const row = scene.rows[i];
  const message = label + ' ' + row.id;
  assert.ok(row.visible, message + ' が非表示');
  assert.ok(left(row) >= -epsilon && right(row) <= scene.width + epsilon,
            message + ' の左右端が欠ける');
  assert.ok(scene.y - row.d/2 >= -epsilon && scene.y + row.d/2 <= scene.height + epsilon,
            message + ' の計測寸法が上下に収まらない');
}

test('全域の移動中も共通の縮尺を保ち、左から小さい順に最低2対象を重なりなく表示する', () => {
  for (const [w,h] of sizes) {
    for (let n=0; n<=512; n++) {
      const s = min + (max-min)*n/512;
      const scene = layout(items,s,w,h);
      const label = w+'×'+h+' s='+s;
      const visible = scene.rows.filter(r => r.visible);
      assert.ok(visible.length >= 2, label + ' 隣の対象が見えない');
      assertInView(scene,items.indexOf(find(items,s)),label);
      for (const [i,r] of visible.entries()) {
        assert.ok(Number.isFinite(r.x) && r.halfWidth > 0 && r.d >= 1, label + ' ' + r.id);
        assert.ok(left(r) < w && right(r) > 0, label + ' 視野外 ' + r.id);
        // d は測定軸の長さ。イラストの見かけの横幅とは一致しない。
        const actual = r.d / scene.reference;
        const expected = items[r.index].m / 10**s;
        assert.ok(Math.abs(actual / expected - 1) < 1e-10, label + ' 縮尺 ' + r.id);
        if (i) {
          const larger = visible[i-1];
          assert.ok(larger.d > r.d && right(r) <= left(larger),
                    label + ' 並び・重なり ' + r.id + '/' + larger.id);
        }
      }
    }
  }
});

test('全20対象へ直接移動すると主対象と次の小さい対象が収まり、主対象が基準線に合う', () => {
  for (const [w,h] of sizes) {
    for (const [i,item] of items.entries()) {
      const s = Math.log10(item.m);
      const scene = layout(items,s,w,h);
      const label = w+'×'+h+' 直接移動 '+item.id;
      assert.equal(find(items,s).id,item.id,label);
      assertInView(scene,i,label);
      if (i+1 < items.length) assertInView(scene,i+1,label);
      assert.ok(Math.abs(scene.rows[i].d - scene.reference) < epsilon, label);
    }
  }
});

test('19か所の主対象の切り替わりで、前後の2対象がどちらも視野に収まる', () => {
  for (const [w,h] of sizes) {
    for (let i=0; i<items.length-1; i++) {
      const s = Math.log10(items[i].m / focusLimit);
      const label = w+'×'+h+' 境界 '+items[i].id+'/'+items[i+1].id;
      assert.equal(find(items,s+epsilon).id,items[i].id,label);
      assert.equal(find(items,s-epsilon).id,items[i+1].id,label);
      for (const t of [s-epsilon,s,s+epsilon]) {
        const scene = layout(items,t,w,h);
        assertInView(scene,i,label);
        assertInView(scene,i+1,label);
      }
    }
  }
});

test('主対象の切り替わりと直接移動先の前後で、見えている図の中心と寸法が飛ばない', () => {
  const fits = items.map(x => Math.log10(x.m));
  const changes = items.slice(0,-1).map(x => Math.log10(x.m / focusLimit));
  for (const [w,h] of sizes) {
    for (const s of [...fits,...changes]) {
      const exact = layout(items,s,w,h);
      for (const t of [s-epsilon, s+epsilon]) {
        const near = layout(items,t,w,h);
        for (const row of exact.rows) {
          const r = near.rows[row.index];
          if (!row.visible && !r.visible) continue;
          const label = w+'×'+h+' s='+s+' '+row.id;
          assert.equal(r.id,row.id,label);
          assert.ok(Math.abs(r.x-row.x)<.001 && Math.abs(near.y-exact.y)<.001,
                    label+' 中心の変化が0.001px以上');
          assert.ok(Math.abs(r.d/row.d-1)<1e-7,label+' 寸法が不連続');
        }
      }
    }
  }
});
