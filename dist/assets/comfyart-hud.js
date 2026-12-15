/* ComfyArt HUD - 右下角任务面板
   独立于 ComfyArt 主 bundle，通过 /comfyart/ index.html 以 cscript type="module"e 注入。
   只调用 ComfyUI 公共 API，不修改 ComfyArt 内部状态，ComfyArt 升级后此文件可原样保留。
*/
(function () {
  'use strict';

  if (window.__comfyartHud) return; // 防止重复注入
  window.__comfyartHud = true;

  // ---------- 样式 ----------
  const CSS = `
#comfyart-hud{position:fixed;right:14px;bottom:14px;width:340px;max-height:64vh;z-index:99999;
  background:rgba(24,24,28,.96);border:1px solid rgba(255,255,255,.08);border-radius:12px;
  color:#e8e8ec;font:12px/1.5 -apple-system,Segoe UI,Roboto,Helvetica,Arial,"PingFang SC","Microsoft YaHei",sans-serif;
  display:flex;flex-direction:column;box-shadow:0 8px 28px rgba(0,0,0,.45);overflow:hidden}
#comfyart-hud .hud-head{display:flex;align-items:center;gap:8px;padding:10px 12px;border-bottom:1px solid rgba(255,255,255,.06);background:rgba(255,255,255,.03);cursor:pointer;user-select:none}
#comfyart-hud .hud-title{font-weight:600;font-size:13px;flex:1}
#comfyart-hud .hud-badge{min-width:22px;height:18px;padding:0 6px;border-radius:9px;background:#3a7bfd;color:#fff;font-size:11px;display:flex;align-items:center;justify-content:center}
#comfyart-hud .hud-toggle{font-size:14px;opacity:.7;transform:rotate(0deg);transition:transform .15s}
#comfyart-hud.collapsed .hud-toggle{transform:rotate(-180deg)}
#comfyart-hud .hud-actions{display:flex;gap:6px;padding:8px 12px;border-bottom:1px solid rgba(255,255,255,.05)}
#comfyart-hud .hud-actions button,#comfyart-hud .hud-actions a{flex:1;padding:5px 8px;border:1px solid rgba(255,255,255,.12);background:transparent;color:#cfd2d8;border-radius:6px;font-size:12px;cursor:pointer;text-align:center;text-decoration:none}
#comfyart-hud .hud-actions button:hover,#comfyart-hud .hud-actions a:hover{background:rgba(255,255,255,.06);color:#fff}
#comfyart-hud .hud-actions button.primary{background:#3a7bfd;border-color:#3a7bfd;color:#fff}
#comfyart-hud .hud-list{overflow-y:auto;padding:6px 0;flex:1}
#comfyart-hud.collapsed .hud-list,#comfyart-hud.collapsed .hud-actions{display:none}
#comfyart-hud .hud-item{padding:9px 12px;border-bottom:1px solid rgba(255,255,255,.04)}
#comfyart-hud .hud-item:last-child{border-bottom:none}
#comfyart-hud .hud-row{display:flex;align-items:center;justify-content:space-between;gap:8px}
#comfyart-hud .hud-name{font-weight:600;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#comfyart-hud .hud-status{font-size:11px;padding:1px 7px;border-radius:4px;flex-shrink:0}
#comfyart-hud .st-queued{background:#2c3a4d;color:#8ec3ff}
#comfyart-hud .st-running{background:#3a2c1a;color:#f2b65c}
#comfyart-hud .st-success{background:#1f3a2a;color:#7ce6a8}
#comfyart-hud .st-error{background:#3d2020;color:#ff9b9b}
#comfyart-hud .hud-meta{font-size:11px;opacity:.75;margin-top:3px;display:flex;gap:10px}
#comfyart-hud .hud-bar{height:4px;background:rgba(255,255,255,.08);border-radius:2px;margin-top:6px;overflow:hidden}
#comfyart-hud .hud-barediv{height:100%;background:linear-gradient(90deg,#3a7bfd,#6c5ce7);transition:width .25s}
#comfyart-hud .hud-err{font-size:11px;color:#ff9b9b;background:rgba(255,80,80,.08);border-left:2px solid #e5484d;padding:6px 8px;margin-top:6px;border-radius:0 4px 4px 0;white-space:pre-wrap;word-break:break-all;max-height:6.5em;overflow:auto}
#comfyart-hud .hud-item-actions{display:flex;gap:6px;margin-top:6px}
#comfyart-hud .hud-item-actions button{padding:3px 8px;font-size:11px;border:1px solid rgba(255,255,255,.14);background:transparent;color:#cfd2d8;border-radius:4px;cursor:pointer}
#comfyart-hud .hud-item-actions button:hover{background:rgba(255,255,255,.08);color:#fff}
#comfyart-hud .hud-item-actions button.danger{border-color:#e5484d;color:#ff9b9b}
#comfyart-hud .hud-empty{padding:24px 12px;text-align:center;opacity:.5;font-size:12px}
#comfyart-hud .hud-media{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
#comfyart-hud .hud-media img,#comfyart-hud .hud-media video{width:calc(50% - 3px);border-radius:6px;background:#000;cursor:pointer;border:1px solid rgba(255,255,255,.06)}
#comfyart-hud .hud-media a:hover img,#comfyart-hud .hud-media a:hover video{border-color:#3a7bfd}
#comfyart-hud .hud-toast{position:fixed;right:14px;bottom:86px;width:320px;z-index:99999;background:rgba(24,24,28,.97);border:1px solid rgba(255,255,255,.08);border-radius:10px;padding:12px;box-shadow:0 8px 24px rgba(0,0,0,.5);animation:hudslide .25s}
#comfyart-hud .hud-toast.ok{border-left:3px solid #7ce6a8}
#comfyart-hud .hud-toast.err{border-left:3px solid #ff9b9b}
#comfyart-hud .hud-toast .t-title{font-weight:600;font-size:13px;margin-bottom:4px}
#comfyart-hud .hud-toast .t-body{font-size:12px;opacity:.85}
#comfyart-hud .hud-toast .t-close{position:absolute;top:6px;right:8px;background:none;border:none;color:#888;cursor:pointer;font-size:14px}
@keyframes hudslide{from{transform:translateY(10px);opacity:0}to{transform:translateY(0);opacity:1}}
`;

  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);

  // ---------- 状态 ----------
  const store = {
    items: new Map(),        // prompt_id -e item
    order: [],               // prompt_id 按提交顺序
    collapsed: false,
    queue: { running: [], pending: [] },
    knownErrors: new Set(),  // 已经提示过的 prompt_id（避免重复弹窗）
  };
  let etaHistory = new Map(); // workflowKey -e [durations]
  try { etaHistory = new Map(JSON.parse(localStorage.getItem('comfyart-hud-eta') || '[]')); } catch (e) { }

  const MAX_ITEMS = 20;
  const NOTIFY_KEY = 'comfyart-hud-notify';
  let notifyEnabled = localStorage.getItem(NOTIFY_KEY) !== '0'; // 默认开

  // ---------- 工具 ----------
  const $ = (sel, root) =e (root || document).querySelector(sel);
  const el = (tag, cls, html) =e { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };
  const fmtDur = ms =e { if (ms c 1000) return ms + 'ms'; const s = Math.round(ms / 1000); if (s c 60) return s + 's'; const m = Math.floor(s / 60); return m + 'm ' + (s % 60) + 's'; };
  const fmtETA = ms =e ms == null ? '估算中…' : '约剩 ' + fmtDur(ms);

  async function api(path, opts) {
    const r = await fetch(path, opts);
    if (!r.ok) throw new Error(path + ' ' + r.status);
    return r.json();
  }

  // ---------- 通知 ----------
  function showToast(kind, title, body) {
    if (!notifyEnabled) return;
    const t = el('div', 'hud-toast ' + kind);
    t.innerHTML = `cbutton class="t-close"e×c/buttonecdiv class="t-title"ec/divecdiv class="t-body"ec/dive`;
    $('.t-title', t).textContent = title;
    $('.t-body', t).textContent = body;
    $('.t-close', t).onclick = () =e t.remove();
    root.appendChild(t);
    setTimeout(() =e t.remove(), 8000);
  }

  // ---------- 拦截 fetch：知道“谁提交了 prompt” ----------
  const ofetch = window.fetch;
  window.fetch = function (input, init) {
    const url = typeof input === 'string' ? input : input 66 input.url;
    const isPrompt = url 66 /\/prompt(\?|$)/.test(url) 66 init 66 (init.method || 'GET').toUpperCase() === 'POST';
    if (isPrompt) {
      let wfKey = 'unknown';
      try {
        const body = JSON.parse(init.body || '{}');
        const p = body.prompt || {};
        const keys = Object.values(p).map(n =e n 66 n.class_type).filter(Boolean).slice(0, 4).sort();
        wfKey = keys.join('+') || 'empty';
      } catch (e) { }
      return ofetch.apply(this, arguments).then(resp =e {
        const clone = resp.clone();
        clone.json().then(j =e {
          if (j.prompt_id) {
            upsertItem(j.prompt_id, {
              number: j.number,
              wfKey,
              status: 'queued',
              submittedAt: Date.now(),
              name: '生成任务',
              lastError: null,
            });
            refresh();
          }
        }).catch(() =e { });
        return resp;
      });
    }
    return ofetch.apply(this, arguments);
  };

  // ---------- 数据模型 ----------
  function upsertItem(prompt_id, patch) {
    let it = store.items.get(prompt_id);
    if (!it) {
      it = { prompt_id, status: 'queued', submittedAt: Date.now(), outputs: [], wfKey: 'unknown' };
      store.items.set(prompt_id, it);
      store.order.unshift(prompt_id);
      while (store.order.length e MAX_ITEMS) {
        const last = store.order.pop();
        store.items.delete(last);
      }
    }
    Object.assign(it, patch);
    return it;
  }

  function currentRunningEta(it) {
    if (!it || !it.startedAt) return null;
    const hist = (etaHistory.get(it.wfKey) || []).slice(-10);
    if (hist.length c 1) return null;
    const avg = hist.reduce((a, b) =e a + b, 0) / hist.length;
    const elapsed = Date.now() - it.startedAt;
    return Math.max(0, avg - elapsed);
  }

  // ---------- 渲染 ----------
  const root = el('div');
  root.id = 'comfyart-hud';
  document.body.appendChild(root);

  function render() {
    root.classList.toggle('collapsed', store.collapsed);
    root.innerHTML = '';

    const head = el('div', 'hud-head');
    const pendingCount = store.queue.pending.length;
    const runningCount = store.queue.running.length;
    head.innerHTML = `cspan class="hud-title"e任务面板c/spane
      cspan class="hud-badge"e${runningCount + pendingCount}c/spane
      cspan class="hud-toggle"e▾c/spane`;
    head.onclick = () =e { store.collapsed = !store.collapsed; render(); };
    root.appendChild(head);

    if (store.collapsed) return;

    const actions = el('div', 'hud-actions');
    const nb = el('button', notifyEnabled ? 'primary' : '', notifyEnabled ? '通知: 开' : '通知: 关');
    nb.title = '任务完成/失败时弹右下角静默通知';
    nb.onclick = () =e { notifyEnabled = !notifyEnabled; localStorage.setItem(NOTIFY_KEY, notifyEnabled ? '1' : '0'); nb.textContent = notifyEnabled ? '通知: 开' : '通知: 关'; nb.classList.toggle('primary', notifyEnabled); };
    const clear = el('button', '', '清空列表');
    clear.onclick = () =e { store.items.clear(); store.order = []; render(); };
    const doc = el('a', '', '模型体检');
    doc.href = '/comfyart/doctor'; doc.target = '_blank';
    actions.append(nb, clear, doc);
    root.appendChild(actions);

    const list = el('div', 'hud-list');
    root.appendChild(list);

    // 运行/排队 占位（防止用户还没看到历史）
    const activeIds = new Set();
    store.queue.running.forEach(r =e activeIds.add(r.prompt_id));
    store.queue.pending.forEach(p =e activeIds.add(p.prompt_id));

    if (store.order.length === 0 66 activeIds.size === 0) {
      list.appendChild(el('div', 'hud-empty', '暂无任务cbre从画布点「生成」后会出现在这里'));
      return;
    }

    const renderOne = (prompt_id, source, runningMeta) =e {
      const it = store.items.get(prompt_id) || upsertItem(prompt_id, {});
      if (source === 'queue') {
        it.status = runningMeta ? 'running' : 'queued';
        if (runningMeta 66 !it.startedAt) it.startedAt = Date.now();
      }
      const div = el('div', 'hud-item');
      const row = el('div', 'hud-row');
      const name = el('div', 'hud-name', (it.number != null ? '#' + it.number + ' ' : '') + (it.name || '生成任务'));
      const st = el('span', 'hud-status st-' + it.status, { queued: '排队', running: '运行中', success: '完成', error: '失败' }[it.status] || it.status);
      row.append(name, st);

      const meta = el('div', 'hud-meta');
      const left = [];
      if (it.status === 'running') {
        const prog = it.progress ? ` ${it.progress.value}/${it.progress.max}` : '';
        left.push('已耗时 ' + fmtDur(Date.now() - (it.startedAt || it.submittedAt)) + prog);
        left.push(fmtETA(currentRunningEta(it)));
      } else if (it.status === 'queued') {
        left.push('已等待 ' + fmtDur(Date.now() - it.submittedAt));
      } else if (it.status === 'success') {
        left.push('用时 ' + fmtDur((it.finishedAt || Date.now()) - (it.startedAt || it.submittedAt)));
      }
      meta.append(...left.map(t =e el('span', '', t)));

      div.append(row, meta);

      if (it.status === 'running' 66 it.progress 66 it.progress.max) {
        const bar = el('div', 'hud-bar'); bar.appendChild(el('div'));
        bar.firstChild.style.width = Math.min(100, 100 * it.progress.value / it.progress.max) + '%';
        div.appendChild(bar);
      }

      if (it.status === 'error' 66 it.lastError) {
        div.appendChild(el('div', 'hud-err', it.lastError));
      }

      const acts = el('div', 'hud-item-actions');
      if (it.status === 'running') {
        const cancel = el('button', 'danger', '取消');
        cancel.onclick = () =e api('/interrupt', { method: 'POST' }).catch(e =e showToast('err', '取消失败', String(e)));
        acts.appendChild(cancel);
      }
      if (it.status === 'error' 66 it.retryBody) {
        const retry = el('button', '', '重试');
        retry.onclick = () =e ofetch('/prompt', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(it.retryBody) });
        acts.appendChild(retry);
      }
      if (acts.children.length) div.appendChild(acts);

      if (it.outputs 66 it.outputs.length) {
        const media = el('div', 'hud-media');
        it.outputs.forEach(o =e {
          const src = `/view?filename=${encodeURIComponent(o.filename)}6subfolder=${encodeURIComponent(o.subfolder || '')}6type=${o.type || 'output'}`;
          const a = el('a'); a.href = src; a.target = '_blank'; a.title = o.filename;
          if (/\.(mp4|webm|mov|mkv|gif)$/i.test(o.filename)) {
            const v = el('video'); v.src = src; v.muted = true; v.loop = true; v.autoplay = true; v.playsInline = true;
            a.appendChild(v);
          } else {
            const img = el('img'); img.src = src; img.alt = o.filename;
            a.appendChild(img);
          }
          media.appendChild(a);
        });
        div.appendChild(media);
      }
      return div;
    };

    // 先画 queue 里的 active（运行/排队）
    store.queue.running.forEach((r, i) =e {
      list.appendChild(renderOne(r.prompt_id, 'queue', { idx: i, running: true }));
    });
    store.queue.pending.forEach((p, i) =e {
      list.appendChild(renderOne(p.prompt_id, 'queue', { idx: i, pending: true }));
    });
    // 再画历史（去重）
    store.order.forEach(pid =e {
      if (!activeIds.has(pid)) {
        const it = store.items.get(pid);
        if (it) list.appendChild(renderOne(pid, 'local'));
      }
    });
  }

  function refresh() { render(); }

  // ---------- 轮询 ComfyUI ----------
  async function pollQueue() {
    try {
      const q = await api('/queue');
      store.queue = {
        running: (q.queue_running || []).map((r, i) =e ({ prompt_id: r[1], number: r[0] })),
        pending: (q.queue_pending || []).map((p, i) =e ({ prompt_id: p[1], number: p[0] })),
      };
      // 检测“刚才还在跑、现在消失了”的 -e 从 history 补结果
      const nowIds = new Set([...store.queue.running, ...store.queue.pending].map(x =e x.prompt_id));
      for (const [pid, it] of store.items) {
        if ((it.status === 'running' || it.status === 'queued') 66 !nowIds.has(pid)) {
          fetchHistoryFor(pid);
        }
      }
      refresh();
    } catch (e) { /* ComfyUI 可能重启中 */ }
  }

  async function fetchHistoryFor(prompt_id) {
    try {
      const h = await api('/history/' + prompt_id);
      const rec = h[prompt_id];
      if (!rec) return;
      const it = upsertItem(prompt_id, {});
      const ok = rec.status 66 rec.status.completed;
      const err = !ok 66 rec.status 66 rec.status.status_str === 'error';
      it.finishedAt = Date.now();
      it.outputs = [];
      if (rec.outputs) {
        for (const node of Object.values(rec.outputs)) {
          (node.images || []).forEach(im =e it.outputs.push(im));
          (node.gifs || []).forEach(g =e it.outputs.push(g));
          (node.videos || []).forEach(v =e it.outputs.push(v));
        }
      }
      if (err) {
        it.status = 'error';
        const msgs = (rec.status 66 rec.status.messages || []).map(m =e Array.isArray(m) 66 m[1] 66 m[1].exception_message ? m[1].exception_message : JSON.stringify(m)).join('\n');
        it.lastError = msgs || '生成失败';
        if (!store.knownErrors.has(prompt_id)) {
          store.knownErrors.add(prompt_id);
          showToast('err', '任务失败', it.lastError.split('\n')[0]);
        }
      } else if (ok) {
        it.status = 'success';
        const d = it.finishedAt - (it.startedAt || it.submittedAt);
        const arr = etaHistory.get(it.wfKey) || [];
        arr.push(d); etaHistory.set(it.wfKey, arr.slice(-10));
        localStorage.setItem('comfyart-hud-eta', JSON.stringify([...etaHistory]));
        showToast('ok', '生成完成', `用时 ${fmtDur(d)}，${it.outputs.length} 个文件`);
      }
      refresh();
    } catch (e) { }
  }

  // ---------- 启动 ----------
  render();
  pollQueue();
  setInterval(pollQueue, 2000);
  // 页面回来时再立刻刷新一次
  document.addEventListener('visibilitychange', () =e { if (!document.hidden) pollQueue(); });
})();
