'use strict';
/* zones.js: the zoomed-in "labs" for each zone of the map */

const TODO = {
  browser: ['「並べ方」を「横」にして、右のコードの CSS が変わるのを見る', 'リストに記録を1件追加して、JavaScript のタブを見る', '「サーバーへ保存」を押して、待っている間も画面が動くか確かめる'],
  server: ['「違いの一覧」を開いて、項目名をクリックし解説を読む', '「限界を体験する」で、同時アクセス数を 40 以上にする', '処理時間を 360 秒より大きくする'],
  temp: ['① 実行終了 → ② 10分 → ③ 6時間 の順にボタンを押す', '⑥ でユーザーを切り替えて、「本人のみ」の値の見え方を確かめる', 'キャッシュの期限を「6時間」にして、もう一度試す'],
  store: ['セルにカーソルを重ねて、getRange と配列の番号の違いを見る', '「探す（ループ）」で、行を1つずつ調べる様子を見る', '「呼び出し回数」を開いて、行数を 1000 にする'],
  access: ['初期設定のまま、入口は通れるのに名簿で止まるのを見る', '訪問者を「登録メンバー」に変える', '「開発者ツールで何が見えるか」を開き、悪い例と良い例を見比べる'],
};
function shell(id, title, lead, ...kids) {
  const z = WX.zones[id];
  return h('div', { class: `zone-view z-${id}` },
    h('div', { class: 'zhead' },
      h('button', { class: 'btn sm primary', type: 'button', text: '↑ ズームアウト（全体地図へ）', onclick: () => App.go('overview') }),
      h('span', { class: 'kicker', text: z.label + 'の実験室' })),
    h('h1', { text: title }), para(lead, 'lead'),
    h('div', { class: 'todo' }, h('b', { text: 'まず、やってみよう' }), h('ol', {}, TODO[id].map((x) => h('li', { text: x })))), ...kids);
}
function conceptChips(ids, title) {
  return h('div', { class: 'card' }, h('h3', { class: 'sm', text: title || 'この領域の概念（クリックで解説）' }),
    h('div', { class: 'chips' }, ids.map((id) => h('button', { class: 'chip', type: 'button', text: CONCEPT_BY_ID[id].title.replace(/（.*）/, ''), onclick: () => Panel.open(id) }))));
}
function flash(el) { el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); }
/* secondary sections start folded so a lab never shows everything at once */
function section(title, sub, ...kids) { return h('details', { class: 'card lab' }, h('summary', { text: title }), sub ? para(sub, 'muted') : null, ...kids); }
function sectionOpen(title, sub, ...kids) { const d = section(title, sub, ...kids); d.open = true; return d; }

const ZoneViews = {};

/* =========================================================
   ブラウザ
   ========================================================= */
