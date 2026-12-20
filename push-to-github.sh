#!/usr/bin/env bash
# AgentScope 智能体科普站 —— GitHub Pages 一键推送脚本
# 运行：bash push-to-github.sh
# 令牌只在本次运行时使用，不会保存到任何文件或 git 配置中。

set -e

echo "=========================================="
echo " AgentScope -> GitHub Pages 推送脚本"
echo "=========================================="
echo ""

REPO_NAME="agentscope"

# 读取用户名
read -rp "请输入 GitHub 用户名: " GH_USER
if [ -z "$GH_USER" ]; then
  echo "用户名不能为空，已退出。"
  exit 1
fi

# 读取令牌（不回显）
read -rsp "请输入个人访问令牌 PAT (ghp_ 开头，输入不显示): " GH_TOKEN
echo ""
if [ -z "$GH_TOKEN" ]; then
  echo "令牌不能为空，已退出。"
  exit 1
fi

# 校验令牌格式（允许 classic ghp_ 与 fine-grained github_pat_）
case "$GH_TOKEN" in
  ghp_*|github_pat_*) ;;
  *)
    echo "提示：令牌通常以 ghp_ 或 github_pat_ 开头，请确认是否复制正确。"
    ;;
esac

echo ""
echo ">>> 配置 remote 并切换到 main 分支..."
git remote remove origin 2>/dev/null || true
git branch -M main

# 用带令牌的 URL 推送（临时），推送后立即清除
REMOTE_WITH_TOKEN="https://${GH_USER}:${GH_TOKEN}@github.com/${GH_USER}/${REPO_NAME}.git"
git remote add origin "$REMOTE_WITH_TOKEN"

echo ">>> 正在推送到 https://github.com/${GH_USER}/${REPO_NAME} ..."
if git push -u origin main; then
  echo ""
  echo "✅ 推送成功！"
  echo ""
  echo ">>> 清除 remote 中暂存的令牌（安全处理）..."
  git remote remove origin
  git remote add origin "https://github.com/${GH_USER}/${REPO_NAME}.git"
  echo "✅ 已清除，令牌未保存在本机。"
  echo ""
  echo "下一步：到 GitHub 仓库 Settings -> Pages，"
  echo "  Source 选 Deploy from a branch，Branch 选 main / (root)，保存。"
  echo "  然后访问 https://${GH_USER}.github.io/${REPO_NAME}/"
else
  echo ""
  echo "❌ 推送失败。请检查："
  echo "  1) 用户名是否正确"
  echo "  2) 令牌是否正确且勾选了 repo 权限"
  echo "  3) 仓库 ${REPO_NAME} 是否已创建且为 Public"
  echo ""
  echo "正在清除临时 remote..."
  git remote remove origin 2>/dev/null || true
  exit 1
fi
