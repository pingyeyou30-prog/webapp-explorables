'use strict';
/* map.js: the overview map. One SVG, a request that travels through it, and zoom into any zone.
   Running example: a fictional app "授業ログ" where registered members of one domain record a lesson date and a short note. */

const MAP = {
  W: 1000, H: 560,
  zones: {
    browser: { x: 20, y: 40, w: 240, h: 480 },
    access: { x: 285, y: 40, w: 100, h: 480 },
    server: { x: 410, y: 40, w: 290, h: 480 },
    temp: { x: 725, y: 40, w: 255, h: 225 },
    store: { x: 725, y: 295, w: 255, h: 225 },
  },
};

/* t: text per mode. First entry is the label, the rest are small lines. c: concept opened on click. */
const NODES = [
  { id: 'b-js', zone: 'browser', x: 40, y: 96, w: 200, h: 56, t: { gas: ['JavaScript', 'google.script.run で送る'], ext: ['JavaScript', 'fetch() で送る'] }, c: 'gsr' },
  { id: 'b-html', zone: 'browser', x: 40, y: 164, w: 200, h: 44, t: { gas: ['HTML', '骨組み（構造）'], ext: ['HTML', '骨組み（構造）'] }, c: 'html' },
  { id: 'b-css', zone: 'browser', x: 40, y: 218, w: 200, h: 44, t: { gas: ['CSS', '見た目（スタイル）'], ext: ['CSS', '見た目（スタイル）'] }, c: 'css-box' },
  { id: 'b-dom', zone: 'browser', x: 40, y: 278, w: 200, h: 222, t: { gas: ['画面（DOM）', '授業ログの一覧と入力欄'], ext: ['画面（DOM）', '授業ログの一覧と入力欄'] }, c: 'dom-event', custom: 'dom' },

  { id: 'a-domain', zone: 'access', x: 297, y: 95, w: 76, h: 100, gate: true, t: { gas: ['ドメイン', '組織の', '人だけ'], ext: ['許可', 'リスト', 'IP・Origin'] }, c: { gas: 'domain', ext: 'session' } },
  { id: 'a-auth', zone: 'access', x: 297, y: 210, w: 76, h: 100, gate: true, t: { gas: ['認証', 'Google の', 'アカウント'], ext: ['認証', 'ログイン', 'トークン'] }, c: { gas: 'auth', ext: 'session' } },
  { id: 'a-scope', zone: 'access', x: 297, y: 325, w: 76, h: 100, gate: true, t: { gas: ['認可', '実行ユーザー', 'の権限'], ext: ['認可', 'ロール', 'と権限'] }, c: 'auth' },

  { id: 's-entry', zone: 'server', x: 430, y: 90, w: 250, h: 66, t: { gas: ['入口　サーバー関数', 'getLogs() / saveLog() を実行', '画面の表示は doGet()'], ext: ['入口　ルート', 'GET /logs ・ POST /logs'] }, c: 'entry' },
  { id: 's-logic', zone: 'server', x: 430, y: 175, w: 250, h: 125, t: { gas: ['ロジック', '名簿の確認・入力チェック・整形'], ext: ['ロジック', '名簿の確認・入力チェック・整形'] }, custom: 'logic' },
  { id: 's-resp', zone: 'server', x: 430, y: 315, w: 250, h: 50, t: { gas: ['レスポンス', 'JSON / HTML を返す'], ext: ['レスポンス', 'JSON / HTML を返す'] }, c: 'api' },
  { id: 's-api', zone: 'server', x: 430, y: 378, w: 250, h: 50, t: { gas: ['UrlFetchApp', '外部 API を呼ぶ（任意）'], ext: ['HTTP クライアント', '外部 API を呼ぶ（任意）'] }, c: 'urlfetch' },
  { id: 's-host', zone: 'server', x: 430, y: 442, w: 250, h: 62, t: { gas: ['コンテナバインド', 'スプレッドシートの中で動く'], ext: ['外部サーバー', '常時稼働・自前で運用'] }, c: { gas: 'container', ext: 'external' } },

  { id: 't-var', zone: 'temp', x: 745, y: 92, w: 215, h: 46, t: { gas: ['変数', '実行中だけ（終われば消える）'], ext: ['メモリ', 'プロセスが動いている間だけ'] }, c: 'memory' },
  { id: 't-cache', zone: 'temp', x: 745, y: 148, w: 215, h: 46, t: { gas: ['キャッシュ', '一覧を10分ためておく'], ext: ['キャッシュ', 'Redis など・一覧をためる'] }, c: 'cache' },
  { id: 't-props', zone: 'temp', x: 745, y: 204, w: 215, h: 46, t: { gas: ['プロパティ', '登録メンバーの名簿・設定'], ext: ['設定・環境変数', '名簿やキーを保管'] }, c: 'properties' },

  { id: 'p-sheet', zone: 'store', x: 745, y: 346, w: 215, h: 94, t: { gas: ['スプレッドシート', '日付・感想・記入者を1行で'], ext: ['データベース', 'logs テーブルに1行で'] }, c: { gas: 'range', ext: 'database' }, custom: 'sheet' },
  { id: 'p-ext', zone: 'store', x: 745, y: 452, w: 215, h: 52, t: { gas: ['Drive・外部 DB', 'ファイル、JDBC 接続'], ext: ['ファイル保管', '画像など大きなもの'] }, c: 'database' },
];
const conceptOf = (n, mode) => (typeof n.c === 'string' ? n.c : n.c[mode]);

