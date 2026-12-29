/* 机悟·政企超脑 官网 v7 共用脚本（单一来源，全站引用）
   包含：首页导航透明/滚动实心 / 自建访问统计 / 移动端菜单 / 首屏影片轮播 / 二维码放大 / 留资表单（弹窗 + 内联） / 资料下载列表渲染
   无任何外部依赖、无第三方埋点。 */
(function () {
  'use strict';
  var q = function (s, r) { return (r || document).querySelector(s); };

  /* ================= 首页：导航覆盖视频，滚动后变实心 ================= */
  (function () {
    var h = q('header.nav.on-film');
    if (!h) return;
    function sync() { h.classList.toggle('solid', window.scrollY > 70); }
    sync();
    addEventListener('scroll', sync, { passive: true });
  })();

  /* ================= http→https / www→根域 归一（OSS 静态托管无服务端跳转，客户端兜底） ================= */
  (function () {
    try {
      var h = location.hostname, p = location.protocol;
      if (!/(^|\.)javis\.org\.cn$|(^|\.)jiwu\.org\.cn$|^javis-s6po\.onrender\.com$/i.test(h)) return; // 只对线上域名归一，本地预览不动
      if ((p === 'http:' || /^www\./i.test(h)) && h !== 'javis-s6po.onrender.com') {
        location.replace('https://' + h.replace(/^www\./i, '') + location.pathname + location.search + location.hash);
      }
    } catch (e) { }
  })();

  /* ================= 自建访问统计（无第三方埋点，数据存自家 D1） ================= */
  (function () {
    try {
      if (!/^https?:$/.test(location.protocol)) return; // 本地 file:// 预览不打点，避免污染统计
      var APIH = ['https://api.javis.org.cn'];
      var dev = /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ? 'mobile' : 'desktop';
      var ref = document.referrer ? new URL(document.referrer).host : '';
      var qs = '/api/ping?p=' + encodeURIComponent(location.pathname) + '&r=' + encodeURIComponent(ref) + '&d=' + dev + '&s=' + encodeURIComponent(location.hostname) + '&t=' + Date.now();
      var hi = 0, img = new Image(1, 1);
      img.onerror = function () { if (++hi < APIH.length) img.src = APIH[hi] + qs; };
      img.src = APIH[0] + qs;
    } catch (e) { }
  })();

  /* ================= 移动端菜单 ================= */
  (function () {
    var menu = q('#menu');
    if (!menu) return;
    var tog = q('.menu-toggle');
    function close() { menu.classList.remove('open'); document.body.classList.remove('menu-open'); }
    Array.prototype.forEach.call(document.querySelectorAll('#menu a'), function (a) { a.addEventListener('click', close); });
    document.addEventListener('click', function (e) {
      if (!menu.classList.contains('open')) return;
      if (menu.contains(e.target) || (tog && tog.contains(e.target))) return;
      close();
    });
    addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
  })();

  /* ================= 二维码放大 ================= */
  (function () {
    var zoomer = q('#zoomer'), zimg = q('#zimg');
    if (!zoomer || !zimg) return;
    function openZoom(src) { zimg.src = src; zoomer.classList.add('open'); document.body.style.overflow = 'hidden'; }
    function closeZoom() {
      zoomer.classList.remove('open');
      document.body.style.overflow = (q('#mback.open')) ? 'hidden' : '';
    }
    Array.prototype.forEach.call(document.querySelectorAll('.cbox .qr, .mqr img, .qr2'), function (img) {
      img.addEventListener('click', function (e) { e.stopPropagation(); openZoom(img.src); });
    });
    zoomer.addEventListener('click', closeZoom);
    var zx = q('#zclose'); if (zx) zx.addEventListener('click', function (e) { e.stopPropagation(); closeZoom(); });
    addEventListener('keydown', function (e) { if (e.key === 'Escape' && zoomer.classList.contains('open')) closeZoom(); });
  })();

  /* ================= 留资表单（唯一线索接口：POST /api/lead） ================= */
  var API_HOSTS = ['https://api.javis.org.cn'];
  function apiFetch(primary, fallback, opts) {
    var urls = [primary, fallback].filter(Boolean), lastErr, i = 0;
    function attempt() {
      var ctl = new AbortController();
      var to = setTimeout(function () { ctl.abort(); }, 8000);
      var o = {}; for (var k in opts) { o[k] = opts[k]; }
      o.signal = ctl.signal;
      return fetch(urls[i], o).then(function (r) { clearTimeout(to); return r; },
        function (e) { clearTimeout(to); lastErr = e; i++; if (i < urls.length) return attempt(); throw lastErr; });
    }
    return attempt();
  }
  var KINDS = {
    eval: { title: '约 40 分钟评估', sub: '选一条最费人的流程，看看现有设备能跑什么、要补什么、怎么验——提交后 1 个工作日内联系您；也可以直接加下方企业微信，对接更快。', submit: '提交申请' },
    demo: { title: '预约远程接入演示（脱敏数据）', sub: '约 30 分钟远程演示：在您的设备上真跑一遍断网大模型，使用脱敏样本数据，全程无需外部设备进场。提交后 1 个工作日内联系您安排时间。', submit: '预约演示' }
  };
  function initLead(wrap) {
    var form = q('form.lead-form', wrap);
    if (!form) return;
    var okcard = q('.m-okcard', wrap);
    var msg = q('.mmsg', form);
    var btn = q('.msubmit', form);
    var ck = q('input[name="consent"]', form);
    function showMsg(t, isErr) { if (!msg) return; msg.textContent = t; msg.className = isErr ? 'mmsg err' : 'mmsg ok'; }
    function setKind(kind) {
      var k = KINDS[kind] || KINDS.eval;
      var t = q('.lw-title', wrap), s = q('.lw-sub', wrap);
      if (t) t.textContent = k.title;
      if (s) s.textContent = k.sub;
      if (btn) btn.textContent = k.submit;
      form.setAttribute('data-kind', kind);
    }
    form.setAttribute('data-kind', form.getAttribute('data-kind') || 'eval');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (msg) { msg.className = 'mmsg'; msg.textContent = ''; }
      var val = function (n) { var el = q('[name="' + n + '"]', form); return el ? (el.value || '').trim() : ''; };
      var ccRaw = val('cc'), pw = val('pw'), need = val('need');
      var parts = ccRaw.split(/\s+/).filter(Boolean);
      var company = parts.length > 1 ? parts.slice(0, -1).join(' ') : ccRaw;
      var contact = parts.length > 1 ? parts[parts.length - 1] : '';
      if (!company) return showMsg('请填写公司 / 单位名称', true);
      if (!pw) return showMsg('请填写电话或微信号（至少一项），方便我们联系您', true);
      if (!need) return showMsg('请简单介绍一下需求', true);
      if (need.length < 4) return showMsg('需求介绍再详细一点会更高效（4 字以上即可）', true);
      if (!ck || !ck.checked) {
        var row = ck && ck.closest ? ck.closest('.chk') : null;
        if (row) row.classList.add('err');
        return showMsg('请先阅读并勾选同意《隐私政策》，我们才能联系您', true);
      }
      var row2 = ck.closest ? ck.closest('.chk') : null;
      if (row2) row2.classList.remove('err');
      if (btn) { btn.disabled = true; }
      var old = btn ? btn.textContent : '';
      if (btn) btn.textContent = '提交中…';
      var apiPath = form.getAttribute('data-api') || (API_HOSTS[0] + '/api/lead');
      var apiFallback = form.getAttribute('data-api-fallback') || '';
      apiFetch(apiPath, apiFallback, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: form.getAttribute('data-kind') || 'eval', company: company, contact: contact,
          title: val('title'), phone: pw, wechat: '', need: need, consent: true
        })
      }).then(function (resp) {
        return resp.json().catch(function () { return {}; }).then(function (data) {
          if (resp.ok && data && data.ok) {
            if (form) form.style.display = 'none';
            if (okcard) okcard.classList.add('on');
            else showMsg('已收到您的申请，工作人员将在 1 个工作日内与您联系。', false);
          } else showMsg((data && data.error) || '提交失败，请稍后再试，或直接加企业微信', true);
        });
      }).catch(function () {
        showMsg('网络开小差了，请稍后再试，或直接加企业微信（二维码见右）', true);
      }).then(function () {
        if (btn) { btn.disabled = false; btn.textContent = old; }
      });
    });
    return { setKind: setKind, form: form };
  }
  var leadInstances = [];
  Array.prototype.forEach.call(document.querySelectorAll('.lead-wrap'), function (w) {
    var inst = initLead(w); if (inst) leadInstances.push(inst);
  });
  var mback = q('#mback');
  function closeModal() { if (mback) mback.classList.remove('open'); document.body.style.overflow = ''; }
  function openModal(kind) {
    if (!mback) return;
    var inst = null;
    for (var i = 0; i < leadInstances.length; i++) { if (mback.contains(leadInstances[i].form)) { inst = leadInstances[i]; } }
    if (inst) {
      inst.setKind(kind);
      var form = inst.form, ok = q('.m-okcard', mback);
      form.reset(); form.style.display = '';
      if (ok) ok.classList.remove('on');
      var m = q('.mmsg', form); if (m) { m.className = 'mmsg'; m.textContent = ''; }
      var err = q('.chk.err', form); if (err) err.classList.remove('err');
    }
    mback.classList.add('open');
    document.body.style.overflow = 'hidden';
    var f = q('input[name=cc]', mback); if (f) setTimeout(function () { f.focus(); }, 60);
  }
  Array.prototype.forEach.call(document.querySelectorAll('[data-open]'), function (a) {
    a.addEventListener('click', function (e) { e.preventDefault(); openModal(a.getAttribute('data-open')); });
  });
  if (mback) {
    var mc = q('#mclose'); if (mc) mc.addEventListener('click', closeModal);
    var mok = q('[data-close="ok"]'); if (mok) mok.addEventListener('click', closeModal);
    mback.addEventListener('click', function (e) { if (e.target === mback) closeModal(); });
    addEventListener('keydown', function (e) { if (e.key === 'Escape' && mback.classList.contains('open')) closeModal(); });
  }

  /* ================= 资料下载列表 =================
     新增文件：把文件放进 assets/downloads/ 后，在下面 DL 数组加一行。 */
  /* DL-LIST-START */
  var DL = [
    { t: "机悟·甲维思 JAVIS 宣传册", d: "让 AI 真正干活 · 两条主线 · 三组产品 · 某院真实案例 · 先 POC", f: "机悟·甲维思 JAVIS宣传册.pdf", s: "1.4 MB", date: "2026-10" }
  ];
  /* DL-LIST-END */
  (function () {
    var box = q('#dlList');
    if (!box) return;
    if (!DL.length) {
      box.innerHTML = '<div class="dl-empty">资料整理中，即将上线。<br>着急可先来信索取：info@javis.org.cn</div>';
      return;
    }
    var ICON = { pdf: 'pdf', ppt: 'ppt', pptx: 'ppt', doc: 'doc', docx: 'doc', zip: 'zip', rar: 'zip', xls: 'doc', xlsx: 'doc' };
    box.innerHTML = DL.map(function (x) {
      var ext = (x.f.split('.').pop() || '').toLowerCase();
      var label = ext === 'pptx' ? 'PPT' : (ext === 'docx' ? 'DOC' : ext.toUpperCase());
      var cls = ICON[ext] || '';
      var sub = [x.d, x.s, x.date].filter(Boolean).join(' · ');
      return '<div class="dl-item">'
        + '<div class="dl-ico ' + cls + '">' + label + '</div>'
        + '<div class="dl-meta"><b>' + x.t + '</b><span>' + sub + '</span></div>'
        + '<a class="dl-btn" href="assets/downloads/' + encodeURIComponent(x.f) + '" download>下载</a>'
        + '</div>';
    }).join('');
  })();

  /* ================= 首屏影片轮播（仅首页有 .film） ================= */
  (function () {
    var film = q('.film');
    if (!film) return;
    var v = q('video', film), dots = q('#filmDots'), playBtn = q('.play', film);
    if (!v) return;
    var BASE = (window.JAVIS_MEDIA_BASE || 'assets/videos/');   // 视频托管前缀：首页模板注入，默认站内路径
    var LAND = ['hero126_1080p.mp4', 'bts_1080p.mp4'];   // hero126=品牌片2:06；bts=幕后花絮「屏前精彩屏后辛苦」3:47(2026-12-26)；横版轮播,播完自动接下一支
    var PORT = ['hero126_p2.mp4'];    // 竖版（1080×2400，手机实际比例）：原画 2.39 满宽 + 同帧模糊填充，cover 下两侧不裁
    var i = 0, mode = null, timer = null, soundOn = false;
    var pre = document.createElement('video');
    pre.muted = true; pre.preload = 'auto'; pre.setAttribute('playsinline', '');
    pre.style.cssText = 'position:absolute;top:0;left:-9999px;width:1px;height:1px;opacity:0;pointer-events:none';
    function isPortrait() { return window.matchMedia('(max-width:767px) and (orientation: portrait)').matches; }
    function list() { return isPortrait() ? PORT : LAND; }
    function posterOf(n) { return BASE + n.replace(/\.mp4$/, '_poster.jpg') + '?v=2'; }  // ?v=N 换封面内容时递增，绕开浏览器/边缘缓存
    function saveData() {
      try { var c = navigator.connection; if (c && c.saveData) return true; if (c && /(^|-)2g$/.test(c.effectiveType || '')) return true; } catch (e) { }
      return false;
    }
    function calmMotion() { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } }
    function markDots() {
      if (!dots) return;
      var bs = dots.querySelectorAll('button');
      for (var k = 0; k < bs.length; k++) { bs[k].classList.toggle('on', k === i); bs[k].setAttribute('aria-selected', k === i ? 'true' : 'false'); }
    }
    function buildDots() {
      if (!dots) return;
      dots.innerHTML = '';
      if (LAND.length < 2) { dots.style.display = 'none'; return; }   // 单支片不出圆点
      for (var k = 0; k < LAND.length; k++) {
        var b = document.createElement('button');
        b.type = 'button'; b.setAttribute('role', 'tab');
        b.setAttribute('aria-label', '第 ' + (k + 1) + ' 套影片（共 ' + LAND.length + ' 套轮播）');
        (function (kk) { b.addEventListener('click', function () { play(kk); }); })(k);
        dots.appendChild(b);
      }
    }
    function primeNext() {
      var l = list();
      if (l.length < 2) return;                       // 单支片无需预载下一支（省流量）
      pre.src = BASE + l[(i + 1) % l.length];
      try { pre.load(); } catch (e) { }
    }
    function play(idx, doPlay) {
      var l = list(), n = l.length;
      i = ((idx % n) + n) % n;
      var name = l[i];
      v.poster = posterOf(name);
      v.muted = !soundOn; v.setAttribute('playsinline', '');
      v.src = BASE + name;
      try { v.load(); } catch (e) { }
      if (doPlay !== false) { var p = v.play(); if (p && p.catch) p.catch(function () { film.classList.add('needs-tap'); }); }
      markDots();
      clearTimeout(timer);
      if (doPlay !== false) timer = setTimeout(primeNext, 3000);
    }
    /* 声音开关：浏览器只允许静音自动播放，点一下才出声 */
    var snd = document.createElement('button');
    snd.className = 'snd'; snd.type = 'button'; snd.setAttribute('aria-label', '开启声音');
    snd.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">' +
      '<path class="spk" d="M4 9.2v5.6h3.5L12.8 19V5L7.5 9.2H4z"/>' +
      '<path class="wv" d="M16.1 8.6a4.9 4.9 0 0 1 0 6.8"/>' +
      '<path class="wv" d="M18.6 6.2a8.4 8.4 0 0 1 0 11.6"/></svg>';
    film.appendChild(snd);
    snd.addEventListener('click', function () {
      soundOn = !soundOn;
      v.muted = !soundOn;
      snd.classList.toggle('on', soundOn);
      snd.setAttribute('aria-label', soundOn ? '关闭声音' : '开启声音');
      if (soundOn && v.paused) { var pp = v.play(); if (pp && pp.catch) pp.catch(function () { }); }
    });
    v.addEventListener('ended', function () {
      if (list().length > 1) { play(i + 1); return; }  // 多支=轮播
      v.currentTime = 0;                               // 单支=循环
      var p = v.play(); if (p && p.catch) p.catch(function () { });
    });
    if (playBtn) playBtn.addEventListener('click', function () {
      film.classList.remove('needs-tap'); v.muted = !soundOn;
      if (!film.dataset.started) { film.dataset.started = '1'; play(0, true); return; }
      var p = v.play(); if (p && p.catch) p.catch(function () { });
      primeNext();
    });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (e.isIntersecting) { if (v.paused && !film.classList.contains('needs-tap')) v.play().catch(function () { }); }
          else { try { v.pause(); } catch (err) { } }
        });
      }, { threshold: .05 }).observe(film);
    }
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) { try { v.pause(); } catch (e) { } }
      else if (v.paused && !film.classList.contains('needs-tap')) v.play().catch(function () { });
    });
    /* 触摸滑动切换影片：横滑=切支(左滑下一支/右滑上一支)，竖滑=正常滚动不拦截；圆点仍可点 */
    var swX = 0, swY = 0, swOn = false;
    film.addEventListener('touchstart', function (e) {
      if (e.touches.length !== 1) { swOn = false; return; }
      swX = e.touches[0].clientX; swY = e.touches[0].clientY; swOn = true;
    }, { passive: true });
    film.addEventListener('touchend', function (e) {
      if (!swOn) return; swOn = false;
      if (list().length < 2) return;
      var t = e.changedTouches[0];
      var dx = t.clientX - swX, dy = t.clientY - swY;
      if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy)) return;
      film.classList.remove('needs-tap');
      play(dx < 0 ? i + 1 : i - 1);
    }, { passive: true });
    mode = isPortrait();
    window.addEventListener('resize', function () {
      var m = isPortrait(); if (m === mode) return; mode = m;
      var cur = (v.currentSrc || v.src || '').split('/').pop();
      if (cur && list()[i] !== cur) play(i);   // 只有横/竖片不同才重载，别让旋转重启整片
    });
    document.body.appendChild(pre);
    buildDots();
    var autoPlay = !saveData() && !calmMotion();
    if (!autoPlay) film.classList.add('needs-tap');
    function startFilm() { if (film.dataset.started) return; film.dataset.started = '1'; play(0, autoPlay); }
    if (document.readyState === 'complete') startFilm();
    else {
      window.addEventListener('load', function () { setTimeout(startFilm, 120); }, { once: true });
      setTimeout(startFilm, 3500);
    }
  })();
})();

