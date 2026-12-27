'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const scale = require('../src/model.js');
const items = require('../src/data.json');

// SI表示単位で固定した照合用の表。src/data.jsonや本体の換算関数から生成しない。
// 代表値、単位、範囲の下端・上端（省略時はどちらもnull）。
const expected = [
  ['human', 1.7, 'm', 1.62, 1.807],
  ['hand', 180, 'mm', 150.6, 203.7],
  ['ball', 40, 'mm'],
  ['coin', 20, 'mm'],
  ['rice', 5, 'mm'],
  ['seed', 1.8, 'mm', 1.5, 3],
  ['lead', 560, 'μm', 550, 580],
  ['sand', 200, 'μm', 125, 250],
  ['paper', 100, 'μm'],
  ['hair', 70, 'μm', 50, 70],
  ['white', 13.5, 'μm', 12, 15],
  ['red', 7.5, 'μm', 6.5, 8],
  ['yogurt', 5, 'μm', 4, 6],
  ['light', 520, 'nm', 490, 550],
  ['rhino', 30, 'nm', 27, 30],
  ['ribosome', 20, 'nm', 15, 25],
  ['hemoglobin', 5.5, 'nm'],
  ['dna', 2, 'nm'],
  ['fullerene', 0.7, 'nm'],
  ['atom', 0.1, 'nm'],
];
const powers = {m: 0, mm: -3, μm: -6, nm: -9};
const inMeters = (v, u) => v === undefined ? null : Number(v + 'e' + powers[u]);

// 絶対誤差の固定値では原子の大きさのずれを見逃すため、相対誤差を使う。
function close(value, goal, label) {
  const error = Math.abs(value - goal);
  assert.ok(error <= Math.abs(goal) * 1e-12,
    `${label}: ${value} ≠ ${goal}`);
}

test('20件のID・並び順・代表値・範囲を単位付きの照合表で検算', () => {
  assert.equal(items.length, 20);
  assert.deepEqual(items.map(x => x.id), expected.map(row => row[0]));
  assert.equal(new Set(items.map(x => x.id)).size, items.length);
  for (const [i, x] of items.entries()) {
    const [id, value, unit, lo, hi] = expected[i];
    assert.ok(Number.isFinite(x.m) && x.m > 0, id);
    assert.ok(i === 0 || items[i-1].m > x.m, id);
    assert.equal(x.m, inMeters(value, unit), id);
    assert.equal(x.lo, inMeters(lo, unit), id + ' 下端');
    assert.equal(x.hi, inMeters(hi, unit), id + ' 上端');
    if (x.lo !== null) assert.ok(0 < x.lo && x.lo <= x.m && x.m <= x.hi && x.lo < x.hi, id);
  }
});

test('全件に測定方向・説明・出典名とHTTPSの参照先がある（到達確認は別）', () => {
  for (const x of items) {
    for (const key of ['name', 'measure', 'note', 'tip', 'source', 'url']) {
      assert.equal(typeof x[key], 'string', x.id + ' ' + key);
      assert.ok(x[key].trim().length > 0, x.id + ' ' + key);
    }
    const url = new URL(x.url);
    assert.equal(url.protocol, 'https:', x.id);
    assert.ok(url.hostname.includes('.') && url.pathname !== '/', x.id);
  }
});

test('対象の位置へ直接移動するとその対象が選ばれ、基準線の幅に一致する', () => {
  let previous = 101;
  for (const x of items) {
    const s = scale.itemScale(x);
    close(s, Math.log(x.m) / Math.LN10, x.id);
    close(scale.meters(s), x.m, x.id);
    assert.equal(scale.find(items, s).id, x.id);
    close(scale.size(x, s), 0.58, x.id);
    const position = scale.pos(s);
    assert.ok(0 <= position && position <= 100 && position < previous, x.id);
    previous = position;
  }
});

