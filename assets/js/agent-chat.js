/* ============================================================
   AgentScope · 体验智能体页面底部「轻量对话区」
   本地知识库 + 关键词匹配 + 工具调用模拟 + 打字机效果
   独立于 ReAct 演示逻辑（agent.js），不联网。
   ============================================================ */
(function () {
  "use strict";

  var byId = function (id) { return document.getElementById(id); };
  var messagesEl = byId("chat-messages");
  if (!messagesEl) return; // 页面上没有对话区则不执行
  var typingEl = byId("chat-typing");
  var form = byId("chat-form");
  var input = byId("chat-input");
  var clearBtn = byId("chat-clear");

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function now() {
    var d = new Date();
    return ("0" + d.getHours()).slice(-2) + ":" + ("0" + d.getMinutes()).slice(-2);
  }

  var KB = [
    {
      kw: ["智能体是什么", "什么是智能体", "智能体定义", "agent是什么", "智能体到底是什么", "介绍智能体"],
      answer: "智能体（AI Agent）就是一个能「自己想办法把事做完」的程序。普通聊天机器人只会回答你的问题，而智能体能理解目标、拆分步骤、调用工具、根据结果再调整，直到把任务完成。\n\n本站把它拆成四层：模型（大脑）、工具（手脚）、记忆（经验）、执行（行动循环）。你可以去「原理讲解」看图解。"
    },
    {
      kw: ["区别", "有什么不同", "和普通", "聊天机器人", "bot", "对话机器人", "有啥区别"],
      answer: "核心区别在「能不能主动做事」：\n\n• 普通聊天机器人：你问一句，它答一句，主要靠模型本身的知识。\n• 智能体：接到目标后会自己规划步骤，调用外部工具（搜索、计算、数据库），观察结果再决定下一步，直到任务完成。\n\n简单说，机器人擅长「说」，智能体擅长「做」。本站「效果对比」页有同一任务下的并排对照。"
    },
    {
      kw: ["工具", "调用", "function call", "怎么用工具", "哪些工具"],
      answer: "智能体光靠语言模型是不够的——模型不知道今天的天气，也不会真的下单。所以它要学会「调用工具」：\n\n① 判断当前需要什么工具；② 按格式把参数填好发起调用；③ 读工具返回的结果；④ 把结果纳入下一步思考。\n\n本站实验里用到的工具包括搜索、计算器、图像生成、数据库查询等。你问我「算一下折扣」或「今天带不带伞」，我就会演示一次工具调用。"
    },
    {
      kw: ["react", "思考行动观察", "循环", "推理", "工作过程"],
      answer: "ReAct = Reasoning（推理）+ Acting（行动）。它把智能体的工作过程组织成一个循环：\n\nThought 思考 → Action 调用工具 → Observation 观察结果 → 再思考……直到信息足够，给出 Final Answer。\n\n这个循环的好处是：每一步都有据可依，还能根据真实反馈随时调整，而不是一口气瞎猜。刚才上面的演示就是这个循环。"
    },
    {
      kw: ["记忆", "上下文", "向量库", "记住"],
      answer: "智能体的记忆分两种：短期记忆（上下文窗口）保存当前对话的内容，让它记得你刚说过什么；长期记忆（向量数据库）把过往信息存起来，需要时再检索出来。\n\n有了记忆，智能体才能「记住偏好、连贯对话」，而不是每次都从零开始。本站「能力拆解」页专门讲了这块。"
    },
    {
      kw: ["规划", "反思", "分解", "步骤", "拆解任务"],
      answer: "面对复杂任务，智能体要先把大目标切成小步骤（规划），执行过程中还要检查结果、发现偏差就调整（反思）。\n\n比如「订一张去上海的车票」：先确认出发地和时间 → 查车次 → 比较价格 → 需要你确认 → 才下单。涉及支付这类不可逆操作，负责任的智能体一定会先征求你的同意。"
    },
    {
      kw: ["四层", "构成", "结构", "组成", "模型工具记忆执行"],
      answer: "本站把智能体拆成四层：\n\n1️⃣ 模型——大脑，负责理解和推理；\n2️⃣ 工具——手脚，让它能查、能算、能操作；\n3️⃣ 记忆——经验，保存上下文和长期知识；\n4️⃣ 执行——循环，把思考、行动、观察串起来。\n\n这四层配合，智能体才能从「会聊天」走到「会做事」。首页封面图就是这四层结构。"
    },
    {
      kw: ["作品", "实验", "成果", "有哪些", "做了什么", "案例"],
      answer: "本站收录了本学期生成式 AI 实验的 14 件成果，主要有：\n\n• 智能体原理图解（四层结构、ReAct 循环）\n• 文生图与图像编辑（局部重绘、老照片修复）\n• AI 语音克隆与数字人（含《晚风里的老巷》音乐视频）\n• 效果对比实验（单轮提示 vs 智能体、有无工具调用）\n\n去「作品示例」可以看全部，还能播放视频和音乐。"
    },
    {
      kw: ["伦理", "风险", "伪造", "滥用", "安全"],
      answer: "好问题。智能体能力越强，越要注意伦理和安全：比如语音克隆可能被用于伪造他人声音，AI 修复可能篡改历史照片。\n\n所以在实验里我们强调「AI 生成 + 人工审校」——AI 能快速搭框架、做修复，但最终效果必须人工把关；涉及支付、个人信息、对外发布的操作，也应该由人确认。技术本身中立，用法决定对错。"
    }
  ];

  var TOOLS = [
    {
      test: function (q) { return /算|计算|折|折扣|多少钱|价格|%|百分之/.test(q) && /[0-9一二三四五六七八九十百]/.test(q); },
      call: function (q) {
        var price = q.match(/([0-9]+(?:\.[0-9]+)?)\s*元/);
        var discount = q.match(/打\s*([0-9]+(?:\.[0-9]+)?)\s*折/) || q.match(/([0-9]+)\s*折/);
        var percent = q.match(/([0-9]+)\s*%/);
        var p = price ? parseFloat(price[1]) : 200;
        var rate;
        if (discount) {
          var d = parseFloat(discount[1]);
          rate = d > 10 ? d / 100 : d / 10; // 中文折扣：85折/8.5折都是0.85
        } else if (percent) rate = 1 - parseFloat(percent[1]) / 100;
        else rate = 0.85;
        var result = Math.round(p * rate * 100) / 100;
        return {
          name: "计算器",
          code: 'calculator("' + p + " × " + rate + '")',
          result: "折后价格 = " + p + " × " + rate + " = " + result + " 元。",
          answer: "帮你算好啦：「" + result + " 元」。\n\n计算过程：原价 " + p + " 元 × 折扣系数 " + rate + " = " + result + " 元。\n\n（演示：我调用了计算器工具。真实智能体会把计算交给工具，而不是自己心算，这样更准确。）"
        };
      }
    },
    {
      test: function (q) { return /天气|带伞|下雨|降雨|气温|穿什么/.test(q); },
      call: function (q) {
        // 从问题里提取城市：优先常见城市名，其次「XX的天气」
        var CITY_NAMES = ["北京", "上海", "广州", "深圳", "杭州", "成都", "武汉", "西安", "南京", "重庆", "苏州", "天津", "长沙", "青岛"];
        var city = null;
        for (var i = 0; i < CITY_NAMES.length; i++) {
          if (q.indexOf(CITY_NAMES[i]) !== -1) { city = CITY_NAMES[i]; break; }
        }
        if (!city) {
          var m = q.match(/([\u4e00-\u9fa5]{2,3})的?天气/);
          city = m ? m[1] : "北京";
        }
        var code = 'weather(city="' + city + '")';
        // 真实调用云函数；失败则降级到演示数据
        return fetch("/api/weather?city=" + encodeURIComponent(city), { headers: { Accept: "application/json" } })
          .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
          .then(function (d) {
            if (d.error) throw new Error(d.error);
            var umbrella = (d.precipProbability != null && d.precipProbability >= 40) || /雨/.test(d.weather);
            var tip = umbrella ? "建议带伞 ☂️" : "不用带伞，天气不错 ☀️";
            return {
              name: "天气查询（实时）",
              code: code,
              result: d.city + " " + d.time + "：" + d.weather + "，" + d.temperature + "℃" +
                (d.precipProbability != null ? "，降水概率 " + d.precipProbability + "%" : ""),
              answer: tip + "。\n\n" + d.city + "当前" + d.weather + "，气温 " + d.temperature +
                "℃" + (d.minTemp != null ? "（今日 " + d.minTemp + "～" + d.maxTemp + "℃）" : "") +
                (d.precipProbability != null ? "，降水概率约 " + d.precipProbability + "%" : "") +
                "。\n\n数据来源：" + d.source + "（实时，缓存 10 分钟）。",
              live: true
            };
          })
          .catch(function () {
            return {
              name: "天气查询（演示）",
              code: code,
              result: "实时服务未连接，显示演示数据。",
              answer: "我试着查了实时天气，但当前站点没有部署云函数（GitHub Pages 静态版）。\n\n在 Vercel 部署并启用 /api/weather 后，这里会显示真实天气。演示数据：北京今天多云，带把伞更稳妥。",
              live: false
            };
          });
      }
    },
    {
      test: function (q) { return /汇率|换算|多少人民币|美元|欧元|日元|exchange|兑换/.test(q); },
      call: function (q) {
        var from = /欧元/.test(q) ? "EUR" : /日元/.test(q) ? "JPY" : /美元/.test(q) ? "USD" :
          (q.match(/\b(USD|EUR|JPY|GBP|HKD)\b/i) || [,"USD"])[1].toUpperCase();
        var to = /人民币|元/.test(q) ? "CNY" : "CNY";
        var num = q.match(/([0-9]+(?:\.[0-9]+)?)/);
        var amount = num ? parseFloat(num[1]) : 100;
        var code = 'exchange(from="' + from + '", to="' + to + '")';
        return fetch("/api/exchange?from=" + from + "&to=" + to, { headers: { Accept: "application/json" } })
          .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
          .then(function (d) {
            if (d.error) throw new Error(d.error);
            var converted = Math.round(amount * d.rate * 100) / 100;
            return {
              name: "汇率查询（实时）",
              code: code,
              result: "1 " + from + " = " + d.rate + " " + to + "（" + d.date + "）",
              answer: "按最新汇率：" + amount + " " + from + " ≈ 「" + converted + " " + to + "」。\n\n1 " + from + " = " + d.rate + " " + to + "，数据日期 " + d.date + "，来源 " + d.source + "。",
              live: true
            };
          })
          .catch(function () {
            return {
              name: "汇率查询（演示）",
              code: code,
              result: "实时服务未连接，显示演示数据。",
              answer: "实时汇率需要Vercel云函数支持（GitHub Pages 静态版没有）。\n\n部署后这里会显示真实汇率。演示：100 美元 ≈ 670 元人民币。",
              live: false
            };
          });
      }
    }
  ];

  var FALLBACKS = [
    "这个问题我暂时没有把握，不过我可以帮你解答智能体相关的内容——比如它是什么、怎么调用工具、ReAct 循环是什么。你也可以去「原理讲解」和「能力拆解」看看。",
    "我主要熟悉本站的科普内容：智能体的四层结构、工具调用、记忆、规划反思，还有我们的实验作品。换个相关的问题问问看？",
    "嗯，这个超出了我的本地知识库啦。我是教学演示助手，回答基于预设内容。不如问我「智能体和聊天机器人的区别」，或者让我帮你算个折扣试试。"
  ];
  var fallbackIdx = 0;

  function matchKB(q) {
    var best = null, bestScore = 0;
    KB.forEach(function (item) {
      var score = 0;
      item.kw.forEach(function (k) { if (q.indexOf(k) !== -1) score += k.length; });
      if (score > bestScore) { bestScore = score; best = item; }
    });
    return bestScore > 0 ? best : null;
  }

  function addMessage(role, html, toolHtml) {
    var wrap = document.createElement("div");
    wrap.className = "msg " + role;
    var avatar = role === "user" ? "我" : "A";
    wrap.innerHTML = '<div class="msg-avatar">' + avatar + "</div>" +
      '<div><div class="msg-bubble">' + html + (toolHtml || "") + "</div>" +
      '<div class="msg-time">' + now() + "</div></div>";
    messagesEl.appendChild(wrap);
    messagesEl.scrollTop = messagesEl.scrollHeight;
    return wrap;
  }

  function typeAnswer(el, text) {
    var i = 0;
    var timer = setInterval(function () {
      i += 2;
      el.textContent = text.slice(0, i);
      messagesEl.scrollTop = messagesEl.scrollHeight;
      if (i >= text.length) { clearInterval(timer); el.textContent = text; }
    }, 18);
  }

  function botRespond(q) {
    typingEl.hidden = false;
    setTimeout(function () {
      var tool = null;
      TOOLS.forEach(function (t) { if (!tool && t.test(q)) tool = t; });

      function finish(res) {
        typingEl.hidden = true;
        var toolHtml = "";
        if (res) {
          toolHtml = '<div class="tool-card"><div class="tool-title">🔧 调用工具：' + esc(res.name) + "</div>" +
            '<div class="tool-code">' + esc(res.code) + "</div>" +
            '<div class="tool-result">→ ' + esc(res.result) + "</div></div>";
        }
        var answer = res ? res.answer : (function () {
          var hit = matchKB(q);
          return hit ? hit.answer : FALLBACKS[fallbackIdx++ % FALLBACKS.length];
        })();
        var wrap = addMessage("bot", '<span class="type-text"></span>' + toolHtml);
        typeAnswer(wrap.querySelector(".type-text"), answer);
      }

      if (tool) {
        var maybe = tool.call(q);
        // 工具可能返回 Promise（实时 API）或直接对象（本地计算器）
        if (maybe && typeof maybe.then === "function") maybe.then(finish).catch(function () { finish(null); });
        else finish(maybe);
      } else {
        finish(null);
      }
    }, 500);
  }

  function send(q) {
    q = (q || "").trim();
    if (!q) return;
    addMessage("user", esc(q));
    input.value = "";
    botRespond(q);
  }

  form.addEventListener("submit", function (e) { e.preventDefault(); send(input.value); });
  clearBtn.addEventListener("click", function () { messagesEl.innerHTML = ""; welcome(); });
  document.querySelectorAll(".quick-q").forEach(function (btn) {
    btn.addEventListener("click", function () { send(btn.textContent); });
  });

  function welcome() {
    addMessage("bot", "你好，我是小智 👋\n\n关于智能体的问题尽管问我，我也能帮你算一算、查一查。");
  }
  welcome();
})();
