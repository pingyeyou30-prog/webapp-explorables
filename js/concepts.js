'use strict';
/* concepts.js: text of every concept card. Demos live in demos.js (keyed by `demo`). */

const CATS = [
  ['basic', '基礎文法'],
  ['screen', '画面（ブラウザ）'],
  ['comm', '通信'],
  ['server', 'サーバー'],
  ['store', '保管'],
  ['guard', '守り（アクセス制御）'],
];

const CONCEPTS = [
  /* ---------- 基礎文法 ---------- */
  {
    id: 'const', cat: 'basic', zone: 'server', title: '変数と定義（const / let）',
    one: '値に名前を付けて、あとで使えるよう置いておく仕組みです。',
    analogy: '名前を書いた箱です。`const` は封をした箱（中身を入れ替えられない）、`let` はふたを開けて入れ替えられる箱です。',
    body: [
      '迷ったら `const` で書き、値が変わる必要が出たときだけ `let` にします。税率や設定名のように「変えたくない値」を守れます。',
      '`const` の配列やオブジェクトは、箱は替えられなくても**中身は変更できます**。',
      '変数が生きている範囲を「スコープ」と呼びます。関数の中で宣言した変数は、その実行が終わると消えます。実行をまたいで残したい値は、キャッシュ・プロパティ・シートなどの保管場所へ置きます。',
    ],
    codes: [{ label: 'GAS でもブラウザでも同じ書き方', code: 'const SHEET_NAME = "授業ログ";  // 変えない設定\nlet saved = 0;                  // 保存した件数（変わる値）\nsaved = saved + 1;' }],
    demo: 'const', related: ['function', 'memory', 'data'],
  },
  {
    id: 'function', cat: 'basic', zone: 'server', title: '関数',
    one: '処理に名前を付けてまとめ、何度でも呼び出せるようにしたものです。',
    analogy: '自動販売機です。お金（引数）を入れると、ジュース（戻り値）が出てきます。中の仕組みは気にせず使えます。',
    body: [
      '関数は定義しただけでは動きません。呼び出されたときに実行されます。',
      '授業ログでは、`getLogs()`（一覧を返す）や `saveLog(entry)`（1件保存する）が、ブラウザから呼ばれる関数です。GAS では、ブラウザから `google.script.run.関数名()` で呼べるのはサーバー側の関数です。名前の末尾が `_` の関数は非公開になり、ブラウザから呼べません。',
    ],
    codes: [{ label: 'GAS（サーバー側）', code: 'function getLogs() {\n  return [{ date: "12/03", note: "発表が楽しい" }];\n}\n\nfunction members_() {   // 末尾 _ は非公開\n  return ["mika@school.example"];\n}' }],
    demo: 'function', related: ['gsr', 'if', 'loop'],
  },
  {
    id: 'if', cat: 'basic', zone: 'server', title: '条件分岐（if）',
    one: '条件が成り立つかどうかで、実行する処理を切り替えます。',
    analogy: '改札の分かれ道です。切符があれば通れる、なければ窓口へ。',
    body: [
      '比較には `===`（等しい）、`>=`（以上）などを使い、`&&`（かつ）、`||`（または）で組み合わせます。',
      '`if (cached)` のように値だけを書くと、`null` や空文字、`0` は「偽」として扱われます。キャッシュに無い場合の判定によく使います。',
      'アクセス制御でも同じです。「この人は登録メンバーか」「入力は正しいか」という判定は、最後は `if` で決まります。',
    ],
    codes: [{ label: '授業ログ：名簿と入力のチェック（GAS）', code: 'function saveLog(entry) {\n  const email = Session.getActiveUser().getEmail();\n  if (!MEMBERS.includes(email)) {\n    throw new Error("登録メンバーではありません");\n  }\n  if (!entry.note || entry.note.length > 200) {\n    throw new Error("感想は1〜200文字で入力してください");\n  }\n  // ここから保存処理\n}' }],
    demo: 'if', related: ['loop', 'auth', 'cache'],
  },
  {
    id: 'loop', cat: 'basic', zone: 'server', title: 'ループ（繰り返し）',
    one: '同じ処理を、データの件数ぶんだけ繰り返します。',
    analogy: '出席簿の確認です。名前を上から1人ずつ見て、条件に合う人を数えていきます。',
    body: [
      '書き方は `for`、`for...of`、`forEach`、`map`、`filter` などがあります。目的は同じで、書き心地が違います。',
      'ループの中でシートに1行ずつ書き込むと、呼び出し回数が増えて遅くなります。配列にまとめてから `setValues` で一度に書くのが定石です。',
      'GAS は1回の実行が最大6分です。終わらないループは強制終了されます。',
    ],
    codes: [
      { label: 'for', code: 'for (let i = 0; i < lengths.length; i++) {\n  total += lengths[i];\n}' },
      { label: 'forEach / filter（読みやすい書き方）', code: 'logs.forEach((log) => { total += log.note.length; });\nconst long = logs.filter((log) => log.note.length >= 20);' },
    ],
    demo: 'loop', related: ['if', 'data', 'range'],
  },
  {
    id: 'data', cat: 'basic', zone: 'server', title: 'データの形（配列・オブジェクト・JSON）',
    one: '同じ情報でも、場所によって姿が変わります。',
    analogy: '荷物の梱包です。家の中では棚（配列・オブジェクト）、運ぶときは箱詰め（JSON 文字列）にします。',
    body: [
      '**配列**は順番に並べた値の列、**オブジェクト**は名前付きの値の集まりです。',
      '**JSON** は、それを文字列にしたものです。ブラウザとサーバーの間は、この文字列でやり取りします。`JSON.stringify` で文字列にし、`JSON.parse` で戻します。',
      'シートから `getValues()` で受け取るのは**二次元配列**（行の配列の中に列の配列）です。',
    ],
    codes: [{ label: '同じデータの3つの姿', code: 'const log = { date: "12/03", note: "発表が楽しい", user: "mika@school.example" };\nconst json = JSON.stringify(log); // {"date":"12/03","note":"発表が楽しい",…}\nconst row  = ["12/03", "発表が楽しい", "mika@school.example"]; // シートの1行' }],
    demo: 'data', related: ['range', 'api', 'cache'],
  },
  {
    id: 'memory', cat: 'basic', zone: 'temp', title: '変数のメモリ（実行中だけの記憶）',
    one: '関数の実行が終わると消える、いちばん短命な保管場所です。',
    analogy: '作業中のメモ用紙です。作業が終わったら捨てられます。',
    body: [
      'サーバーは、リクエストごとに独立して動くことがあります。前の実行で変数に入れた値が、次の実行で残っている前提のコードは書けません。',
      '残したい値は、**キャッシュ**（消えてもよい）、**プロパティ**（設定）、**シート**（データ）のどれかに置きます。「保管の寿命ラボ」で試せます。',
    ],
    codes: [{ label: '実行をまたいで残らない例（GAS）', code: 'let viewCount = 0;       // 実行のたびに 0 から始まる\n\nfunction getLogs() {\n  viewCount++;             // 実行が終われば消える\n  return viewCount;        // いつも 1（累計にはならない）\n}' }],
    related: ['cache', 'properties', 'range'],
  },

  /* ---------- 画面 ---------- */
  {
    id: 'html', cat: 'screen', zone: 'browser', title: 'HTML（構造）',
    one: 'ページに何があるかを、タグで書いた骨組みです。',
    analogy: '建物の柱と間取り図です。見た目や動きは別の部品が担当します。',
    body: [
      '`<h1>` は見出し、`<ul>` はリスト、`<button>` はボタンのように、タグが「何であるか」を表します。',
      'GAS の Web アプリでは、HTML ファイルを `HtmlService` で返すと、それがブラウザに表示されます。',
    ],
    codes: [
      { label: 'index.html', code: '<h1>授業ログ</h1>\n<ul id="list"></ul>\n<input id="date"> <textarea id="note"></textarea>\n<button id="save">保存</button>' },
      { label: 'Code.gs（HTML を返す）', code: 'function doGet() {\n  return HtmlService.createHtmlOutputFromFile("index");\n}' },
    ],
    demo: 'uihtml', related: ['css-box', 'dom-event', 'entry'],
  },
  {
    id: 'css-box', cat: 'screen', zone: 'browser', title: 'CSS（ボックスモデル）',
    one: '画面の部品は、すべて四角い箱として扱われます。',
    analogy: '額縁に入れた写真です。中身（content）、台紙（padding）、枠（border）、壁との距離（margin）で構成されます。',
    body: [
      '`padding` は枠の内側の余白、`margin` は外側の余白です。`box-sizing: border-box` にすると、`width` に枠と余白が含まれ、計算しやすくなります。',
      'スタイルシート（CSS）は、HTML と別に「見た目」だけを書いたものです。セレクタで対象を選び、プロパティで見た目を決めます。',
    ],
    codes: [{ label: 'CSS', code: '.card {\n  box-sizing: border-box;\n  width: 240px;\n  padding: 16px;\n  border: 2px solid #1f5fd6;\n  margin: 12px;\n}' }],
    demo: ['uicss', 'cssbox'], related: ['css-flex', 'html'],
  },
  {
    id: 'css-flex', cat: 'screen', zone: 'browser', title: 'CSS（flex レイアウト）',
    one: '部品を横や縦に並べ、間隔と揃え方をまとめて決めます。',
    analogy: '本棚です。本（子要素）を左から並べるか、中央に寄せるか、棚全体で決めます。',
    body: [
      '親に `display: flex` を指定すると、子が並びます。`flex-direction` が並べる向き、`justify-content` が主軸方向の揃え、`align-items` が交差軸方向の揃えです。',
      '画面幅に合わせて折り返すには `flex-wrap: wrap` を使います。',
    ],
    codes: [{ label: 'CSS', code: '.row {\n  display: flex;\n  flex-direction: row;\n  justify-content: space-between;\n  gap: 8px;\n}' }],
    demo: ['uilayout', 'cssflex'], related: ['css-box', 'html'],
  },
  {
    id: 'dom-event', cat: 'screen', zone: 'browser', title: 'DOM とイベント',
    one: 'DOM は画面を JavaScript から操作できる形にした木です。イベントは「クリックされた」などの合図です。',
    analogy: 'DOM は舞台装置の配置図、イベントは客席からの呼び出しベルです。ベルが鳴ったら、決めておいた係（ハンドラ）が動きます。',
    body: [
      '`document.getElementById` で部品を取り出し、`textContent` で中身を書き換えます。これで画面が更新されます。',
      '`addEventListener("click", 関数)` で、クリックされたときに動く処理を登録します。',
    ],
    codes: [{ label: 'JavaScript（ブラウザ側）', code: 'const note = document.getElementById("note");\nconst counter = document.getElementById("counter");\n\nnote.addEventListener("input", () => {\n  counter.textContent = note.value.length + " / 200";\n});' }],
    demo: 'dom', related: ['gsr', 'html', 'const'],
  },

  /* ---------- 通信 ---------- */
  {
    id: 'api', cat: 'comm', zone: 'server', title: 'API（リクエストとレスポンス）',
    one: 'プログラム同士が、決めた書式で会話するための窓口です。Web ではHTTP でやり取りします。',
    analogy: 'レストランの注文です。メニュー番号（URL）と注文方法（メソッド）を伝えると、料理（データ）か断り（エラー）が返ってきます。',
    body: [
      'リクエストは **メソッド + URL + 本文** で、レスポンスは **ステータス + 本文** です。GET は取得、POST は送信や作成に使います。',
      'ステータスは番号で結果を表します。200 は成功、201 は作成、400 は依頼の誤り、401 は未認証、403 は権限なし、404 は見つからない、500 はサーバー側の不具合です。',
      'GAS の Web アプリは、`doGet` と `doPost` を書くだけで、そのまま API として公開できます。',
    ],
    codes: [
      { label: 'GAS：JSON を返す API', code: 'function doGet(e) {\n  const logs = [{ date: "12/03", note: "発表が楽しい" }];\n  return ContentService\n    .createTextOutput(JSON.stringify(logs))\n    .setMimeType(ContentService.MimeType.JSON);\n}' },
      { label: '外部サーバー（Node.js / Express）', code: 'app.get("/logs", (req, res) => {\n  res.status(200).json([{ date: "12/03", note: "発表が楽しい" }]);\n});' },
    ],
    demo: 'api', related: ['entry', 'gsr', 'data', 'auth'],
  },
  {
    id: 'gsr', cat: 'comm', zone: 'browser', title: 'google.script.run（非同期通信）',
    one: 'ブラウザから、サーバー側の GAS 関数を呼び出す仕組みです。結果は後から届きます。',
    analogy: 'フードコートの呼び出しベルです。注文したあと席で待たず、ほかのことをします。できあがるとベルが鳴ります。',
    body: [
      '呼び出した直後には、まだ結果がありません。そのため `const logs = google.script.run.getLogs()` のように戻り値を直接受け取ることはできません。',
      '`withSuccessHandler` に、結果が届いたときの処理を渡します。失敗時は `withFailureHandler` を使います。',
      'ブラウザ側の JavaScript では `fetch` と `await` が同じ役割を担います。',
    ],
    codes: [
      { label: 'ブラウザ側（GAS の HTML）', code: 'google.script.run\n  .withSuccessHandler((logs) => render(logs))\n  .withFailureHandler((err) => showError(err.message))\n  .getLogs();' },
      { label: '一般的な書き方（fetch）', code: 'const res = await fetch("/api/logs");\nconst logs = await res.json();\nrender(logs);' },
    ],
    demo: 'gsr', related: ['api', 'function', 'dom-event', 'devtools'],
  },
  {
    id: 'entry', cat: 'comm', zone: 'server', title: '入口（doGet / doPost）',
    one: 'ブラウザからの依頼が最初に届く関数です。授業ログでは `getLogs()` や `saveLog()` が入口になります。',
    analogy: '建物の受付です。来客（リクエスト）をまず受け取り、担当へ回します。',
    body: [
      'ページの URL を開くと `doGet(e)` が実行され、HTML を返します。外部のプログラムから POST で送ると `doPost(e)` が実行されます。`e` にはクエリ文字列や送信本文が入っています。', 'いったん開いた画面の中から `google.script.run` で呼ぶときは、`doGet` や `doPost` を経由せず、`getLogs()` のような関数が直接実行されます。',
      '外部サーバーでは、この役割を「ルート」（URL とメソッドごとの処理）が担います。',
    ],
    codes: [{ label: 'GAS', code: 'function doGet(e) {\n  const id = e.parameter.id;       // ?id=3\n  return ContentService.createTextOutput("id=" + id);\n}\n\nfunction doPost(e) {\n  const body = JSON.parse(e.postData.contents);\n  return ContentService.createTextOutput("受け取りました");\n}' }],
    related: ['api', 'function', 'container'],
  },
  {
    id: 'urlfetch', cat: 'comm', zone: 'server', title: '外部 API を呼ぶ（UrlFetchApp）',
    one: 'サーバーから、別のサービスの API へ問い合わせます。',
    analogy: '受付係が、別の会社へ電話で確認を取るようなものです。',
    body: [
      'ブラウザからではなくサーバーから呼ぶので、API キーを画面側に出さずに済みます。キーは PropertiesService に置きます。',
      '呼び出し回数には1日の上限があります。結果をキャッシュして、呼び出しを減らすのが定石です。',
    ],
    codes: [{ label: 'GAS', code: 'function isHoliday(date) {\n  const key = PropertiesService.getScriptProperties().getProperty("API_KEY");\n  const res = UrlFetchApp.fetch("https://api.example.com/holiday?date=" + date + "&key=" + key);\n  return JSON.parse(res.getContentText()).holiday; // 祝日の授業日か確認\n}' }],
    related: ['properties', 'cache', 'quota'],
  },

  /* ---------- サーバー ---------- */
  {
    id: 'container', cat: 'server', zone: 'server', title: 'コンテナバインド',
    one: 'スクリプトをスプレッドシートの中に同居させる方式です。簡易的なサーバーの代わりになります。',
    analogy: '本に挟んだ付箋のメモです。本（スプレッドシート）と一緒に持ち運べ、本の中身をすぐ参照できます。',
    body: [
      '「拡張機能 → Apps Script」から作ると、そのスプレッドシートに紐づいたスクリプトになります。`getActiveSpreadsheet()` で、紐づいた本体を ID 指定なしで開けます。',
      '独立して作ったスクリプト（スタンドアロン）では、`openById` で ID を指定します。',
      'サーバーの用意、OS の管理、データベース、HTTPS の設定が要りません。その代わり、実行時間や同時実行数に制限があります。',
    ],
    codes: [
      { label: 'コンテナバインド', code: 'const ss = SpreadsheetApp.getActiveSpreadsheet();\nconst sheet = ss.getSheetByName("授業ログ");' },
      { label: 'スタンドアロン', code: 'const ss = SpreadsheetApp.openById("1AbC…（ファイルの ID）");' },
    ],
    related: ['quota', 'external', 'range'],
  },
  {
    id: 'external', cat: 'server', zone: 'server', title: '外部サーバー（本格的な構成）',
    one: '自分で用意して常時稼働させる、Web サーバーとデータベースの構成です。',
    analogy: '自分の店を借りて営業することです。内装も営業時間も自由ですが、家賃と管理は自分の責任です。',
    body: [
      'Node.js、Python、Ruby、Java などでサーバープログラムを書き、クラウドや VPS で動かします。独自ドメイン、HTTPS、データベース、ログ、バックアップを自分で整えます。',
      '利用者が増えたら、台数を増やして対応できます。認証の仕組みも自由に選べます。ただし、自由度と運用の責任は表裏一体です。',
    ],
    codes: [{ label: 'Node.js（Express）の最小例', code: 'const express = require("express");\nconst app = express();\n\napp.get("/logs", async (req, res) => {\n  const rows = await db.query("SELECT * FROM logs");\n  res.json(rows);\n});\n\napp.listen(3000);' }],
    related: ['container', 'session', 'database'],
  },
  {
    id: 'quota', cat: 'server', zone: 'server', title: '制限と割り当て（クォータ）',
    one: '無料で使える代わりに、GAS には使える量の上限があります。',
    analogy: '共有キッチンです。使える時間と火口の数が決まっていて、みんなで公平に使います。',
    body: [
      '代表的な目安は、1回の実行が最大6分、同時実行は約30、CacheService は1値 100KB・最長6時間、プロパティは1値 9KB です。',
      '数値は仕様変更や契約形態（個人／Workspace）で変わります。実装前に、公式ドキュメントの「Quotas for Google Services」で最新の値を確認してください。',
      '制限に近づいたら、キャッシュで呼び出しを減らす、処理を分割する、外部サーバーへ移す、のいずれかを検討します。',
    ],
    related: ['container', 'cache', 'external'],
  },

  /* ---------- 保管 ---------- */
  {
    id: 'cache', cat: 'store', zone: 'temp', title: 'キャッシュ（CacheService）',
    one: '遅い処理の結果を一時的に置いて、次回から速く返すための棚です。',
    analogy: '机の上のコピー用紙です。すぐ手が届くが、片付けで捨てられても困らないものだけを置きます。',
    body: [
      '有効期限（秒）を指定して置きます。最長は 21600 秒（6時間）で、省略すると 600 秒（10分）です。1値は 100KB まで、文字列しか置けません。オブジェクトは `JSON.stringify` します。',
      '容量不足などで、期限前に消えることがあります。そのため、消えても元データから作り直せる値だけを置きます。',
      '「キャッシュにあればそれを返し、なければ元のデータから作って置く」という流れを、キャッシュアサイドと呼びます。',
      'スクリプトキャッシュは全員で共有、ユーザーキャッシュは本人のみ、ドキュメントキャッシュはファイル単位です。',
    ],
    codes: [{ label: 'GAS', code: 'const cache = CacheService.getScriptCache();\ncache.put("logs", JSON.stringify(rows), 600); // 一覧を10分ためる\nconst cached = cache.get("logs");              // なければ null\ncache.remove("logs");                          // 保存後は古い一覧を捨てる' }],
    demo: 'cache', related: ['properties', 'memory', 'quota'],
  },
  {
    id: 'properties', cat: 'store', zone: 'temp', title: 'プロパティ（PropertiesService）',
    one: '設定値や小さな状態を、消えない形で保存する場所です。',
    analogy: '壁に貼った設定メモです。電源を切っても残り、必要なときに読み書きします。',
    body: [
      '`getScriptProperties()` は全員共通、`getUserProperties()` は本人専用、`getDocumentProperties()` はファイル単位の保管です。1値は 9KB まで、合計は 500KB までです。',
      '授業ログでは、登録メンバーの名簿や API キーを、コードに直接書かずプロパティへ置きます。ただし、スクリプトを編集できる人は見られます。本当の秘密は、権限を絞った人だけで管理してください。',
      '大量のデータや履歴は向きません。それはシートの役目です。',
    ],
    codes: [{ label: 'GAS', code: 'const props = PropertiesService.getScriptProperties();\nprops.setProperty("MEMBERS", "mika@school.example,ken@school.example");\nconst members = props.getProperty("MEMBERS").split(","); // 登録メンバーの名簿\nprops.deleteProperty("MEMBERS");' }],
    related: ['cache', 'urlfetch', 'range', 'defense'],
  },
  {
    id: 'range', cat: 'store', zone: 'store', title: 'スプレッドシートの読み書き',
    one: 'シートのセルを、行と列の番号で指定して読み書きします。',
    analogy: '住所の「何丁目何番地」です。シート上では行番号と列番号で場所を特定します。',
    body: [
      '`getRange(行, 列)` の行と列は **1 から**数えます。`getValues()` が返す二次元配列は **0 から**数えます。この1つのずれが、いちばんのつまずきどころです。',
      '呼び出し1回ごとに時間がかかります。1セルずつ書くより、配列にまとめて `setValues` で一度に書くほうが大幅に速くなります。',
    ],
    codes: [{ label: 'GAS', code: 'const values = sheet.getDataRange().getValues(); // 二次元配列\nconst note = values[1][1];                       // 2行目・B列（0 始まり）\nconst same = sheet.getRange(2, 2).getValue();    // 2行目・B列（1 始まり）\n\nsheet.appendRow(["12/24", "今日の感想", email]);' }],
    demo: 'range', related: ['database', 'loop', 'lock'],
  },
  {
    id: 'database', cat: 'store', zone: 'store', title: 'スプレッドシートとデータベース',
    one: 'シートは手軽な保管庫です。本格的なデータベースとは、得意分野が違います。',
    analogy: '手書きの台帳と、専用の倉庫管理システムの違いです。小規模なら台帳で十分、規模が大きいと仕組みが要ります。',
    body: [
      'シートは、画面で直接見て直せる、共有しやすい、設定不要という強みがあります。一方、検索はループで行い、型の保証や索引、トランザクションがなく、同時書き込みに弱いです。',
      'データベースは、条件に合う行を高速に探し、複数の書き込みを矛盾なく処理します。利用者や件数が増えるなら移行を検討します。',
    ],
    codes: [{ label: '同じ検索の比較', code: '// シート：全行を読んでループで探す\nconst row = values.find((r) => r[0] === "12/10");\n\n// データベース：条件を渡して探してもらう\n// SELECT * FROM logs WHERE date = \'12/10\';' }],
    related: ['range', 'lock', 'external'],
  },
  {
    id: 'lock', cat: 'store', zone: 'store', title: '同時書き込みと LockService',
    one: '複数人が同時に書いても壊れないよう、順番待ちにする仕組みです。',
    analogy: 'トイレの鍵です。使用中は他の人が待ち、空いたら次の人が入ります。',
    body: [
      '授業が終わった直後は、何人もが同時に感想を保存しがちです。2人が同時に「最後の行を調べて、次の行に書く」と、同じ行を上書きしてしまうことがあります。書き込み部分を `LockService` で囲み、1人ずつ処理します。',
    ],
    codes: [{ label: 'GAS', code: 'const lock = LockService.getScriptLock();\nlock.waitLock(10000);          // 最大10秒待つ\ntry {\n  sheet.appendRow([entry.date, entry.note, email]);\n} finally {\n  lock.releaseLock();\n}' }],
    related: ['range', 'database'],
  },
  {
    id: 'trigger', cat: 'store', zone: 'store', title: 'トリガー（自動実行）',
    one: '時刻や出来事をきっかけに、関数を自動で実行する仕組みです。',
    analogy: '目覚まし時計です。決めた時刻や出来事で、勝手に動き始めます。',
    body: [
      '時間主導（毎日・毎時）、編集時、フォーム送信時などがあります。定期的にキャッシュを温めたり、シートを集計したりするのに使います。',
      'トリガーの合計実行時間にも1日の上限があります。',
    ],
    codes: [{ label: 'GAS：毎日実行するトリガーを作る', code: '// 毎朝6時に、一覧のキャッシュを作り直しておく\nScriptApp.newTrigger("dailyJob")\n  .timeBased()\n  .everyDays(1)\n  .atHour(6)\n  .create();' }],
    related: ['quota', 'cache'],
  },

  /* ---------- 守り ---------- */
  {
    id: 'domain', cat: 'guard', zone: 'access', title: 'ドメインによるアクセス制限',
    one: '「どの組織のアカウントなら入れるか」を、入口で決める仕組みです。授業ログでは、`school.example` のアカウントだけが入口を通れます。',
    analogy: '会社の入館ゲートです。社員証（組織のアカウント）を持つ人だけが、建物に入れます。',
    body: [
      'Google Workspace では、公開範囲を「自分のみ」「自分のドメイン内の全員」などから選べます。ドメイン内の全員にすると、社外のアカウントは入口で拒否されます。',
      'ただし、ドメイン制限は「どの組織の人か」を絞るだけです。授業ログで「登録メンバーだけ」に絞るには、名簿をプロパティに置き、関数の中で `if` で確かめる必要があります。入口（ドメイン）と名簿（アプリ）は、別々の関門です。',
    ],
    related: ['auth', 'public'],
  },
  {
    id: 'auth', cat: 'guard', zone: 'access', title: '認証・認可・実行ユーザー',
    one: '認証は「あなたは誰か」、認可は「何をしてよいか」の確認です。',
    analogy: '認証は社員証の提示、認可は入室できる部屋の権限です。社員証があっても、すべての部屋に入れるわけではありません。',
    body: [
      'Web アプリには、**実行ユーザー**の設定があります。「自分」にするとオーナーの権限でシートを読み書きするため、訪問者はシートへの権限が要りません。「アクセスしているユーザー」にすると、訪問者本人の権限で動き、初回に同意画面が出ます。',
      '`Session.getActiveUser().getEmail()` で訪問者のメールアドレスを取れます。取れない設定もあるため、確認が必要です。',
      '画面側で入力欄を隠したり、入力を制限したりするだけでは不十分です。登録メンバーかどうかも、入力が正しいかも、必ずサーバー側で判定します。',
    ],
    codes: [{ label: 'GAS', code: 'const visitor = Session.getActiveUser().getEmail(); // 訪問者\nconst runner  = Session.getEffectiveUser().getEmail(); // 実行ユーザー' }],
    related: ['domain', 'public', 'session', 'devtools'],
  },
  {
    id: 'public', cat: 'guard', zone: 'access', title: 'ドメイン内限定と完全公開の違い',
    one: '「全員」にすると、誰が使ったか分からず、URL を知る誰もが入れます。',
    analogy: '社内の会議室と、道路に面したカウンターの違いです。カウンターは便利ですが、誰が来たか分かりません。',
    body: [
      'ドメイン内限定は、入る前に Google アカウントでの本人確認があります。操作した人を記録できます。URL が漏れても、社外の人は入れません。',
      '完全公開（全員）はログイン不要です。誰が使ったかが分からず、URL を知っていれば誰でも呼べます。大量アクセスで制限を使い切られる、データを全部読まれるといった危険があるため、公開してよい情報だけを返し、必要なら自前のトークンなどで守ります。',
      '公開範囲を広げるほど、アクセス制御は自分のコードの責任になります。',
    ],
    related: ['domain', 'auth', 'session', 'devtools'],
  },
  {
    id: 'session', cat: 'guard', zone: 'access', title: 'セッションとトークン（外部サーバーの認証）',
    one: '外部サーバーでは、ログイン状態を自分で管理します。',
    analogy: 'ホテルのルームキーです。受付で本人確認をした後は、キーを見せるだけで部屋に入れます。',
    body: [
      'ログインに成功すると、サーバーが「合言葉」（セッション ID やトークン）を発行します。ブラウザは以後のリクエストに合言葉を添え、サーバーは毎回それを検証します。',
      'GAS では Google がこの部分を肩代わりします。外部サーバーでは自前で実装するか、外部の認証サービスを使います。',
      'ブラウザから別のドメインの API を呼ぶときは、CORS という許可設定も必要です。',
    ],
    codes: [{ label: '外部サーバー（Express）', code: 'app.get("/members", (req, res) => {\n  const token = req.headers.authorization;\n  if (!isValid(token)) {\n    return res.status(401).json({ error: "ログインが必要です" });\n  }\n  res.json({ members: ["mika@school.example"] });\n});' }],
    related: ['auth', 'external', 'api'],
  },
  {
    id: 'devtools', cat: 'guard', zone: 'access', title: 'フロントエンドは丸見え（開発者ツール）',
    one: 'ブラウザに届いたものは、利用者が開発者ツールで、すべて読めます。画面に出ていないものも含みます。',
    analogy: '郵便受けに届いた手紙です。受取人は封を開けて、中身を全部読めます。ブラウザは受取人なので、届いたデータはすべて読めます。',
    body: [
      '`F12`（Mac は `⌥⌘I`）で開く開発者ツールには、4つの窓があります。Elements は HTML と DOM、Sources は JavaScript と CSS、Network は通信の中身、Application は `localStorage` と Cookie です。',
      '見えるのは、画面に表示されたものだけではありません。`display: none` で隠した部品、`<!-- コメント -->`、JavaScript の中の定数、通信で届いた JSON のすべて（画面に使わない項目まで）が見えます。',
      '圧縮（minify）、難読化、Base64 化は、読みにくくするだけです。ブラウザが実行できる形で届く以上、読める形に戻せます。守りにはなりません。',
      '利用者は、通信を書き換えて、送り直すこともできます。画面の入力制限や、隠したボタンは、サーバーが確かめない限り、意味がありません。',
      'このページ自体も `F12` で見られます。見えるのはこの教材のコードだけで、秘密は入っていません。',
    ],
    demo: 'devtools', related: ['leaks', 'defense', 'auth', 'dom-event'],
  },
  {
    id: 'leaks', cat: 'guard', zone: 'access', title: '漏れやすい3つの例（答え・個人情報・API キー）',
    one: '画面に出ていなくても、ブラウザに届いた時点で、漏れています。',
    analogy: '答案を、問題用紙と一緒に配るようなものです。「見ないでね」と書いても、見えるものは見えます。',
    body: [
      '**クイズの答え**：正解を JavaScript や JSON に入れて、ブラウザで採点すると、開発者ツールで正解が読めます。採点はサーバーで行い、返すのは「正解か不正解か」だけにします。',
      '**個人情報**：画面に出す列だけでなく、シートの行をそのまま返すと、他の人のメールアドレスも通信に入ります。必要な項目だけを選んで返します。「誰の依頼か」は、ブラウザに送らせず、サーバーが `Session.getActiveUser()` で確かめます。送らせると、書き換えて、他人になりすませます。',
      '**API キー**：JavaScript や HTML に書いたキーは、誰でも読めます。公開リポジトリに載せても、履歴に残って漏れます。キーはサーバー側に置き、サーバーが代わりに外部 API を呼びます。',
    ],
    codes: [
      { label: '悪い例：正解をブラウザに送る', code: 'const quiz = [{ q: "日本で一番高い山は？", answer: "富士山" }];\nfunction check(choice) { return choice === quiz[0].answer; }' },
      { label: '良い例：回答だけを送り、サーバーが採点する', code: '// ブラウザ\ngoogle.script.run.withSuccessHandler(show).checkAnswer(1, choice);\n\n// サーバー（GAS）\nfunction checkAnswer(id, choice) {\n  const answers = JSON.parse(PropertiesService.getScriptProperties().getProperty("ANSWERS"));\n  return { correct: choice === answers[id] }; // 正解そのものは返さない\n}' },
      { label: '良い例：返す項目を絞る', code: 'function getLogs() {\n  return rows.map((r) => ({ date: r[0], note: r[1] })); // メールアドレス列は返さない\n}' },
    ],
    related: ['devtools', 'defense', 'properties', 'urlfetch'],
  },
  {
    id: 'defense', cat: 'guard', zone: 'access', title: '漏らさないためのチェックリスト',
    one: '「ブラウザに送ったものは、全部見られる」を前提に、設計します。',
    analogy: '金庫の鍵を、店のカウンターに置かないのと同じです。守りたいものは、お客さんの手が届かない奥に置きます。',
    body: [
      '**1. そもそも送らない**：見せたくないデータは、ブラウザに送りません。隠すより、送らないほうが確実です。',
      '**2. 判定はサーバーで**：採点、権限の確認、金額の計算など、結果を信用する処理は、サーバーで行います。ブラウザからは、材料（回答や入力）だけを送らせます。',
      '**3. 返す項目を絞る**：シートの行をそのまま返しません。画面に必要な項目だけを選んで返します（最小限の原則）。',
      '**4. 依頼者は、サーバーで確かめる**：ブラウザから送られた `user` や `isAdmin` は、書き換えられるので、信用しません。',
      '**5. 秘密は、サーバー側の保管場所へ**：API キーやトークンは、GAS ならプロパティに置きます。コードや HTML に直接書きません。',
      '**6. コードや履歴に混ぜない**：キーを書いたファイルを、公開リポジトリへコミットしません。`.gitignore` や、秘密のスキャン機能を使います。一度でも公開したキーは、失効させて、作り直します。',
      '**7. ブラウザに置く公開前提のキー**（地図の表示用など）は、使える Web サイトや API の種類を、発行元の設定で制限します。',
      '**8. 総当たりを防ぐ**：回答の回数制限、送信の間隔の制限、1回きりのトークンを使います。',
      '**9. 合言葉の置き場所**：外部サーバーのログインの合言葉は、`HttpOnly` の Cookie にすると、JavaScript から読めなくなります。`localStorage` には、秘密を置きません。',
      '**10. エラーに内部情報を出さない**：スタックトレース、シートの ID、ファイルの場所などを、利用者に返しません。通信は HTTPS にします。',
      '**GAS 特有の注意**：公開した関数は、アクセスできる人なら、画面を使わずに直接呼べます。関数の中で権限を確認します（末尾 `_` の関数は非公開です）。スクリプトの編集者には、プロパティの値も見えます。「全員（匿名）」で公開すると、URL を知る誰でも、関数を呼べます。URL のクエリ（`?key=…`）は、履歴やログに残ります。',
    ],
    codes: [
      { label: 'GAS：確認してから、必要な分だけ返す', code: 'function checkAnswer(id, choice) {\n  const me = Session.getActiveUser().getEmail();\n  if (!MEMBERS.includes(me)) throw new Error("登録メンバーではありません");\n  if (tooManyTries_(me, id)) throw new Error("回答の回数が上限です");\n  return { correct: choice === ANSWERS[id] };\n}' },
      { label: '回数制限の考え方（キャッシュで数える）', code: 'function tooManyTries_(me, id) {\n  const cache = CacheService.getScriptCache();\n  const key = "tries:" + me + ":" + id;\n  const n = Number(cache.get(key) || 0) + 1;\n  cache.put(key, String(n), 600); // 10分\n  return n > 3;\n}' },
    ],
    related: ['devtools', 'leaks', 'auth', 'public', 'properties'],
  },
];

const CONCEPT_BY_ID = Object.fromEntries(CONCEPTS.map((c) => [c.id, c]));
