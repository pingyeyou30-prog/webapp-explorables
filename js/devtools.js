'use strict';
/* devtools.js: a pretend DevTools. Shows what a visitor can read in the browser for a bad design and a good one.
   Lines are [text, leak]; leak lines are drawn in red. Everything here is fictional sample data. */

function leakBlock(lines, label) {
  const pre = h('pre', { class: 'code leakcode' }, lines.map(([t, leak]) => h('span', { class: 'll' + (leak ? ' leak' : '') }, h('code', { html: highlight(t) || '&nbsp;' }))));
  return label ? h('figure', { class: 'codefig' }, h('figcaption', { text: label }), pre) : pre;
}

const DT_TABS = ['Elements', 'Sources', 'Network', 'Application'];
const DT_SCENES = {
  quiz: {
    name: 'クイズの答え',
    page: ['Q1. 日本で一番高い山は？', '○ 富士山　○ 北岳', '［答え合わせ］'],
    bad: {
      Elements: [['<form id="q1">', 0], ['  <input type="radio" value="富士山" data-correct="true">', 1], ['  <input type="radio" value="北岳">', 0], ['</form>', 0]],
      Sources: [['const quiz = [{', 0], ['  q: "日本で一番高い山は？",', 0], ['  choices: ["富士山", "北岳"],', 0], ['  answer: "富士山"   // ← 正解', 1], ['}];', 0], ['function check(c) { return c === quiz[0].answer; }', 0]],
      Network: [['← 応答  getQuiz()', 0], ['[{"q":"日本で一番高い山は？","choices":["富士山","北岳"],"answer":"富士山"}]', 1]],
      Application: [['localStorage.score = "0"', 0]],
      found: ['正解が、HTML・JavaScript・通信の3か所に、そのまま入っている', '答え合わせの前に、全問の正解が読める'],
      server: null,
    },
    good: {
      Elements: [['<form id="q1">', 0], ['  <input type="radio" value="富士山">', 0], ['  <input type="radio" value="北岳">', 0], ['</form>', 0]],
      Sources: [['google.script.run', 0], ['  .withSuccessHandler(showResult)', 0], ['  .checkAnswer(1, choice);   // 回答を送るだけ', 0]],
      Network: [['→ 要求  checkAnswer(1, "富士山")', 0], ['← 応答  {"correct":true}', 0]],
      Application: [['localStorage.score = "0"', 0]],
      found: ['見えるのは、問題文・選択肢・自分が送った回答だけ', '正解の一覧は、ブラウザのどこにも届いていない'],
      server: [['function checkAnswer(id, choice) {', 0], ['  const answers = JSON.parse(PropertiesService', 0], ['    .getScriptProperties().getProperty("ANSWERS"));', 0], ['  return { correct: choice === answers[id] };', 0], ['}', 0]],
      caveat: '残る課題：全部の選択肢を順に送る「総当たり」は、この形でも可能です。回答の回数や間隔を制限し、1問につき1回だけ答えられるようにします。',
    },
  },
  pii: {
    name: '個人情報',
    page: ['授業ログ', '12/03 発表が楽しい', '12/10 グラフが難しい'],
    bad: {
      Elements: [['<ul id="list">', 0], ['  <li data-user="ken@school.example">12/10 グラフが難しい</li>', 1], ['</ul>', 0], ['<input type="hidden" id="me" value="mika@school.example">', 1]],
      Sources: [['google.script.run.saveLog({', 0], ['  date, note,', 0], ['  user: document.getElementById("me").value', 1], ['});   // 記入者を、ブラウザが決めている', 0]],
      Network: [['← 応答  getLogs()', 0], ['[{"date":"12/03","note":"発表が楽しい","user":"mika@school.example"},', 1], [' {"date":"12/10","note":"グラフが難しい","user":"ken@school.example"}]', 1]],
      Application: [['localStorage.profile = {"name":"みか","email":"mika@school.example","class":"2-A"}', 1]],
      found: ['画面に出ていない、他人のメールアドレスが、通信に入っている', '`user` をブラウザが送るので、書き換えて他人になりすませる', 'プロフィールを localStorage に置くと、端末を使う他の人にも見える'],
      server: null,
    },
    good: {
      Elements: [['<ul id="list">', 0], ['  <li>12/10 グラフが難しい</li>', 0], ['</ul>', 0]],
      Sources: [['google.script.run.saveLog({', 0], ['  date, note', 0], ['});   // 記入者は送らない', 0]],
      Network: [['← 応答  getLogs()', 0], ['[{"date":"12/03","note":"発表が楽しい"},', 0], [' {"date":"12/10","note":"グラフが難しい"}]', 0]],
      Application: [['localStorage.draft = "感想の下書き"', 0]],
      found: ['通信にも、他人のメールアドレスは含まれない', '記入者は、サーバーが決めるので、なりすませない'],
      server: [['function getLogs() {', 0], ['  return rows.map((r) => ({ date: r[0], note: r[1] }));', 0], ['}', 0], ['function saveLog(entry) {', 0], ['  const email = Session.getActiveUser().getEmail();', 0], ['  sheet.appendRow([entry.date, entry.note, email]);', 0], ['}', 0]],
      caveat: '自分の記録に、自分のメールアドレスを見せたいなど、必要なときは、その人本人の分だけを返します。',
    },
  },
  key: {
    name: 'API キー',
    page: ['授業日が祝日か調べる', '12/24 →［調べる］', '結果：祝日ではない'],
    bad: {
      Elements: [['<!-- TODO: 公開前に API キーを消す -->', 1], ['<script src="app.js"></script>', 0]],
      Sources: [['const API_KEY = "sk-live-EXAMPLE-0000";   // ← 直書き', 1], ['fetch("https://api.example.com/holiday?date=12/24&key=" + API_KEY)', 1]],
      Network: [['→ 要求  GET https://api.example.com/holiday?date=12/24&key=sk-live-EXAMPLE-0000', 1], ['← 応答  {"holiday":false}', 0]],
      Application: [['（特になし）', 0]],
      found: ['キーが、JavaScript・コメント・通信の URL に、そのまま出ている', '公開リポジトリに載せると、履歴にも残る', '盗まれたキーは、持ち主の代わりに使われる（課金・利用上限の消費）'],
      server: null,
    },
    good: {
      Elements: [['<script src="app.js"></script>', 0]],
      Sources: [['google.script.run', 0], ['  .withSuccessHandler(show)', 0], ['  .isHoliday("12/24");   // キーは、ブラウザに無い', 0]],
      Network: [['→ 要求  isHoliday("12/24")', 0], ['← 応答  {"holiday":false}', 0]],
      Application: [['（特になし）', 0]],
      found: ['キーは、ブラウザのどこにも届いていない', '外部 API を呼ぶのは、サーバーだけ'],
      server: [['function isHoliday(date) {', 0], ['  const key = PropertiesService.getScriptProperties().getProperty("API_KEY");', 0], ['  const url = `https://api.example.com/holiday?date=${date}&key=${key}`;', 0], ['  return { holiday: JSON.parse(UrlFetchApp.fetch(url).getContentText()).holiday };', 0], ['}', 0]],
      caveat: 'ブラウザから直接使う前提のキー（地図の表示用など）は、使える Web サイトや API の種類を、発行元の設定で制限します。漏れたら、すぐに失効して、作り直します。',
    },
  },
};

