'use strict';
/* demos.js: small hands-on demos shown inside the explanation panel.
   Stepper = line-by-line execution with a variable watch (no free-form code input). */

function field(label, control) {
  return h('label', { class: 'fld' }, h('span', { text: label }), control);
}
function selectEl(options, value, onchange) {
  const el = h('select', { onchange: (e) => onchange(e.target.value) },
    options.map(([v, t]) => h('option', { value: v, selected: String(v) === String(value) ? true : null, text: t })));
  return el;
}
function rangeEl(min, max, step, value, onchange) {
  const out = h('output', { text: value });
  const el = h('input', { type: 'range', min, max, step, value, oninput: (e) => { out.textContent = e.target.value; onchange(e.target.value); } });
  return h('span', { class: 'rng' }, el, out);
}

function Stepper(spec) {
  const vals = {};
  (spec.inputs || []).forEach((i) => { vals[i.id] = i.value; });
  let steps = [], idx = 0, timer = null, lines = [];

  const inputsBox = h('div', { class: 'inputs' });
  (spec.inputs || []).forEach((i) => {
    const ctl = i.type === 'range'
      ? rangeEl(i.min, i.max, i.step || 1, i.value, (v) => { vals[i.id] = v; rebuild(); })
      : selectEl(i.options, i.value, (v) => { vals[i.id] = v; rebuild(); });
    inputsBox.append(field(i.label, ctl));
  });

  const codeBox = h('pre', { class: 'code stepcode' });
  const watch = h('div', { class: 'watch' });
  const out = h('div', { class: 'out', 'aria-live': 'polite' });
  const note = h('p', { class: 'stepnote' });
  const counter = h('span', { class: 'counter' });
  const bPrev = h('button', { class: 'btn sm', type: 'button', text: '← 戻る', onclick: () => go(idx - 1) });
  const bNext = h('button', { class: 'btn sm primary', type: 'button', text: '次へ →', onclick: () => go(idx + 1) });
  const bAuto = h('button', { class: 'btn sm', type: 'button', text: '自動再生', onclick: toggleAuto });
  const bReset = h('button', { class: 'btn sm', type: 'button', text: '最初から', onclick: () => { stop(); go(0); } });

  function stop() { if (timer) { clearInterval(timer); timer = null; bAuto.textContent = '自動再生'; } }
  function toggleAuto() {
    if (timer) return stop();
    if (idx >= steps.length - 1) go(0);
    bAuto.textContent = '停止';
    timer = setInterval(() => { if (idx >= steps.length - 1) stop(); else go(idx + 1); }, 1100);
  }
  WX.addCleanup(stop);

  function rebuild() {
    stop();
    const code = spec.code(vals);
    codeBox.replaceChildren(...code.map((t, n) => h('span', { class: 'ln', 'data-n': n + 1 }, h('i', { text: n + 1 }), h('span', { html: highlight(t) || '&nbsp;' }))));
    lines = [...codeBox.children];
    steps = spec.build(vals);
    idx = 0;
    render();
  }
  function go(n) { idx = Math.max(0, Math.min(steps.length - 1, n)); render(); }
  function render() {
    const st = steps[idx];
    lines.forEach((l, n) => { l.classList.toggle('on', st.line === n + 1); l.classList.toggle('err', !!st.err && st.line === n + 1); });
    watch.replaceChildren(...(Object.keys(st.vars || {}).length
      ? Object.entries(st.vars).map(([k, v]) => h('span', { class: 'var' }, h('b', { text: k }), h('code', { text: typeof v === 'string' ? JSON.stringify(v) : Array.isArray(v) ? JSON.stringify(v) : String(v) })))
      : [h('span', { class: 'muted', text: '（変数はまだありません）' })]));
    out.replaceChildren(...(st.out && st.out.length
      ? st.out.map((t) => h('div', { class: st.err && t.startsWith('TypeError') ? 'err' : '', text: '› ' + t }))
      : [h('span', { class: 'muted', text: '（出力はまだありません）' })]));
    note.textContent = st.note || '';
    counter.textContent = `${idx + 1} / ${steps.length}`;
    bPrev.disabled = idx === 0;
    bNext.disabled = idx === steps.length - 1;
    if (st.line) lines[st.line - 1]?.scrollIntoView?.({ block: 'nearest' });
  }

  const root = h('div', { class: 'stepper' }, inputsBox, codeBox,
    h('div', { class: 'ctl' }, bPrev, bNext, bAuto, bReset, counter), note,
    h('div', { class: 'wo' }, h('div', {}, h('h4', { text: '変数の中身' }), watch), h('div', {}, h('h4', { text: '出力' }), out)));
  rebuild();
  return root;
}