const DOM_ROWS = ['12/03 発表が楽しい', '12/10 グラフが難しい', '12/17 分数が分かった'];
const DOM_ROWS_ADDED = ['12/24 今日の感想', '12/03 発表が楽しい', '12/10 グラフが難しい'];

/* ---- the request's journey ---- */
const LOGIC = [620, 215];
const rt = (p) => p.concat(p.slice(0, -1).reverse()); // round trip along a path
const TO_ROSTER = [LOGIC, [708, 215], [708, 227], [800, 227]];
const TO_CACHE = [LOGIC, [708, 215], [708, 171], [800, 171]];
const TO_SHEET = [LOGIC, [620, 285], [708, 285], [708, 393], [800, 393]];
const TO_BROWSER = [LOGIC, [555, 215], [555, 340], [430, 340], [250, 340], [140, 340]];

function buildSteps(st) {
  const g = st.mode === 'gas';
  const T = (a, b) => (g ? a : b);
  const write = st.op === 'write';
  const S = [];
  const btnX = write ? 184 : 96;

  S.push({ title: write ? '「保存」ボタンを押す' : '「一覧を更新」ボタンを押す', path: [[btnX, 456], [250, 456], [250, 121]], hl: ['b-dom', 'b-js'], label: 'click', cs: ['dom-event'],
    text: write
      ? '登録メンバーが、日付と感想を入力して「保存」を押しました。ブラウザが「クリック」というイベントを検知し、登録しておいた JavaScript の処理を呼びます。'
      : '登録メンバーが「一覧を更新」を押しました。ブラウザが「クリック」というイベントを検知し、登録しておいた JavaScript の処理を呼びます。' });
  S.push({ title: 'サーバーへ依頼を送る', path: [[250, 121], [335, 121]], hl: ['b-js'], label: write ? T('saveLog(entry)', 'POST /logs') : T('getLogs()', 'GET /logs'), cs: ['gsr', 'api'],
    text: write
      ? T('`google.script.run.saveLog(entry)` で、日付と感想をサーバーの関数へ渡します。結果は後から届くので、ブラウザは待たずに他の処理を続けられます。',
        '`fetch("/api/logs", { method: "POST", body: JSON.stringify(entry) })` で、日付と感想を JSON にして送ります。')
      : T('`google.script.run.getLogs()` で、サーバーの関数を呼び出します。結果は後から届くので、ブラウザは待たずに他の処理を続けられます。',
        '`fetch("/api/logs")` で HTTP リクエストを送ります。メソッドと URL、ヘッダを付けた「手紙」がネットワークを渡ります。') });

  if (st.who === 'outsider') {
    S.push({ title: '入口のゲートで拒否される', path: [[335, 121], [335, 121]], hl: ['a-domain', 'a-auth'], bad: ['a-domain'], label: '403', cs: ['domain', 'public'],
      text: T('アクセスした人は、**組織（ドメイン）の外**のアカウントです。公開範囲が「ドメイン内のみ」なので、Google が入口で拒否します。サーバーのコードは1行も動きません。',
        '許可リストに無い相手と判断し、サーバーが 403 を返します。拒否の仕組みも、自分で実装するものです。') });
    S.push({ title: '拒否がブラウザへ返る', path: [[335, 121], [270, 121], [250, 121]], hl: ['b-js'], label: '403', cs: ['api', 'auth'], end: true,
      text: 'エラーがブラウザに戻って、旅は終わりです。シートにも触れていません。「アクセスする人」を切り替えると、通る場合と見比べられます。' });
    return S;
  }
  S.push({ title: '入口のゲートを通る', path: [[335, 121], [335, 121]], hl: ['a-domain', 'a-auth'], label: '通過', cs: ['domain', 'auth'],
    text: T('Google が、アクセスした人のアカウントを確認します。組織のアカウントなので、入口は通過です。この時点で「誰が来たか」が分かります。ただし、通れたのは「組織の誰か」です。',
      'サーバーが、許可リストとログイン情報（トークンなど）を確認します。通過すると、誰からの依頼かが分かります。') });
  S.push({ title: 'サーバーの関数が動く', path: [[335, 121], [430, 121], [555, 121]], hl: ['s-entry'], label: T(write ? 'saveLog()' : 'getLogs()', 'ルート'), cs: ['entry', 'function'],
    text: T(`公開された関数 \`${write ? 'saveLog' : 'getLogs'}()\` が実行されます。ページを最初に開いたときだけ \`doGet()\` が動き、HTML を返していました。`,
      `ルート（${write ? 'POST' : 'GET'} /logs）に対応する関数が呼ばれます。`) });
  S.push({ title: '誰からの依頼かを取り出す', path: [[555, 121], [555, 215], LOGIC], hl: ['s-logic', 't-var'], label: 'email', cs: ['const', 'auth'],
    text: T('関数の中で、`const email = Session.getActiveUser().getEmail()` として、依頼した人のメールアドレスを変数に入れます。この変数は、実行が終わると消えます。',
      'リクエストに付いたトークンを検証して、依頼した人のメールアドレスを取り出し、変数に入れます。') });
  const registered = st.who === 'member';
  S.push({ title: '登録メンバーか名簿で確認', path: rt(TO_ROSTER), hl: ['t-props', 's-logic'], bad: registered ? [] : ['t-props'], label: '名簿に載ってる？', cs: ['properties', 'if'],
    text: registered
      ? T('名簿（登録メンバーのメールアドレス）はプロパティに置いてあります。`if (!members.includes(email))` で確かめると、名簿にありました。「特定のユーザーだけ」に絞るのは、この確認です。',
        '名簿は設定（環境変数やデータベース）に置いてあります。メールアドレスが載っているので、先へ進みます。')
      : '組織のアカウントなので入口は通れましたが、名簿に載っていません。ドメイン制限は「組織の人」までしか絞れません。「特定のユーザー」に絞るのは、アプリ側の `if` の役目です。' });
  if (!registered) {
    S.push({ title: 'アプリが拒否する', path: TO_BROWSER, hl: ['s-logic', 'b-dom'], bad: ['s-logic'], label: '403', cs: ['api', 'if', 'auth'], end: true,
      text: '「登録メンバーではありません」という 403 を返して終わりです。シートには何も書かれていません。入口（ドメイン）と名簿（アプリ）は、別々の関門です。' });
    return S;
  }

  if (write) {
    if (st.input === 'bad') {
      S.push({ title: '入力を確かめる（不正）', path: [LOGIC, LOGIC], hl: ['s-logic'], bad: ['s-logic'], label: 'if (!note)', cs: ['if'],
        text: '`if (!entry.note || entry.note.length > 200)` で確かめると、感想が空です。ブラウザ側でも入力を確認しますが、ブラウザは書き換えられるため、サーバー側の確認は省けません。' });
      S.push({ title: '400 エラーが返る', path: TO_BROWSER, hl: ['s-logic', 'b-dom'], label: '400', cs: ['api', 'if'], end: true,
        text: '「感想を入力してください」という 400（依頼の誤り）を返して終わりです。シートには何も書かれていません。「入力内容」を「正しい」に戻すと、先へ進みます。' });
      return S;
    }
    S.push({ title: '入力を確かめる', path: [LOGIC, LOGIC], hl: ['s-logic'], label: 'if (…)', cs: ['if', 'const'],
      text: '`if` で、日付が入っているか、感想が1〜200文字かを確かめます。問題ないので先へ進みます。ブラウザ側でも確認しますが、サーバー側の確認は省けません。' });
    S.push({ title: T('シートに1行追加する', 'データベースに保存する'), path: rt(TO_SHEET), hl: ['p-sheet', 'a-scope', 's-logic'], label: T('appendRow', 'INSERT'), cs: T(['range', 'lock', 'auth'], ['database', 'auth']),
      text: T('`LockService` で、同時に書く人を順番待ちにします。そのうえで `appendRow([日付, 感想, email])` で最終行に追加します。この行が、シートに残る本来のデータです（永続保管）。実行ユーザーの権限で書き込みます。',
        '`INSERT INTO logs (date, note, user) VALUES (…)` で保存します。複数人が同時に書いても、データベースが矛盾なく処理します。') });
    S.push({ title: '古い一覧のキャッシュを捨てる', path: rt(TO_CACHE), hl: ['t-cache'], label: T('remove("logs")', 'DEL logs'), cs: ['cache'],
      text: '一覧のキャッシュは古くなったので、`cache.remove("logs")` で捨てます。捨てないと、次に一覧を見る人に、追加前の一覧が最大10分間出てしまいます。' });
    S.push({ title: 'レスポンスを作る', path: [LOGIC, [555, 215], [555, 340]], hl: ['s-resp'], label: '201', cs: ['api'],
      text: '「保存できました」を、201（作成成功）として返す準備をします。' });
    S.push({ title: '画面へ返る', path: [[555, 340], [430, 340], [250, 340], [140, 340]], hl: ['s-resp', 'b-dom'], label: '201 Created', cs: ['api', 'gsr'],
      text: T('結果がブラウザへ届き、成功時の処理（`withSuccessHandler`）が呼ばれます。', 'レスポンスが届き、`await res.json()` で結果を受け取ります。') });
    S.push({ title: '画面を更新', path: [[140, 340], [140, 340]], hl: ['b-dom', 'b-html', 'b-css'], label: '', dom: 'added', end: true, cs: ['dom-event', 'css-box'],
      text: '新しい感想の行を、DOM に差し込みます。HTML が構造、CSS が見た目、JavaScript が動きを担当します。ここで、記録が保存されて画面にも出た、という結果が見えます。' });
    return S;
  }

  // read flow
  S.push({ title: 'キャッシュを確認', path: rt(TO_CACHE), hl: ['t-cache'], label: st.cacheHit ? '見つかった' : '無い', cs: ['cache', 'if'],
    text: st.cacheHit
      ? T('`CacheService` に、前回作った一覧が残っていました。シートの読み出しを省けます。右上の「キャッシュ」を「無い」にすると、元データを読みに行く道筋が見られます。', 'キャッシュに前回の一覧が残っていました。データベースへの問い合わせを省けます。')
      : T('`CacheService` を見ると、一覧はありませんでした（`if (cached)` が成り立たない）。元のデータを読みに行きます。', 'キャッシュに一覧がありませんでした。元のデータを読みに行きます。') });
  if (!st.cacheHit) {
    S.push({ title: T('シートを読む', 'データベースを検索'), path: rt(TO_SHEET), hl: ['p-sheet', 'a-scope'], label: T('getValues()', 'SELECT'), cs: T(['range', 'auth'], ['database', 'auth']),
      text: T('`getValues()` で、授業ログの全行を二次元配列として読みます。「実行ユーザー」の権限で動くので、権限の設定がここで効きます。シートが永続保管です。', 'SQL で問い合わせます。データベースが、条件に合う行を探してくれます。') });
    S.push({ title: 'キャッシュへ保存', path: rt(TO_CACHE), hl: ['t-cache', 's-logic'], label: T('put 600秒', 'SET EX 600'), cs: ['cache', 'data'],
      text: '次に一覧を見る人を速くするため、配列を JSON 文字列にして、期限付きでキャッシュへ置きます。10分たつと、自動で消えます。' });
  }
  S.push({ title: 'レスポンスを作る', path: [LOGIC, [555, 215], [555, 340]], hl: ['s-resp'], label: 'JSON', cs: ['api', 'data'],
    text: '結果を JSON にまとめ、レスポンスとして返す準備をします。' });
  S.push({ title: '画面へ返る', path: [[555, 340], [430, 340], [250, 340], [140, 340]], hl: ['s-resp', 'b-dom'], label: '200 OK', cs: ['api', 'gsr'],
    text: T('JSON がブラウザへ届き、成功時の処理（`withSuccessHandler`）が呼ばれます。', 'レスポンスが届き、`await res.json()` で配列に戻します。') });
  S.push({ title: '画面を更新', path: [[140, 340], [140, 340]], hl: ['b-dom', 'b-html', 'b-css'], label: '', dom: 'list', end: true, cs: ['dom-event', 'loop', 'css-box'],
    text: '受け取った配列を `for` で回して、一覧の行を作り、画面（DOM）へ差し込みます。HTML が構造、CSS が見た目、JavaScript が動きを担当します。利用者に結果が見えて、旅は終わりです。' });
  return S;
}


