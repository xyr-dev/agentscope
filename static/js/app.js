// AgentScope 前端交互：滚动出现、点赞、对比滑杆、实验室切换
(function () {
  // 1. 滚动出现
  var items = document.querySelectorAll('[data-reveal]');
  if ('IntersectionObserver' in window && items.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.style.opacity = 1;
          en.target.style.transform = 'none';
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0.08 });
    items.forEach(function (el) {
      el.style.opacity = 0;
      el.style.transform = 'translateY(16px)';
      el.style.transition = 'opacity .6s ease, transform .6s ease';
      io.observe(el);
    });
  }

  // 2. 点赞（同一会话后端只计一次）
  var likeBtn = document.getElementById('likeBtn');
  if (likeBtn) {
    likeBtn.addEventListener('click', function () {
      var id = likeBtn.getAttribute('data-id');
      likeBtn.disabled = true;
      fetch(likeBtn.getAttribute('data-ctx') + '/api/like', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
        body: 'id=' + encodeURIComponent(id)
      }).then(function (r) { return r.json(); }).then(function (data) {
        if (data.ok) {
          document.getElementById('likeCount').textContent = data.likes;
          likeBtn.classList.add('on');
          likeBtn.querySelector('.lb-text').textContent = data.added ? '已点赞' : '已经赞过了';
        }
        likeBtn.disabled = false;
      }).catch(function () { likeBtn.disabled = false; });
    });
  }

  // 3. 前后对比滑杆
  document.querySelectorAll('.compare').forEach(function (box) {
    var range = box.querySelector('input[type=range]');
    if (!range) return;
    var set = function (v) {
      box.style.setProperty('--p', v + '%');
      range.value = v;
    };
    range.addEventListener('input', function () { set(range.value); });
    box.addEventListener('mousemove', function (e) {
      if (e.buttons !== 1) return;
      var r = box.getBoundingClientRect();
      set(Math.min(97, Math.max(3, ((e.clientX - r.left) / r.width) * 100)));
    });
    set(50);
  });

  // 4. 实验室选项卡
  var tabs = document.querySelectorAll('[data-lab-tab]');
  if (tabs.length) {
    tabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        tabs.forEach(function (t) { t.classList.remove('on'); });
        document.querySelectorAll('.lab-panel').forEach(function (p) { p.classList.remove('on'); });
        tab.classList.add('on');
        var target = document.querySelector('[data-lab-panel="' + tab.getAttribute('data-lab-tab') + '"]');
        if (target) target.classList.add('on');
      });
    });
  }
})();
