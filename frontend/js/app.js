/* ============================================================
   AgentScope 智能体科普站 · 全站逻辑
   - 数据来自 data/entries.js 的 window.SITE_DATA
   - 互动用 localStorage 本地持久化（无后端）
   ============================================================ */
(function () {
  'use strict';

  var DATA = window.SITE_DATA || { categories: [], entries: [] };
  var ENTRIES = DATA.entries || [];
  var CATS = DATA.categories || [];

  var MEDIA_LABEL = { image: '图文', doc: '文档', audio: '音频', video: '视频' };
  var MEDIA_TAG_CLASS = { image: '', doc: 'tag-violet', audio: 'tag-cyan', video: 'tag-green' };
  var SLUG_LABEL = { principle: '原理讲解', capability: '能力拆解', gallery: '作品示例', compare: '效果对比', notes: '实验记录' };
  var SLUG_PAGE = { principle: 'principle.html', capability: 'capability.html', gallery: 'pages/gallery.html', compare: 'compare.html', notes: 'notes.html' };

  /* ---------- 工具 ---------- */
  function byId(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function getEntry(id) {
    for (var i = 0; i < ENTRIES.length; i++) {
      if (String(ENTRIES[i].entry_id) === String(id)) return ENTRIES[i];
    }
    return null;
  }
  function bySlug(slug) {
    return ENTRIES.filter(function (e) { return e.slug === slug; });
  }
  function fmtTime(ts) {
    var d = new Date(ts);
    var p = function (n) { return n < 10 ? '0' + n : n; };
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }

  /* ---------- localStorage 封装 ---------- */
  var LS = {
    get: function (k, def) {
      try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : def; } catch (e) { return def; }
    },
    set: function (k, v) {
      try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* 隐私模式下忽略 */ }
    }
  };

  /* ---------- 点赞 ---------- */
  function likedSet() { return LS.get('as_liked', []); }
  function likeCount(id) {
    var base = (getEntry(id) || {}).likes || 0;
    var extra = LS.get('as_like_extra', {})[id] || 0;
    return base + extra;
  }
  function doLike(id) {
    var liked = likedSet();
    var i = liked.indexOf(String(id));
    if (i > -1) return false;
    liked.push(String(id));
    LS.set('as_liked', liked);
    var extra = LS.get('as_like_extra', {});
    extra[id] = (extra[id] || 0) + 1;
    LS.set('as_like_extra', extra);
    return true;
  }
  function bindLikes(root) {
    var btns = (root || document).querySelectorAll('[data-like]');
    Array.prototype.forEach.call(btns, function (btn) {
      var id = btn.getAttribute('data-like');
      var liked = likedSet().indexOf(String(id)) > -1;
      btn.classList.toggle('liked', liked);
      var cnt = btn.querySelector('.like-num');
      if (cnt) cnt.textContent = likeCount(id);
      btn.addEventListener('click', function () {
        if (doLike(id)) {
          btn.classList.add('liked');
          var c = btn.querySelector('.like-num');
          if (c) c.textContent = likeCount(id);
          btn.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.15)' }, { transform: 'scale(1)' }], { duration: 260 });
        }
      });
    });
  }

  /* ---------- 评论 ---------- */
  function commentsOf(id) { return LS.get('as_comments', {})[id] || []; }
  function addComment(id, nickname, content) {
    var all = LS.get('as_comments', {});
    var list = all[id] || [];
    list.push({ nickname: nickname, content: content, ts: Date.now() });
    all[id] = list;
    LS.set('as_comments', all);
    return list;
  }
  function renderComments(id, el) {
    var list = commentsOf(id);
    if (!list.length) { el.innerHTML = '<p class="empty">还没有评论，来留下第一条吧。</p>'; return; }
    el.innerHTML = list.map(function (c) {
      return '<div class="comment-item"><span class="who">' + esc(c.nickname) + '</span>' +
        '<span class="when">' + fmtTime(c.ts) + '</span><p>' + esc(c.content) + '</p></div>';
    }).join('');
  }
  function bindCommentForm(id) {
    var form = byId('comment-form');
    if (!form) return;
    var listEl = byId('comment-list');
    renderComments(id, listEl);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var nick = byId('c-nick').value.trim();
      var content = byId('c-content').value.trim();
      if (!nick || !content) { alert('请填写昵称和评论内容'); return; }
      addComment(id, nick, content);
      byId('c-nick').value = '';
      byId('c-content').value = '';
      renderComments(id, listEl);
    });
  }

  /* ---------- 留言 ---------- */
  function bindMessageForm() {
    var form = byId('msg-form');
    if (!form) return;
    var listEl = byId('msg-list');
    var render = function () {
      var list = LS.get('as_messages', []);
      if (!list.length) { listEl.innerHTML = '<p class="empty">还没有留言，欢迎写下你的想法。</p>'; return; }
      listEl.innerHTML = list.slice().reverse().map(function (m) {
        return '<div class="comment-item"><span class="who">' + esc(m.nickname) + '</span>' +
          (m.contact ? '<span class="when">' + esc(m.contact) + '</span>' : '') +
          '<span class="when">' + fmtTime(m.ts) + '</span><p>' + esc(m.content) + '</p></div>';
      }).join('');
    };
    render();
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var nick = byId('m-nick').value.trim();
      var contact = byId('m-contact').value.trim();
      var content = byId('m-content').value.trim();
      if (!nick || !content) { alert('请填写昵称和留言内容'); return; }
      var list = LS.get('as_messages', []);
      list.push({ nickname: nick, contact: contact, content: content, ts: Date.now() });
      LS.set('as_messages', list);
      byId('m-nick').value = ''; byId('m-contact').value = ''; byId('m-content').value = '';
      render();
    });
  }

  /* ---------- 卡片渲染 ---------- */
  function cardHTML(e) {
    var tagCls = MEDIA_TAG_CLASS[e.media_type] || '';
    return '<a class="card" href="pages/detail.html?id=' + e.entry_id + '">' +
      '<div class="card-cover"><img src="' + esc(e.cover_path) + '" alt="' + esc(e.title) + '">' +
      '<span class="card-badge tag ' + tagCls + '">' + (MEDIA_LABEL[e.media_type] || e.media_type) + '</span></div>' +
      '<div class="card-body"><h3>' + esc(e.title) + '</h3><p>' + esc(e.summary) + '</p>' +
      '<div class="card-meta"><span>' + esc(SLUG_LABEL[e.slug] || '') + ' · ' + (e.read_min || 3) + ' 分钟</span>' +
      '<span class="likes">♥ ' + likeCount(e.entry_id) + '</span></div></div></a>';
  }
  function renderGrid(containerId, list) {
    var el = byId(containerId);
    if (!el) return;
    if (!list.length) { el.innerHTML = '<p class="empty">暂时没有内容。</p>'; return; }
    el.innerHTML = list.map(cardHTML).join('');
    bindLikes(el);
  }

  /* ---------- 首页（杂志版：头条 + 侧栏） ---------- */
  function leadHTML(e) {
    var tagCls = MEDIA_TAG_CLASS[e.media_type] || '';
    return '<a class="mz-lead" href="pages/detail.html?id=' + e.entry_id + '">' +
      '<div class="mz-lead-cover"><img src="' + esc(e.cover_path) + '" alt="' + esc(e.title) + '">' +
      '<span class="mz-lead-badge tag ' + tagCls + '">' + (MEDIA_LABEL[e.media_type] || e.media_type) + '</span></div>' +
      '<div class="mz-lead-body"><h3>' + esc(e.title) + '</h3><p>' + esc(e.summary) + '</p>' +
      '<div class="mz-lead-meta"><span>' + esc(SLUG_LABEL[e.slug] || '') + ' · ' + (e.read_min || 3) + ' 分钟阅读</span>' +
      '<span>♥ ' + likeCount(e.entry_id) + '</span></div></div></a>';
  }
  function sideHTML(e) {
    return '<a class="mz-side-item" href="pages/detail.html?id=' + e.entry_id + '">' +
      '<img src="' + esc(e.cover_path) + '" alt="' + esc(e.title) + '">' +
      '<span><h4>' + esc(e.title) + '</h4><div class="mz-side-meta">' +
      esc(SLUG_LABEL[e.slug] || '') + ' · ' + (e.read_min || 3) + ' 分钟</div></span></a>';
  }
  function initHome() {
    var featured = ENTRIES.filter(function (e) { return e.featured; }).slice(0, 4);
    if (!featured.length) featured = ENTRIES.slice(0, 4);
    var lead = byId('featured-lead');
    if (lead) {
      lead.innerHTML = featured[0] ? leadHTML(featured[0]) : '';
      var side = byId('featured-side');
      if (side) {
        side.innerHTML = featured.slice(1).map(sideHTML).join('') +
          '<div class="mz-side-more"><a href="pages/gallery.html">浏览全部作品示例</a></div>';
      }
    } else {
      renderGrid('featured-grid', featured.slice(0, 3)); // 兼容旧结构
    }
    var n = byId('stat-entries'); if (n) n.textContent = ENTRIES.length;
    var c = byId('stat-cats'); if (c) c.textContent = CATS.length;
    var m = byId('stat-media');
    if (m) {
      var types = {}; ENTRIES.forEach(function (e) { types[e.media_type] = 1; });
      m.textContent = Object.keys(types).length;
    }
  }

  /* ---------- 列表页 ---------- */
  function initList(slug) {
    renderGrid('list-grid', bySlug(slug));
    var head = byId('list-head');
    if (head && CATS.length) {
      var cat = CATS.filter(function (c) { return c.slug === slug; })[0];
      if (cat) head.textContent = cat.intro || head.textContent;
    }
  }

  /* ---------- 效果对比页 ---------- */
  function initCompare() {
    var el = byId('compare-grid');
    if (!el) return;
    var list = bySlug('compare');
    // 附件里的两张对比图（cat-compare）也作为一组素材展示
    var groups = [
      { title: '单轮提示 vs 智能体', desc: '同一个任务：直接问一句话，与交给具备工具与反思能力的智能体，结果的差别。',
        before: 'assets/img/compare-a-plan.jpg', after: 'assets/img/compare-b-tool.jpg',
        note: '左侧是一次性回答，右侧是智能体拆解任务、调用工具、观察结果后给出的方案。' },
      { title: '有无工具调用：订票任务', desc: '工具调用让模型从「说出做法」变成「真的办成」。',
        before: 'assets/img/compare-a-tool.jpg', after: 'assets/img/compare-b-plan.jpg',
        note: '左侧没有工具，只能给出建议；右侧接入工具后能查询实时信息并给出可执行结果。' }
    ];
    if (list[0]) { groups[0].title = list[0].title; groups[0].desc = list[0].summary; }
    if (list[1]) { groups[1].title = list[1].title; groups[1].desc = list[1].summary; }
    el.innerHTML = groups.map(function (g) {
      return '<article class="compare-card"><div class="cc-head"><h3>' + esc(g.title) + '</h3><p>' + esc(g.desc) + '</p></div>' +
        '<div class="compare-pair">' +
        '<div class="compare-pane pane-before"><figure><img src="' + esc(g.before) + '" alt="改进前"></figure><span class="pane-label">改进前 · 单轮</span></div>' +
        '<div class="compare-divider"></div>' +
        '<div class="compare-pane pane-after"><figure><img src="' + esc(g.after) + '" alt="改进后"></figure><span class="pane-label">改进后 · 智能体</span></div>' +
        '</div><div class="compare-note">' + esc(g.note) + '</div></article>';
    }).join('');

    // 附：老照片修复前后对照（图生图效果）
    var strip = byId('repair-strip');
    if (strip) {
      strip.innerHTML = '<article class="compare-card"><div class="cc-head"><h3>图像编辑前后对照：老照片修复</h3>' +
        '<p>本学期的图生图实验成果，左为原图，右为修复后效果。</p></div><div class="compare-pair compare-restore">' +
        '<div class="compare-pane pane-before"><figure><img class="restore-img" src="assets/img/restore/old-photo-before.jpg" alt="修复前：黑白老照片"></figure><span class="pane-label">修复前</span></div>' +
        '<div class="compare-divider"></div>' +
        '<div class="compare-pane pane-after"><figure><img class="restore-img" src="assets/img/restore/old-photo-after.jpg" alt="修复后：上色修复"></figure><span class="pane-label">修复后</span></div>' +
        '</div></article>';
    }
  }

  /* ---------- 详情页 ---------- */
  function initDetail() {
    var id = new URLSearchParams(location.search).get('id');
    var e = getEntry(id);
    if (!e) {
      byId('detail-root').innerHTML = '<div class="article"><p>没有找到这条成果，请从列表页重新进入。</p><a class="btn btn-primary" href="pages/index.html">返回首页</a></div>';
      return;
    }
    document.title = e.title + ' · AgentScope 智能体科普站';
    byId('crumb-current').textContent = e.title;
    byId('d-title').textContent = e.title;
    byId('d-summary').textContent = e.summary || '';
    byId('d-tags').innerHTML =
      '<span class="tag">' + esc(SLUG_LABEL[e.slug] || '') + '</span>' +
      '<span class="tag ' + (MEDIA_TAG_CLASS[e.media_type] || '') + '">' + (MEDIA_LABEL[e.media_type] || '') + '</span>' +
      '<span class="tag tag-amber">' + (e.read_min || 3) + ' 分钟阅读</span>';

    var body = byId('d-body');
    if (e.detail_html) {
      body.innerHTML = e.detail_html;
      // 正文内嵌图片：把 img 的 alt 写成父 p 的 data-cap，供 CSS 显示为图注
      Array.prototype.forEach.call(body.querySelectorAll('p > img'), function (img) {
        var p = img.parentNode;
        if (img.getAttribute('alt')) p.setAttribute('data-cap', img.getAttribute('alt'));
        // 清掉内联网页截图自带的行内样式，统一由 CSS 控制
        p.removeAttribute('style');
        img.removeAttribute('style');
      });
    }

    // 按 media_type 分支渲染媒体
    var media = byId('d-media');
    var t = e.media_type;
    if (t === 'image') {
      // 正文已内嵌图片时不重复渲染封面图（如文生图/图生图成果），否则显示封面
      if (e.detail_html && /<img/i.test(e.detail_html)) {
        media.innerHTML = '';
      } else {
        media.innerHTML = '<div class="media-block"><img src="' + esc(e.cover_path) + '" alt="' + esc(e.title) + '"></div>';
      }
    } else if (t === 'video') {
      media.innerHTML = '<div class="media-block"><video controls poster="' + esc(e.cover_path) + '" preload="metadata">' +
        '<source src="' + esc(e.video_path) + '" type="video/mp4">你的浏览器不支持 video 标签，<a href="' + esc(e.video_path) + '">点此下载视频</a>。</video></div>';
    } else if (t === 'audio') {
      media.innerHTML = '<div class="media-block" style="background:#fff;padding:18px">' +
        '<img src="' + esc(e.cover_path) + '" alt="封面" style="border-radius:10px;margin-bottom:14px">' +
        '<audio controls preload="metadata"><source src="' + esc(e.audio_path) + '">你的浏览器不支持 audio 标签，<a href="' + esc(e.audio_path) + '">点此下载音频</a>。</audio></div>';
    } else if (t === 'doc') {
      var pdf = e.doc_path || '';
      var word = pdf.replace(/\.pdf$/i, '.docx');
      media.innerHTML = (pdf ? '<a href="' + esc(pdf) + '" target="_blank" rel="noopener"><img src="' + esc(e.cover_path) + '" alt="文档预览" style="border-radius:12px;width:100%"></a>' : '') +
        '<div class="doc-actions">' +
        (pdf ? '<a class="btn btn-primary" href="' + esc(pdf) + '" target="_blank" rel="noopener">打开 PDF</a>' +
               '<a class="btn btn-ghost" href="' + esc(pdf) + '" download>下载 PDF</a>' : '') +
        (word ? '<a class="btn btn-ghost" href="' + esc(word) + '" download>下载 Word</a>' : '') +
        '</div>';
    }

    // 效果对比详情页：并排展示
    if (e.compare_before && e.compare_after) {
      media.innerHTML += '<div class="compare-pair" style="margin-top:18px;border-radius:12px;overflow:hidden">' +
        '<div class="compare-pane pane-before"><figure><img src="' + esc(e.compare_before) + '" alt="改进前"></figure><span class="pane-label">改进前</span></div>' +
        '<div class="compare-divider"></div>' +
        '<div class="compare-pane pane-after"><figure><img src="' + esc(e.compare_after) + '" alt="改进后"></figure><span class="pane-label">改进后</span></div>' +
        '</div>';
    }

    var likeBtn = byId('d-like');
    likeBtn.setAttribute('data-like', e.entry_id);
    bindLikes(document);
    bindCommentForm(e.entry_id);

    // 相关推荐（同分类，排除自己）
    var related = bySlug(e.slug).filter(function (x) { return x.entry_id !== e.entry_id; }).slice(0, 3);
    if (related.length) {
      var rel = byId('related-grid');
      rel.innerHTML = related.map(cardHTML).join('');
      rel.parentNode.style.display = 'block';
      bindLikes(rel);
    }
  }

  /* ---------- 导航与菜单 ---------- */
  function initNav() {
    var toggle = document.querySelector('.nav-toggle');
    var links = document.querySelector('.nav-links');
    if (toggle && links) {
      toggle.addEventListener('click', function () { links.classList.toggle('open'); });
    }
    var path = location.pathname.split('/').pop() || 'pages/index.html';
    Array.prototype.forEach.call(document.querySelectorAll('.nav-links a'), function (a) {
      if (a.getAttribute('href') === path) a.classList.add('active');
    });
  }

  /* ---------- 启动 ---------- */
  function init() {
    initNav();
    var page = document.body.getAttribute('data-page');
    if (page === 'home') initHome();
    else if (page === 'list') initList(document.body.getAttribute('data-slug'));
    else if (page === 'compare') initCompare();
    else if (page === 'detail') initDetail();
    else if (page === 'about') bindMessageForm();
    // 所有页面的卡片点赞绑定（首页/列表已在各自函数内绑定，这里兜底避免重复）
    if (page !== 'home' && page !== 'list' && page !== 'detail') bindLikes(document);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