/* ================= 内容保护：禁另存/禁复制/禁拖拽（前端层，抬高抓取成本） ================= */
(function () {
  var isField = function (t) { return t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName || ''); };
  document.addEventListener('contextmenu', function (e) {
    if (isField(e.target)) return;
    e.preventDefault();
  });
  document.addEventListener('copy', function (e) { if (!isField(e.target)) e.preventDefault(); });
  document.addEventListener('cut', function (e) { if (!isField(e.target)) e.preventDefault(); });
  document.addEventListener('dragstart', function (e) {
    var t = e.target;
    if (t && /^(IMG|VIDEO|A)$/.test(t.tagName || '')) e.preventDefault();
  });
  var harden = function (v) {
    try {
      v.setAttribute('controlslist', 'nodownload noplaybackrate noremoteplayback');
      v.setAttribute('disablepictureinpicture', '');
      v.setAttribute('playsinline', '');
      v.setAttribute('webkit-playsinline', '');
      v.setAttribute('draggable', 'false');
      v.addEventListener('contextmenu', function (e) { e.preventDefault(); });
      /* 长按 watchdog：部分第三方浏览器(微信/QQ 内核)不认 contextmenu 拦截，touch 层再兜一道 */
      var lt = null;
      v.addEventListener('touchstart', function () { lt = setTimeout(function () { v.blur(); }, 450); }, { passive: true });
      v.addEventListener('touchend', function () { clearTimeout(lt); }, { passive: true });
      v.addEventListener('touchmove', function () { clearTimeout(lt); }, { passive: true });
    } catch (err) { }
  };
  document.querySelectorAll('video').forEach(harden);
  var mo = new MutationObserver(function (ms) {
    ms.forEach(function (m) {
      (m.addedNodes || []).forEach(function (n) {
        if (n.tagName === 'VIDEO') harden(n);
      });
    });
  });
  try { mo.observe(document.documentElement, { childList: true, subtree: true }); } catch (err) { }
})();

