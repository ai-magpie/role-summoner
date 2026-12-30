# 安装与验证角色召唤师

本页说明怎么安装、确认加载、更新和卸载 role-summoner，覆盖 Claude Code、Codex、DSH 和其他读取 Agent Skills 的宿主。默认用 `skills` CLI 安装；不想用 CLI 的，可以看下面的手动安装。

如果你只在仓库里开发 skill，暂时不打算在宿主里试用，可以不用安装；先看[贡献指南](../CONTRIBUTING.md)。只使用已安装的 skill 不需要 Node.js、pnpm 或本仓库的开发依赖。

## 第一次：走默认路线

如果你已经在用 Claude Code、Codex、DSH 等宿主，第一次安装默认使用 **`skills` CLI + 用户级**（所有项目可用）。宿主按你正在用的那一个选，只需要复制执行一条命令：

1. 先读下面的「开始前」，确认安装工具和自己的范围。
2. 在「用 skills CLI 安装」的「用户级安装（默认）」里，复制你宿主对应的完整命令执行。Claude Code 用 Claude Code 那条；Codex 和 DSH 用 Codex 那条，它会安装到共享的 `.agents/skills/`。
3. 按「确认安装记录与加载」运行同一宿主、同一范围的 `skills list`。列表出现 `role-summoner` 只说明安装记录存在，不证明当前会话已经加载。
4. **新开一个会话**，第一句显式点名 `role-summoner`，再用[使用角色召唤师](using-role-summoner.md)里那条材料随提示给出的任务开始。

只装到单个项目，或使用其他宿主，继续看下面的变体。

## 开始前

