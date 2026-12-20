/* ============================================================
   AgentScope · 提示词模板库
   入口配置（localStorage）+ 一键复制 + 跳转到用户自己的 AI 对话入口
   不接入任何模型、不联网、不保存/索要任何 API 密钥。
   ============================================================ */
(function () {
  "use strict";

  var byId = function (id) { return document.getElementById(id); };
  var ENTRY_KEY = "as_ai_entry";
  var entryInput = byId("ai-entry");
  var entryStatus = byId("entry-status");

  function loadEntry() {
    try { return localStorage.getItem(ENTRY_KEY) || ""; } catch (e) { return ""; }
  }
  function saveEntry(url) {
    try { localStorage.setItem(ENTRY_KEY, url); } catch (e) {}
  }
  function refreshEntryUI() {
    var url = loadEntry();
    if (url) {
      if (entryInput) entryInput.value = url;
      if (entryStatus) {
        entryStatus.textContent = "已设置：" + url + "（点模板的「去对话」会打开它）";
        entryStatus.className = "entry-status ok";
      }
    } else if (entryStatus) {
      entryStatus.textContent = "未设置入口——设置后，模板「去对话」会打开它并复制提示词";
      entryStatus.className = "entry-status";
    }
  }

  function toast(msg) {
    var t = document.createElement("div");
    t.className = "copy-toast";
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(function () { t.classList.add("show"); }, 10);
    setTimeout(function () { t.classList.remove("show"); setTimeout(function () { t.remove(); }, 300); }, 1800);
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(function () { return true; });
    }
    return new Promise(function (resolve) {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try { resolve(document.execCommand("copy")); } catch (e) { resolve(false); }
      document.body.removeChild(ta);
    });
  }

  var btnSave = byId("entry-save");
  if (btnSave) btnSave.addEventListener("click", function () {
    var v = (entryInput.value || "").trim();
    if (!v) { toast("请先粘贴你的 AI 对话入口网址"); return; }
    if (!/^https?:\/\//i.test(v)) v = "https://" + v;
    saveEntry(v);
    refreshEntryUI();
    toast("已保存入口 ✓ 点模板的「去对话」会打开它并复制提示词");
  });

  document.querySelectorAll(".entry-presets button").forEach(function (b) {
    b.addEventListener("click", function () {
      if (entryInput) entryInput.value = b.getAttribute("data-url");
    });
  });

  document.querySelectorAll(".prompt-card").forEach(function (card) {
    var text = (card.querySelector(".prompt-text") || {}).textContent || "";
    var copyBtn = card.querySelector(".prompt-copy");
    var goBtn = card.querySelector(".prompt-go");
    if (copyBtn) copyBtn.addEventListener("click", function () {
      copyText(text).then(function (ok) { toast(ok ? "提示词已复制 ✓" : "复制失败，请手动选中"); });
    });
    if (goBtn) goBtn.addEventListener("click", function () {
      var url = loadEntry();
      copyText(text).then(function () {
        if (!url) { toast("请先设置 AI 入口；提示词已复制，可手动粘贴到任意 AI"); return; }
        toast("提示词已复制，正在打开你的 AI 入口");
        window.open(url, "_blank", "noopener");
      });
    });
  });

  refreshEntryUI();
})();
