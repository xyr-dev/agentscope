/* ============================================================
   AgentScope · 对话智能体（教学演示）
   本地知识库 + 关键词匹配 + 工具调用模拟 + 打字机效果
   不联网、不执行真实操作。
   ============================================================ */
(function () {
  "use strict";

  var byId = function (id) { return document.getElementById(id); };
  var messagesEl = byId("chat-messages");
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

  // 知识库：每条含关键词与回答；tool 字段表示要模拟的工具调用
  var KB = [
    {
      kw: ["智能体是什么", "什么是智能体", "智能体定义", "agent是什么", "智能体到底是什么", "介绍智能体"],
      answer: "智能体（AI Agent）就是一个能「自己想办法把事做完」的程序。普通聊天机器人只会回答你的问题，而智能体能理解目标、拆分步骤、调用工具、根据结果再调整，直到把任务完成。\n\n本站把它拆成四层：模型（大脑）、工具（手脚）、记忆（经验）、执行（行动循环）。你可以去「原理讲解」看图解。"
    },
    {
      kw: ["区别", "有什么不同", "和普通", "聊天机器人", "bot", "对话机器人"],
      answer: "核心区别在「能不能主动做事」：\n\n• 普通聊天机器人：你问一句，它答一句，主要靠模型本身的知识。\n• 智能体：接到目标后会自己规划步骤，调用外部工具（搜索、计算、数据库），观察结果再决定下一步，直到任务完成。\n\n简单说，机器人擅长「说」，智能体擅长「做」。本站「效果对比」页有同一任务下的并排对照。"
    },
    {
      kw: ["工具", "调用", "function call", "怎么用工具", "哪些工具"],
      answer: "智能体光靠语言模型是不够的——模型不知道今天的天气，也不会真的下单。所以它要学会「调用工具」：\n\n① 判断当前需要什么工具；② 按格式把参数填好发起调用；③ 读工具返回的结果；④ 把结果纳入下一步思考。\n\n本站实验里用到的工具包括搜索、计算器、图像生成、数据库查询等。你问我「算一下折扣」或「今天带不带伞」，我就会演示一次工具调用。"
    },
    {
      kw: ["react", "思考行动观察", "循环", "推理", "工作过程"],
      answer: "ReAct = Reasoning（推理）+ Acting（行动）。它把智能体的工作过程组织成一个循环：\n\nThought 思考 → Action 调用工具 → Observation 观察结果 → 再思考……直到信息足够，给出 Final Answer。\n\n这个循环的好处是：每一步都有据可依，还能根据真实反馈随时调整，而不是一口气瞎猜。「原理讲解」页有这个循环的可视化。"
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
      kw: ["智能体安全", "伦理", "风险", "伪造", "滥用"],
      answer: "好问题。智能体能力越强，越要注意伦理和安全：比如语音克隆可能被用于伪造他人声音，AI 修复可能篡改历史照片。\n\n所以在实验里我们强调「AI 生成 + 人工审校」——AI 能快速搭框架、做修复，但最终效果必须人工把关；涉及支付、个人信息、对外发布的操作，也应该由人确认。技术本身中立，用法决定对错。"
    }
  ];

  // 工具型问题单独识别（会先显示工具调用卡片）
  var TOOLS = [
    {
      test: function (q) { return /算|计算|折|折扣|多少钱|价格|%|百分之/.test(q) && /[0-9一二三四五六七八九十百]/.test(q); },
      call: function (q) {
        // 提取「X元打Y折」或「X的Y%折扣」
        var price = q.match(/([0-9]+(?:\.[0-9]+)?)\s*元/);
        var discount = q.match(/打\s*([0-9]+(?:\.[0-9]+)?)\s*折/) || q.match(/([0-9]+)\s*折/);
        var percent = q.match(/([0-9]+)\s*%/);
        var p = price ? parseFloat(price[1]) : 200;
        var rate;
        if (discount) {
          var d = parseFloat(discount[1]);
          // 中文折扣：8.5折=0.85；85折也指0.85（>10 时按百分比折算）
          rate = d > 10 ? d / 100 : d / 10;
        }
        else if (percent) rate = 1 - parseFloat(percent[1]) / 100;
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
      call: function () {
        return {
          name: "天气查询",
          code: 'weather(city="北京", date="今天")',
          result: "北京今天多云转小雨，降水概率 70%，18–24℃，下午短时降雨。",
          answer: "建议带伞 ☂️。\n\n我查到北京今天多云转小雨，降水概率约 70%，下午有短时降雨，气温 18–24℃。带把折叠伞更稳妥。\n\n（演示：这是我调用天气工具拿到的结果。真实智能体会接入实时天气 API。）"
        };
      }
    },
    {
      test: function (q) { return /查|搜索|检索|搜一下|找一下/.test(q) && !/工具|怎么用/.test(q); },
      call: function (q) {
        return {
          name: "搜索",
          code: 'search(query="' + q.replace(/"/g, "") + '")',
          result: "检索到相关资料，其中包含与问题相关的关键信息。",
          answer: "我帮你检索了相关信息。教学演示里我预置了结果——真实智能体会调用搜索工具拿到实时内容，再整合进回答。\n\n如果你想了解本站的知识（智能体原理、工具、记忆等），直接问我就好，这些我都熟。"
        };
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
    var inner = '<div class="msg-avatar">' + avatar + "</div>" +
      '<div><div class="msg-bubble">' + html + (toolHtml || "") + "</div>" +
      '<div class="msg-time">' + now() + "</div></div>";
    wrap.innerHTML = inner;
    messagesEl.appendChild(wrap);
    messagesEl.scrollTop = messagesEl.scrollHeight;
    return wrap;
  }

  // 打字机：逐字显示回答
  function typeAnswer(bubble, text, done) {
    var i = 0;
    bubble.textContent = "";
    var timer = setInterval(function () {
      i += 2;
      bubble.textContent = text.slice(0, i);
      messagesEl.scrollTop = messagesEl.scrollHeight;
      if (i >= text.length) {
        clearInterval(timer);
        bubble.textContent = text;
        if (done) done();
      }
    }, 18);
  }

  function botRespond(q) {
    typingEl.hidden = false;
    messagesEl.scrollTop = messagesEl.scrollHeight;

    setTimeout(function () {
      typingEl.hidden = true;
      var toolHtml = "";
      var answer = null;

      // 先检查工具型问题
      var tool = null;
      TOOLS.forEach(function (t) { if (!tool && t.test(q)) tool = t; });
      if (tool) {
        var res = tool.call(q);
        toolHtml = '<div class="tool-card"><div class="tool-title">🔧 调用工具：' + esc(res.name) + "</div>" +
          '<div class="tool-code">' + esc(res.code) + "</div>" +
          '<div class="tool-result">→ ' + esc(res.result) + "</div></div>";
        answer = res.answer;
      } else {
        var hit = matchKB(q);
        if (hit) answer = hit.answer;
        else answer = FALLBACKS[fallbackIdx++ % FALLBACKS.length];
      }

      // 先显示带工具卡片的空气泡，再打字（文本放在独立 span，避免覆盖工具卡片）
      var wrap = addMessage("bot", '<span class="type-text"></span>' + toolHtml);
      var textEl = wrap.querySelector(".type-text");
      typeAnswer(textEl, answer);
    }, 600);
  }

  function send(q) {
    q = (q || "").trim();
    if (!q) return;
    addMessage("user", esc(q));
    input.value = "";
    botRespond(q);
  }

  form.addEventListener("submit", function (e) { e.preventDefault(); send(input.value); });
  clearBtn.addEventListener("click", function () {
    messagesEl.innerHTML = "";
    welcome();
  });
  document.querySelectorAll(".quick-q").forEach(function (btn) {
    btn.addEventListener("click", function () { send(btn.textContent); });
  });

  function welcome() {
    addMessage("bot", "你好，我是小智 👋\n\n我熟悉本站关于智能体的所有内容，也能帮你算一算、查一查。有什么想问的？");
  }

  welcome();
})();
