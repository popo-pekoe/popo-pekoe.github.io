# popo-pekoe アプリ開発の共通ルール

## リポジトリと置き場所
- アプリは1つにつき1リポジトリ。公開先は `https://popo-pekoe.github.io/<リポジトリ名>/`。
- 複数のアプリで使う部品は、このリポジトリ (`popo-pekoe.github.io`) に置き、各アプリは URL で読み込む。
- 手元では、各リポジトリを1つの親フォルダ (例: `popo-apps`) に並べて置く。

## 守ること
- 公開リポジトリが前提。APIキー、合言葉、保存先URL、子どもの名前などの個人情報を書かない。必要な値は端末で入力して端末内に保存する。
- 例外: 地図アプリの Maps API キーは、使用制限 (参照元ドメインなど) をかけたうえで記載してよい。安全でなくなる事情が分かったら見直す。
- 例外: 閲覧者が投稿するための受け口 (修正依頼の GAS の URL) は公開してよい。受け取る側で内容と回数を制限するのが望ましい。
- 例外: `llm-ocr` の控え先の GAS の URL は、利用者の判断で記載したままにする (2027-01-02)。
- 共通部品を変えると、読み込んでいる全アプリに影響する。今の使い方が壊れる変更は、別名のファイル (`popo-score-v2.js` など) にする。
- 保存キーを変えるときは、今ある記録が読めるようにする。
- 作業の前に `git pull` する (クラウドからも変更が入る)。

## バージョン管理
- コードにバージョン表記があることを確認する。
- コードを編集したら、バージョンを 0.01 上げる。
- バージョンは、コードの先頭付近とトップ画面の片隅の両方に表記する。

## 共通部品
### home.js (トップに戻る🏠)
```html
<script src="https://popo-pekoe.github.io/home.js" defer></script>
```
位置は左上で統一する。左上の隅にはほかのボタンを置かない。子ども向けは長押し (大人向けは `data-tap`)。

### popo-score.js (子どもごとの記録と難易度調整)
```html
<script src="https://popo-pekoe.github.io/popo-score.js"></script>
```
```js
const P = window.PopoScore;
const players = P.players([{ id: 'a', name: 'うえの こ' }, { id: 'b', name: 'したの こ' }]); // 全アプリ共通
P.savePlayers(players);

const t = P.track('app-id', 'a', { value: 500, up: 1, down: 2, ratio: 0.95, min: 80, max: 2000 });
t.value();                       // 今の難しさ (例: 1文字の表示ミリ秒。小さいほど難しい)
t.record(ok, points, note);      // 正解: value×ratio^up / 間違い: value÷ratio^down
t.record(ok, points, note, { hold: true }); // 正解でも難しくしない
t.record(ok, points, note, { skip: true }); // 難しさを変えない
t.set({ key: 'value' });         // アプリ固有の設定も一緒に保存できる
t.data;                          // total (得点)、history (直近200件) など
```
- `value` は「小さいほど難しい」値にする。
- `app-id` は小文字の英数字とハイフン (40文字まで)、子どもの id は20文字まで。
- 記録は端末のブラウザ内 (`localStorage`、キーは `popo-score:v1:`) に保存する。
- スプレッドシート同期 (任意): `P.sync`。保存先のコードは `flash-word` の `gas/Code.gs`。

今使っているアプリ: `flash-word`。ほかのアプリには順に入れる。