- 一个支持 Agent Skills 的宿主：Claude Code、Codex 或 DSH；其他宿主见[其他宿主会读取的目录](#其他宿主会读取的目录)。
- 用 `skills` CLI 时，需要 Node.js 24+、npm 11+，以及能访问 GitHub 的网络。`npx skills` 是外部 CLI，不属于本仓库；本仓库只提供可安装的 `skills/role-summoner/`。
- 想好范围：**用户级**（默认，所有项目可用）还是**项目级**（只在当前项目使用；在项目根目录执行）。
- role-summoner 只有说明文件，没有需要安装的运行依赖或脚本；安装和使用它都不需要 pnpm，也不需要执行 `pnpm install`。这些只在开发本仓库时才用。

## 用 skills CLI 安装

### 用户级安装（默认）

安装后所有项目可用。下面是完整命令，复制与宿主对应的一条即可，不用修改参数。

**Claude Code**

```bash
npx skills add ai-magpie/role-summoner --skill role-summoner -a claude-code -g -y
```

**Codex**

```bash
npx skills add ai-magpie/role-summoner --skill role-summoner -a codex -g -y
```

**DSH**

```bash
npx skills add ai-magpie/role-summoner --skill role-summoner -a codex -g -y
```

DSH 会读取共享的 `.agents/skills/`，所以使用 Codex 的命令安装到这个目录。要安装到 DSH 专用的 `.dsh/skills/`，按下面的手动安装步骤处理。

Cursor、GitHub Copilot CLI、Gemini CLI、OpenCode 等宿主如果读取 `.agents/skills/`，直接复制上面的 Codex 用户级命令。使用其他目录的宿主，见[其他宿主会读取的目录](#其他宿主会读取的目录)。

### 项目级安装

只在当前项目可用；在项目根目录执行。下面每条都是完整命令，复制与宿主对应的一条即可。

**Claude Code**

```bash
npx skills add ai-magpie/role-summoner --skill role-summoner -a claude-code -p -y
```

**Codex**

```bash
npx skills add ai-magpie/role-summoner --skill role-summoner -a codex -p -y
```

**DSH**

```bash
npx skills add ai-magpie/role-summoner --skill role-summoner -a codex -p -y
```

### 预览（可选）

先看 CLI 能不能找到这个 skill，不会安装：

```bash
npx skills add ai-magpie/role-summoner --list
```

终端里应出现 `role-summoner`。

### 安装写到哪里

本页的用户级命令会把 skill 放到宿主的用户技能根：Claude Code 对应 `~/.claude/skills/role-summoner/`，Codex 和 DSH 对应 `~/.agents/skills/role-summoner/`；项目级对应项目里的 `.claude/skills/role-summoner/` 或 `.agents/skills/role-summoner/`。实际写入位置以 `skills` CLI 的输出和宿主扫描规则为准；不需要 DSH 专用目录时，用 `.agents/skills/` 即可。

## 确认安装记录与加载

安装后，复制与刚才**宿主和范围都相同**的一条 list 命令：

```bash
npx skills list -g -a claude-code   # Claude Code，用户级
npx skills list -g -a codex         # Codex / DSH，用户级
npx skills list -a claude-code      # Claude Code，项目级
npx skills list -a codex            # Codex / DSH，项目级
```

列表里出现 `role-summoner` 只说明 `skills` CLI 记录了安装或找到了安装副本，不证明当前已打开的会话加载了它。**新开一个会话**，第一句就显式点名 `role-summoner`；第一次显式点名最可靠，之后宿主是否按 description 自动选择，取决于宿主和当前会话。第一句可以这样开头：

> 请使用 role-summoner，按下面的任务和材料执行，并输出 verdict、findings 和 unverified。

然后把任务和材料贴出来。材料、验收要求和完整可复制的自包含首用任务，以及结果应包含哪些字段，见[使用角色召唤师](using-role-summoner.md)。

如果列表里没有 `role-summoner`，看下面的[故障排查](#故障排查)。

## 更新与卸载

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

## 手动安装：克隆后复制或链接

适用于 `.dsh/skills/` 等自定义技能根，或不想使用 CLI 的情况。

**技能根**是直接包含 skill 目录的文件夹，例如 `~/.agents/skills/`。安装完成后，它下面应该有 `role-summoner/SKILL.md`。不要把仓库根当作 skill 目录；仓库根的 `skills/role-summoner/` 才是可以安装的源目录。

先克隆仓库（也可以放在任意其他位置，保持下面命令中的路径一致即可）：

```bash
git clone https://github.com/ai-magpie/role-summoner.git ~/ai-magpie/role-summoner
```

### DSH 的 `.dsh/skills/` 目录

在克隆仓库后，复制到 DSH 专用的技能根。用户级：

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

- **软链安装**：`git -C ~/ai-magpie/role-summoner pull --ff-only` 后，链接自动指向更新后的内容，无需重新安装。
- **复制安装**：拉取仓库后重新复制，或先删除目标中的 `role-summoner` 再复制。会覆盖目标里的旧文件，先保存自己的修改。
- **卸载**：删除目标技能根里的 `role-summoner` 链接或目录。

## 故障排查

| 症状                                            | 可以尝试                                                                                                     |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `npx: command not found`，或提示 Node 版本过低  | 升级到 Node.js 24+ 与 npm 11+，运行 `node --version`、`npm --version` 确认。                                 |
| 安装后 `npx skills list` 里没有 `role-summoner` | 确认安装时选的是用户级还是项目级、宿主 target 和目录是否对应；核对使用的 `list` 命令与安装范围一致。         |
| 安装成功，但宿主不使用它                        | 新开一个会话，第一句明确说“请使用 role-summoner …”。第一次显式点名最可靠；自动选择取决于宿主和 description。 |
| DSH 没有单独的 `dsh` target                     | 使用 Codex 的 `.agents` 命令，或按上面的手动安装步骤复制到 `.dsh/skills/`。                                  |
| Windows 报符号链接权限错误                      | 改用上面的“复制安装与 Windows”方式，不需要符号链接。                                                         |
| 提示本地路径无法检查更新                        | 从本地路径安装时不能跟踪远端；改用 GitHub 来源，或重新从该路径安装。                                         |
| 怀疑复制或链接不完整                            | 确认 `<技能根>/role-summoner/SKILL.md` 存在；复制时要复制整个目录，不是只复制 `SKILL.md`。                   |
| 是否要先安装 pnpm 再使用这个 skill              | 不需要。pnpm 只用于开发本仓库；使用 role-summoner 只需要宿主和已安装的 skill。                               |

## 给 AI 助手的安装约定

如果你是被用户要求安装 role-summoner 的 AI 助手：

- 先确认宿主（Claude Code、Codex/DSH 或其他）以及用户级还是项目级；用户没说清楚就先问，不要猜一个 target 装上去。
- 只执行上面与宿主和范围对应的**那条**完整命令；不要更改 `-a`、`-g`、`-p` 或 skill 名。不要同时运行多个 target 的命令。
- 安装完成后运行对应的 `npx skills list` 命令，并向用户说明：列表成功不等于已加载，需要新开会话，并在第一条请求里显式点名 role-summoner。
- 如果用户指定了 `.dsh/skills/` 等自定义目录，按下面的手动安装步骤处理；不要用 `-a codex` 冒充已经安装到了 `.dsh`。
- 命令需要 Node/npm 或网络而当前环境不满足时，报告具体缺失项并给出手动安装方式；不要宣称安装成功。
- 不要改动 skill 文件或仓库配置来完成安装。

## 安装前检查与权限

Skill 是给 agent 的指令，会使用宿主已经授予它的权限；它不能自行提权。role-summoner 不含可执行脚本，只由 Markdown 文件组成，但仍建议先读 [`SKILL.md`](../skills/role-summoner/SKILL.md) 和它按需加载的参考文件，再决定是否安装。只从你信任的来源安装。

角色规格里的权限只描述角色的默认行为，**不是**写文件、删除或外发的授权；这些动作仍需要你的明确指示和宿主权限。仓库不发布 npm 包或独立站点，`skills` CLI 是外部工具；安装副本可以脱离本仓库使用。

## 反馈

- 安装或使用中遇到问题，或想提功能建议：使用仓库的[问题反馈](https://github.com/ai-magpie/role-summoner/issues/new?template=bug_report.yml)或[功能建议](https://github.com/ai-magpie/role-summoner/issues/new?template=feature_request.yml)模板；反馈时附上宿主和版本、安装范围、执行过的命令和实际输出，并删除密钥、令牌等敏感信息。
- 安全漏洞不要开公开 issue；按[安全策略](../.github/SECURITY.md)或[私密漏洞上报](https://github.com/ai-magpie/role-summoner/security/advisories/new)提交。

## 下一步

- [使用角色召唤师](using-role-summoner.md)：第一条请求、结果字段和追问方式
- [Skill 定义](../skills/role-summoner/SKILL.md)
- [skill 简介](../skills/role-summoner/README.md)
- [贡献指南](../CONTRIBUTING.md)
- [回到 README](../README.md)
