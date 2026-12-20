# AgentScope 智能体科普站

生成式人工智能课程大作业 · 选题三「生成式 AI 科普专题站」（智能体专题）。
纯静态站点（HTML + CSS + 原生 JS），无需构建、无需后端、不接入任何模型或 API 密钥，可直接部署到 GitHub Pages。
「体验智能体」页提供 ReAct 循环演示与提示词模板库（一键复制到用户自己的 AI 对话入口）。

## 本地预览

在本目录执行任意静态服务器即可，例如：

```bash
python -m http.server 8000
```

浏览器打开 `http://localhost:8000/`。

> 直接双击 `index.html` 也能看，但部分浏览器会对 `file://` 下的资源做限制，建议用本地服务器。

## 部署到 GitHub Pages

1. 在 GitHub 新建一个仓库（建议名 `agentscope`，Public）。
2. 在本目录执行（把 `你的用户名` 换成你的 GitHub 用户名）：

   ```bash
   git remote add origin https://github.com/你的用户名/agentscope.git
   git branch -M main
   git push -u origin main
   ```

3. 进入仓库 **Settings → Pages → Build and deployment**：
   - Source 选 **Deploy from a branch**
   - Branch 选 `main`，目录选 `/ (root)`，保存。
4. 等待 1–2 分钟，访问 `https://你的用户名.github.io/agentscope/`。

## 自定义域名 agent.com（可选）

在仓库根目录添加 `CNAME` 文件，内容为 `agent.com`；再到域名 DNS 添加一条 CNAME 记录指向 `你的用户名.github.io`。在 GitHub Pages 设置里填入 `agent.com` 并启用 HTTPS 即可。

## 内容维护

- 成果数据在 `data/entries.js`（由 `tools/export_seed.py` 从实验 SQL 导出），改内容不用改页面。
- 媒体素材在 `static/`（img / audio / video / doc）。
- 页面样式在 `assets/css/main.css`，交互逻辑在 `assets/js/app.js`。
- 点赞、评论、留言使用浏览器 localStorage 本地保存，无后端依赖。
