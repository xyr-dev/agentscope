/* ============================================================
   AgentScope · 演示后台（登录 + 作品管理 + 留言查看）
   演示性质：账号写前端仅用于界面演示，无真实安全；
   作品增删改写入 localStorage，不影响线上真实数据。
   ============================================================ */
(function () {
  "use strict";

  var byId = function (id) { return document.getElementById(id); };
  var LSK = "as_admin_logged";
  var WORKS_KEY = "as_admin_works";

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function lsGet(k, d) {
    try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; }
  }
  function lsSet(k, v) {
    try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {}
  }
  function isLogged() {
    try { return localStorage.getItem(LSK) === "1" || sessionStorage.getItem(LSK) === "1"; } catch (e) { return false; }
  }

  /* ---------- 登录页 ---------- */
  if (byId("login-form")) {
    // 已登录则直接进后台
    if (isLogged()) { location.href = "pages/admin.html"; return; }
    byId("login-form").addEventListener("submit", function (e) {
      e.preventDefault();
      var u = byId("lg-user").value.trim();
      var p = byId("lg-pass").value;
      if (u === "admin" && p === "demo123") {
        var remember = byId("lg-remember").checked;
        try {
          if (remember) localStorage.setItem(LSK, "1");
          else sessionStorage.setItem(LSK, "1");
        } catch (err) {}
        location.href = "pages/admin.html";
      } else {
        byId("login-error").hidden = false;
      }
    });
    return;
  }

  /* ---------- 后台页：未登录跳登录 ---------- */
  if (byId("tab-works")) {
    if (!isLogged()) { location.href = "pages/login.html"; return; }

    // 退出登录
    var logout = byId("logout-btn");
    if (logout) logout.addEventListener("click", function () {
      try { localStorage.removeItem(LSK); sessionStorage.removeItem(LSK); } catch (e) {}
      location.href = "pages/login.html";
    });

    // Tab 切换
    var titles = { works: "作品管理", msgs: "留言查看" };
    document.querySelectorAll(".admin-nav-item").forEach(function (btn) {
      btn.addEventListener("click", function () {
        document.querySelectorAll(".admin-nav-item").forEach(function (b) { b.classList.remove("active"); });
        btn.classList.add("active");
        var tab = btn.getAttribute("data-tab");
        byId("tab-works").hidden = tab !== "works";
        byId("tab-msgs").hidden = tab !== "msgs";
        byId("page-title").textContent = titles[tab];
      });
    });

    /* ---------- 作品管理 ---------- */
    function defaultWorks() {
      return (window.SITE_DATA && window.SITE_DATA.entries) ? window.SITE_DATA.entries.slice() : [];
    }
    function works() {
      var saved = lsGet(WORKS_KEY, null);
      return saved === null ? defaultWorks() : saved;
    }
    var TYPE_LABEL = { image: "图片", video: "视频", audio: "音频", doc: "文档" };
    var TYPE_CLS = { image: "tag-cyan", video: "tag-violet", audio: "tag-amber", doc: "tag-green" };
    var SLUG_LABEL = { principle: "原理讲解", capability: "能力拆解", gallery: "作品示例", compare: "效果对比", notes: "实验记录" };

    function renderWorks() {
      var list = works();
      byId("work-count").textContent = list.length;
      byId("work-rows").innerHTML = list.map(function (e) {
        return "<tr><td>" + esc(e.entry_id) + "</td>" +
          '<td class="td-title">' + esc(e.title) + "</td>" +
          '<td><span class="tag ' + (TYPE_CLS[e.media_type] || "") + '">' + (TYPE_LABEL[e.media_type] || e.media_type) + "</span></td>" +
          "<td>" + esc(SLUG_LABEL[e.slug] || e.slug || "") + "</td>" +
          '<td class="row-actions">' +
          '<button data-edit="' + esc(e.entry_id) + '">编辑</button>' +
          '<button class="del" data-del="' + esc(e.entry_id) + '">删除</button>' +
          "</td></tr>";
      }).join("");

      document.querySelectorAll("[data-del]").forEach(function (b) {
        b.addEventListener("click", function () {
          var id = parseInt(b.getAttribute("data-del"), 10);
          var next = works().filter(function (x) { return x.entry_id !== id; });
          lsSet(WORKS_KEY, next); renderWorks();
          byId("work-tip").textContent = "已删除（仅本机演示），点「恢复默认数据」可还原";
        });
      });
      document.querySelectorAll("[data-edit]").forEach(function (b) {
        b.addEventListener("click", function () {
          var id = parseInt(b.getAttribute("data-edit"), 10);
          var e = works().filter(function (x) { return x.entry_id === id; })[0];
          openModal(e);
        });
      });
    }

    var editingId = null;
    function openModal(e) {
      editingId = e ? e.entry_id : null;
      byId("modal-title").textContent = e ? "编辑成果" : "新增成果";
      byId("f-title").value = e ? e.title : "";
      byId("f-summary").value = e ? e.summary : "";
      byId("f-type").value = e ? e.media_type : "image";
      byId("f-slug").value = e ? e.slug : "gallery";
      byId("edit-form").hidden = false;
    }
    byId("add-work").addEventListener("click", function () { openModal(null); });
    byId("modal-cancel").addEventListener("click", function () { byId("edit-form").hidden = true; });
    byId("modal-save").addEventListener("click", function () {
      var title = byId("f-title").value.trim();
      if (!title) { alert("请填写标题"); return; }
      var list = works();
      var data = {
        title: title, summary: byId("f-summary").value.trim(),
        media_type: byId("f-type").value, slug: byId("f-slug").value
      };
      if (editingId) {
        list = list.map(function (x) { return x.entry_id === editingId ? Object.assign({}, x, data) : x; });
      } else {
        var maxId = list.reduce(function (m, x) { return Math.max(m, x.entry_id || 0); }, 0);
        list.push(Object.assign({ entry_id: maxId + 1, cover_path: "assets/img/art-core.jpg", read_min: 3 }, data));
      }
      lsSet(WORKS_KEY, list);
      byId("edit-form").hidden = true;
      renderWorks();
      byId("work-tip").textContent = "已保存（仅本机演示），不影响线上真实数据";
    });
    byId("reset-works").addEventListener("click", function () {
      try { localStorage.removeItem(WORKS_KEY); } catch (e) {}
      renderWorks();
      byId("work-tip").textContent = "已恢复默认数据（线上原始内容）";
    });

    /* ---------- 留言查看 ---------- */
    function fmtTime(ts) {
      var d = new Date(ts);
      return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2) +
        " " + ("0" + d.getHours()).slice(-2) + ":" + ("0" + d.getMinutes()).slice(-2);
    }
    function renderMsgs() {
      var msgs = lsGet("as_messages", []);
      byId("msg-count").textContent = msgs.length;
      byId("msg-list").innerHTML = msgs.length
        ? msgs.slice().reverse().map(function (m) {
            return '<div class="admin-msg-item"><div class="meta"><b>' + esc(m.nickname) + "</b>" +
              (m.contact ? "<span>" + esc(m.contact) + "</span>" : "") +
              "<span>" + fmtTime(m.ts) + "</span></div><p>" + esc(m.content) + "</p></div>";
          }).join("")
        : '<div class="admin-empty">这台电脑还没有留言。去「关于」页留一条试试。</div>';

      var comments = lsGet("as_comments", {});
      var rows = [];
      Object.keys(comments).forEach(function (id) {
        (comments[id] || []).forEach(function (c) {
          rows.push({ id: id, c: c });
        });
      });
      byId("comment-list").innerHTML = rows.length
        ? rows.reverse().map(function (r) {
            return '<div class="admin-msg-item"><div class="meta"><b>成果 #' + esc(r.id) + "</b><span>" + esc(r.c.nickname || "访客") + "</span></div><p>" + esc(r.c.content) + "</p></div>";
          }).join("")
        : '<div class="admin-empty">这台电脑还没有评论。</div>';
    }

    renderWorks();
    renderMsgs();
  }
})();
