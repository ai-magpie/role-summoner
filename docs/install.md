# 安装与验证角色召唤师

本指南面向想在自己的项目或个人环境里使用 role-summoner 的人。推荐用 `skills` CLI 安装；不想用 CLI 时，也可以克隆仓库后手工链接或复制。下面覆盖 Claude Code、Codex、DSH 和其他读取 Agent Skills 的宿主。

如果你在开发本仓库的 skill，不需要为了运行而安装它：先看 [README](../README.md)、[Skill 开发规范](skill-authoring.md) 和 [AGENTS.md](../AGENTS.md)。

## 开始前

- 一个支持 Agent Skills 的宿主，例如 Claude Code、Codex 或 DSH。
- 用 `skills` CLI 时，需要 Node.js 24+、npm 11+，以及能访问 GitHub 的网络。
- 想清楚要安装到**用户级**（所有项目可用）还是**某个项目**里。
- role-summoner 只有说明文件，没有需要安装的运行依赖。使用或安装它都不需要 pnpm，也不需要执行 `pnpm install`；这些只在开发本仓库时才需要。

## 推荐：用 skills CLI 安装

### 1. 预览

```bash
npx skills add ai-magpie/role-summoner --list
```

终端里应出现 `role-summoner`。`--list` 只预览，不会安装。

### 2. 安装到你的宿主

Claude Code，用户级：

```bash
npx skills add ai-magpie/role-summoner --skill role-summoner -a claude-code -g -y
```

Codex 或 DSH，用户级（共享 `.agents` 目录）：

```bash
npx skills add ai-magpie/role-summoner --skill role-summoner -a codex -g -y
```

