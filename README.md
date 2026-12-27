# ミクロスケール　S08 v0.2.0

手から原子まで、隣り合うものを同じ縮尺で見ながらズームできる「まなびたね」の学習アプリです。

最初に index.html をブラウザーで開いてください。ネット接続やビルドは不要です。解凍せずにZIP内をプレビューする環境や、スクリプトを無効にするファイルビューアーでは操作できません。

- 観察台を右にドラッグするか、2本指で広げると、小さいものが左から近づいてきます。左の＋で見る長さが10分の1に、右の−で10倍になります。
- 黄色い名前の図が今見ている対象です。隣の絵や名前を押すか、左右の矢印で移動します。本のボタンから20例を選べます。
- 「紙1まい」と「かみの毛」で試してください。黄色の線は測っている長さ、水色の破線は下のものさしが表す長さです。
- 下の旗で予想します。旗の位置を変え、「たしかめる」を押すと、目安とのずれを比べられます。
- 「もっと知る」で別の例との比較や単位換算、「おとなの方へ」で出典や授業例を開けます。

## レビュー順

1. docs/01-play.md で、子どもに気づいてほしい関係を確認します。
2. index.html を操作してから、docs/02-design.md と docs/measurements.csv の数値・出典・実装上の判断を確認します。
3. docs/03-qa.md で自動検査の結果と、実機・児童による未検証項目を分けて確認します。
4. src/model.js は縮尺、src/scene.js は各対象の大きさと位置、src/viewport.js はSVG描画とタップ位置の判定、src/app.js は状態と操作を扱います。
5. src/data.json は計測値と文言、src/art.js は図、src/page.html と src/style.css、src/observation.css は画面です。index.html は生成物です。

## 再生成と検査

Node.js 24、Python 3.12、Playwright for Python と Chromium で確認しています。アプリ自体にはテスト用ソフトは必要ありません。

```sh
node build.mjs
node --test tests/*.test.cjs
python tests/browser.py
python tests/zoom-input.py
python tests/zoom-scene.py
```

ブラウザーの自動検査はPlaywrightが使用できる環境で実行します。Chromiumの実行ファイルを指定する場合は環境変数 CHROMIUM、画面記録が必要なら CHECK_SHOTS に保存先ディレクトリを指定します。検査では新規の一時プロファイルを使います。

CSVはレビュー用に切り出した一覧です。数値を変更する際の正本は src/data.json です。
