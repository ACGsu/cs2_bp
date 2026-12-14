#!/usr/bin/env bash
# ==============================================================================
# CS2 In-House Hub — 日常一键选择分支拉取更新、重新编译并重启 PM2 服务脚本
# 注意：重启会清空内存中的实时房间状态，请在无对局进行时执行更新。
# ==============================================================================
set -Eeuo pipefail

USE_CN_MIRROR=1
CUSTOM_NPM_REGISTRY="${NPM_REGISTRY:-}"
CUSTOM_APP_DIR=""
REMOTE="${GIT_REMOTE:-origin}"
EXPLICIT_BRANCH="${GIT_BRANCH:-}"
LIST_BRANCHES=0
FORCE_RESET=0
NO_PROMPT=0

REMOTE_BRANCHES=()
CURRENT_BRANCH=""

log_info() {
  printf '[INFO] %s\n' "$*"
}

log_warn() {
  printf '[WARN] %s\n' "$*" >&2
}

log_err() {
  printf '[ERROR] %s\n' "$*" >&2
}

show_help() {
  cat << 'EOF'
用法: sudo bash deploy/update.sh [选项]

选项:
  -b, --branch <分支>  指定要切换并拉取的远端分支名（如 main、dev）
  --list-branches      拉取远端列表并显示所有可用分支后退出
  --reset              若远端分支发生变基/强推导致无法快进合并，强制对齐远端分支
  -y, --no-prompt      跳过交互式分支菜单（未指定分支时默认拉取当前分支）
  --app-dir <路径>     指定项目部署目录（默认自动识别脚本上级目录）
  --no-cn-mirror       使用 npm 官方源而非国内镜像源
  -h, --help           显示本帮助信息

环境变量:
  GIT_BRANCH           等同于 --branch，用于非交互指定目标分支
  GIT_REMOTE           远端名称（默认: origin）
  NPM_REGISTRY         覆盖默认 npm 仓库地址

示例:
  sudo bash deploy/update.sh                  # 交互式列出远端分支供选择
  sudo bash deploy/update.sh -b dev           # 直接切换并拉取 origin/dev 更新上线
  sudo bash deploy/update.sh --list-branches  # 仅查看当前有哪些远端分支
  sudo bash deploy/update.sh -y               # 不询问直接拉取当前分支最新代码
EOF
}

normalize_branch_name() {
  local raw="$1"
  raw="${raw#"${REMOTE}/"}"
  raw="${raw#refs/remotes/"${REMOTE}/"}"
  raw="${raw#refs/heads/}"
  printf '%s' "$raw"
}

print_remote_branches() {
  local idx=1
  local b meta marker
  printf '\n远端 (%s) 可用分支列表（按最近提交时间排序）：\n' "$REMOTE"
  for b in "${REMOTE_BRANCHES[@]}"; do
    meta="$(git log -1 --format='%h | %cr | %s' "${REMOTE}/${b}" 2>/dev/null || echo '未知提交')"
    marker=""
    if [[ -n "$CURRENT_BRANCH" && "$b" == "$CURRENT_BRANCH" ]]; then
      marker=" [当前]"
    fi
    printf '  %2d) %s%s  (%s)\n' "$idx" "$b" "$marker" "$meta"
    idx=$((idx + 1))
  done
  printf '\n'
}