const DEMOS = {};

/* ---- const / let ---- */
DEMOS.const = () => Stepper({
  inputs: [{ id: 'kind', label: 'TAX の宣言', options: [['const', 'const（固定）'], ['let', 'let（変更可）']], value: 'const' }],
  code: (v) => ['// 税率と価格を置き、あとで税率を書き換えてみる', `${v.kind} TAX = 0.1;`, 'let price = 1000;', 'price = price + 200;', 'TAX = 0.08;', 'console.log(price * (1 + TAX));'],
  build: (v) => {
    const S = [
      { line: null, vars: {}, out: [], note: '「次へ」で、1行ずつ実行します。' },
      { line: 2, vars: { TAX: 0.1 }, out: [], note: `${v.kind} で TAX という名前の箱を作り、0.1 を入れました。` },
      { line: 3, vars: { TAX: 0.1, price: 1000 }, out: [], note: 'price という箱に 1000 を入れました。' },
      { line: 4, vars: { TAX: 0.1, price: 1200 }, out: [], note: 'let の箱は、何度でも入れ替えられます。' },
    ];
    if (v.kind === 'const') {
      S.push({ line: 5, vars: { TAX: 0.1, price: 1200 }, out: ['TypeError: Assignment to constant variable.'], err: true, note: 'const の箱は入れ替えられません。ここでエラーとなり、6行目は実行されません。税率のように「変えたくない値」を守れます。' });
    } else {
      S.push({ line: 5, vars: { TAX: 0.08, price: 1200 }, out: [], note: 'let なので、入れ替えに成功しました。うっかり変えても止まらない点に注意が必要です。' });
      S.push({ line: 6, vars: { TAX: 0.08, price: 1200 }, out: [fmt(1200 * 1.08)], note: '1200 × 1.08 を表示します。' });
    }
    return S;
  },
});

/* ---- function ---- */
DEMOS.function = () => Stepper({
  inputs: [
    { id: 'price', label: 'price', options: [[500, '500'], [1000, '1000'], [2500, '2500']], value: 1000 },
    { id: 'rate', label: 'rate', options: [[0.08, '0.08'], [0.1, '0.1']], value: 0.1 },
  ],
  code: (v) => ['function addTax(price, rate) {', '  const total = price * (1 + rate);', '  return Math.round(total);', '}', '', `const result = addTax(${v.price}, ${v.rate});`, 'console.log(result);'],
  build: (v) => {
    const p = +v.price, r = +v.rate, t = p * (1 + r), R = Math.round(t);
    return [
      { line: null, vars: {}, out: [], note: '関数は定義しただけでは動きません。呼び出されて初めて実行されます。' },
      { line: 6, vars: {}, out: [], note: 'addTax(...) を呼び出します。括弧の中の値が「引数」として渡されます。' },
      { line: 1, vars: { price: p, rate: r }, out: [], note: '関数の中では、引数が price と rate という変数になります。' },
      { line: 2, vars: { price: p, rate: r, total: fmt(t) }, out: [], note: `total に ${fmt(t)} が入りました。この変数は関数の中だけで使えます（スコープ）。` },
      { line: 3, vars: { price: p, rate: r, total: fmt(t) }, out: [], note: `return で ${R} を呼び出し元に返します。関数の変数（price, rate, total）はここで消えます。` },
      { line: 6, vars: { result: R }, out: [], note: '戻り値が result に入りました。' },
      { line: 7, vars: { result: R }, out: [String(R)], note: '結果を表示します。' },
    ];
  },
});