/* ---- camera helpers ---- */
const FULL = [0, 20, 1000, 520];
const ZONE_DESC = {
  browser: ['利用者が見て触る画面', '一覧と入力欄が出る'],
  access: ['入口の', '関所'],
  server: ['依頼を受けて処理する', '名簿を確認して保存する'],
  temp: ['しばらく覚えておく', '一覧を10分ためる'],
  store: ['ずっと残しておく', '授業ログのシート'],
};
const LAB_NAMES = { browser: '画面ラボ', access: '通れる？シミュレーター', server: 'GAS と外部サーバーの比較', temp: '保管の寿命ラボ', store: 'シートの読み書き' };
const zoneRect = (id) => { const z = MAP.zones[id]; return [z.x, z.y, z.w, z.h]; };
const zoneCam = (id) => { const z = MAP.zones[id]; return [z.x, z.y, z.w, z.h + 60]; }; // extra room at the bottom for the lab button
const nodeRect = (id) => { const n = NODES.find((x) => x.id === id); return [n.x, n.y, n.w, n.h]; };
function focusRect(step) {
  const pts = [];
  step.path.forEach((p) => pts.push(p));
  (step.hl || []).forEach((id) => { const [x, y, w, hh] = nodeRect(id); pts.push([x, y], [x + w, y + hh]); });
  let x0 = Math.min(...pts.map((p) => p[0])), x1 = Math.max(...pts.map((p) => p[0]));
  let y0 = Math.min(...pts.map((p) => p[1])), y1 = Math.max(...pts.map((p) => p[1]));
  const pad = 60; x0 -= pad; x1 += pad; y0 -= pad; y1 += pad;
  const minW = 560, minH = 300;
  if (x1 - x0 < minW) { const c = (x0 + x1) / 2; x0 = c - minW / 2; x1 = c + minW / 2; }
  if (y1 - y0 < minH) { const c = (y0 + y1) / 2; y0 = c - minH / 2; y1 = c + minH / 2; }
  return [x0, y0, x1 - x0, y1 - y0];
}