/* ================= 一键安装「机悟JAVIS」（PWA beforeinstallprompt 驱动） ================= */
(function () {
  var deferred = null;
  var standalone = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone;
  if (standalone) return;                       // 已装成 App：不显示按钮，也不打扰
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault(); deferred = e;
    document.documentElement.classList.add('can-ip');
    var b = document.querySelector('.ip-btn');
    if (b) b.addEventListener('click', install); // 只绑一次
  });
  window.addEventListener('appinstalled', function () {
    document.documentElement.classList.remove('can-ip');
    var b = document.querySelector('.ip-btn');
    if (b) { b.classList.add('done'); b.textContent = '✓ 已加入桌面，从图标打开即是全屏 App'; b.removeEventListener('click', install); }
  });
  function install(ev) {
    ev.preventDefault();
    if (!deferred) return;
    deferred.prompt();
    deferred.userChoice.then(function (r) {
      if (r && r.outcome === 'accepted') {
        document.documentElement.classList.remove('can-ip');
        var b = document.querySelector('.ip-btn');
        if (b) { b.classList.add('done'); b.textContent = '✓ 已安装，回到桌面点「机悟JAVIS」图标'; }
      }
      deferred = null;
    });
  }
  /* iOS Safari / 微信内核不发 beforeinstallprompt：按钮永远不显示，金框里的两步教程就是唯一路径 */
})();