/* ---- if ---- */
DEMOS.if = () => Stepper({
  inputs: [{ id: 'score', label: 'score', type: 'range', min: 0, max: 100, step: 5, value: 72 }],
  code: (v) => [`const score = ${v.score};`, 'let grade;', 'if (score >= 80) {', '  grade = "A";', '} else if (score >= 60) {', '  grade = "B";', '} else {', '  grade = "C";', '}', 'console.log(grade);'],
  build: (v) => {
    const sc = +v.score, S = [{ line: null, vars: {}, out: [], note: '条件を上から順に確かめ、最初に成り立った枝だけを実行します。' },
      { line: 1, vars: { score: sc }, out: [], note: `score は ${sc} です。` },
      { line: 2, vars: { score: sc, grade: undefined }, out: [], note: 'grade はまだ空（undefined）です。' },
      { line: 3, vars: { score: sc }, out: [], note: `${sc} >= 80 は ${sc >= 80 ? '成り立つ（true）' : '成り立たない（false）'}。` }];
    let g;
    if (sc >= 80) { g = 'A'; S.push({ line: 4, vars: { score: sc, grade: g }, out: [], note: 'A の枝を実行します。残りの枝は読み飛ばします。' }); }
    else {
      S.push({ line: 5, vars: { score: sc }, out: [], note: `${sc} >= 60 は ${sc >= 60 ? '成り立つ（true）' : '成り立たない（false）'}。` });
      if (sc >= 60) { g = 'B'; S.push({ line: 6, vars: { score: sc, grade: g }, out: [], note: 'B の枝を実行します。' }); }
      else { g = 'C'; S.push({ line: 8, vars: { score: sc, grade: g }, out: [], note: 'どちらも成り立たないので、else の枝を実行します。' }); }
    }
    S.push({ line: 10, vars: { score: sc, grade: g }, out: [g], note: '最後に結果を表示します。' });
    return S;
  },
});

/* ---- loop ---- */
DEMOS.loop = () => Stepper({
  inputs: [{ id: 'min', label: '○文字以上の感想だけ数える', type: 'range', min: 0, max: 40, step: 2, value: 10 }],
  code: (v) => ['const lengths = [12, 30, 8, 22]; // 各回の感想の文字数', 'let count = 0;', 'for (let i = 0; i < lengths.length; i++) {', `  if (lengths[i] >= ${v.min}) {`, '    count += 1;', '  }', '}', 'console.log(count);'],
  build: (v) => {
    const P = [12, 30, 8, 22], m = +v.min;
    const S = [{ line: null, vars: {}, out: [], note: '配列の要素を、先頭から1つずつ取り出して処理します。' },
      { line: 1, vars: { lengths: P }, out: [], note: '4回ぶんの感想の文字数が入った配列です。' },
      { line: 2, vars: { lengths: P, count: 0 }, out: [], note: '数える用の変数を 0 で用意します。' }];
    let count = 0;
    P.forEach((p, i) => {
      S.push({ line: 3, vars: { i, count }, out: [], note: `i = ${i}。${i} < ${P.length} なので、ループの中へ進みます。` });
      const ok = p >= m;
      S.push({ line: 4, vars: { i, 'lengths[i]': p, count }, out: [], note: `${p} >= ${m} は ${ok ? '成り立つ' : '成り立たない'}。` });
      if (ok) { count += 1; S.push({ line: 5, vars: { i, 'lengths[i]': p, count }, out: [], note: `条件に合うので、count は ${count} になりました。` }); }
    });
    S.push({ line: 3, vars: { i: 4, count }, out: [], note: 'i = 4 は 4 < 4 を満たさないので、ループを終えます。' });
    S.push({ line: 8, vars: { count }, out: [String(count)], note: `${m} 文字以上の感想は ${count} 件でした。` });
    return S;
  },
});

