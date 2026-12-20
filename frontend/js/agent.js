/* ============================================================
   AgentScope · 体验智能体（ReAct 循环演示）
   教学演示：任务/工具返回均为预设内容，模拟 ReAct 推理结构。
   ============================================================ */
(function () {
  "use strict";

  // 每个场景：一组 ReAct 步骤。type: thought | action | observation | final
  var SCENARIOS = {
    weather: {
      task: "今天需要带伞吗？",
      steps: [
        { type: "thought", text: "用户问是否需要带伞，我得先知道自己所在城市今天的天气。但我不掌握实时天气，需要调用天气查询工具。" },
        { type: "action", text: "调用工具获取今日天气", tool: "🔧 weather(city=\"北京\", date=\"今天\")" },
        { type: "observation", text: "工具返回：北京今天多云转小雨，降水概率 70%，气温 18–24℃，下午有短时降雨。" },
        { type: "thought", text: "降水概率 70% 且下午有雨，足以建议带伞。信息已经足够，可以回答了。" },
        { type: "final", text: "建议带伞 ☂️。北京今天多云转小雨，下午有短时降雨，降水概率约 70%。出门记得带把折叠伞，气温 18–24℃，体感偏凉。" }
      ]
    },
    ticket: {
      task: "帮我订明天去上海的车票",
      steps: [
        { type: "thought", text: "订票需要知道出发地、日期和车次。用户只说了「明天去上海」，出发地和具体时刻未知，我先查可用车次再决定是否需要追问。" },
        { type: "action", text: "查询明天到上海的车次", tool: "🔧 search_trains(from=\"当前城市\", to=\"上海\", date=\"明天\")" },
        { type: "observation", text: "找到 12 趟车次：早班 07:10（二等座 ¥553，余 23 张）、08:30（¥553，余 8 张）、中午 12:00（¥498，余 41 张）等。" },
        { type: "thought", text: "车次很多，但用户没有说明偏好时间和座位等级。直接下单可能不合心意，应该先给出候选让用户确认，而不是擅自决定。" },
        { type: "observation", text: "补充：用户历史订单偏好上午出发、二等座。" },
        { type: "thought", text: "结合历史偏好，可以优先推荐上午车次，但仍需用户确认后再下单——涉及支付的操作不能自作主张。" },
        { type: "final", text: "查到明天去上海的车次啦。按你以往偏好，推荐上午 07:10 那班（二等座 ¥553，余 23 张），或 08:30（余 8 张）。请确认选哪班，我再帮你下单——支付这一步需要你点头。" }
      ]
    },
    calc: {
      task: "算一下 15% 折扣后的价格",
      steps: [
        { type: "thought", text: "用户想算折扣价，但没有给原价。我需要先确认原价才能计算。不过用户可能是在问通用算法，我先演示一次计算过程。" },
        { type: "action", text: "用计算器工具计算示例（原价 ¥200）", tool: "🔧 calculator(\"200 * (1 - 0.15)\")" },
        { type: "observation", text: "工具返回：170。" },
        { type: "thought", text: "结果 170 元。为了让回答有用，我给出公式并请用户提供原价，这样他能自己套用。" },
        { type: "final", text: "折扣价 = 原价 × (1 − 15%) = 原价 × 0.85。比如原价 ¥200，折后就是 ¥170。把你的原价告诉我，我可以直接帮你算。" }
      ]
    },
    restaurant: {
      task: "推荐附近一家评分高的餐厅",
      steps: [
        { type: "thought", text: "「附近」需要位置信息。我先尝试用当前定位搜索周边餐厅，按评分排序。" },
        { type: "action", text: "搜索附近高分餐厅", tool: "🔧 nearby_places(type=\"餐厅\", radius=\"2km\", sort=\"rating\")" },
        { type: "observation", text: "返回 3 家：①面馆 4.8 分（步行 6 分钟，人均 ¥45）②家常菜 4.7 分（步行 10 分钟，人均 ¥68）③火锅 4.6 分（步行 15 分钟，人均 ¥95）。" },
        { type: "thought", text: "评分最高的是那家面馆，距离也最近。用户没说口味和预算，我按评分和距离优先推荐，并列出其他选项。" },
        { type: "final", text: "推荐你附近评分最高的「老巷面馆」⭐4.8，步行 6 分钟，人均 ¥45，招牌是牛肉面。如果想要别的口味：家常菜馆 4.7 分（¥68）、火锅 4.6 分（¥95）也都在附近。" }
      ]
    }
  };

  // 自定义任务的通用演示
  function customScenario(task) {
    return {
      task: task,
      steps: [
        { type: "thought", text: "先理解用户的需求：「" + task + "」。我需要判断手头信息是否足够，缺什么就去找什么。" },
        { type: "action", text: "检索相关信息", tool: "🔧 search(query=\"" + task + "\")" },
        { type: "observation", text: "检索到相关资料，其中包含与任务直接相关的关键信息，可用于下一步判断。" },
        { type: "thought", text: "信息基本齐全，可以给出回答。若涉及支付、下单等不可逆操作，仍需用户确认。" },
        { type: "final", text: "已根据检索结果整理出答案。（这是教学演示：真实智能体会把检索到的具体内容整合进回答，这里展示的是它的工作结构。）" }
      ]
    };
  }

  var byId = function (id) { return document.getElementById(id); };
  var timeline = byId("react-timeline");
  var counter = byId("step-counter");
  var progress = byId("progress-fill");
  var btnStart = byId("btn-start");
  var btnReset = byId("btn-reset");
  var btnNext = byId("btn-next");
  var btnAuto = byId("btn-auto");
  var speed = byId("speed");
  var speedLabel = byId("speed-label");
  var taskInput = byId("task-input");
  var chips = document.querySelectorAll(".task-chip");

  var current = null;   // 当前场景
  var index = 0;        // 已展示步数
  var autoTimer = null; // 自动播放定时器

  var TYPE_LABEL = { thought: "Thought · 思考", action: "Action · 调用工具", observation: "Observation · 观察", final: "Final Answer · 最终回答" };

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function renderStep(step, n) {
    var el = document.createElement("div");
    el.className = "step " + step.type;
    var toolHtml = step.tool ? '<div class="step-tool">' + esc(step.tool) + "</div>" : "";
    el.innerHTML =
      '<div class="step-marker">' + n + "</div>" +
      '<div class="step-body"><div class="step-label">' + TYPE_LABEL[step.type] + "</div>" +
      '<div class="step-text">' + esc(step.text) + "</div>" + toolHtml + "</div>";
    return el;
  }

  function updateProgress() {
    var total = current ? current.steps.length : 0;
    counter.textContent = index + " / " + total + " 步";
    progress.style.width = total ? (index / total * 100) + "%" : "0";
    btnNext.disabled = !current || index >= total;
    btnAuto.disabled = !current || index >= total;
  }

  function stopAuto() {
    if (autoTimer) { clearInterval(autoTimer); autoTimer = null; }
    if (btnAuto) btnAuto.textContent = "⏵ 自动播放";
  }

  function nextStep() {
    if (!current || index >= current.steps.length) { stopAuto(); return; }
    var empty = byId("react-empty");
    if (empty) empty.remove();
    timeline.appendChild(renderStep(current.steps[index], index + 1));
    index++;
    updateProgress();
    timeline.scrollTop = timeline.scrollHeight;
    if (index >= current.steps.length) stopAuto();
  }

  function start() {
    stopAuto();
    var task = taskInput.value.trim();
    var key = null;
    chips.forEach(function (c) { if (c.classList.contains("active")) key = c.getAttribute("data-task"); });
    if (task) {
      current = customScenario(task);
    } else if (key && SCENARIOS[key]) {
      current = SCENARIOS[key];
    } else {
      alert("请选一个示例任务，或在输入框里写一个任务。");
      return;
    }
    index = 0;
    timeline.innerHTML = "";
    updateProgress();
    nextStep();
  }

  function reset() {
    stopAuto();
    current = null;
    index = 0;
    timeline.innerHTML =
      '<div class="react-empty" id="react-empty">' +
      '<div class="react-empty-icon">◇</div><p>选好任务后点「开始演示」</p>' +
      "<span>智能体的每一步思考都会显示在这里</span></div>";
    updateProgress();
  }

  chips.forEach(function (chip) {
    chip.addEventListener("click", function () {
      chips.forEach(function (c) { c.classList.remove("active"); });
      chip.classList.add("active");
      taskInput.value = "";
      reset();
    });
  });
  taskInput.addEventListener("input", function () {
    if (taskInput.value.trim()) chips.forEach(function (c) { c.classList.remove("active"); });
  });
  speed.addEventListener("input", function () {
    var s = (parseInt(speed.value, 10) / 1000).toFixed(1);
    speedLabel.textContent = s + " 秒/步";
    if (autoTimer) { stopAuto(); toggleAuto(); }
  });
  btnStart.addEventListener("click", start);
  btnReset.addEventListener("click", reset);
  btnNext.addEventListener("click", function () { stopAuto(); nextStep(); });
  function toggleAuto() {
    if (autoTimer) { stopAuto(); return; }
    if (!current || index >= current.steps.length) return;
    btnAuto.textContent = "⏸ 暂停";
    autoTimer = setInterval(nextStep, parseInt(speed.value, 10));
    nextStep();
  }
  btnAuto.addEventListener("click", toggleAuto);

  reset();
})();