const Overview = {
  svg: null, wrap: null, vb: FULL.slice(), cam: null, raf: 0, raf2: 0, texts: {}, sel: null, freeZone: null, labZone: null, ro: null,

  /* ---------- camera ---------- */
  aspect() { const r = this.wrap.getBoundingClientRect(); return r.width > 0 && r.height > 0 ? r.width / r.height : 1.8; },
  fit(rect, pad) {
    let [x, y, w, hh] = rect;
    x -= pad; y -= pad; w += pad * 2; hh += pad * 2;
    const a = this.aspect();
    if (w / hh < a) { const nw = hh * a; x -= (nw - w) / 2; w = nw; } else { const nh = w / a; y -= (nh - hh) / 2; hh = nh; }
    return [x, y, w, hh];
  },
  setVB(v) { this.vb = v; this.svg.setAttribute('viewBox', v.map((n) => Math.round(n * 100) / 100).join(' ')); },
  flyTo(rect, pad, ms) {
    this.manual = false;
    this.cam = { rect, pad };
    const to = this.fit(rect, pad);
    cancelAnimationFrame(this.raf2);
    if (!ms || reduced()) { this.setVB(to); return Promise.resolve(); }
    const from = this.vb.slice(), t0 = performance.now();
    const ease = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
    const fc = [from[0] + from[2] / 2, from[1] + from[3] / 2], tc = [to[0] + to[2] / 2, to[1] + to[3] / 2];
    return new Promise((res) => {
      const tick = (t) => {
        const p = Math.min(1, (t - t0) / ms), e = ease(p);
        const w = from[2] * Math.pow(to[2] / from[2], e), hh = w / (to[2] / to[3]);  // zoom is geometric, so it feels even
        const cx = fc[0] + (tc[0] - fc[0]) * e, cy = fc[1] + (tc[1] - fc[1]) * e;
        this.setVB([cx - w / 2, cy - hh / 2, w, hh]);
        if (p < 1) this.raf2 = requestAnimationFrame(tick); else res();
      };
      this.raf2 = requestAnimationFrame(tick);
    });
  },
  /* Automatic camera moves (guide steps, live journeys) respect a manual zoom / pan:
     while the part we want to show is still inside the window, the camera stays where the visitor put it. */
  boundsOfIds(ids, extra) {
    const pts = (extra || []).slice();
    ids.forEach((id) => { const [x, y, w, hh] = nodeRect(id); pts.push([x, y], [x + w, y + hh]); });
    const x0 = Math.min(...pts.map((p) => p[0])), x1 = Math.max(...pts.map((p) => p[0]));
    const y0 = Math.min(...pts.map((p) => p[1])), y1 = Math.max(...pts.map((p) => p[1]));
    return [x0 - 12, y0 - 12, x1 - x0 + 24, y1 - y0 + 24];
  },
  inView(b) {
    const [x, y, w, hh] = this.vb, m = Math.min(w, hh) * 0.02;
    return b[0] >= x + m && b[1] >= y + m && b[0] + b[2] <= x + w - m && b[1] + b[3] <= y + hh - m;
  },
  autoCam(rect, pad, ms, bounds) {
    if (this.manual && this.inView(bounds)) return Promise.resolve();
    return this.flyTo(rect, pad, ms);
  },
  setLOD(lod, zone) {
    this.svg.dataset.lod = String(lod);
    this.svg.querySelectorAll('.zone').forEach((z) => z.classList.toggle('dim', !!zone && !z.classList.contains('z-' + zone)));
    this.svg.querySelectorAll('.node').forEach((n) => n.classList.toggle('hide', !!zone && !n.classList.contains('z-' + zone)));
  },

  /* ---------- build ---------- */
  render(root, from) {
    const st = WX.state;
    this.texts = {}; this.sel = null; this.freeZone = null; this.labZone = null;

    const svg = s('svg', { class: 'map', viewBox: FULL.join(' '), preserveAspectRatio: 'xMidYMid meet', role: 'group', 'data-lod': '0', 'aria-label': 'Web アプリの全体地図。ブラウザ、アクセス制御、サーバー、一時保管、永続保管の5つの領域があります。' });
    svg.append(s('defs', {}, s('marker', { id: 'ah', viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse' }, s('path', { d: 'M0 0 L10 5 L0 10 z', fill: 'currentColor' }))));
    this.svg = svg;

    Object.entries(MAP.zones).forEach(([id, z]) => {
      const meta = WX.zones[id], narrow = z.w < 120;
      const g = s('g', { class: `zone z-${id}`, tabindex: 0, role: 'button', 'aria-label': `${meta.label}の部屋にズームインする`, 'data-zone': id });
      g.append(s('rect', { class: 'zbox', x: z.x, y: z.y, width: z.w, height: z.h, rx: 14 }));
      if (narrow) {
        g.append(s('text', { class: 'ztitle sm', x: z.x + 12, y: z.y + 26, text: 'アクセス' }), s('text', { class: 'ztitle sm', x: z.x + 12, y: z.y + 45, text: '制御' }));
      } else {
        g.append(s('text', { class: 'ztitle', x: z.x + 14, y: z.y + 27, text: meta.label }), s('text', { class: 'zsub', x: z.x + 14, y: z.y + 43, text: meta.sub }));
      }
      const cx = z.x + z.w / 2, cy = z.y + z.h / 2 - 8;
      g.append(s('g', { class: 'zdesc' }, ZONE_DESC[id].map((t, i) => s('text', { class: i ? 'zd2' : 'zd1', x: cx, y: cy + i * 28, 'text-anchor': 'middle', text: t }))));
      g.append(s('g', { class: 'zicon', transform: `translate(${z.x + z.w - 26} ${z.y + 10})` }, s('circle', { cx: 7, cy: 7, r: 5.5 }), s('line', { x1: 11, y1: 11, x2: 16, y2: 16 })));
      const go = () => this.zoomToZone(id);
      g.addEventListener('click', go);
      g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
      svg.append(g);
    });

    const pipe = (d, cls) => s('path', { class: 'pipe ' + (cls || ''), d, 'marker-end': cls === 'arrow' ? 'url(#ah)' : null });
    svg.append(
      pipe('M240 121 L430 121', 'arrow'), pipe('M430 340 L240 340', 'arrow'),
      pipe('M555 156 L555 175'), pipe('M555 300 L555 315'),
      pipe('M680 215 L708 215'), pipe('M708 115 L708 227'), pipe('M708 115 L745 115'), pipe('M708 171 L745 171'), pipe('M708 227 L745 227'),
      pipe('M680 285 L708 285 L708 478'), pipe('M708 393 L745 393'), pipe('M708 478 L745 478'));
    NODES.forEach((n) => svg.append(this.nodeEl(n)));

    const lab = s('text', { class: 'plabel-t', x: 0, y: 0, text: '' });
    const labBg = s('rect', { class: 'plabel-bg', rx: 6 });
    this.packet = s('g', { class: 'packet', 'aria-hidden': 'true', visibility: 'hidden' }, s('circle', { class: 'ring', r: 14 }), s('circle', { class: 'dot', r: 7 }), s('g', { class: 'plabel' }, labBg, lab));
    this.plab = lab; this.plabBg = labBg;
    svg.append(this.packet);

    /* ---- overlays on the canvas ---- */
    this.zoomBtn = h('button', { class: 'btn sm cvbtn zoomout', type: 'button', hidden: true, text: '↑ ズームアウト', onclick: () => this.zoomOut() });
    this.labBtn = h('button', { class: 'btn primary cvbtn labbtn', type: 'button', hidden: true, onclick: () => this.openLab(this.labZone) });
    const mc = (t, label, fn) => h('button', { class: 'btn sm mc', type: 'button', 'aria-label': label, title: label, text: t, onclick: fn });
    this.mapctl = h('div', { class: 'mapctl' }, mc('＋', '地図を拡大', () => this.zoomBy(1.4)), mc('－', '地図を縮小', () => this.zoomBy(1 / 1.4)), mc('元の位置', 'ガイドの位置に戻す', () => this.applyHome()));
    this.hint = h('div', { class: 'cvhint', text: 'ドラッグで移動 ・ Ctrl（⌘）+ホイールで拡大縮小' });
    this.wrap = h('div', { class: 'canvas' }, svg, this.zoomBtn, this.labBtn, this.mapctl, this.hint);
    this.attachPanZoom();
    DomWin.mount(this.wrap);
    Live.mountCap(this.wrap);

    const guide = Tour.mount();
    root.replaceChildren(h('div', { class: 'ov' }, guide, this.wrap));

    this.applyMode();
    if (this.ro) this.ro.disconnect();
    this.ro = new ResizeObserver(() => { if (this.cam) { cancelAnimationFrame(this.raf2); this.setVB(this.fit(this.cam.rect, this.cam.pad)); } });
    this.ro.observe(this.wrap);
    WX.addStageCleanup(() => { this.ro && this.ro.disconnect(); this.stopMotion(); Tour.stop(true); });

    // start from the zone we came back from, then fly to where the guide wants us
    if (from && MAP.zones[from]) { this.setLOD(1, from); this.cam = { rect: zoneRect(from), pad: 24 }; this.setVB(this.fit(zoneRect(from), 24)); }
    else { this.cam = { rect: FULL, pad: 10 }; this.setVB(this.fit(FULL, 10)); }
    Tour.start(!!from);
    if (!WX.state.welcomed && !from) Tour.showWelcome();
  },

  stopMotion() { cancelAnimationFrame(this.raf); cancelAnimationFrame(this.raf2); },

  /* ---------- drag to pan, wheel / buttons to zoom ---------- */
  attachPanZoom() {
    const svg = this.svg; let d = null;
    const scale = () => { const r = svg.getBoundingClientRect(); return Math.max(this.vb[2] / r.width, this.vb[3] / r.height); };
    svg.addEventListener('pointerdown', (e) => { if (e.button !== 0) return; d = { x: e.clientX, y: e.clientY, vb: this.vb.slice(), moved: false, id: e.pointerId, k: scale() }; });
    svg.addEventListener('pointermove', (e) => {
      if (!d) return;
      const dx = e.clientX - d.x, dy = e.clientY - d.y;
      if (!d.moved) { if (Math.hypot(dx, dy) < 6) return; d.moved = true; try { svg.setPointerCapture(d.id); } catch (err) { /* ignore */ } svg.classList.add('panning'); cancelAnimationFrame(this.raf2); }
      this.setVB([d.vb[0] - dx * d.k, d.vb[1] - dy * d.k, d.vb[2], d.vb[3]]);
    });
    const end = () => {
      if (d && d.moved) { this.manual = true; this.justPanned = true; setTimeout(() => { this.justPanned = false; }, 0); this.cam = { rect: this.vb.slice(), pad: 0 }; svg.classList.remove('panning'); this.autoLOD(); }
      d = null;
    };
    svg.addEventListener('pointerup', end); svg.addEventListener('pointercancel', end);
    svg.addEventListener('click', (e) => { if (this.justPanned) { e.stopPropagation(); e.preventDefault(); } }, true);
    svg.addEventListener('wheel', (e) => { if (!(e.ctrlKey || e.metaKey)) return; e.preventDefault(); this.zoomBy(Math.exp(-e.deltaY * 0.0025), e.clientX, e.clientY); }, { passive: false });
  },
  zoomBy(f, cx, cy) {
    cancelAnimationFrame(this.raf2);
    const r = this.svg.getBoundingClientRect();
    const px = cx == null ? 0.5 : (cx - r.left) / r.width, py = cy == null ? 0.5 : (cy - r.top) / r.height;
    const [x, y, w, hh] = this.vb;
    const nw = Math.max(160, Math.min(2400, w / f)), nh = nw * hh / w;
    this.setVB([x + (w - nw) * px, y + (hh - nh) * py, nw, nh]);
    this.cam = { rect: this.vb.slice(), pad: 0 };
    this.manual = true;
    this.autoLOD();
  },
  /* when the user zooms by hand, reveal the parts once they are big enough to read */
  autoLOD() {
    const lod = this.svg.dataset.lod, w = this.vb[2];
    if (lod === '0' && w < 650) this.setLOD('1');
    else if (lod === '1' && !this.freeZone && !this.sel && w >= 900) this.setLOD('0');
  },

  nodeEl(n) {
    const g = s('g', { class: `node z-${n.zone}${n.gate ? ' gate' : ''}`, id: 'n-' + n.id, tabindex: 0, role: 'button' });
    const refs = { lines: [] };
    this.texts[n.id] = refs;
    g.append(s('rect', { class: 'nbox', x: n.x, y: n.y, width: n.w, height: n.h, rx: 9 }));
    const mid = n.x + n.w / 2;
    const lineCount = Math.max(n.t.gas.length, n.t.ext.length);
    for (let i = 0; i < lineCount; i++) {
      let y, x;
      const cls = i === 0 ? 'nl' : 'ns';
      if (n.gate) { x = mid; y = n.y + 24 + (i === 0 ? 0 : 18 + (i - 1) * 16); }
      else {
        const base = n.h <= 50 ? 20 : 22, step = n.h >= 90 ? 19 : 16;
        x = n.x + 12; y = n.y + base + (i === 0 ? 0 : (n.h <= 50 ? 16 : step) + (i - 1) * 16);
      }
      const t = s('text', { class: cls, x, y, 'text-anchor': n.gate ? 'middle' : 'start' });
      refs.lines.push(t); g.append(t);
    }

    if (n.custom === 'dom') {
      g.append(s('rect', { class: 'mock', x: 52, y: 322, width: 176, height: 98, rx: 6 }));
      this.mockRows = DOM_ROWS.map((name, i) => {
        const r = s('g', { class: 'mockrow' }, s('rect', { x: 60, y: 330 + i * 28, width: 160, height: 22, rx: 4 }), s('text', { x: 66, y: 345 + i * 28, text: name }));
        g.append(r); return r;
      });
      this.mockBtns = [['read', 52, '一覧を更新'], ['write', 144, '保存']].map(([op, x, t]) => {
        const b = s('g', { class: 'mockbtn-g' + (WX.state.op === op ? ' on' : '') }, s('rect', { class: 'mockbtn', x, y: 434, width: 84, height: 44, rx: 8 }), s('text', { class: 'mockbtn-t', x: x + 42, y: 461, 'text-anchor': 'middle', text: t }));
        g.append(b); return b;
      });
    }
    if (n.custom === 'logic') {
      [['const', '定義', 'const'], ['if', '条件', 'if'], ['loop', '繰り返し', 'for']].forEach(([cid, t1, t2], i) => {
        const cx = n.x + 12 + i * 78;
        const ch = s('g', { class: 'chipn', tabindex: 0, role: 'button', 'aria-label': t1 + 'の解説を開く' },
          s('rect', { x: cx, y: n.y + 66, width: 72, height: 46, rx: 8 }),
          s('text', { class: 'ns', x: cx + 36, y: n.y + 84, 'text-anchor': 'middle', text: t1 }),
          s('text', { class: 'mono', x: cx + 36, y: n.y + 102, 'text-anchor': 'middle', text: t2 }));
        const open = (e) => { e.stopPropagation(); Panel.open(cid); };
        ch.addEventListener('click', open);
        ch.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(e); } });
        g.append(ch);
      });
    }
    if (n.custom === 'sheet') {
      const pill = s('g', { class: 'pill' }, s('rect', { x: n.x + 12, y: n.y + 56, width: 172, height: 24, rx: 12 }), s('text', { x: n.x + 98, y: n.y + 72, 'text-anchor': 'middle' }));
      refs.pill = pill.lastChild; g.append(pill);
    }

    const open = () => this.focusNode(n);
    if (n.custom !== 'logic') {
      g.addEventListener('click', open);
      g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
    }
    return g;
  },

  applyMode() {
    const mode = WX.state.mode;
    NODES.forEach((n) => {
      const refs = this.texts[n.id], t = n.t[mode];
      refs.lines.forEach((el, i) => { el.textContent = t[i] || ''; });
      const g = this.svg.querySelector('#n-' + n.id);
      g.setAttribute('aria-label', `${t[0]}：ズームして解説を開く`);
      if (refs.pill) refs.pill.textContent = mode === 'gas' ? 'スクリプトが同居している' : 'ネットワーク越しに接続';
    });
  },

  /* highlight parts on the map without running a journey (typing, changing the design, ...) */
  spot(ids, zone) {
    if (App.view !== 'overview' || !this.svg) return;
    this.sel = null; this.svg.querySelectorAll('.node.sel').forEach((e) => e.classList.remove('sel'));
    this.packet.setAttribute('visibility', 'hidden');
    this.setHot({ hl: ids });
    this.freeZone = zone; this.labZone = zone;
    this.setLOD(1, zone);
    this.autoCam(zoneCam(zone), 24, 750, this.boundsOfIds(ids));
    this.updateOverlays();
  },

  /* ---------- navigation by click ---------- */
  zoomToZone(id) {
    Live.abort();
    this.deselect(true);
    this.freeZone = id; this.labZone = id;
    this.setLOD(1, id);
    this.flyTo(zoneCam(id), 24, 850);
    this.updateOverlays();
  },
  focusNode(n) {
    Live.abort();
    const cid = conceptOf(n, WX.state.mode);
    this.sel = n.id;
    this.svg.querySelectorAll('.node.sel').forEach((e) => e.classList.remove('sel'));
    this.svg.querySelector('#n-' + n.id).classList.add('sel');
    this.freeZone = n.zone; this.labZone = n.zone;
    this.setLOD('n', n.zone);
    this.flyTo(nodeRect(n.id), 140, 800);
    if (cid) Panel.open(cid);
    this.updateOverlays();
  },
  deselect(silent) {
    this.svg.querySelectorAll('.node.sel').forEach((e) => e.classList.remove('sel'));
    this.sel = null;
    if (!silent && document.body.classList.contains('drawer-open')) Panel.close(true);
  },
  /* the drawer was closed by the user: go back to where we were */
  onPanelClosed() { if (this.sel) { this.sel = null; this.svg.querySelectorAll('.node.sel').forEach((e) => e.classList.remove('sel')); this.applyHome(); } },
  zoomOut() {
    if (this.sel) { Panel.close(); return; }
    this.applyHome();
  },
  applyHome() {
    this.manual = false;   // an explicit "back to the guide's view"
    this.freeZone = null; this.labZone = null; this.sel = null;
    if (Tour.on) Tour.go(Tour.idx, true);
    else { this.clearJourney(); this.setLOD(0); this.flyTo(FULL, 10, 800); this.updateOverlays(); }
  },
  openLab(zone) {
    this.setLOD(1, zone);
    this.flyTo(zoneRect(zone), 24, 550).then(() => App.go(zone));
  },
  updateOverlays() {
    this.zoomBtn.hidden = !(this.sel || this.freeZone);
    this.labBtn.hidden = !this.labZone;
    if (this.labZone) this.labBtn.textContent = `実験室を開く：${LAB_NAMES[this.labZone]} →`;
  },

  /* ---------- driven by the guide ---------- */
  apply(slide, animate) {
    if (!slide.live) Live.abort();
    this.svg.querySelectorAll('.node.sel').forEach((e) => e.classList.remove('sel'));
    this.sel = null; this.freeZone = null;
    const ms = animate ? 900 : 0;
    if (slide.step) {
      this.setLOD('j');
      this.showStep(slide.step, animate);
      this.autoCam(focusRect(slide.step), 0, ms, this.boundsOfIds(slide.step.hl || [], slide.step.path));
      this.labZone = null;
    } else {
      this.clearJourney();
      let rect = FULL, pad = 10, zone = null;
      if (slide.cam && slide.cam.startsWith('zone:')) { zone = slide.cam.split(':')[1]; rect = zoneCam(zone); pad = 24; }
      this.setLOD(slide.lod === undefined ? 0 : slide.lod, zone);
      this.autoCam(rect, pad, ms, zone ? zoneRect(zone) : [0, 40, 1000, 480]);
      this.labZone = slide.lab || null;
    }
    this.updateOverlays();
  },

  /* ---------- the request's journey ---------- */
  clearJourney() {
    cancelAnimationFrame(this.raf);
    this.packet.setAttribute('visibility', 'hidden');
    DomWin.setPhase('idle');
    this.svg.querySelectorAll('.node.hot, .node.bad').forEach((e) => e.classList.remove('hot', 'bad'));
    this.mockRows?.forEach((r, k) => { r.classList.remove('filled', 'newrow'); r.querySelector('text').textContent = DOM_ROWS[k]; });
    this.mockBtns?.forEach((b, k) => b.classList.toggle('on', ['read', 'write'][k] === WX.state.op));
  },
  setHot(step) {
    this.svg.querySelectorAll('.node.hot, .node.bad').forEach((e) => e.classList.remove('hot', 'bad'));
    (step.hl || []).forEach((id) => this.svg.querySelector('#n-' + id)?.classList.add('hot'));
    (step.bad || []).forEach((id) => { const e = this.svg.querySelector('#n-' + id); if (e) { e.classList.remove('hot'); e.classList.add('bad'); } });
  },
  place(pt, label) {
    this.packet.setAttribute('visibility', 'visible');
    this.packet.setAttribute('transform', `translate(${pt[0]} ${pt[1]})`);
    const lg = this.packet.querySelector('.plabel');
    if (label !== undefined) {
      this.plab.textContent = label;
      lg.setAttribute('visibility', label ? 'visible' : 'hidden');
      if (label) {
        const b = this.plab.getBBox();
        this.plabBg.setAttribute('x', b.x - 7); this.plabBg.setAttribute('y', b.y - 3);
        this.plabBg.setAttribute('width', b.width + 14); this.plabBg.setAttribute('height', b.height + 6);
        this.labW = b.width + 14;
      }
    }
    const flip = pt[0] + 20 + (this.labW || 0) > MAP.W - 6;
    lg.setAttribute('transform', `translate(${flip ? -(20 + (this.labW || 0)) : 20} ${pt[1] < 70 ? 24 : -22})`);
  },
  animate(path, label) {
    cancelAnimationFrame(this.raf);
    const segs = []; let L = 0;
    for (let i = 1; i < path.length; i++) { const d = Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]); segs.push(d); L += d; }
    this.place(path[0], label);
    if (reduced() || L === 0) { this.place(path[path.length - 1]); return L === 0 ? 700 : 0; }
    const dur = Math.min(2000, Math.max(450, L / 0.4)), t0 = performance.now();
    const tick = (t) => {
      const p = Math.min(1, (t - t0) / dur), e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      let d = e * L, i = 0;
      while (i < segs.length - 1 && d > segs[i]) { d -= segs[i]; i++; }
      const f = segs[i] ? Math.min(1, d / segs[i]) : 1, a = path[i], b = path[i + 1];
      this.place([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]);
      if (p < 1) this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
    return dur;
  },
  showStep(step, animate) {
    this.setHot(step);
    DomWin.setPhase(step.ui, step.live);
    const mode = step.dom;
    this.mockRows?.forEach((r, k) => {
      r.classList.toggle('filled', !!mode);
      r.classList.toggle('newrow', mode === 'added' && k === 0);
      r.querySelector('text').textContent = (mode === 'added' ? DOM_ROWS_ADDED : DOM_ROWS)[k];
    });
    this.mockBtns?.forEach((b, k) => b.classList.toggle('on', ['read', 'write'][k] === WX.state.op));
    if (animate) this.dur = this.animate(step.path, step.label);
    else { cancelAnimationFrame(this.raf); this.place(step.path[step.path.length - 1], step.label); this.dur = 0; }
    return this.dur;
  },
};