/* ---- google.script.run (async) ---- */
DEMOS.gsr = () => Stepper({
  inputs: [{ id: 'mode', label: '受け取り方', options: [['handler', 'withSuccessHandler を使う'], ['direct', '戻り値を直接受け取る']], value: 'handler' }],
  code: (v) => v.mode === 'handler'
    ? ['console.log("1: 更新ボタンが押された");', 'google.script.run', '  .withSuccessHandler((logs) => {', '    console.log("3: 結果が届いた", logs.length, "件");', '  })', '  .getLogs();', 'console.log("2: 次の処理（待たずに進む）");']
    : ['console.log("1: 更新ボタンが押された");', 'const logs = google.script.run.getLogs();', 'console.log("2: logs =", logs);'],
  build: (v) => v.mode === 'handler' ? [
    { line: null, vars: {}, out: [], note: '送信してから結果が届くまでの順番に注目してください。' },
    { line: 1, vars: {}, out: ['1: 更新ボタンが押された'], note: 'まず1行目が実行されます。' },
    { line: 6, vars: {}, out: ['1: 更新ボタンが押された'], note: 'サーバーへ getLogs() の実行を依頼しました。ブラウザは返事を待ちません。' },
    { line: 7, vars: {}, out: ['1: 更新ボタンが押された', '2: 次の処理（待たずに進む）'], note: '待たずに次の行が実行されます。表示は 2 が先になります。' },
    { line: 4, vars: { logs: ['12/03 発表が楽しい', '12/10 グラフが難しい', '12/17 分数が分かった'] }, out: ['1: 更新ボタンが押された', '2: 次の処理（待たずに進む）', '3: 結果が届いた 3 件'], note: 'サーバーの処理が終わると、登録しておいた関数が呼ばれ、logs を受け取ります。' },
  ] : [
    { line: null, vars: {}, out: [], note: '戻り値を直接受け取ろうとすると、何が起こるでしょうか。' },
    { line: 1, vars: {}, out: ['1: 更新ボタンが押された'], note: '1行目が実行されます。' },
    { line: 2, vars: { logs: undefined }, out: ['1: 更新ボタンが押された'], note: 'google.script.run.getLogs() は依頼を出すだけで、結果を返しません。logs には undefined が入ります。' },
    { line: 3, vars: { logs: undefined }, out: ['1: 更新ボタンが押された', '2: logs = undefined'], err: true, note: '結果はまだ届いていません。これが「非同期」です。結果を使う処理は、withSuccessHandler に渡します。' },
  ],
});

/* ---- cache-aside ---- */
DEMOS.cache = () => Stepper({
  inputs: [{ id: 'hit', label: 'キャッシュに', options: [['no', 'まだ無い'], ['yes', '入っている']], value: 'no' }],
  code: () => ['function getLogs() {', '  const cache = CacheService.getScriptCache();', '  const cached = cache.get("logs");', '  if (cached) {', '    return JSON.parse(cached);', '  }', '  const rows = sheet.getDataRange().getValues();', '  cache.put("logs", JSON.stringify(rows), 600);', '  return rows;', '}'],
  build: (v) => {
    const S = [{ line: null, vars: {}, out: [], note: 'まずキャッシュを見て、無いときだけ元のデータを読みます。' },
      { line: 2, vars: {}, out: [], note: 'スクリプト共通のキャッシュを取り出します。' },
      { line: 3, vars: { cached: v.hit === 'yes' ? '"[[…]]"' : null }, out: [], note: v.hit === 'yes' ? 'キャッシュに文字列が入っていました。' : 'キャッシュは空なので、null が返ります。' },
      { line: 4, vars: { cached: v.hit === 'yes' ? '"[[…]]"' : null }, out: [], note: `if (cached) は ${v.hit === 'yes' ? '成り立つ' : '成り立たない（null は偽）'}。` }];
    if (v.hit === 'yes') S.push({ line: 5, vars: { cached: '"[[…]]"' }, out: ['返却: 相対コスト 1（速い）'], note: 'JSON.parse で配列に戻して返します。シートには触れていません。' });
    else {
      S.push({ line: 7, vars: { rows: '[[…]]' }, out: [], note: 'シートから全データを読みます。呼び出しが重く、相対コストは約 10 です。' });
      S.push({ line: 8, vars: { rows: '[[…]]' }, out: [], note: '次に一覧を見る人のために、10分（600秒）間キャッシュへ置きます。文字列にして渡します。' });
      S.push({ line: 9, vars: { rows: '[[…]]' }, out: ['返却: 相対コスト 10（遅い）'], note: '今回の結果を返します。次の10分は、キャッシュが使われます。' });
    }
    return S;
  },
});

