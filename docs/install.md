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

### 2. 复制并运行你的安装命令

下面每个代码块都是完整命令，直接复制执行即可，不需要修改任何参数。

#### Claude Code

用户级（所有项目可用）：

```bash
npx skills add ai-magpie/role-summoner --skill role-summoner -a claude-code -g -y
```

项目级（只在当前项目使用；在项目根目录执行）：

```bash
npx skills add ai-magpie/role-summoner --skill role-summoner -a claude-code -p -y
```

#### Codex

用户级：

```bash
npx skills add ai-magpie/role-summoner --skill role-summoner -a codex -g -y
```

项目级：

```bash
npx skills add ai-magpie/role-summoner --skill role-summoner -a codex -p -y
```

#### DSH

DSH 会读取共享的 `.agents/skills/`。下面的命令已经安装到这个目录：

用户级：

```bash
npx skills add ai-magpie/role-summoner --skill role-summoner -a codex -g -y
```

项目级：

```bash
npx skills add ai-magpie/role-summoner --skill role-summoner -a codex -p -y
```

DSH 也支持 `.dsh/skills/`。要安装到那里，见[手动安装：DSH 的 `.dsh/skills/`](#dsh-的-dshskills)。

#### 其他读取 `.agents/skills/` 的宿主

Cursor、GitHub Copilot CLI、Gemini CLI、OpenCode 等如果读取 `.agents/skills/`，直接复制上面 Codex 小节的“用户级”或“项目级”完整命令即可。使用其他目录的宿主见[其他宿主会读取的目录](#其他宿主会读取的目录)。

### 3. 验证安装

复制与刚才安装范围对应的那一行：

```bash
npx skills list -g -a claude-code   # Claude Code，用户级
npx skills list -g -a codex         # Codex / DSH，用户级
npx skills list -a claude-code      # Claude Code，项目级
npx skills list -a codex            # Codex / DSH，项目级
```

列表里出现 `role-summoner` 只说明 CLI 记录了安装，不证明当前会话已经加载。**新开一个会话**，先明确点名：

> 请使用 role-summoner，帮我审一下这次改动能不能合并。

第一次点名确认最可靠；之后宿主可以按 description 自动选择。

### 4. 更新与卸载

用户级：

```bash
npx skills check -g
npx skills update role-summoner -g -y
npx skills remove role-summoner -g -y
```

项目级（在项目根目录执行）：

```bash
npx skills check
npx skills update role-summoner -y
npx skills remove role-summoner -y
```

`check` 只检查版本与本地改动，不安装。`update` 从记录的来源更新；从本地路径安装时无法检查远端更新，需要重新运行对应的 `npx skills add` 命令，或改用 GitHub 来源。`remove` 会删除已安装的副本。项目级安装通常会生成 `skills-lock.json`，按项目约定决定是否提交。

## 给 AI 助手的安装约定

如果你是被用户要求安装 role-summoner 的 AI 助手：

- 先确认宿主（Claude Code、Codex/DSH 或其他）以及用户级还是项目级；用户没说清楚就先问，不要猜一个 target 装上去。
- 只执行上面与宿主和范围对应的**那条**完整命令；不要更改 `-a`、`-g`、`-p` 或 skill 名。不要同时运行多个 target 的命令。
- 安装完成后运行对应的 `npx skills list` 命令验证，并向用户说明：列表成功不等于已加载，需要新开会话。
- 如果用户指定了 `.dsh/skills/` 等自定义目录，按下面的手动安装步骤处理；不要用 `-a codex` 冒充已经安装到了 `.dsh`。
- 命令需要 Node/npm 或网络而当前环境不满足时，报告具体缺失项并给出手动安装方式；不要宣称安装成功。
- 不要改动 skill 文件或仓库配置来完成安装。

## 手动安装：克隆后链接或复制

适用于 `.dsh/skills/` 等自定义技能根，或不想使用 CLI 的情况。

**技能根**是直接包含 skill 目录的文件夹，例如 `~/.agents/skills/`。安装完成后，它下面应该有 `role-summoner/SKILL.md`。不要把仓库根当作 skill 目录；仓库根的 `skills/role-summoner/` 才是可以安装的源目录。

先克隆仓库（也可以放在任意其他位置，保持下面命令中的路径一致即可）：

```bash
git clone https://github.com/ai-magpie/role-summoner.git ~/ai-magpie/role-summoner
```

### DSH 的 `.dsh/skills/`

在克隆仓库后，复制到 DSH 专用的技能根：

```bash
mkdir -p ~/.dsh/skills
cp -R ~/ai-magpie/role-summoner/skills/role-summoner ~/.dsh/skills/role-summoner
```

项目级（在目标项目根目录执行）：

```bash
mkdir -p .dsh/skills
cp -R "$HOME/ai-magpie/role-summoner/skills/role-summoner" .dsh/skills/role-summoner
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

Windows 若未启用符号链接，或该目录不允许软链，直接在仓库根目录的 PowerShell 中复制。下面每一段都是完整命令，复制与你的宿主和范围对应的一段即可；操作会先删除目标里旧的 `role-summoner` 目录，然后复制 `skills/role-summoner/`，目录名保持 `role-summoner`。如果旧目录里有你的手工修改，先备份。

Claude Code，用户级：

```powershell
$target = "$HOME\.claude\skills\role-summoner"
New-Item -ItemType Directory -Force "$HOME\.claude\skills" | Out-Null
if (Test-Path $target) { Remove-Item -Recurse -Force $target }
Copy-Item -Recurse ".\skills\role-summoner" $target
```

Codex / DSH（共享 `.agents`），用户级：

```powershell
$target = "$HOME\.agents\skills\role-summoner"
New-Item -ItemType Directory -Force "$HOME\.agents\skills" | Out-Null
if (Test-Path $target) { Remove-Item -Recurse -Force $target }
Copy-Item -Recurse ".\skills\role-summoner" $target
```

Claude Code，项目级（在项目根目录执行）：

```powershell
$skillsRoot = Join-Path (Get-Location) ".claude\skills"
$target = Join-Path $skillsRoot "role-summoner"
New-Item -ItemType Directory -Force $skillsRoot | Out-Null
if (Test-Path $target) { Remove-Item -Recurse -Force $target }
Copy-Item -Recurse ".\skills\role-summoner" $target
```

Codex / DSH，项目级（在项目根目录执行）：

```powershell
$skillsRoot = Join-Path (Get-Location) ".agents\skills"
$target = Join-Path $skillsRoot "role-summoner"
New-Item -ItemType Directory -Force $skillsRoot | Out-Null
if (Test-Path $target) { Remove-Item -Recurse -Force $target }
Copy-Item -Recurse ".\skills\role-summoner" $target
```

其他 Windows 宿主可以按[宿主目录表](#其他宿主会读取的目录)选择技能根，并按相同的方式复制整个 `role-summoner` 目录。

### 手动安装的更新与卸载

- **软链安装**：`git -C ~/ai-magpie/role-summoner pull --ff-only` 后，链接自动指向更新后的内容；无需重新安装。
- **复制安装**：拉取仓库后重新复制，或先删除目标中的 `role-summoner` 再复制。会覆盖目标里的旧文件，先保存自己的修改。
- **卸载**：删除目标技能根里的 `role-summoner` 链接或目录。

## 故障排查

| 症状                                            | 可以尝试                                                                                      |
| ----------------------------------------------- | --------------------------------------------------------------------------------------------- |
| `npx: command not found`，或提示 Node 版本过低  | 升级到 Node.js 24+ 与 npm 11+，运行 `node --version`、`npm --version` 确认。                  |
| 安装后 `npx skills list` 里没有 `role-summoner` | 确认是用户级还是项目级、宿主 target 和目录是否选对；核对使用的 `list` 命令与安装范围一致。    |
| 安装成功，但宿主不使用它                        | 新开一个会话，第一次明确说“请使用 role-summoner …”。自动选择取决于宿主和 description。        |
| DSH 没有单独的 `dsh` target                     | 使用 Codex 的 `.agents` 命令，或按[手动安装：DSH 的 `.dsh/skills/`](#dsh-的-dshskills) 安装。 |
| Windows 报符号链接权限错误                      | 改用上面的“复制安装与 Windows”方式，不需要符号链接。                                          |
| 提示本地路径无法检查更新                        | 从本地路径安装时不能跟踪远端；改用 GitHub 来源，或重新从该路径安装。                          |
| 怀疑复制或链接不完整                            | 确认 `<技能根>/role-summoner/SKILL.md` 存在；复制时要复制整个目录，不是只复制 `SKILL.md`。    |
| 是否要先安装 pnpm 再使用这个 skill              | 不需要。pnpm 只用于开发本仓库；使用 role-summoner 只需要宿主和已安装的 skill。                |

## 安装前检查

Skill 是给 agent 的指令，会使用宿主已经授予它的权限；它不能自行提权。role-summoner 不含可执行脚本，只由 Markdown 文件组成，但仍建议先读 [`SKILL.md`](../skills/role-summoner/SKILL.md) 和它按需加载的参考文件，再决定是否安装。只安装你信任的来源。

## 下一步

- [使用角色召唤师](using-role-summoner.md)：第一条请求、提示词示例和结果解读
- [Skill 定义](../skills/role-summoner/SKILL.md)
- [skill 简介](../skills/role-summoner/README.md)
- [回到 README](../README.md)