- **只在当前项目使用**：在项目根目录执行同一条命令，但去掉 `-g`（或加 `-p` 明确项目级）。项目级安装通常会生成 `skills-lock.json`，按项目约定决定是否提交。
- **DSH 与 `.dsh/skills/`**：当前 CLI 没有单独的 `dsh` target；它读取的 `.agents/skills/` 由 `codex` target 覆盖。要使用 `.dsh/skills/`，见[手动安装](#手动安装克隆后链接或复制)。
- 不确定该用哪个 target 时，去掉 `-a` 和 `-g` 让 CLI 询问；不同 CLI 版本的 target 列表以当前版本为准。
- 需要独立文件而不是 CLI 的链接方式时加 `--copy`；该选项是否生效及产物位置以 CLI 提示为准。

### 3. 验证安装

列出该宿主记录的安装：

```bash
npx skills list -g -a claude-code
# 或
npx skills list -g -a codex
```

项目级安装时去掉 `-g`。列表里出现 `role-summoner` 只说明 CLI 记录了它，不证明当前会话已经加载。**新开一个会话**，先明确点名：

> 请使用 role-summoner，帮我审一下这次改动能不能合并。

第一次点名确认最可靠；之后宿主可以按 description 自动选择。

### 4. 更新与卸载

```bash
npx skills check -g
npx skills update role-summoner -g -y
npx skills remove role-summoner -g -y
```

项目级安装去掉 `-g`。`check` 只检查版本与本地改动，不安装。`update` 从记录的来源更新；从本地路径安装时无法检查远端更新，需要重新 `npx skills add` 或改用 GitHub 来源。`remove` 会删除已安装的副本。

## 手动安装：克隆后链接或复制

适用于 `~/.dsh/skills/` 这类自定义技能根，或不想使用 CLI 的情况。

**技能根**是直接包含 skill 目录的文件夹，例如 `~/.agents/skills/`。安装完成后，它下面应该有 `role-summoner/SKILL.md`。不要把仓库根当作 skill 目录；仓库根的 `skills/role-summoner/` 才是可以安装的源目录。

先克隆仓库（也可以放在任意其他位置，保持下面的路径一致即可）：

```bash
git clone https://github.com/ai-magpie/role-summoner.git ~/ai-magpie/role-summoner
```

### 读取 `.agents/skills/` 的宿主

Codex、DSH、Cursor、GitHub Copilot CLI、Gemini CLI、OpenCode 等可读取 `.agents/skills/`。用户级：

```bash
mkdir -p ~/.agents/skills
ln -s ~/ai-magpie/role-summoner/skills/role-summoner ~/.agents/skills/role-summoner
```

项目级（在目标项目根目录执行）：

```bash
mkdir -p .agents/skills
ln -s "$HOME/ai-magpie/role-summoner/skills/role-summoner" .agents/skills/role-summoner
```

### Claude Code

Claude Code 当前不读取 `.agents/skills/`，需要放到 `.claude/skills/`。用户级：

```bash
mkdir -p ~/.claude/skills
ln -s ~/ai-magpie/role-summoner/skills/role-summoner ~/.claude/skills/role-summoner
```

项目级：

```bash
mkdir -p .claude/skills
ln -s "$HOME/ai-magpie/role-summoner/skills/role-summoner" .claude/skills/role-summoner
```

如果已经在 `~/.agents/skills/role-summoner` 建好链接，也可以让 Claude Code 的入口指向它：

```bash
ln -s ~/.agents/skills/role-summoner ~/.claude/skills/role-summoner
```

### 其他宿主会读取的目录

| 宿主               | 用户级                                              | 项目级                                                      |
| ------------------ | --------------------------------------------------- | ----------------------------------------------------------- |
| DSH                | `~/.agents/skills/` 或 `~/.dsh/skills/`             | `.agents/skills/` 或 `.dsh/skills/`                         |
| Codex              | `~/.agents/skills/`（旧版可用 `~/.codex/skills/`）  | `.agents/skills/`（旧版可用 `.codex/skills/`）              |
| Claude Code        | `~/.claude/skills/`                                 | `.claude/skills/`                                           |
| Cursor             | `~/.agents/skills/` 或 `~/.cursor/skills/`          | `.agents/skills/` 或 `.cursor/skills/`                      |
| GitHub Copilot CLI | `~/.agents/skills/` 或 `~/.copilot/skills/`         | `.agents/skills/`、`.github/skills/` 或 `.claude/skills/`   |
| Gemini CLI         | `~/.agents/skills/` 或 `~/.gemini/skills/`          | `.agents/skills/` 或 `.gemini/skills/`                      |
| OpenCode           | `~/.agents/skills/` 或 `~/.config/opencode/skills/` | `.agents/skills/`、`.opencode/skills/` 或 `.claude/skills/` |
| Amp                | `~/.config/agents/skills/`                          | `.agents/skills/`                                           |

宿主版本之间可能变化，具体扫描规则以各自文档为准。DSH 还会扫描技能根下的平铺 `<name>.md`，但本仓库不使用这种形式。

### 复制安装与 Windows

Windows 若未启用符号链接，或该目录不允许软链，直接把 `skills/role-summoner/` 整个目录复制到对应的技能根，目录名保持 `role-summoner`。在仓库根目录的 PowerShell 中，用户级 `.agents` 的例子：

```powershell
$target = "$HOME\.agents\skills\role-summoner"
New-Item -ItemType Directory -Force "$HOME\.agents\skills" | Out-Null
if (Test-Path $target) { Remove-Item -Recurse -Force $target }
Copy-Item -Recurse ".\skills\role-summoner" $target
```

其他宿主只需换成对应的技能根和 `role-summoner` 子目录。上面会先删除旧的 `role-summoner` 目录再复制；如果里面有你的手工修改，先备份。

### 手动安装的更新与卸载

- **软链安装**：`git -C ~/ai-magpie/role-summoner pull --ff-only` 后，链接自动指向更新后的内容；无需重新安装。
- **复制安装**：拉取仓库后重新复制，或先删除目标中的 `role-summoner` 再复制。会覆盖目标里的旧文件，先保存自己的修改。
- **卸载**：删除目标技能根里的 `role-summoner` 链接或目录。

## 故障排查

| 症状                                            | 可以尝试                                                                                   |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `npx: command not found`，或提示 Node 版本过低  | 升级到 Node.js 24+ 与 npm 11+，运行 `node --version`、`npm --version` 确认。               |
| 安装后 `npx skills list` 里没有 `role-summoner` | 确认是 `-g` 还是项目级、宿主 target 和目录是否选对；重跑 `--list`。                        |
| 安装成功，但宿主不使用它                        | 新开一个会话，第一次明确说“请使用 role-summoner …”。自动选择取决于宿主和 description。     |
| DSH 没有单独的 `dsh` target                     | 使用 `-a codex` 安装到共享的 `.agents/skills/`，或按上面手动安装到 `.dsh/skills/`。        |
| Windows 报符号链接权限错误                      | 改用上面的“复制安装与 Windows”方式，不需要符号链接。                                       |
| 提示本地路径无法检查更新                        | 从本地路径安装时不能跟踪远端；改用 GitHub 来源，或重新从该路径安装。                       |
| 怀疑复制或链接不完整                            | 确认 `<技能根>/role-summoner/SKILL.md` 存在；复制时要复制整个目录，不是只复制 `SKILL.md`。 |
| 是否要先安装 pnpm 再使用这个 skill              | 不需要。pnpm 只用于开发本仓库；使用 role-summoner 只需要宿主和已安装的 skill。             |

## 安装前检查

Skill 是给 agent 的指令，会使用宿主已经授予它的权限；它不能自行提权。role-summoner 不含可执行脚本，只由 Markdown 文件组成，但仍建议先读 [`SKILL.md`](../skills/role-summoner/SKILL.md) 和它按需加载的参考文件，再决定是否安装。只安装你信任的来源。

## 下一步

- [使用角色召唤师](using-role-summoner.md)：第一条请求、提示词示例和结果解读
- [Skill 定义](../skills/role-summoner/SKILL.md)
- [skill 简介](../skills/role-summoner/README.md)
- [回到 README](../README.md)