/* ---- data shapes ---- */
DEMOS.data = () => {
  const user = 'mika@school.example';
  const logs = [{ date: '12/03', note: '発表が楽しい', user }, { date: '12/10', note: 'グラフが難しい', user }];
  const date = h('input', { type: 'text', value: '12/24', id: 'dd-date', 'aria-label': '日付' });
  const note = h('input', { type: 'text', value: '今日の感想', id: 'dd-note', 'aria-label': '感想' });
  const a = h('pre', { class: 'code' }), b = h('pre', { class: 'code' }), c = h('pre', { class: 'code' });
  function draw() {
    a.innerHTML = highlight('const logs = [\n' + logs.map((o) => `  { date: "${o.date}", note: "${o.note}", user: "${o.user}" }`).join(',\n') + '\n];');
    b.innerHTML = highlight(JSON.stringify(logs));
    c.innerHTML = highlight('[\n' + logs.map((o) => `  ["${o.date}", "${o.note}", "${o.user}"]`).join(',\n') + '\n]');
  }
  const btn = h('button', { class: 'btn sm primary', type: 'button', text: '1件追加する', onclick: () => {
    const n = note.value.trim(), d = date.value.trim(); if (!n || !d) return;
    logs.push({ date: d, note: n, user }); draw();
  } });
  draw();
  return h('div', { class: 'demo-data' },
    h('div', { class: 'inputs' }, field('日付', date), field('感想', note), btn),
    h('h4', { text: '① JavaScript の中（配列とオブジェクト）' }), a,
    h('div', { class: 'arrow', text: '↓ JSON.stringify（送るために文字列へ）' }),
    h('h4', { text: '② 通信で運ばれる姿（JSON 文字列）' }), b,
    h('h4', { text: '③ シート「授業ログ」の getValues() が返す姿（二次元配列）' }), c);
};

/* ---- API request/response ---- */
DEMOS.api = () => {
  const st = { method: 'GET', path: '/logs', token: false };
  const req = h('pre', { class: 'code' }), res = h('pre', { class: 'code' }), why = h('p', { class: 'stepnote' });
  const badge = h('span', { class: 'status' });
  function serve() {
    const { method, path, token } = st;
    if (path === '/logs' && method === 'GET') return [200, '[{"date":"12/03","note":"発表が楽しい"},{"date":"12/10","note":"グラフが難しい"}]', '授業ログの一覧を返しました。'];
    if (path === '/logs' && method === 'POST') return token ? [201, '{"date":"12/24","note":"今日の感想"}', 'トークンで本人が確認でき、1件を保存しました。'] : [401, '{"error":"ログインが必要です"}', '保存には本人確認が必要です。トークンが付いていないので拒否しました。'];
    if (path === '/logs/99') return method === 'GET' ? [404, '{"error":"見つかりません"}', '99 番の記録は存在しません。'] : [405, '{"error":"このメソッドは使えません"}', 'この URL は GET だけを受け付けます。'];
    if (path === '/members') return method !== 'GET' ? [405, '{"error":"このメソッドは使えません"}', 'この URL は GET だけを受け付けます。'] : token ? [200, '{"members":["mika@school.example"]}', 'トークンが有効で、名簿を見る権限もありました。'] : [403, '{"error":"権限がありません"}', '許可されていない人の要求を拒否しました。'];
    return [500, '{"error":"?"}', ''];
  }
  const text = { 200: 'OK 成功', 201: 'Created 作成', 401: 'Unauthorized 未認証', 403: 'Forbidden 権限なし', 404: 'Not Found 見つからない', 405: 'Method Not Allowed', 500: 'Server Error' };
  function draw() {
    const [code, body, reason] = serve();
    req.innerHTML = highlight(`${st.method} ${st.path}\n${st.token ? 'Authorization: Bearer ****\n' : ''}${st.method === 'POST' ? '\n{"date":"12/24","note":"今日の感想"}' : ''}`.trimEnd());
    res.innerHTML = highlight(`${code}\n\n${body}`);
    badge.textContent = `${code} ${text[code]}`;
    badge.className = 'status s' + String(code)[0];
    why.textContent = reason;
  }
  const ui = h('div', { class: 'inputs' },
    field('メソッド', selectEl([['GET', 'GET（取得）'], ['POST', 'POST（保存）']], 'GET', (v) => { st.method = v; draw(); })),
    field('URL', selectEl([['/logs', '/logs（授業ログ）'], ['/logs/99', '/logs/99（無い記録）'], ['/members', '/members（名簿）']], '/logs', (v) => { st.path = v; draw(); })),
    h('label', { class: 'fld chk' }, h('input', { type: 'checkbox', onchange: (e) => { st.token = e.target.checked; draw(); } }), h('span', { text: '本人確認のトークンを付ける' })));
  draw();
  return h('div', { class: 'demo-api' }, ui, h('h4', { text: 'リクエスト（ブラウザ → サーバー）' }), req, h('h4', {}, 'レスポンス（サーバー → ブラウザ） ', badge), res, why);
};