ZoneViews.browser = (root) => {
  const st = { logs: [['12/03', '発表が楽しい'], ['12/10', 'グラフが難しい'], ['12/17', '分数が分かった']], dir: 'column', radius: 8, pad: 10, color: 0, tab: 'js' };
  const COLORS = [['#dbe8ff', '#1f5fd6', '青'], ['#d9f2e8', '#0b7d61', '緑'], ['#fff0cf', '#8f5a06', '黄'], ['#f9dde8', '#c52a63', '赤']];
  const list = h('ul', { class: 'shop-list' });
  const dIn = h('input', { type: 'text', id: 'lg-date', value: '12/24', 'aria-label': '授業の日付', style: { width: '84px', flex: 'none' } });
  const nIn = h('input', { type: 'text', id: 'lg-note', placeholder: '今日の感想', 'aria-label': '感想' });
  const status = h('div', { class: 'status-line', 'aria-live': 'polite', text: 'まだ保存していません' });
  const codeBox = h('div', { class: 'codebox' });
  const shop = h('div', { class: 'shop' }, h('h4', { text: '授業ログ' }), list,
    h('form', { class: 'shop-add', onsubmit: (e) => { e.preventDefault(); add(); } }, dIn, nIn, h('button', { class: 'btn sm primary', type: 'submit', text: '追加' })));

  function add() {
    const d = dIn.value.trim(), n = nIn.value.trim(); if (!d || !n) return;
    st.logs.push([d, n]); nIn.value = ''; draw('js');
  }
  function draw(changed) {
    if (changed) st.tab = changed;
    const [bg, fg] = COLORS[st.color];
    shop.style.setProperty('--sc', fg); shop.style.setProperty('--sb', bg);
    list.style.flexDirection = st.dir;
    list.replaceChildren(...st.logs.map(([d, n], i) => h('li', { style: { borderRadius: st.radius + 'px', padding: st.pad + 'px ' + (st.pad + 4) + 'px' } },
      h('span', {}, h('b', { text: d + ' ' }), n), h('button', { type: 'button', 'aria-label': d + 'の記録を削除', text: '×', onclick: () => { st.logs.splice(i, 1); draw('js'); } }))));
    const html = `<ul id="list">\n${st.logs.map(([d, n]) => `  <li><b>${d}</b> ${n}</li>`).join('\n')}\n</ul>`;
    const css = `#list {\n  display: flex;\n  flex-direction: ${st.dir};\n  gap: 8px;\n}\n#list li {\n  padding: ${st.pad}px ${st.pad + 4}px;\n  border-radius: ${st.radius}px;\n  background: ${COLORS[st.color][0]};\n  color: ${COLORS[st.color][1]};\n}`;
    const js = `const logs = ${JSON.stringify(st.logs.map(([d, n]) => ({ date: d, note: n })))};\n\nfunction render() {\n  list.innerHTML = "";\n  for (const log of logs) {\n    const li = document.createElement("li");\n    li.textContent = log.date + " " + log.note;\n    list.append(li);\n  }\n}\n\naddBtn.addEventListener("click", () => {\n  logs.push({ date: dateInput.value, note: noteInput.value });\n  render();\n});`;
    const tabs = h('div', { class: 'tabs', role: 'group', 'aria-label': 'コードの種類' },
      [['html', 'HTML'], ['css', 'CSS'], ['js', 'JavaScript']].map(([k, t]) => h('button', { type: 'button', 'aria-pressed': st.tab === k, text: t, onclick: () => { st.tab = k; draw(); } })));
    const pre = codeBlock({ html, css, js }[st.tab]);
    codeBox.replaceChildren(tabs, pre);
    if (changed) flash(pre);
  }
  function save() {
    status.textContent = '送信中… サーバーの返事を待っています（この間も画面は操作できます）';
    status.className = 'status-line busy';
    setTimeout(() => { status.textContent = `保存しました：${st.logs.length} 件（サーバーが返事をして、成功時の処理が呼ばれた）`; status.className = 'status-line ok'; }, reduced() ? 100 : 1200);
  }

  const ctl = h('div', { class: 'controls-col' },
    h('div', { class: 'ctl-group' }, h('h4', { text: 'CSS を変える' }),
      field('並べ方', h('div', { class: 'seg sm', role: 'group', 'aria-label': '並べ方' }, [['column', '縦'], ['row', '横']].map(([v, t]) => h('button', { type: 'button', 'aria-pressed': st.dir === v, text: t, onclick: (e) => { st.dir = v; e.target.parentNode.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', b === e.target)); draw('css'); } })))),
      field('角丸', rangeEl(0, 24, 2, st.radius, (v) => { st.radius = +v; draw('css'); })),
      field('余白', rangeEl(4, 24, 2, st.pad, (v) => { st.pad = +v; draw('css'); })),
      field('色', h('div', { class: 'swatches' }, COLORS.map(([bg, fg, nm], i) => h('button', { type: 'button', class: 'sw', 'aria-label': nm, 'aria-pressed': i === st.color, style: { background: bg, borderColor: fg }, onclick: (e) => { st.color = i; e.currentTarget.parentNode.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', b === e.currentTarget)); draw('css'); } }))))),
    h('div', { class: 'ctl-group' }, h('h4', { text: 'JavaScript を動かす' }),
      h('p', { class: 'small muted', text: '左の「授業ログ」で記録を追加・削除すると、配列とループの描画コードが連動します。' }),
      h('button', { class: 'btn primary', type: 'button', text: 'サーバーへ保存（google.script.run）', onclick: save }), status));

  root.append(shell('browser', 'ブラウザ（フロントエンド）', '授業ログの画面が動く場所です。利用者の目の前で、**HTML** が構造、**CSS** が見た目、**JavaScript** が動きを担当します。操作すると、右のコードが連動して変わります。',
    sectionOpen('授業ログの画面を作る', '左のつまみで CSS を、リストと入力欄で JavaScript を動かします。',
      h('div', { class: 'two' }, h('div', {}, shop, ctl), codeBox)),
    conceptChips(['html', 'css-box', 'css-flex', 'dom-event', 'gsr', 'const', 'loop', 'data'])));
  draw();
};

/* =========================================================
   サーバーサイド
   ========================================================= */
ZoneViews.server = (root) => {
  const D = (cls, a, ...k) => s(a.tag, { ...a, class: cls }, ...k);
  const box = (x, y, w, hgt, label, sub, cls) => s('g', { class: 'sd ' + (cls || '') },
    s('rect', { x, y, width: w, height: hgt, rx: 8 }),
    s('text', { class: 'l', x: x + w / 2, y: y + (sub ? hgt / 2 - 2 : hgt / 2 + 5), 'text-anchor': 'middle', text: label }),
    sub ? s('text', { class: 's', x: x + w / 2, y: y + hgt / 2 + 15, 'text-anchor': 'middle', text: sub }) : null);
  const arrow = (x1, y1, x2, y2, label, ly) => s('g', { class: 'sa' }, s('line', { x1, y1, x2, y2, 'marker-end': 'url(#ah2)' }), label ? s('text', { x: (x1 + x2) / 2, y: ly == null ? y1 - 7 : ly, 'text-anchor': 'middle', text: label }) : null);
  const defs = () => s('defs', {}, s('marker', { id: 'ah2', viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto' }, s('path', { d: 'M0 0 L10 5 L0 10 z', fill: 'currentColor' })));

  const gasSvg = s('svg', { class: 'arch', viewBox: '0 0 440 250', role: 'img', 'aria-label': 'コンテナバインド：スプレッドシートというファイルの中に、スクリプトとシートが同居し、Google の環境で動く' },
    defs(),
    s('rect', { class: 'cloud', x: 140, y: 12, width: 292, height: 226, rx: 14 }), s('text', { class: 'cl', x: 154, y: 32, text: 'Google が運用する環境' }),
    box(10, 95, 90, 64, 'ブラウザ', '', 'b'),
    s('rect', { class: 'file', x: 160, y: 46, width: 252, height: 178, rx: 10 }), s('text', { class: 'cl', x: 174, y: 66, text: 'スプレッドシート（ファイル）' }),
    box(174, 86, 108, 100, 'Code.gs', 'スクリプト', 'srv'), box(300, 86, 98, 100, 'シート', 'データ', 'dat'),
    arrow(282, 136, 300, 136, '', 0),
    arrow(100, 127, 160, 127, 'HTTPS', 119),
    s('text', { class: 'cap', x: 290, y: 205, 'text-anchor': 'middle', text: '同じファイルの中だから、ID なしで参照できる' }));
  const extSvg = s('svg', { class: 'arch', viewBox: '0 0 440 250', role: 'img', 'aria-label': '外部サーバー：ブラウザから自分で用意したサーバーへ、サーバーからデータベースへ接続する。運用は自分の責任' },
    defs(),
    box(10, 95, 90, 64, 'ブラウザ', '', 'b'),
    s('rect', { class: 'own', x: 136, y: 20, width: 150, height: 210, rx: 12 }), s('text', { class: 'cl', x: 148, y: 40, text: '自分で運用する' }),
    box(150, 58, 122, 56, 'アプリ', 'Node.js など', 'srv'),
    box(150, 126, 56, 34, '認証', '', 'g'), box(216, 126, 56, 34, 'ログ', '', 'g'),
    s('text', { class: 'cap', x: 211, y: 186, 'text-anchor': 'middle', text: 'OS・証明書・監視' }), s('text', { class: 'cap', x: 211, y: 204, 'text-anchor': 'middle', text: 'バックアップ' }),
    box(330, 95, 100, 64, 'データベース', 'SQL など', 'dat'),
    arrow(100, 127, 136, 100, '', 0), arrow(272, 86, 330, 127, 'SQL', 96),
    s('text', { class: 'cap', x: 55, y: 178, 'text-anchor': 'middle', text: 'HTTPS で接続' }));

  const rows = [
    ['どこで動く', 'Google の環境。スクリプトはファイルの中に同居', '自分で選ぶ（クラウド・VPS・自社）', 'container'],
    ['URL', '決まった形の URL。独自ドメインは直接使えない', '独自ドメインとパスを自由に設計できる', 'entry'],
    ['起動のしかた', 'リクエストごとに起動（初回は少し遅い）', '常時稼働（またはサーバーレス）', 'external'],
    ['1回の実行時間', '最大6分', '設定しだい', 'quota'],
    ['同時アクセス', '上限あり（目安：約30の同時実行）', '台数を増やして対応できる', 'quota'],
    ['データの置き場', 'スプレッドシート・Drive・プロパティ', 'RDB・NoSQL・ファイルを自由に選べる', 'database'],
    ['認証', 'Google アカウントとドメインを、設定だけで使える', 'ログイン・トークンを自前で実装', 'session'],
    ['運用の手間', 'ほぼ不要', 'OS 更新・証明書・監視・バックアップ', 'external'],
    ['費用', '無料枠内で使える', '常時、月額または従量', 'external'],
    ['向く用途', '社内ツール・少人数・試作', '不特定多数・高負荷・複雑な要件', 'external'],
    ['授業ログなら', '◎ 数十人・1日数件の記録なら十分', '△ 過剰になりがち。人数や機能が増えたら検討', 'quota'],
  ];
  const table = h('div', { class: 'scrollx' }, h('table', { class: 'cmp' },
    h('thead', {}, h('tr', {}, h('th', { text: '項目' }), h('th', { class: 'gas', text: 'コンテナバインドの GAS' }), h('th', { class: 'ext', text: '本格的な外部サーバー' }))),
    h('tbody', {}, rows.map(([k, a, b, c]) => h('tr', {}, h('th', {}, h('button', { class: 'linkbtn', type: 'button', text: k, onclick: () => Panel.open(c) })), h('td', { text: a }), h('td', { text: b }))))));

  // load simulator
  const sim = { n: 20, sec: 30 };
  const out = h('div', { class: 'simout' });
  function bar(pct, cls) { return h('div', { class: 'bar' }, h('i', { class: cls, style: { width: Math.min(100, pct) + '%' } })); }
  function drawSim() {
    const gasRun = Math.min(sim.n, 30), gasWait = Math.max(0, sim.n - 30), tooLong = sim.sec > 360;
    const inst = Math.ceil(sim.n / 50);
    out.replaceChildren(
      h('div', { class: 'simcol' }, h('h4', { text: 'GAS' }),
        h('div', { class: 'row' }, h('span', { text: `同時実行 ${gasRun} / 30` }), bar(gasRun / 30 * 100, gasWait ? 'bad' : 'ok')),
        h('p', { class: gasWait ? 'warn' : 'okt', text: gasWait ? `超えた ${gasWait} 件は待たされるか、エラーになる可能性があります。` : '上限の範囲内です。' }),
        h('div', { class: 'row' }, h('span', { text: `処理時間 ${sim.sec} 秒 / 360 秒` }), bar(sim.sec / 360 * 100, tooLong ? 'bad' : 'ok')),
        h('p', { class: tooLong ? 'warn' : 'okt', text: tooLong ? '6分を超えたので、強制終了されます。処理を分けるか、外部サーバーを検討します。' : '制限時間内に終わります。' })),
      h('div', { class: 'simcol' }, h('h4', { text: '外部サーバー（自動で台数が増える構成）' }),
        h('div', { class: 'row' }, h('span', { text: `サーバー ${inst} 台で処理（1台あたり 50 同時と仮定）` }), bar(sim.n / (inst * 50) * 100, 'ok')),
        h('p', { class: 'okt', text: '台数を増やして受け止められます。そのぶん、費用も増えます。' }),
        h('div', { class: 'row' }, h('span', { text: `処理時間 ${sim.sec} 秒` }), bar(sim.sec / 360 * 100, 'ok')),
        h('p', { class: 'okt', text: '時間の上限は、自分で設定します。' })));
  }
  drawSim();
  const simUI = h('div', { class: 'inputs' },
    field('同時アクセス数', rangeEl(1, 300, 1, sim.n, (v) => { sim.n = +v; drawSim(); })),
    field('1回の処理時間（秒）', rangeEl(1, 600, 1, sim.sec, (v) => { sim.sec = +v; drawSim(); })));

  root.append(shell('server', 'サーバーサイド', '授業ログの依頼を受け取り、名簿を確認し、シートに保存して、結果を返す部分です。スプレッドシートに同居させた **GAS** は、手軽な「簡易サーバー」として使えます。本格的な**外部サーバー**との違いを並べて見ましょう。',
    sectionOpen('2つの構成を並べる', '同じ「依頼を受けて、データを返す」仕事でも、置き場所と運用の責任が違います。',
      h('div', { class: 'two eq' }, h('figure', {}, h('figcaption', { class: 'gas', text: 'コンテナバインドの GAS' }), gasSvg), h('figure', {}, h('figcaption', { class: 'ext', text: '外部サーバー' }), extSvg))),
    section('違いの一覧', '項目名をクリックすると、関連する解説が開きます。', table),
    section('限界を体験する', '授業ログの利用者が増えたら、どうなるでしょうか。数値は学習用の目安です。実際の上限は、公式ドキュメントで確認してください。', simUI, out),
    conceptChips(['container', 'external', 'quota', 'entry', 'api', 'urlfetch', 'function', 'if'])));
};

/* =========================================================
   一時保管：保管の寿命ラボ
   ========================================================= */
ZoneViews.temp = (root) => {
  const L = { now: 0, user: 'A', id: 0, log: [], last: null, cacheScope: 'script', cacheTtl: 600, propsScope: 'script',
    d: { browserVar: [], local: [], serverVar: [], cache: [], props: [], sheet: [] } };
  const DEFS = [
    { k: 'browserVar', name: 'ブラウザの変数', where: 'ブラウザ', life: 'ページを閉じる・再読み込みまで', limit: '端末のメモリしだい', use: '入力途中の感想', scope: 'user', c: 'dom-event' },
    { k: 'local', name: 'localStorage', where: 'ブラウザ', life: '消すまで残る（端末ごと）', limit: '約 5MB', use: '感想の下書き保存', scope: 'user' },
    { k: 'serverVar', name: 'サーバーの変数', where: 'サーバー', life: '1回の実行が終わるまで', limit: '実行中のメモリ', use: '依頼者のメール・入力チェックの途中結果', scope: 'shared', c: 'memory' },
    { k: 'cache', name: 'CacheService', where: 'サーバー', life: '期限まで（最長6時間）。保証はない', limit: '1値 100KB', use: '一覧の結果（10分）', c: 'cache' },
    { k: 'props', name: 'PropertiesService', where: 'サーバー', life: '消すまで残る', limit: '1値 9KB・合計 500KB', use: '登録メンバーの名簿', c: 'properties' },
    { k: 'sheet', name: 'スプレッドシート', where: 'シート', life: '消すまで残る', limit: '最大 1000万セル', use: '授業ログ本体', scope: 'shared', c: 'range' },
  ];
  const val = h('input', { type: 'text', id: 'lab-val', value: '12/24 今日の感想', 'aria-label': '保存する値' });
  const clock = h('span', { class: 'clock' }), who = h('div', { class: 'seg sm' }), res = h('div', { class: 'result', 'aria-live': 'polite' });
  const grid = h('div', { class: 'storegrid' });
  const time = (sec) => (sec >= 3600 ? `${Math.floor(sec / 3600)}時間${Math.floor(sec % 3600 / 60) ? Math.floor(sec % 3600 / 60) + '分' : ''}` : sec >= 60 ? `${Math.floor(sec / 60)}分` : `${sec}秒`);
  const scopeOf = (k) => (k === 'cache' ? (L.cacheScope === 'script' ? 'shared' : 'user') : k === 'props' ? (L.propsScope === 'script' ? 'shared' : 'user') : DEFS.find((d) => d.k === k).scope);

  function put(k, v) {
    const scope = scopeOf(k);
    L.d[k] = L.d[k].filter((e) => !(e.scope === scope && (scope === 'shared' || e.owner === L.user)));
    L.d[k].push({ id: ++L.id, v, owner: L.user, scope, exp: k === 'cache' ? L.now + Number(L.cacheTtl) : null });
  }
  const counts = () => Object.fromEntries(Object.entries(L.d).map(([k, a]) => [k, a.length]));
  function apply(label, fn, note) {
    const before = counts(); fn(); const after = counts();
    const lost = DEFS.filter((d) => after[d.k] < before[d.k]).map((d) => `${d.name} ${before[d.k] - after[d.k]}件`);
    L.last = { label, lost, note };
    draw(lost.map((x) => DEFS.find((d) => x.startsWith(d.name)).k));
  }
  const expire = () => { L.d.cache = L.d.cache.filter((e) => e.exp > L.now); };
  const EV = [
    ['① 関数の実行が終わる', () => apply('関数の実行が終わった', () => { L.d.serverVar = []; }, 'サーバーの変数は、実行ごとに作り直されます。ほかの保管場所は、実行が終わっても残ります。')],
    ['② 10分たつ', () => apply('10分たった', () => { L.now += 600; expire(); }, 'キャッシュの有効期限が600秒（既定）だと、ちょうど切れます。')],
    ['③ 6時間たつ', () => apply('6時間たった', () => { L.now += 21600; expire(); }, 'キャッシュは、最長でも6時間で切れます。プロパティとシートは残ります。')],
    ['④ ブラウザを再読み込み', () => apply('ブラウザを再読み込みした', () => { L.d.browserVar = L.d.browserVar.filter((e) => e.owner !== L.user); }, 'ページの中の変数は消えます。localStorage は端末に残ります。')],
    ['⑤ キャッシュが突然消える', () => apply('キャッシュが突然消えた', () => { L.d.cache = []; }, '容量の都合などで、期限前に消えることがあります。だから、消えても作り直せる値だけを置きます。')],
    ['⑥ ユーザーを切り替える', () => { L.user = L.user === 'A' ? 'B' : 'A'; L.last = { label: `ユーザー${L.user}の視点に切り替えた`, lost: [], note: '「本人のみ」の値は、消えたのではなく、他の人から見えないだけです。ブラウザ側の値は端末ごとなので、別人には見えません。' }; draw(); }],
  ];
  function seed() {
    L.now = 0; L.user = 'A'; L.id = 0; Object.keys(L.d).forEach((k) => { L.d[k] = []; });
    L.cacheScope = 'script'; L.cacheTtl = 600; L.propsScope = 'script';
    DEFS.forEach((d) => put(d.k, '12/24 今日の感想'));
    L.last = null;
  }
  function draw(gone) {
    clock.textContent = `シミュレーション上の経過時間：${L.now ? time(L.now) : '0分'}`;
    who.replaceChildren(...['A', 'B'].map((u) => h('button', { type: 'button', 'aria-pressed': L.user === u, text: `ユーザー${u}の画面`, onclick: () => { if (L.user !== u) EV[5][1](); } })));
    grid.replaceChildren(...DEFS.map((d) => {
      const all = L.d[d.k], vis = all.filter((e) => e.scope === 'shared' || e.owner === L.user), hidden = all.length - vis.length;
      const opts = d.k === 'cache'
        ? h('div', { class: 'inputs tight' }, field('範囲', selectEl([['script', 'スクリプト（全員）'], ['user', 'ユーザー（本人）']], L.cacheScope, (v) => { L.cacheScope = v; })), field('期限', selectEl([[600, '10分（既定）'], [3600, '1時間'], [21600, '6時間（最長）']], L.cacheTtl, (v) => { L.cacheTtl = +v; })))
        : d.k === 'props' ? h('div', { class: 'inputs tight' }, field('範囲', selectEl([['script', 'スクリプト（全員）'], ['user', 'ユーザー（本人）']], L.propsScope, (v) => { L.propsScope = v; }))) : null;
      const card = h('div', { class: `scard w-${d.where === 'ブラウザ' ? 'b' : d.where === 'サーバー' ? 's' : 'p'}${gone && gone.includes(d.k) ? ' gone' : ''}` },
        h('div', { class: 'sh' }, h('b', { text: d.name }), h('span', { class: 'badge', text: d.where })),
        h('div', { class: 'use', text: '授業ログでの使い道：' + d.use }), h('div', { class: 'life', text: '寿命：' + d.life }), h('div', { class: 'lim', text: '上限：' + d.limit }),
        h('ul', { class: 'entries' }, vis.length ? vis.map((e) => h('li', {}, h('code', { text: JSON.stringify(e.v) }),
          h('span', { class: 'tag', text: e.scope === 'shared' ? '全員共通' : `本人のみ（${e.owner}）` }),
          e.exp != null ? h('span', { class: 'tag t', text: `残り ${time(e.exp - L.now)}` }) : null)) : [h('li', { class: 'empty', text: '（空：消えたか、まだ書いていません）' })]),
        hidden ? h('div', { class: 'hid', text: `他のユーザーの値が ${hidden} 件あります（ここからは見えません）` }) : null,
        opts,
        h('div', { class: 'sf' }, h('button', { class: 'btn sm', type: 'button', text: '書き込む', onclick: () => { put(d.k, val.value || '(空)'); L.last = null; draw(); } }),
          d.c ? h('button', { class: 'linkbtn', type: 'button', text: '解説', onclick: () => Panel.open(d.c) }) : null));
      return card;
    }));
    res.replaceChildren(...(L.last
      ? [h('b', { text: `「${L.last.label}」とき` }), h('div', { class: L.last.lost.length ? 'lost' : 'kept', text: L.last.lost.length ? '消えたもの：' + L.last.lost.join('、') : '消えたもの：なし' }), h('div', { class: 'small', text: L.last.note })]
      : [h('span', { class: 'muted', text: '下のボタンで出来事を起こすと、どの保管場所に何が残るかがここに出ます。' })]));
  }
  seed();

  const matrix = h('div', { class: 'scrollx' }, h('table', { class: 'matrix' },
    h('thead', {}, h('tr', {}, ['保管場所', '①実行終了', '②10分', '③6時間', '④再読み込み', '⑥別ユーザー'].map((t) => h('th', { text: t })))),
    h('tbody', {}, [
      ['ブラウザの変数', '残る', '残る', '残る', '消える', '見えない'],
      ['localStorage', '残る', '残る', '残る', '残る', '見えない'],
      ['サーバーの変数', '消える', '—', '—', '影響なし', '別の実行'],
      ['CacheService', '残る', '期限しだい', '消える', '残る', 'スクリプト：見える／ユーザー：見えない'],
      ['PropertiesService', '残る', '残る', '残る', '残る', 'スクリプト：見える／ユーザー：見えない'],
      ['スプレッドシート', '残る', '残る', '残る', '残る', '見える'],
    ].map((r) => h('tr', {}, r.map((c, i) => h(i ? 'td' : 'th', { class: c.startsWith('消える') ? 'x' : c.startsWith('残る') || c.startsWith('見える') ? 'o' : '', text: c })))))));

  root.append(shell('temp', '一時保管：変数・キャッシュ・プロパティ', '授業ログの入力の途中、一覧の結果、登録メンバーの名簿など、「しばらく覚えておきたい」情報の置き場所です。どこに置くかで、**どのくらい長く残るか**と**誰に見えるか**が変わります。',
    sectionOpen('保管の寿命ラボ', '最初は、同じ値（12/24 の感想）が全部の場所に入っています。出来事ボタンを押して、何が消えるかを観察してください。',
      h('div', { class: 'inputs' }, field('保存する値', val), h('button', { class: 'btn sm', type: 'button', text: '最初に戻す', onclick: () => { seed(); draw(); } }), clock, who),
      h('div', { class: 'events' }, EV.map(([t, fn]) => h('button', { class: 'btn', type: 'button', text: t, onclick: fn }))),
      res, grid),
    section('早見表', 'ラボと同じ振る舞いを、表にまとめました。', matrix),
    conceptChips(['memory', 'cache', 'properties', 'quota', 'urlfetch', 'trigger'])));
  draw();
};

/* =========================================================
   永続保管：スプレッドシート
   ========================================================= */
ZoneViews.store = (root) => {
  const head = ['日付', '感想', '記入者'], L_ = ['A', 'B', 'C'];
  const rows = [['12/03', '発表が楽しい', 'mika@school.example'], ['12/10', 'グラフが難しい', 'ken@school.example'], ['12/17', '分数が分かった', 'mika@school.example']];
  const hl = { row: -1, state: '' };
  const tbl = h('table', { class: 'sheet' }), info = h('div', { class: 'range-info' }), vals = h('pre', { class: 'code' }), log = h('div', { class: 'out' });
  const nm = h('input', { type: 'text', id: 'st-name', value: '12/24', 'aria-label': '日付' }), qt = h('input', { type: 'text', id: 'st-qty', value: '今日の感想', 'aria-label': '感想' });
  const q = h('input', { type: 'text', id: 'st-q', value: '12/17', 'aria-label': '探す日付' });
  let timer = null;
  WX.addStageCleanup(() => clearInterval(timer));
  const all = () => [head, ...rows];

  function show(r, c) {
    info.replaceChildren(codeBlock(`sheet.getRange(${r}, ${c}).getValue()   // 1 始まり。A1 表記では ${L_[c - 1]}${r}`), codeBlock(`values[${r - 1}][${c - 1}]                       // 0 始まり → ${JSON.stringify(all()[r - 1][c - 1])}`));
  }
  function draw(newRow) {
    tbl.replaceChildren(
      h('thead', {}, h('tr', {}, h('th', {}), L_.map((l) => h('th', { text: l })))),
      h('tbody', {}, all().map((row, ri) => h('tr', { class: (ri === hl.row ? 'hl ' + hl.state : '') + (newRow && ri === all().length - 1 ? ' new' : '') },
        h('th', { text: ri + 1 }), row.map((v, ci) => h('td', { tabindex: 0, class: ri === 0 ? 'hd' : '', text: v, onmouseenter: () => show(ri + 1, ci + 1), onfocus: () => show(ri + 1, ci + 1), onclick: () => show(ri + 1, ci + 1) }))))));
    vals.innerHTML = highlight('const values = sheet.getDataRange().getValues();\n// ' + JSON.stringify(all()).replace(/\],\[/g, '],\n//  ['));
  }
  function append() {
    const n = nm.value.trim(), m = qt.value.trim(); if (!n || !m) return;
    rows.push([n, m, 'mika@school.example']); hl.row = -1; draw(true);
    log.replaceChildren(h('div', { text: `› sheet.appendRow(["${n}", "${m}", email])  → 最終行に追加` }));
  }
  function find() {
    clearInterval(timer); let i = 1; const key = q.value.trim(); log.replaceChildren();
    const step = () => {
      if (i >= all().length) { hl.row = -1; draw(); log.append(h('div', { class: 'err', text: `› 最後まで見たが、日付「${key}」は見つかりませんでした` })); clearInterval(timer); return; }
      const v = all()[i][0], ok = v === key; hl.row = i; hl.state = ok ? 'found' : 'check'; draw(); show(i + 1, 1);
      log.append(h('div', { text: `› i = ${i}：values[${i}][0] === "${key}" ? "${v}" → ${ok ? 'true（見つかった！ 行番号は ' + (i + 1) + '）' : 'false'}` }));
      if (ok) { clearInterval(timer); return; }
      i++;
    };
    step(); timer = setInterval(step, reduced() ? 50 : 700);
  }

  const sim = { n: 100 }, simOut = h('div', { class: 'simout' });
  function drawSim() {
    const a = sim.n, b = 1;
    simOut.replaceChildren(
      h('div', { class: 'simcol' }, h('h4', { text: 'ループの中で1行ずつ appendRow' }), h('div', { class: 'row' }, h('span', { text: `シートの呼び出し ${a} 回` }), h('div', { class: 'bar' }, h('i', { class: 'bad', style: { width: '100%' } })))),
      h('div', { class: 'simcol' }, h('h4', { text: '配列にまとめて setValues' }), h('div', { class: 'row' }, h('span', { text: `シートの呼び出し ${b} 回` }), h('div', { class: 'bar' }, h('i', { class: 'ok', style: { width: Math.max(1.5, b / a * 100) + '%' } })))));
  }
  drawSim();

  const cmp = [
    ['画面で直接見て直せる', '◎ そのまま編集できる', '△ 専用の画面やツールが要る'],
    ['検索のしかた', '全行を読んでループで探す', '条件を渡すと探してくれる（索引つき）'],
    ['型や制約', 'なし（何でも入る）', '型・必須・重複禁止を定義できる'],
    ['同時書き込み', '弱い（LockService で守る）', '強い（トランザクション）'],
    ['規模の目安', '数千〜数万行', '数百万行以上'],
    ['権限', 'シートの共有設定', 'ユーザー・ロール単位で細かく'],
  ];
  root.append(shell('store', '永続保管：スプレッドシートとデータベース', '授業ログの記録そのもの、つまり、電源を落としても、キャッシュが切れても残る**本来のデータ**の置き場所です。GAS では**スプレッドシート**が手軽な保管庫になり、本格的な構成ではデータベースがその役を担います。',
    sectionOpen('授業ログのシートを読み書きする', 'セルにカーソルを重ねると、1 始まりの `getRange` と 0 始まりの配列の違いが見られます。',
      h('div', { class: 'two' },
        h('div', {}, h('div', { class: 'scrollx' }, tbl), info),
        h('div', {}, h('h4', { text: 'getValues() が返す二次元配列' }), vals)),
      h('div', { class: 'inputs' }, h('b', { text: '行を追加' }), field('日付', nm), field('感想', qt), h('button', { class: 'btn sm primary', type: 'button', text: 'appendRow', onclick: append }),
        h('b', { class: 'gapl', text: '探す' }), field('日付', q), h('button', { class: 'btn sm primary', type: 'button', text: '探す（ループ）', onclick: find })),
      log),
    section('呼び出し回数が速さを決める', '授業が終わった直後に感想が集中しても、シートへの読み書きは1回ごとに時間がかかります。件数が増えるほど差が開きます（時間は目安で、棒は回数の比率）。',
      h('div', { class: 'inputs' }, field('追加する行数', rangeEl(10, 1000, 10, sim.n, (v) => { sim.n = +v; drawSim(); }))), simOut),
    section('シートとデータベースの違い', '', h('div', { class: 'scrollx' }, h('table', { class: 'cmp' },
      h('thead', {}, h('tr', {}, h('th', { text: '項目' }), h('th', { class: 'gas', text: 'スプレッドシート' }), h('th', { class: 'ext', text: 'データベース' }))),
      h('tbody', {}, cmp.map(([a, b, c]) => h('tr', {}, h('th', { text: a }), h('td', { text: b }), h('td', { text: c })))))) ),
    conceptChips(['range', 'database', 'lock', 'loop', 'data', 'trigger'])));
  draw(); show(2, 2);
};

/* =========================================================
   アクセス制御
   ========================================================= */
ZoneViews.access = (root) => {
  const V = {
    owner: { label: '講師（オーナー）', email: 'teacher@school.example', dom: 'school', login: true, member: true, sheet: true },
    member: { label: '登録メンバー（名簿にある受講生）', email: 'mika@school.example', dom: 'school', login: true, member: true },
    insider: { label: '同じドメインの未登録の人', email: 'taro@school.example', dom: 'school', login: true, member: false },
    outsider: { label: '別ドメインの Google アカウント', email: 'hanako@other.example', dom: 'other', login: true, member: false },
    anon: { label: 'ログインしていない人', email: '', dom: '', login: false, member: false },
  };
  const A = { self: '自分のみ', domain: 'ドメイン内の全員（school.example）', anyone_google: 'Google アカウントを持つ全員', anyone: '全員（匿名を含む）' };
  const st = { v: 'insider', exec: 'owner', acc: 'domain', shared: true, roster: true };
  const flow = h('div', { class: 'gates' }), outc = h('div', { class: 'accout' }), tip = h('div', { class: 'tips' });
  const radio = (name, opts, key, after) => h('div', { class: 'radios', role: 'radiogroup', 'aria-label': name }, Object.entries(opts).map(([v, t]) =>
    h('label', { class: 'rd' }, h('input', { type: 'radio', name: 'r-' + key, value: v, checked: st[key] === v ? true : null, 'data-v': v, onchange: () => { st[key] = v; after && after(); draw(); } }), h('span', { text: t }))));
  const execBox = h('div', {});
  function execUI() {
    execBox.replaceChildren(radio('実行ユーザー', { owner: '自分（オーナー）として実行', user: 'アクセスしているユーザーとして実行' }, 'exec'));
    if (st.acc === 'anyone') execBox.querySelector('input[value="user"]').disabled = true;
  }

  function evalAll() {
    const v = V[st.v], g = [];
    let g1;
    if (st.acc === 'self') g1 = st.v === 'owner' ? ['ok', 'オーナー本人なので入れます'] : ['ng', v.login ? 'オーナー以外は入れません' : 'ログインを求められますが、オーナー以外は入れません'];
    else if (st.acc === 'domain') g1 = v.dom === 'school' ? ['ok', '同じドメインのアカウントです'] : v.login ? ['ng', 'ドメイン外のアカウントなので拒否されます'] : ['ng', 'ログインを求められます。社外のアカウントでは通れません'];
    else if (st.acc === 'anyone_google') g1 = v.login ? ['ok', 'Google アカウントがあるので入れます'] : ['ng', 'Google アカウントでのログインが必要です'];
    else g1 = ['ok', '誰でも入れます（ログイン不要）'];
    g.push({ t: '① 公開範囲', q: 'この人を入れてよいか', r: g1 });
    let g2;
    if (g1[0] === 'ng') g2 = ['skip', '手前で止まったため、ここには来ません'];
    else if (!v.login) g2 = ['warn', '誰なのか分かりません（匿名）'];
    else g2 = ['ok', `${v.email} だと確認できます`];
    g.push({ t: '② 認証', q: 'この人は誰か', r: g2 });
    let g3;
    if (g1[0] === 'ng') g3 = ['skip', '手前で止まったため、ここには来ません'];
    else if (!st.roster) g3 = ['warn', '名簿を確認していません。入口を通れた人は、全員が記録できます'];
    else if (!v.login) g3 = ['ng', '誰か分からないので、名簿と照合できません'];
    else if (v.member) g3 = ['ok', '名簿（プロパティ）に載っています'];
    else g3 = ['ng', '名簿に載っていないので、アプリが拒否します'];
    g.push({ t: '③ 名簿（アプリ内）', q: '特定のユーザーか', r: g3 });
    let g4;
    if (g1[0] === 'ng' || g3[0] === 'ng') g4 = ['skip', '手前で止まったため、ここには来ません'];
    else if (st.exec === 'owner') g4 = ['ok', 'オーナーの権限でシートに書きます。訪問者にシートの権限は要りません'];
    else if (st.v === 'owner' || (v.dom === 'school' && st.shared)) g4 = ['ok', '本人にシートの権限があります。初回は同意画面が出ます'];
    else g4 = ['ng', '本人にシートの権限がなく、書き込みに失敗します'];
    g.push({ t: '④ 認可', q: 'シートに書いてよいか', r: g4 });
    const pass = g.every((x) => x.r[0] === 'ok' || x.r[0] === 'warn');
    let active = '', effective = '';
    if (pass) {
      active = !v.login ? '' : st.exec === 'user' ? v.email : v.dom === 'school' ? v.email : '';
      effective = st.exec === 'owner' ? V.owner.email : v.email;
    }
    return { g, pass, active, effective, v };
  }

  function draw() {
    const r = evalAll();
    flow.replaceChildren(
      h('div', { class: 'gnode who' }, h('b', { text: '訪問者' }), h('span', { text: r.v.label })),
      ...r.g.flatMap((x) => [h('div', { class: 'garr', 'aria-hidden': 'true', text: '→' }),
        h('div', { class: 'gnode ' + x.r[0] }, h('b', { text: x.t }), h('span', { class: 'q', text: x.q }), h('span', { class: 'st', text: { ok: '通過', ng: '拒否', warn: '通過（要注意）', skip: '—' }[x.r[0]] }), h('span', { class: 'why', text: x.r[1] }))]),
      h('div', { class: 'garr', 'aria-hidden': 'true', text: '→' }),
      h('div', { class: 'gnode ' + (r.pass ? 'ok' : 'skip') }, h('b', { text: 'saveLog 実行' }), h('span', { class: 'q', text: '1行をシートに追加' }), h('span', { class: 'st', text: r.pass ? '実行される' : '動かない' })));
    outc.replaceChildren(
      h('div', { class: 'verdict ' + (r.pass ? 'ok' : 'ng'), text: r.pass ? '結果：記録を保存できる' : '結果：記録を保存できない' }),
      r.pass ? h('div', { class: 'emails' },
        h('div', {}, h('code', { text: 'Session.getActiveUser().getEmail()' }), h('span', { text: '→ ' + (r.active ? `"${r.active}"` : r.v.login ? '""（空文字：ログイン済みでも、この設定ではスクリプトから見えない）' : '""（空文字：匿名なので特定できない）') })),
        h('div', {}, h('code', { text: 'Session.getEffectiveUser().getEmail()' }), h('span', { text: `→ "${r.effective}"` + (st.exec === 'owner' ? '（常にオーナー）' : '') }))) : null);
    const tips = [];
    if (st.acc === 'domain' && st.roster) tips.push(['good', '入口（ドメイン）で組織の外を締め出し、名簿（アプリ）で特定のユーザーに絞る、二重の関門です。操作した人のメールアドレスも、記入者として記録できます。', 'domain']);
    if (st.acc === 'domain' && !st.roster) tips.push(['warn', 'ドメイン内の全員が記録できてしまいます。「特定のユーザーだけ」にしたいなら、名簿の確認をアプリ側に実装します。', 'domain']);
    if (st.acc === 'anyone') tips.push(['warn', '完全公開：URL を知っていれば誰でも呼べます。誰が使ったかも分かりません。授業ログのような記録アプリには向きません。公開してよい情報だけを返す用途に限ります。', 'public']);
    else if (st.acc === 'anyone_google') tips.push(['warn', 'Google アカウントがあれば、社外の人でも入れます。名簿の確認が、実質的な唯一の守りになります。', 'public']);
    if (st.exec === 'owner') tips.push(['note', '「自分として実行」では、コードに書いたことは何でもオーナーの権限で実行されます。関数ごとに、呼んでよい人かをサーバー側で確かめてください。', 'auth']);
    else tips.push(['note', '「アクセスしているユーザーとして実行」では、訪問者ごとの権限が効きます。ただし初回に同意画面が出て、シートの共有設定も訪問者ぶん必要です。', 'auth']);
    tip.replaceChildren(...tips.map(([k, t, c]) => h('div', { class: 'tip ' + k }, h('span', { text: t }), h('button', { class: 'linkbtn', type: 'button', text: '解説', onclick: () => Panel.open(c) }))));
  }
  execUI();

  const sharedBox = h('label', { class: 'fld chk' }, h('input', { type: 'checkbox', checked: true, onchange: (e) => { st.shared = e.target.checked; draw(); } }), h('span', { text: 'シート自体を、ドメイン内に共有している' }));
  const rosterBox = h('label', { class: 'fld chk' }, h('input', { type: 'checkbox', checked: true, onchange: (e) => { st.roster = e.target.checked; draw(); } }), h('span', { text: 'アプリ内で名簿（登録メンバー）も確認する' }));
  const controls = h('div', { class: 'accctl' },
    h('fieldset', {}, h('legend', { text: '誰がアクセスするか' }), radio('訪問者', Object.fromEntries(Object.entries(V).map(([k, x]) => [k, x.label])), 'v')),
    h('fieldset', {}, h('legend', { text: '公開範囲（アクセスできるユーザー）' }), radio('公開範囲', A, 'acc', () => { if (st.acc === 'anyone') st.exec = 'owner'; execUI(); })),
    h('fieldset', {}, h('legend', { text: '実行ユーザーと名簿' }), execBox, sharedBox, rosterBox));

  const cmp = [
    ['誰が入れるか', '同じドメインのアカウントだけ', 'URL を知っている誰でも'],
    ['本人確認', 'Google アカウントで確認される', 'なし（匿名）'],
    ['記入者の記録', '分かる（メールアドレスを記入者に残せる）', '分からない'],
    ['URL が漏れたとき', '社外の人は入れない', 'そのまま誰でも入れてしまう'],
    ['大量アクセス', 'ドメイン内に限られる', '誰でも呼べるので、上限を使い切られうる'],
    ['向く用途', '授業ログのような、組織内の業務データ', '公開してよい情報の配信（自前の対策つき）'],
  ];

  const dm = { server: false, shown: false, result: '' };
  const demoBox = h('div', {});
  function drawDemo() {
    const del = h('button', { class: 'btn danger', type: 'button', text: '全員の記録を削除', style: { display: dm.shown ? 'inline-flex' : 'none' }, onclick: () => {
      dm.result = dm.server ? '拒否：サーバーが Session.getActiveUser() を確認し、講師ではないので止めました。' : '削除されました。画面で隠していただけで、サーバーは誰の依頼でも受け付けていました。'; drawDemo();
    } });
    demoBox.replaceChildren(
      h('div', { class: 'demo-hide' },
        h('div', { class: 'mockpage' }, h('b', { text: '授業ログ（あなたは登録メンバーの受講生）' }), del, !dm.shown ? h('span', { class: 'muted small', text: '講師向けの「全員の記録を削除」ボタンが、CSS の display: none で隠されています。' }) : null),
        h('div', { class: 'ctl' }, h('button', { class: 'btn sm', type: 'button', text: dm.shown ? '隠しなおす' : '開発者ツールで display を書き換える', onclick: () => { dm.shown = !dm.shown; dm.result = ''; drawDemo(); } }),
          h('label', { class: 'fld chk' }, h('input', { type: 'checkbox', checked: dm.server ? true : null, onchange: (e) => { dm.server = e.target.checked; dm.result = ''; drawDemo(); } }), h('span', { text: 'サーバー側でも講師かを確認する' }))),
        dm.result ? h('div', { class: 'verdict ' + (dm.server ? 'ok' : 'ng'), role: 'status', text: dm.result }) : null,
        codeBlock(dm.server ? 'function deleteAllLogs() {\n  const me = Session.getActiveUser().getEmail();\n  if (me !== TEACHER_EMAIL) throw new Error("権限がありません");\n  // 削除処理\n}' : 'function deleteAllLogs() {\n  // 確認なしで削除処理\n}', dm.server ? 'サーバー側（確認あり）' : 'サーバー側（確認なし）')));
  }
  drawDemo();

  root.append(shell('access', 'アクセス制御：ドメインと認証', '「誰を入れるか」と「入った人に何をさせるか」を決める部分です。**ドメイン制限**は組織で絞る入口、**認証**は本人確認、**名簿**はアプリが行う「特定のユーザー」の確認、**認可**は権限の確認です。授業ログを例に、設定を切り替えて、通る場合と止まる場合を見比べましょう。',
    sectionOpen('通れる？ シミュレーター', '3つの設定を選ぶと、4つの関門の結果が変わります。初期設定は「同じドメインの未登録の人」です。入口は通れるのに、名簿で止まります。', controls, flow, outc, tip),
    section('ドメイン内限定と完全公開の違い', '', h('div', { class: 'scrollx' }, h('table', { class: 'cmp' },
      h('thead', {}, h('tr', {}, h('th', { text: '項目' }), h('th', { class: 'gas', text: 'ドメイン内のみ' }), h('th', { class: 'ext', text: '全員（完全公開）' }))),
      h('tbody', {}, cmp.map(([a, b, c]) => h('tr', {}, h('th', { text: a }), h('td', { text: b }), h('td', { text: c }))))))),
    h('details', { class: 'card lab', id: 'sec-devtools', open: WX.state.openSection === 'devtools' ? true : null }, h('summary', { text: '開発者ツールで何が見えるか（答え・個人情報・API キー）' }), para('ブラウザに届いたものは、画面に出ていなくても、利用者が開発者ツール（F12）で読めます。悪い例と良い例を、同じ画面で見比べます。', 'muted'), DEMOS.devtools(), conceptChips(['devtools', 'leaks', 'defense'], '詳しい解説')),
    section('画面で隠しても守れない', 'ブラウザに届いた HTML や CSS は、利用者が書き換えられます。守るべき処理は、必ずサーバー側で確認します。', demoBox),
    conceptChips(['domain', 'auth', 'public', 'session', 'devtools', 'leaks', 'defense', 'properties'])));
  draw();
  if (WX.state.openSection === 'devtools') { WX.state.openSection = null; setTimeout(() => { const e = document.getElementById('sec-devtools'); if (e) e.scrollIntoView({ block: 'start' }); }, 60); }
};
