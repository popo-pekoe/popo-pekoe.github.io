/* popo-score.js  Version 0.02
   読み込み: <script src="https://popo-pekoe.github.io/popo-score.js"></script>  使い方は DEV.md
   子どもごとの きろく と むずかしさ調整の共通部品。
   むずかしさは「値」(例: 1文字の表示ミリ秒) を割合で動かす。
     せいかい   : 値 × ratio^up    (短くなる = 速くなる)
     まちがい   : 値 ÷ ratio^down  (長くなる = おそくなる)
   保存先は PopoScore.store を差し替えれば変えられる。 */
(() => {
  const PREFIX = 'popo-score:v1:';
  const mem = {};
  const store = {
    get(k) { try { const v = localStorage.getItem(PREFIX + k); if (v !== null) return JSON.parse(v); } catch (e) {} return mem[k]; },
    set(k, v) { mem[k] = v; try { localStorage.setItem(PREFIX + k, JSON.stringify(v)); } catch (e) {} }
  };
  const api = {
    store,
    players(defaults) { return api.store.get('players') || defaults; },
    savePlayers(list) { api.store.set('players', list); },
    /* appId × playerId ごとの記録 */
    track(appId, playerId, defaults) {
      const key = appId + ':' + playerId;
      const d = Object.assign({ value: 500, up: 1, down: 2, rule: 2, updatedAt: 0, ratio: 0.95, min: 80, max: 2000, total: 0, history: [] },
        defaults, migrate(api.store.get(key)));
      const clamp = v => Math.min(d.max, Math.max(d.min, v));
      const save = () => { d.updatedAt = Date.now(); api.store.set(key, d); };
      return {
        data: d,
        value: () => d.value,
        key,
        set(patch) { Object.assign(d, patch); d.value = clamp(d.value); save(); },
        /* opt.hold = true: 正解でも速くしない（見直しボタンを使ったとき等）
           opt.skip = true: 速さを一切変えない（新しい字の練習等） */
        record(ok, points, note, opt = {}) {
          const before = d.value;
          if (!opt.skip && !(ok && opt.hold))
            d.value = clamp(ok ? before * Math.pow(d.ratio, d.up) : before / Math.pow(d.ratio, d.down));
          d.total += ok ? points : 0;
          d.history = d.history.concat({ at: new Date().toISOString(), ok, points: ok ? points : 0, value: Math.round(before), note }).slice(-200);
          save();
        }
      };
    }
  };
  /* 旧ルール(正解2・間違い1)で保存された記録を新ルールへ */
  function migrate(s) {
    if (s && s.rule !== 2) Object.assign(s, { up: 1, down: 2, rule: 2 });
    return s;
  }

  /* ── スプレッドシート(GAS)との同期。URLと合言葉は端末にだけ保存する ── */
  api.sync = {
    config: () => api.store.get('sync') || { url: '', pass: '' },
    setConfig(c) { api.store.set('sync', c); },
    /* この場所から外部へ通信できるか（claude.ai の試作ページはできない） */
    available: () => /(^|\.)github\.io$|^localhost$|^127\.0\.0\.1$/.test(location.hostname),
    async call(body) {
      const c = api.sync.config();
      if (!api.sync.available() || !/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(c.url) || !c.pass) return null;
      /* Content-Type を付けないのは、GASが受けられない事前確認(preflight)を避けるため */
      const res = await fetch(c.url, { method: 'POST', body: JSON.stringify(Object.assign({ pass: c.pass }, body)), signal: AbortSignal.timeout(10000) });
      const json = await res.json();
      if (!json.ok) throw new Error(json.error || 'error');
      return json;
    },
    /* 新しい方を採用。force=true はシート側を優先（端末を初めてつなぐとき） */
    async pull(key, force) {
      const r = await api.sync.call({ action: 'get', key });
      if (!r) return false;
      const local = api.store.get(key);
      if (r.state && (force || !local || r.state.updatedAt > (local.updatedAt || 0))) api.store.set(key, r.state);
      return true;
    },
    async push(key, summary) {
      const state = api.store.get(key);
      if (!state) return false;
      return !!(await api.sync.call({ action: 'put', key, state, summary }));
    }
  };
  window.PopoScore = api;
})();