test('全400通りの組で、同じ縮尺の表示比と予想のずれは長さの比に一致する', () => {
  for (const x of items) for (const y of items) {
    const label = x.id + '/' + y.id;
    const a = scale.itemScale(x), b = scale.itemScale(y);
    const ratio = x.m / y.m;
    close(scale.size(x, b) / scale.size(y, b), ratio, label);
    close(scale.gap(a, b), Math.max(ratio, 1/ratio), label);
  }
});

test('1目盛りで見る長さは1/10、同じ絵の幅は10倍、目盛り間隔は一定', () => {
  const interval = 100 / Math.log10(2e10);
  for (let s = 0; s > -10; s--) {
    const smaller = scale.zoom(s, 1);
    assert.equal(smaller, s - 1);
    assert.equal(scale.zoom(smaller, -1), s);
    close(scale.meters(smaller), scale.meters(s)/10, '目盛り ' + s);
    close(scale.size(items[1], smaller), scale.size(items[1], s)*10, '絵 ' + s);
    close(scale.pos(s) - scale.pos(smaller), interval, '間隔 ' + s);
  }
  close(scale.meters(scale.zoom(-3, 3)), 1e-6, '1 mm → 1 μm');
  close(scale.meters(scale.zoom(-6, 3)), 1e-9, '1 μm → 1 nm');
});

test('ピンチの距離比で拡大・縮小し、逆操作で元の尺度に戻る', () => {
  const s = scale.itemScale(items[9]);
  for (const ratio of [0.1, 0.5, 1, 1.25, 2, 10]) {
    const result = scale.pinch(s, ratio);
    close(scale.meters(result), 70e-6 / ratio, '距離比 ' + ratio);
    close(scale.pinch(result, 1/ratio), s, '往復 ' + ratio);
  }
  close(scale.pinch(s, 10), scale.zoom(s, 1), '10倍');
});

test('0.1 nmと2 mで止まり、限界の外でも表示・目盛り・対象が矛盾しない', () => {
  assert.equal(scale.min, -10);
  assert.equal(scale.max, Math.log10(2));
  for (const [edge, sign, length, pos, id] of [
    [scale.min, -1, 1e-10, 0, 'atom'],
    [scale.max, 1, 2, 100, 'human']
  ]) {
    const outside = edge + sign * 100;
    assert.equal(scale.bound(outside), edge);
    assert.equal(scale.zoom(edge, -sign), edge);
    assert.equal(scale.pinch(edge, sign < 0 ? 2 : 0.5), edge);
    close(scale.meters(outside), length, id);
    assert.equal(scale.pos(outside), pos, id);
    assert.equal(scale.find(items, outside).id, id);
    assert.notEqual(scale.zoom(edge, sign), edge);
  }
});

test('基準線の1.31倍を含み、超えると次の小さい対象に切り替わる', () => {
  const sample = [{m: 1.310001}, {m: 1.31}, {m: 0.3}];
  assert.equal(scale.find(sample, 0), sample[1]);
  assert.equal(scale.find(sample, -0.00001), sample[2]);
  assert.equal(scale.find(sample, scale.min), sample[2]);
});

test('20件のSI表記と指数表記で桁や単位が変わらない', () => {
  for (const [i, x] of items.entries()) {
    const [id, value, unit] = expected[i];
    assert.equal(scale.fmt(x.m), value + ' ' + unit, id);
    const [mantissa, power] = x.m.toExponential().split('e');
    const signed = String(Number(power)).replace('-', '−');
    assert.equal(scale.exponent(x.m), mantissa + ' × 10<sup>' + signed + '</sup> m', id);
  }
});

test('SI単位の境目と丸めによる繰り上がり', () => {
  for (const [m, text] of [
    [1, '1 m'], [0.99996, '1 m'], [0.9999, '999.9 mm'],
    [1e-3, '1 mm'], [0.99996e-3, '1 mm'], [0.9999e-3, '999.9 μm'],
    [1e-6, '1 μm'], [0.99996e-6, '1 μm'], [0.9999e-6, '999.9 nm'],
    [1e-9, '1 nm'], [1e-10, '0.1 nm']
  ]) assert.equal(scale.fmt(m), text);
  assert.equal(scale.fmt(123.45e-6, 3), '123 μm');
});