function DevToolsSim() {
  const st = { scene: 'quiz', design: 'bad', tab: 'Elements' };
  const root = h('div', { class: 'dtsim' });
  function draw() {
    const sc = DT_SCENES[st.scene], d = sc[st.design], bad = st.design === 'bad';
    const seg = (items, key) => h('div', { class: 'seg sm', role: 'group' }, items.map(([v, t]) => h('button', { type: 'button', 'aria-pressed': st[key] === v, text: t, onclick: () => { st[key] = v; draw(); } })));
    const tabs = h('div', { class: 'dt-tabs', role: 'tablist' }, DT_TABS.map((t) => {
      const has = d[t].some((l) => l[1]);
      return h('button', { type: 'button', role: 'tab', 'aria-selected': st.tab === t, class: has ? 'has' : '', title: has ? '漏れているものがあります' : '', onclick: () => { st.tab = t; draw(); } }, t, has ? h('i', { text: '●' }) : null);
    }));
    root.replaceChildren(
      h('div', { class: 'dt-top' }, seg(Object.entries(DT_SCENES).map(([k, v]) => [k, v.name]), 'scene'), seg([['bad', '悪い例：ブラウザに全部送る'], ['good', '良い例：サーバーで守る']], 'design')),
      h('div', { class: 'dt-grid' },
        h('div', { class: 'dt-page' }, h('div', { class: 'dt-cap', text: '利用者の画面（見た目は、悪い例も良い例も同じ）' }), h('div', { class: 'dt-mock' }, sc.page.map((t, i) => h('div', { class: i === sc.page.length - 1 ? 'dt-fake-btn' : '', text: t })))),
        h('div', { class: 'dt-tools' }, h('div', { class: 'dt-cap', text: '開発者ツール（F12）で、利用者に見えるもの' }), tabs, leakBlock(d[st.tab]))),
      h('div', { class: 'dt-found ' + (bad ? 'bad' : 'good') }, h('b', { text: bad ? '見えてしまうもの' : '見えるもの' }), h('ul', {}, d.found.map((x) => h('li', { html: inline(x) })))),
      bad ? h('p', { class: 'dt-hint', text: '赤い行が、漏れているものです。「良い例」に切り替えて、同じ画面で何が変わるかを見てください。' })
        : h('div', {}, leakBlock(d.server, 'サーバー側のコード（利用者には見えない）'), h('p', { class: 'dt-caveat', html: inline(d.caveat) })));
  }
  draw();
  return root;
}
DEMOS.devtools = () => h('div', {}, h('p', { class: 'stepnote', text: '悪い例と良い例を切り替えて、利用者が見られる内容を比べます。サンプルのデータは、すべて架空です。' }), DevToolsSim());