/* ---- DOM + event ---- */
DEMOS.dom = () => {
  const MAX = 200, saved = [];
  const note = h('textarea', { id: 'dm-note', rows: 3, 'aria-label': '感想', placeholder: '今日の感想を入力' });
  const counter = h('output', { class: 'big' });
  const save = h('button', { class: 'btn primary', type: 'button', text: '保存' });
  const list = h('ul', { class: 'mini-list' });
  const log = h('div', { class: 'out' }, h('span', { class: 'muted', text: '（イベントはまだありません）' }));
  const logs = [];
  const push = (t) => { logs.unshift(t); log.replaceChildren(...logs.slice(0, 4).map((x) => h('div', { text: '› ' + x }))); };
  function refresh() {
    const n = note.value.length;
    counter.textContent = `${n} / ${MAX}`;
    counter.className = 'big' + (n > MAX ? ' over' : '');
    save.disabled = n === 0 || n > MAX;
  }
  note.addEventListener('input', () => { refresh(); push('input → 文字数を数えて、表示欄と保存ボタンを更新'); });
  save.addEventListener('click', () => {
    saved.unshift(note.value); note.value = ''; refresh();
    list.replaceChildren(...saved.slice(0, 3).map((x) => h('li', { text: x })));
    push('click → 一覧に1行追加して、入力欄を空にした');
  });
  refresh();
  return h('div', { class: 'demo-dom' },
    h('div', { class: 'stage-mini' }, note, h('div', { class: 'row' }, counter, save)), list, log,
    h('p', { class: 'stepnote', text: '入力するたびに input イベントが、ボタンを押すと click イベントが起きます。登録した関数が、DOM の表示欄や一覧を書き換えます。201文字以上にすると、保存ボタンが押せなくなります（`if` で判定）。' }));
};

/* ---- CSS box model ---- */
DEMOS.cssbox = () => {
  const st = { margin: 16, border: 4, padding: 20, w: 200, bs: 'content-box' };
  const box = h('div', { class: 'cb-box' }, h('div', { class: 'cb-in', text: 'content' }));
  const info = h('p', { class: 'stepnote' });
  const wrap = h('div', { class: 'cb-wrap' }, box);
  const css = h('pre', { class: 'code' });
  function draw() {
    Object.assign(box.style, { margin: st.margin + 'px', borderWidth: st.border + 'px', padding: st.padding + 'px', width: st.w + 'px', boxSizing: st.bs });
    const total = st.bs === 'content-box' ? st.w + st.padding * 2 + st.border * 2 : st.w;
    info.textContent = st.bs === 'content-box' ? `content-box: 画面での幅 = ${st.w}（内容）+ ${st.padding * 2}（padding）+ ${st.border * 2}（border）= ${total}px` : `border-box: width に padding と border を含むので、画面での幅は ${total}px のままです。`;
    css.innerHTML = highlight(`.card {\n  box-sizing: ${st.bs};\n  width: ${st.w}px;\n  padding: ${st.padding}px;\n  border: ${st.border}px solid;\n  margin: ${st.margin}px;\n}`);
  }
  const ui = h('div', { class: 'inputs' },
    field('margin', rangeEl(0, 32, 2, st.margin, (v) => { st.margin = +v; draw(); })),
    field('border', rangeEl(0, 12, 1, st.border, (v) => { st.border = +v; draw(); })),
    field('padding', rangeEl(0, 40, 2, st.padding, (v) => { st.padding = +v; draw(); })),
    field('width', rangeEl(120, 260, 10, st.w, (v) => { st.w = +v; draw(); })),
    field('box-sizing', selectEl([['content-box', 'content-box'], ['border-box', 'border-box']], st.bs, (v) => { st.bs = v; draw(); })));
  draw();
  return h('div', { class: 'demo-box' }, ui, wrap, info, css);
};

