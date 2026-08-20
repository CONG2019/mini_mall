#!/bin/bash
# Claude Code PreToolCall Hook — 拦截 git commit 命令
# 检查标记文件是否存在且在 10 分钟内有效

# 从 stdin 读取 Claude Code 传来的工具调用参数
INPUT=$(cat)

# 提取命令内容（兼容不同格式）
COMMAND=$(echo "$INPUT" | jq -r '.command // empty' 2>/dev/null)

# 如果没有 command 字段，尝试从 tool_input 提取
if [ -z "$COMMAND" ]; then
  COMMAND=$(echo "$INPUT" | jq -r '.tool_input.command // empty' 2>/dev/null)
fi

# 如果命令为空或不包含 git commit，放行
if [ -z "$COMMAND" ] || [[ "$COMMAND" != *"git commit"* ]]; then
  exit 0
fi

# 如果是 gitcommit-agent 自己在 commit（包含 markers 检查逻辑），放行
if [[ "$COMMAND" == *"check-commit-markers"* ]] || [[ "$COMMAND" == *"gitcommit-agent"* ]]; then
  exit 0
fi

MARKER_DIR=".claude/markers"
MAX_AGE=600  # 10 分钟 = 600 秒

# 检查单个标记文件
check_marker() {
  local name="$1"
  local file="$MARKER_DIR/$name"

  if [ ! -f "$file" ]; then
    echo "❌ 提交被拒绝：缺少 $name 标记文件"
    echo "请通过 gitcommit-agent 提交代码（它会自动运行测试和质量检查）"
    return 1
  fi

  local content=$(cat "$file")
  local timestamp=$(echo "$content" | cut -d: -f2)

  # 验证格式
  if [ -z "$timestamp" ] || ! [[ "$timestamp" =~ ^[0-9]+$ ]]; then
    echo "❌ 提交被拒绝：$name 标记文件格式错误"
    rm -f "$file"
    return 1
  fi

  local now=$(date +%s)
  local age=$((now - timestamp))

  if [ $age -gt $MAX_AGE ]; then
    local minutes=$((age / 60))
    echo "❌ 提交被拒绝：$name 标记已过期（${minutes} 分钟前）"
    echo "请重新运行检查"
    rm -f "$file"
    return 1
  fi

  return 0
}

# 检查两个标记
if ! check_marker "test-pass"; then
  exit 1
fi

if ! check_marker "quality-pass"; then
  exit 1
fi

echo "✅ 标记文件验证通过（测试 + 质量检查均在 10 分钟内通过）"
exit 0