/* "通信" tab of the small window: the last request and response, with leaks marked */
function netView(win) {
  const L = win.lastOp, secure = WX.state.secure !== false;
  const toggle = h('div', { class: 'seg sm' }, [[true, '良い例'], [false, '悪い例']].map(([v, t]) => h('button', { type: 'button', 'aria-pressed': secure === v, text: t, onclick: () => { WX.state.secure = v; win.draw(); Live.designNote(v); } })));
  const head = h('div', { class: 'nethead' }, h('span', { text: '設計：' }), toggle);
  if (!L) return h('div', { class: 'design' }, head, h('p', { class: 'dw-note', text: 'まだ通信していません。「画面」タブで、「一覧を更新」か「保存」を押してください。' }));
  const gas = WX.state.mode === 'gas', mail = 'mika@school.example', row = (x, leak) => [`{"date":"${x.d}","note":"${x.n}"${leak ? `,"user":"${x.u || mail}"` : ''}}`, leak];
  const req = [], res = [];
  if (L.op === 'read') req.push([gas ? 'google.script.run.getLogs()' : 'GET /api/logs', 0]);
  else {
    req.push([gas ? 'google.script.run.saveLog(entry)' : 'POST /api/logs', 0]);
    req.push([`{"date":"${L.date}","note":"${L.note}"${secure ? '' : `,"user":"${mail}"`}}`, !secure && L.note ? 1 : 0]);
    if (!secure) req[1][1] = 1;
  }
  if (L.ui == null) res.push(['（応答を待っています…）', 0]);
  else if (L.ui === 'ok-list') {
    res.push(['[', 0]);
    Sim.logs.forEach((x, i) => {
      const end = i < Sim.logs.length - 1 ? ',' : '';
      if (secure) res.push([`  {"date":"${x.d}","note":"${x.n}"}${end}`, 0]);
      else { res.push([`  {"date":"${x.d}","note":"${x.n}",`, 0]); res.push([`   "user":"${x.u || mail}"}${end}`, 1]); }
    });
    res.push([']', 0]);
  } else if (L.ui === 'ok-added') res.push(secure ? ['{"ok":true}', 0] : ['{"ok":true,"row":["' + L.date + '","' + L.note + '","' + mail + '"],"sheetId":"1AbC-EXAMPLE"}', 1]);
  else res.push(secure ? [`{"error":"${L.ui === 'err-400' ? '感想を入力してください' : '登録メンバーではありません'}"}`, 0] : [`{"error":"…","detail":"Error at saveLog (Code.gs:12) sheet 1AbC-EXAMPLE"}`, 1]);
  const leaks = [...req, ...res].some((l) => l[1]);
  return h('div', { class: 'design' }, head,
    leakBlock(req, '→ 要求（ブラウザ → サーバー）'), leakBlock(res, '← 応答（サーバー → ブラウザ）'),
    h('p', { class: 'dw-note ' + (leaks ? 'warn' : 'ok'), text: leaks ? '赤い行は、画面に出ていないのに、通信に入っているものです。他人のメールアドレス、ブラウザが決めた記入者、シートの ID などが、開発者ツールで読めます。' : '通信に入っているのは、画面に必要な項目だけです。' }));
}
