#!/bin/bash
# ChatExport Pro — GitHub Release 一键部署脚本
# 使用方法：
#   1. 确保已安装 git 并登录 GitHub (gh auth login)
#   2. bash deploy-github.sh

set -e

REPO="chatexport-pro"
OWNER="alchaincyf"
FULL_REPO="${OWNER}/${REPO}"

echo "=== ChatExport Pro GitHub Release 部署 ==="
echo ""

# 1. 初始化git（如果还没有）
if [ ! -d .git ]; then
    echo "[1/6] 初始化Git仓库..."
    git init
    git checkout -b main
else
    echo "[1/6] Git仓库已存在，跳过初始化"
fi

# 2. 设置remote
echo "[2/6] 设置远程仓库..."
if git remote get-url origin &>/dev/null; then
    git remote set-url origin "https://github.com/${FULL_REPO}.git"
else
    git remote add origin "https://github.com/${FULL_REPO}.git"
fi

# 3. 添加所有文件
echo "[3/6] 添加文件..."
git add -A
git status

# 4. 提交
echo "[4/6] 提交代码..."
git commit -m "v1.0.0: Initial release - DeepSeek/ChatGPT/Claude chat export" || echo "(nothing to commit)"

# 5. 创建GitHub仓库（需要gh CLI）
echo "[5/6] 创建GitHub仓库..."
if command -v gh &>/dev/null; then
    gh repo create ${FULL_REPO} --public --description "Export AI chat history from DeepSeek, ChatGPT, Claude with formatting preserved. Search, stats, bookmarks." || echo "(repo already exists)"
    
    echo "[6/6] 推送代码并创建Release..."
    git push -u origin main
    
    # 创建Release
    gh release create v1.0.0 \
        /tmp/chatexport-pro-v1.0.0.zip \
        --title "ChatExport Pro v1.0.0" \
        --notes "## ChatExport Pro v1.0.0 🚀

### 首次发布！

**支持平台**: DeepSeek, ChatGPT, Claude

**导出格式**: Markdown, JSON, 纯文本, PDF

**功能**:
- ✅ 一键导出AI聊天记录
- ✅ 全文搜索（支持正则）
- ✅ 对话统计分析
- ✅ 书签收藏
- ✅ 明暗主题
- ✅ 5种语言

### 安装方法
1. 下载下方 \\`chatexport-pro-v1.0.0.zip\\`
2. 解压到任意文件夹
3. 打开浏览器，地址栏输入 \\`edge://extensions/\\` (Edge) 或 \\`chrome://extensions/\\` (Chrome)
4. 开启「开发者模式」
5. 点击「加载已解压的扩展」→ 选择解压后的文件夹
6. 完成！🎉"
else
    echo "[5/6] gh CLI未安装，手动创建仓库："
    echo "  → 打开 https://github.com/new"
    echo "  → 仓库名: ${REPO}"
    echo "  → 设为 Public"
    echo "  → 不要勾选 README/LICENSE（已有）"
    echo ""
    echo "[6/6] 创建完仓库后，执行："
    echo "  git push -u origin main"
    echo ""
    echo "  然后到 https://github.com/${FULL_REPO}/releases/new"
    echo "  上传 /tmp/chatexport-pro-v1.0.0.zip"
fi

echo ""
echo "=== 完成！ ==="