/* ================= 行业动态留言（对接 api /api/comments：公开读、先审后展示） ================= */
(function () {
  var form = document.getElementById('cmtForm'), list = document.getElementById('cmtList');
  if (!form || !list) return;
  var API = 'https://api.javis.org.cn';
  var slug = (location.pathname.split('/').pop() || '').slice(0, 80);
  function el(t, c, txt) { var e = document.createElement(t); if (c) e.className = c; if (txt != null) e.textContent = txt; return e; }
  function render(d) {
    list.innerHTML = '';
    if (!d || !d.ok) { list.appendChild(el('p', 'cmt-none', '留言暂时加载不出来，仍可以提交——我们会收到。')); return; }
    var cs = d.comments || [];
    if (!cs.length) { list.appendChild(el('p', 'cmt-none', '还没有留言——第一个说说您的看法？越具体，越有人接话。')); return; }
    cs.forEach(function (c) {
      var it = el('div', 'cmt-item');
      var h = el('div', 'cmt-meta');
      h.appendChild(el('b', null, c.name || '访客'));
      h.appendChild(el('span', 'cmt-date', String(c.created || '').slice(0, 10)));
      it.appendChild(h);
      it.appendChild(el('p', 'cmt-txt', c.text));
      list.appendChild(it);
    });
  }
  fetch(API + '/api/comments?slug=' + encodeURIComponent(slug))
    .then(function (r) { return r.json(); }).then(render)
    .catch(function () { render(null); });
  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    var f = form.elements, msg = form.querySelector('.cmt-msg'), btn = form.querySelector('button[type=submit]');
    if ((f.text.value || '').trim().length < 2) { msg.textContent = '请先写几个字'; return; }
    btn.disabled = true; msg.textContent = '提交中…';
    fetch(API + '/api/comments', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ slug: slug, name: f.nick.value, contact: f.contact.value, text: f.text.value, website: f.website.value }) })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        btn.disabled = false;
        if (d && d.ok) { form.reset(); msg.textContent = '✓ 已提交——通过后即显示在本页；留了联系方式的，我们会尽快回复'; }
        else msg.textContent = (d && d.error) || '提交失败，稍后再试，或直接加官方微信';
      })
      .catch(function () { btn.disabled = false; msg.textContent = '网络不通，稍后再试'; });
  });
})();

  /* ================= 表格列宽自适应（v7.2.10） =================
     按内容量给列分配宽度：短列(标签/数字)收到内容自然宽，长文列按 sqrt(自然宽) 权重分剩余；
     跳过 is-fixed(手工列宽) / colspan 表 / 手机端 .tbl 堆叠态；no-JS 回退浏览器 auto 布局 */
  (function () {
    var ms = null;
    function initMs() {
      ms = document.createElement('span');
      ms.setAttribute('aria-hidden', 'true');
      ms.style.cssText = 'position:absolute;left:-9999px;top:0;visibility:hidden;white-space:nowrap;pointer-events:none';
      document.body.appendChild(ms);
    }
    function measure(text, f) {
      ms.style.fontFamily = f.family; ms.style.fontSize = f.size; ms.style.fontWeight = f.weight;
      ms.style.fontStyle = f.style; ms.style.letterSpacing = f.ls;
      ms.textContent = text;
      return ms.getBoundingClientRect().width;
    }
    function fontOf(el) {
      var cs = getComputedStyle(el);
      return { family: cs.fontFamily, size: cs.fontSize, weight: cs.fontWeight, style: cs.fontStyle, ls: cs.letterSpacing };
    }
    function balance(t) {
      if (t.classList.contains('is-fixed')) return;
      if (t.querySelector('colgroup:not([data-sc])')) return;
      if (getComputedStyle(t).display !== 'table') return;
      var old = t.querySelector('colgroup[data-sc]'); if (old) old.parentNode.removeChild(old);
      var rows = t.rows, i, j, k;
      if (rows.length < 2) return;
      var n = rows[0].cells.length;
      if (n < 2 || n > 9) return;
      for (i = 0; i < rows.length; i++) if (rows[i].cells.length !== n) return;
      var W = t.clientWidth; if (W < 120) return;
      var nat = [], mn = [];
      for (i = 0; i < n; i++) { nat.push(0); mn.push(0); }
      for (i = 0; i < rows.length; i++) {
        var cells = rows[i].cells;
        for (j = 0; j < n; j++) {
          var cell = cells[j], cs = getComputedStyle(cell);
          var pad = (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0)
                  + (parseFloat(cs.borderLeftWidth) || 0) + (parseFloat(cs.borderRightWidth) || 0) + 1;
          var lines = ((cell.innerText || cell.textContent || '') + '').replace(/\u00a0/g, ' ').split('\n');
          var f = null, line, w;
          for (k = 0; k < lines.length; k++) {
            line = lines[k].replace(/\s+/g, ' ').trim();
            if (!line) continue;
            if (!f) f = fontOf(cell);
            w = measure(line, f) + pad;
            if (w > nat[j]) nat[j] = w;
            var segs = line.match(/[A-Za-z0-9_.,%+\-\/×·:;=()\[\]{}@#&*?!'"<>|~`$^]+|[\u2e80-\u9fff\u3000-\u303f\uff00-\uffef]/g) || [];
            for (var s = 0; s < segs.length; s++) {
              w = measure(segs[s], f) + pad;
              if (w > mn[j]) mn[j] = w;
            }
          }
          if (!nat[j]) { f = f || fontOf(cell); nat[j] = measure('国', f) + pad; if (nat[j] > mn[j]) mn[j] = nat[j]; }
        }
      }
      var share = W / n, natSum = 0, rigidSum = 0, rigid = [], flex = [];
      for (i = 0; i < n; i++) natSum += nat[i];
      var widths = new Array(n);
      if (!natSum) return;
      if (natSum <= W) {
        /* 所有列单行都放得下：按自然宽等比撑满（不把任何一列拉成空壳） */
        for (i = 0; i < n; i++) widths[i] = W * nat[i] / natSum;
      } else {
        for (i = 0; i < n; i++) {
          if (nat[i] <= share * 1.02) { rigid.push(i); rigidSum += nat[i]; } else flex.push(i);
        }
        if (!flex.length) {
          for (i = 0; i < n; i++) widths[i] = W * nat[i] / natSum;
        } else {
          for (i = 0; i < rigid.length; i++) widths[rigid[i]] = nat[rigid[i]];
          var rem = W - rigidSum, alloc = {}, pool = flex.slice(), guard = 0;
          while (pool.length && guard++ < 6) {
            var wsum = 0, next = [];
            for (i = 0; i < pool.length; i++) wsum += Math.sqrt(nat[pool[i]]);
            for (i = 0; i < pool.length; i++) {
              var ci = pool[i], a = rem * Math.sqrt(nat[ci]) / wsum;
              if (a < mn[ci]) { alloc[ci] = mn[ci]; rem -= mn[ci]; } else next.push(ci);
            }
            if (next.length === pool.length) {
              for (i = 0; i < next.length; i++) alloc[next[i]] = rem * Math.sqrt(nat[next[i]]) / wsum;
              pool = []; break;
            }
            pool = next;
          }
          for (i = 0; i < flex.length; i++) {
            j = flex[i];
            widths[j] = (alloc[j] != null) ? alloc[j] : mn[j];
          }
        }
      }
      var sum = 0; for (i = 0; i < n; i++) sum += widths[i];
      if (!(sum > 0) || sum > W * 1.03) return;
      var cg = document.createElement('colgroup'); cg.setAttribute('data-sc', '1');
      for (i = 0; i < n; i++) {
        var col = document.createElement('col');
        col.style.width = (widths[i] / sum * 100).toFixed(2) + '%';
        cg.appendChild(col);
      }
      t.insertBefore(cg, t.firstChild);
      t.classList.add('js-cols');
    }
    function run() {
      if (!ms) initMs();
      var ts = document.querySelectorAll('table.art-table, table.tbl');
      for (var i = 0; i < ts.length; i++) { try { balance(ts[i]); } catch (e) { window.__scErr = (window.__scErr || '') + (e && e.message) + ' @' + ts[i].className + '; '; } }
    }
    var timer = null;
    function schedule() { clearTimeout(timer); timer = setTimeout(run, 180); }
    function start() { run(); setTimeout(run, 500); }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
    else start();
    addEventListener('load', schedule);
    addEventListener('resize', schedule);
  })();

/* ================= 站内搜索（导航放大镜 → 覆盖层，索引懒加载 assets/search-index.json） =================
   索引由 tools/build_search_v7.py 生成：docs = [[url, title, date, tag, dek, body], ...]
   匹配规则：中文按子串匹配（空格分隔 = 多词 AND，全部命中才计入；无结果时退化为 OR）；
   权重：标题 14(+开头 6) > 摘要 7 > 标签 5 > 正文 4起（越靠前越高）；同分按日期倒序。 */
(function () {
  'use strict';
  var q = function (s, r) { return (r || document).querySelector(s); };
  var ov = q('#ss'), btn = q('#navSearch'), inp = q('#ssInp'), list = q('#ssList'),
      msg = q('#ssMsg'), chips = q('#ssChips'), xbtn = q('#ssClose');
  if (!ov || !btn || !inp || !list) return;
  var docs = null, loading = false, timer = null, cur = '', onIdx = -1, maxShown = 30;

  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; });
  }
  function hl(text, terms) {
    var low = String(text).toLowerCase(), out = '', i = 0, n = text.length;
    while (i < n) {
      var best = -1, bl = 0;
      for (var k = 0; k < terms.length; k++) {
        var p = low.indexOf(terms[k], i);
        if (p >= 0 && (best < 0 || p < best || (p === best && terms[k].length > bl))) { best = p; bl = terms[k].length; }
      }
      if (best < 0) { out += esc(text.slice(i)); break; }
      out += esc(text.slice(i, best)) + '<mark>' + esc(text.slice(best, best + bl)) + '</mark>';
      i = best + bl;
    }
    return out;
  }
  function prep() {
    for (var i = 0; i < docs.length; i++) {
      var d = docs[i];
      d._t = (d[1] || '').toLowerCase(); d._g = (d[3] || '').toLowerCase();
      d._k = (d[4] || '').toLowerCase(); d._b = (d[5] || '').toLowerCase();
    }
  }
  function score(d, terms, needAll) {
    var sc = 0, hit = 0;
    for (var i = 0; i < terms.length; i++) {
      var t = terms[i], s = 0, p;
      p = d._t.indexOf(t); if (p >= 0) s += 14 + (p === 0 ? 6 : 0);
      p = d._g.indexOf(t); if (p >= 0) s += 5;
      p = d._k.indexOf(t); if (p >= 0) s += 7;
      p = d._b.indexOf(t); if (p >= 0) s += 4 + Math.max(0, 3 - Math.floor(p / 300));
      if (!s) { if (needAll) return 0; continue; }
      hit++; sc += s;
    }
    return hit ? sc : 0;
  }
  function snippet(d, terms) {
    var b = d[5] || d[4] || '', low = b.toLowerCase(), pos = -1;
    for (var i = 0; i < terms.length; i++) { var p = low.indexOf(terms[i]); if (p >= 0 && (pos < 0 || p < pos)) pos = p; }
    if (pos < 0) return hl(b.slice(0, 96), terms);
    var st = Math.max(0, pos - 36);
    return (st > 0 ? '…' : '') + hl(b.slice(st, st + 108), terms) + '…';
  }
  function setMsg(html) { if (msg) msg.innerHTML = html; }
  function emptyState() {
    if (chips) chips.hidden = false;
    list.innerHTML = ''; setMsg('');
  }
  function run(qs) {
    cur = qs || '';
    var terms = cur.toLowerCase().replace(/^\s+|\s+$/g, '').split(/\s+/).filter(Boolean);
    if (!terms.length) { emptyState(); return; }
    if (chips) chips.hidden = true;
    if (!docs) { setMsg(loading ? '正在加载索引…' : '索引还未就绪，请稍候…'); return; }
    var res = [], i, d, s;
    for (i = 0; i < docs.length; i++) {
      d = docs[i]; s = score(d, terms, true);
      if (s > 0) res.push([s, d]);
    }
    if (!res.length && terms.length > 1) {
      for (i = 0; i < docs.length; i++) {
        d = docs[i]; s = score(d, terms, false);
        if (s > 0) res.push([s, d]);
      }
    }
    res.sort(function (a, b) {
      if (b[0] !== a[0]) return b[0] - a[0];
      var da = a[1][2] || '', db = b[1][2] || '';
      if (db !== da) return db < da ? -1 : 1;
      return 0;
    });
    onIdx = -1;
    if (!res.length) {
      list.innerHTML = '';
      setMsg('没有找到与 <b>' + esc(cur) + '</b> 相关的内容。换个更短的关键词试试，例如「昇腾」「DeepSeek」「本地部署」「微调」「案例」。');
      return;
    }
    var n = Math.min(res.length, maxShown), html = '';
    html += '<div class="ss-stat">找到 ' + res.length + ' 条结果' + (res.length > n ? '，显示前 ' + n + ' 条' : '') + ' · 按 Enter 打开第一条</div>';
    for (i = 0; i < n; i++) {
      d = res[i][1];
      var meta = (d[2] ? esc(d[2]) + ' · ' : '') + esc(d[3] || '');
      html += '<a class="ss-row" href="' + esc(d[0]) + '">'
        + '<span class="ss-t">' + hl(d[1] || '', terms) + '</span>'
        + (meta ? '<span class="ss-m">' + meta + '</span>' : '')
        + '<span class="ss-s">' + snippet(d, terms) + '</span></a>';
    }
    list.innerHTML = html;
    setMsg('');
  }
  function load() {
    if (docs || loading) return;
    loading = true;
    if (typeof fetch !== 'function') { loading = false; setMsg('当前浏览器不支持站内搜索。'); return; }
    fetch('assets/search-index.json').then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    }).then(function (j) {
      docs = (j && j.docs) || []; prep(); loading = false;
      if (inp.value.replace(/^\s+|\s+$/g, '')) run(inp.value); else setMsg('');
    }).catch(function () {
      loading = false;
      setMsg('搜索索引加载失败（请检查网络后关闭重试）。');
    });
  }
  function open() {
    var menu = q('#menu');
    if (menu && menu.classList.contains('open')) { menu.classList.remove('open'); document.body.classList.remove('menu-open'); }
    ov.classList.add('open'); ov.setAttribute('aria-hidden', 'false'); btn.setAttribute('aria-expanded', 'true');
    document.body.classList.add('ss-open');
    load();
    setTimeout(function () { try { inp.focus(); inp.select(); } catch (e) { } }, 30);
  }
  function close() {
    ov.classList.remove('open'); ov.setAttribute('aria-hidden', 'true'); btn.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('ss-open');
  }
  function move(step) {
    var rows = list.querySelectorAll('.ss-row');
    if (!rows.length) return;
    if (onIdx >= 0 && rows[onIdx]) rows[onIdx].classList.remove('on');
    onIdx = (onIdx + step + rows.length) % rows.length;
    rows[onIdx].classList.add('on');
    if (rows[onIdx].scrollIntoView) rows[onIdx].scrollIntoView({ block: 'nearest' });
  }
  btn.addEventListener('click', function () { ov.classList.contains('open') ? close() : open(); });
  if (xbtn) xbtn.addEventListener('click', close);
  ov.addEventListener('click', function (e) { if (e.target === ov) close(); });
  document.addEventListener('keydown', function (e) {
    if (!ov.classList.contains('open')) return;
    if (e.key === 'Escape') { close(); return; }
    if (e.key === 'ArrowDown' && e.target !== inp) { e.preventDefault(); move(1); }
  });
  inp.addEventListener('input', function () {
    clearTimeout(timer);
    var v = inp.value;
    timer = setTimeout(function () { run(v); }, 130);
  });
  inp.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') {
      var first = list.querySelector('.ss-row.on') || list.querySelector('.ss-row');
      if (first) { e.preventDefault(); location.href = first.getAttribute('href'); }
    } else if (e.key === 'ArrowDown') { e.preventDefault(); move(1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1); }
  });
  if (chips) {
    chips.addEventListener('click', function (e) {
      var c = e.target.closest && e.target.closest('.ss-chip');
      if (!c) return;
      inp.value = c.getAttribute('data-q') || c.textContent;
      run(inp.value); inp.focus();
    });
  }
})();