main() {
  while [[ $# -gt 0 ]]; do
    case "$1" in
      -b|--branch)
        [[ $# -ge 2 && -n "$2" ]] || { log_err "--branch 需要提供非空分支名"; exit 1; }
        EXPLICIT_BRANCH="$2"
        shift 2
        ;;
      --branch=*)
        EXPLICIT_BRANCH="${1#--branch=}"
        [[ -n "$EXPLICIT_BRANCH" ]] || { log_err "--branch= 需要提供非空分支名"; exit 1; }
        shift
        ;;
      --list-branches)
        LIST_BRANCHES=1
        shift
        ;;
      --reset)
        FORCE_RESET=1
        shift
        ;;
      -y|--no-prompt)
        NO_PROMPT=1
        shift
        ;;
      --app-dir)
        [[ $# -ge 2 ]] || { log_err "--app-dir 需要提供目录路径"; exit 1; }
        CUSTOM_APP_DIR="$2"
        shift 2
        ;;
      --no-cn-mirror)
        USE_CN_MIRROR=0
        shift
        ;;
      -h|--help)
        show_help
        exit 0
        ;;
      *)
        log_err "未知参数: $1（使用 --help 查看可用选项）"
        exit 1
        ;;
    esac
  done

  if [[ "${EUID:-$(id -u)}" -ne 0 ]]; then
    log_err "请使用 root 权限运行本脚本，例如: sudo bash $0"
    exit 1
  fi

  if ! command -v git >/dev/null 2>&1; then
    log_err "未找到 git 命令。"
    exit 1
  fi

  if [[ -z "$REMOTE" || "$REMOTE" == -* ]]; then
    log_err "非法的远端名称: ${REMOTE:-<空>}"
    exit 1
  fi

  local app_dir script_source script_dir npm_registry
  if [[ -n "$CUSTOM_APP_DIR" ]]; then
    app_dir="${CUSTOM_APP_DIR%/}"
    [[ -n "$app_dir" ]] || app_dir="/"
  else
    script_source="${BASH_SOURCE[0]:-}"
    if [[ -n "$script_source" && -f "$script_source" ]]; then
      script_dir="$(cd "$(dirname "$script_source")" && pwd)"
      app_dir="$(cd "$script_dir/.." && pwd)"
    else
      app_dir="/opt/cs2_bp"
    fi
  fi

  if [[ ! -f "$app_dir/package.json" || ! -d "$app_dir/.git" ]]; then
    log_err "目录 $app_dir 不是有效的 cs2_bp Git 仓库。"
    exit 1
  fi

  if [[ "$USE_CN_MIRROR" -eq 1 ]]; then
    npm_registry="${CUSTOM_NPM_REGISTRY:-https://registry.npmmirror.com}"
  else
    npm_registry="${CUSTOM_NPM_REGISTRY:-https://registry.npmjs.org}"
  fi

  git config --global --add safe.directory "$app_dir" >/dev/null 2>&1 || true
  cd "$app_dir"

  if ! git remote get-url "$REMOTE" >/dev/null 2>&1; then
    log_err "未找到配置的 Git 远端: $REMOTE"
    exit 1
  fi

  if ! git diff --quiet || ! git diff --cached --quiet; then
    log_err "检测到工作区存在未提交的本地修改，已中止更新以防止覆盖；请先处理或清理修改。"
    exit 1
  fi

  log_info "正在从远端 ${REMOTE} 获取最新分支列表..."
  git fetch --prune "$REMOTE"

  CURRENT_BRANCH="$(git symbolic-ref --quiet --short HEAD 2>/dev/null || true)"
  mapfile -t REMOTE_BRANCHES < <(
    git for-each-ref --sort=-committerdate --format='%(refname:short)' "refs/remotes/${REMOTE}" \
      | awk -v prefix="${REMOTE}/" 'index($0, prefix) == 1 { $0 = substr($0, length(prefix) + 1) } $0 != "HEAD" && length($0) > 0 { print }' || true
  )

  if [[ ${#REMOTE_BRANCHES[@]} -eq 0 ]]; then
    log_err "未在远端 ${REMOTE} 找到任何可用分支。"
    exit 1
  fi

  if [[ "$LIST_BRANCHES" -eq 1 ]]; then
    print_remote_branches
    exit 0
  fi

  if ! command -v pm2 >/dev/null 2>&1; then
    log_err "未找到 pm2 命令，请先运行 deploy/aliyun-ubuntu.sh 完成初始化部署。"
    exit 1
  fi

  local branch="" default_branch="" choice="" num_re='^[0-9]+$'
  if [[ -n "$EXPLICIT_BRANCH" ]]; then
    branch="$(normalize_branch_name "$EXPLICIT_BRANCH")"
  elif [[ -t 0 && "$NO_PROMPT" -eq 0 ]]; then
    print_remote_branches
    default_branch="${CURRENT_BRANCH:-main}"
    if ! git show-ref --verify --quiet "refs/remotes/${REMOTE}/${default_branch}"; then
      default_branch="${REMOTE_BRANCHES[0]}"
    fi

    if ! read -r -p "请选择要拉取的分支 [输入序号 1-${#REMOTE_BRANCHES[@]} 或分支名，直接回车默认 ${default_branch}]: " choice; then
      printf '\n' >&2
      log_err "已取消分支选择。"
      exit 1
    fi
    choice="$(printf '%s' "$choice" | sed -e 's/^[[:space:]]*//' -e 's/[[:space:]]*$//')"

    if [[ -z "$choice" ]]; then
      branch="$default_branch"
    elif [[ "$choice" =~ $num_re ]]; then
      if (( choice >= 1 && choice <= ${#REMOTE_BRANCHES[@]} )); then
        branch="${REMOTE_BRANCHES[$((choice - 1))]}"
      else
        log_err "无效的分支序号: $choice（请输入 1 到 ${#REMOTE_BRANCHES[@]} 之间的数字）"
        exit 1
      fi
    else
      branch="$(normalize_branch_name "$choice")"
    fi
  else
    branch="${CURRENT_BRANCH:-main}"
  fi

  if [[ -z "$branch" || "$branch" == -* ]] || ! git check-ref-format --branch "$branch" >/dev/null 2>&1; then
    log_err "非法的 Git 分支名称: ${branch:-<空>}"
    exit 1
  fi

  if ! git show-ref --verify --quiet "refs/remotes/${REMOTE}/${branch}"; then
    log_err "远端 ${REMOTE} 中不存在分支 '${branch}'。"
    print_remote_branches >&2
    exit 1
  fi

  log_info "正在切换并同步分支 ${REMOTE}/${branch}..."
  if [[ "$FORCE_RESET" -eq 1 ]]; then
    log_warn "已启用 --reset，正在将本地分支 '${branch}' 强制对齐至 ${REMOTE}/${branch}..."
    git checkout -B "$branch" --track "${REMOTE}/${branch}"
  else
    if git show-ref --verify --quiet "refs/heads/${branch}"; then
      if [[ "$CURRENT_BRANCH" != "$branch" ]]; then
        git checkout "$branch"
      fi
      git branch --set-upstream-to="${REMOTE}/${branch}" "$branch" >/dev/null 2>&1 || true
      if ! git merge --ff-only "${REMOTE}/${branch}"; then
        log_err "分支 '${branch}' 无法快进合并（远端可能执行过变基/强推，或本地存在未推送提交）。"
        log_err "如确认丢弃本地分支差异并与 ${REMOTE}/${branch} 强制对齐，请追加 --reset 参数重试。"
        exit 1
      fi
    else
      git checkout -b "$branch" --track "${REMOTE}/${branch}"
    fi
  fi

  if [[ -r /proc/meminfo ]]; then
    local mem_total_kb swap_total_kb
    mem_total_kb="$(awk '/^MemTotal:/ {print $2}' /proc/meminfo 2>/dev/null || echo 0)"
    swap_total_kb="$(awk '/^SwapTotal:/ {print $2}' /proc/meminfo 2>/dev/null || echo 0)"
    if [[ "$mem_total_kb" =~ $num_re ]] && (( mem_total_kb > 0 && mem_total_kb < 1536000 )) && (( swap_total_kb < 262144 )); then
      export NODE_OPTIONS="${NODE_OPTIONS:-} --max-old-space-size=768"
    fi
  fi

  log_info "正在安装依赖并重新编译前端产物..."
  if ! npm ci --registry="$npm_registry"; then
    if [[ "$npm_registry" != "https://registry.npmjs.org" ]]; then
      log_warn "镜像源 (${npm_registry}) 依赖拉取失败（可能部分最新版本尚未同步），自动回退官方源 https://registry.npmjs.org ..."
      npm_config_registry="https://registry.npmjs.org" npm ci --registry="https://registry.npmjs.org" --fetch-retries=4 --fetch-retry-mintimeout=5000
    else
      log_err "npm ci 安装依赖失败。"
      exit 1
    fi
  fi
  npm run build

  if [[ ! -f "$app_dir/dist/index.html" ]]; then
    log_err "未找到构建产物 $app_dir/dist/index.html，更新中止。"
    exit 1
  fi

  log_info "正在重启 PM2 服务 (cs2-hub)..."
  if pm2 describe cs2-hub >/dev/null 2>&1; then
    pm2 restart cs2-hub --update-env
  else
    pm2 start "$app_dir/deploy/ecosystem.config.cjs"
  fi
  pm2 save >/dev/null 2>&1 || true

  local app_port="3000" env_port=""
  if [[ -f "$app_dir/.env" ]]; then
    env_port="$(grep -E '^PORT=' "$app_dir/.env" 2>/dev/null | tail -n 1 | cut -d '=' -f 2- || true)"
    if [[ "$env_port" =~ $num_re ]] && (( env_port >= 1 && env_port <= 65535 )); then
      app_port="$env_port"
    fi
  fi

  log_info "正在校验健康检查 http://127.0.0.1:${app_port}/healthz..."
  local health_ok=0 health_body=""
  for _ in $(seq 1 15); do
    health_body="$(curl -fsS "http://127.0.0.1:${app_port}/healthz" 2>/dev/null || true)"
    if [[ "$health_body" == *'"ok":true'* ]]; then
      health_ok=1
      break
    fi
    sleep 1
  done

  if [[ "$health_ok" -ne 1 ]]; then
    log_err "健康检查未通过，请运行 pm2 logs cs2-hub 查看详情。"
    exit 1
  fi

  log_info "更新成功！当前分支: ${branch} | 当前版本: $(git rev-parse --short HEAD) | 健康检查: ${health_body}"
}

main "$@"