/* ---- CSS flex ---- */
DEMOS.cssflex = () => {
  const st = { dir: 'row', jc: 'flex-start', ai: 'stretch', gap: 8 };
  const box = h('div', { class: 'cf-box' }, ['A', 'B', 'C'].map((t, i) => h('div', { class: 'cf-item', style: { height: 30 + i * 14 + 'px' }, text: t })));
  const css = h('pre', { class: 'code' });
  function draw() {
    Object.assign(box.style, { flexDirection: st.dir, justifyContent: st.jc, alignItems: st.ai, gap: st.gap + 'px' });
    css.innerHTML = highlight(`.row {\n  display: flex;\n  flex-direction: ${st.dir};\n  justify-content: ${st.jc};\n  align-items: ${st.ai};\n  gap: ${st.gap}px;\n}`);
  }
  const ui = h('div', { class: 'inputs' },
    field('flex-direction', selectEl([['row', 'row（横）'], ['column', 'column（縦）']], st.dir, (v) => { st.dir = v; draw(); })),
    field('justify-content', selectEl([['flex-start', 'flex-start'], ['center', 'center'], ['space-between', 'space-between'], ['flex-end', 'flex-end']], st.jc, (v) => { st.jc = v; draw(); })),
    field('align-items', selectEl([['stretch', 'stretch'], ['flex-start', 'flex-start'], ['center', 'center'], ['flex-end', 'flex-end']], st.ai, (v) => { st.ai = v; draw(); })),
    field('gap', rangeEl(0, 32, 2, st.gap, (v) => { st.gap = +v; draw(); })));
  draw();
  return h('div', { class: 'demo-flex' }, ui, box, css);
};

/* ---- getRange (1-origin) vs values (0-origin) ---- */
DEMOS.range = () => {
  const head = ['日付', '感想', '記入者'];
  const rows = [['12/03', '発表が楽しい', 'mika'], ['12/10', 'グラフが難しい', 'ken'], ['12/17', '分数が分かった', 'mika']];
  const all = [head, ...rows];
  const info = h('div', { class: 'range-info' });
  const colL = ['A', 'B', 'C'];
  function show(r, c) {
    info.replaceChildren(
      codeBlock(`sheet.getRange(${r}, ${c}).getValue()  // 1 始まり、A1 では ${colL[c - 1]}${r}`),
      codeBlock(`values[${r - 1}][${c - 1}]               // 0 始まり → ${JSON.stringify(all[r - 1][c - 1])}`));
  }
  const tbl = h('table', { class: 'sheet' },
    h('thead', {}, h('tr', {}, h('th', {}), colL.map((l) => h('th', { text: l })))),
    h('tbody', {}, all.map((row, ri) => h('tr', {}, h('th', { text: ri + 1 }), row.map((v, ci) =>
      h('td', { tabindex: 0, class: ri === 0 ? 'hd' : '', text: v, onmouseenter: () => show(ri + 1, ci + 1), onfocus: () => show(ri + 1, ci + 1), onclick: () => show(ri + 1, ci + 1) }))))));
  show(2, 2);
  return h('div', { class: 'demo-range' }, h('p', { class: 'stepnote', text: 'セルにカーソルを重ねる（またはクリック）と、2通りの指定方法が見られます。' }), h('div', { class: 'scrollx' }, tbl), info);
};
