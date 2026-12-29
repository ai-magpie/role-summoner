# 角色召唤师（role-summoner）

角色召唤师（role-summoner）是一个 Agent Skill：按任务现场编译并召唤有边界、可验收的专用角色 agent，支持单角色与角色组协同，不依赖预设角色库；适用于 Claude Code、Codex、DSH 等兼容 SKILL.md 的宿主。

本仓库保存这个 skill、它的开发规范、维护工具、行为评测和可选参考库。每个 skill 是一个自包含目录，入口是 `SKILL.md`；`README.md` 给人看，所有 skill 放在 `skills/` 下。

## 技能

| Skill                                           | 说明                                                                                           |
| ----------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| [role-summoner](skills/role-summoner/README.md) | 按任务现场编译并召唤有边界、可验收的专用角色 agent，支持单角色与角色组协同，不依赖预设角色库。 |

role-summoner 不依赖预设角色库：每个角色在任务现场编译。仓库根的 `presets/` 是可选参考库，不参与召唤。

## 目录结构

```text
.
├── skills/                    # skill 文档目录，每个子目录是一个独立 skill
│   └── role-summoner/
│       ├── SKILL.md           # 给 agent 的入口（必须）
│       ├── README.md          # 给人看的说明
│       └── references/        # 角色规格模板与场景示例（按需读取）
├── presets/                   # 可选参考库；召唤不读取
│   ├── README.md
│   ├── roles.md
│   ├── people.md
│   ├── methods.md
│   ├── deliverables.md
│   ├── rubrics.md
│   ├── patterns.md
│   ├── domains.md
│   ├── evidence.md
│   └── cases.md
├── docs/                      # skill 开发、维护与项目定位规范
│   ├── skill-authoring.md     # skill 开发规范
│   ├── maintenance.md         # 仓库维护规范
│   └── positioning.md         # 项目定位与官方描述
├── .github/                   # CI、issue / PR 模板与安全策略
├── scripts/                   # 仓库级校验工具
├── tests/                     # 校验器测试与行为评测场景
├── AGENTS.md                  # 给 coding agent 的仓库说明
└── CLAUDE.md                  # Claude Code 的入口，指向 AGENTS.md
```

- 目录名必须与 `SKILL.md` frontmatter 的 `name` 一致。
- `SKILL.md` 是唯一必须的 skill 入口；`README.md`、`scripts/`、`references/`、`assets/` 按需添加。
- 规范依据：[Agent Skills specification](https://agentskills.io/specification)。

## 项目规范

仓库级约定单独成文，改仓库前先读：

- [AGENTS.md](AGENTS.md)：给 coding agent 的仓库说明；[CLAUDE.md](CLAUDE.md) 是给 Claude Code 的入口。
- [docs/skill-authoring.md](docs/skill-authoring.md)：skill 的职责边界、命名与 description、目录、写法、校验与评测。
- [docs/maintenance.md](docs/maintenance.md)：定期维护检查的只读原则、报告格式与执行方式。
- [docs/positioning.md](docs/positioning.md)：项目定位、正式描述与短描述；改对外描述前先读这里。
- [SECURITY.md](.github/SECURITY.md)：漏洞私下上报。issue 模板在 `.github/ISSUE_TEMPLATE/`，PR 模板在 `.github/pull_request_template.md`。

`skills/<name>/` 是 skill 的唯一内容源；根目录放共享校验、配置和文档。新增 skill 或改共享基础设施前，先说明原因并同步测试。

## 安装

本仓库以目录式 skill 分发：真正带 `SKILL.md` 的是 `skills/<name>/`。安装时把 `skills/role-summoner/` 链接到宿主的技能目录；不要把仓库根当作 skill 目录（它下面没有 `SKILL.md`）。仓库本身不提交 `.agents` 或 `.claude` 入口，按下面的命令在用户级或目标项目级创建软链。

先克隆仓库：

```bash
git clone https://github.com/ai-magpie/role-summoner.git ~/ai-magpie/role-summoner
```

### 读取 `.agents` 的宿主

DSH、当前 Codex、Cursor、GitHub Copilot CLI、Gemini CLI、OpenCode 等宿主读取 `.agents/skills/`。DSH 还支持 `.dsh/skills/`，当前 Codex 仍保留旧的 `.codex/skills/` 路径；本仓库统一推荐 `.agents`，不另建 `.dsh` 或 `.codex`。

用户级（所有项目可用）：

```bash
mkdir -p ~/.agents/skills
ln -s ~/ai-magpie/role-summoner/skills/role-summoner ~/.agents/skills/role-summoner
```

项目级（在目标项目根目录执行）：

```bash
mkdir -p .agents/skills
ln -s "$HOME/ai-magpie/role-summoner/skills/role-summoner" .agents/skills/role-summoner
```

Amp 的个人级目录是 `~/.config/agents/skills/`，项目级同样使用 `.agents/skills/`；其他宿主的用户级原生路径见下表。

### Claude Code

Claude Code 当前不读取 `.agents/skills/`，需要单独安装到 `.claude/skills/`。

用户级：

```bash
mkdir -p ~/.claude/skills
ln -s ~/ai-magpie/role-summoner/skills/role-summoner ~/.claude/skills/role-summoner
```

项目级（在目标项目根目录执行）：

```bash
mkdir -p .claude/skills
ln -s "$HOME/ai-magpie/role-summoner/skills/role-summoner" .claude/skills/role-summoner
```

如果已经建立 `.agents/skills/role-summoner`，Claude Code 的用户级入口也可以指向它：`ln -s ../../.agents/skills/role-summoner ~/.claude/skills/role-summoner`（项目级同理）。两种写法都只是指向同一份内容源的软链。

### 各宿主路径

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

DSH 还会扫描技能根下的平铺 `<name>.md`，但本仓库不使用这种形式。不同宿主的具体扫描规则以各自文档为准。

Windows 若 Git 未启用符号链接，直接把 `skills/role-summoner/` 复制到目标宿主的技能目录（目录名保持 `role-summoner`）。

## 参考库（可选）

[presets/](presets/README.md) 提供角色、人物、方法、交付物、验收清单、任务模式、领域约束和证据来源等参考条目，只用于启发。它不参与召唤，也不是 skill 的依赖；安装 skill 不需要它。参考条目要按当前任务补齐完整 agent 规格，不要直接套用。

## 新增 skill

不需要生成器，直接建目录即可；也可以复制现有 skill 目录再改。

```bash
mkdir -p skills/my-skill
```

1. 创建 `skills/my-skill/SKILL.md`：frontmatter 写 `name` 和 `description`，正文写清何时使用、工作流、约束和验证方式。
2. 推荐创建同目录的 `README.md`，补充用法、安装和验收；需要时再加 `references/`、`scripts/`、`assets/`。
3. 在根 README 的技能表里登记。
4. 运行 `pnpm check`；`pnpm check:skills` 会校验目录名、frontmatter、name/description 长度、一级标题、正文体量上限（500 行 / 12000 字符）、全部 Markdown 的相对链接、嵌套 `SKILL.md` 和 skills 根目录内容。

一个 skill 的最小约定：

```text
skills/<name>/
├── SKILL.md      # 必须；frontmatter 必填 name 和 description
├── README.md     # 推荐；给人看的说明
└── ...           # 按需添加 scripts/、references/、assets/
```

`SKILL.md` 的 frontmatter 至少包含 `name` 和 `description`；DSH 还支持 `whenToUse`、`disable-model-invocation` 等可选字段，Claude Code 也有自己的扩展字段，跨宿主分发时只依赖 `name` 和 `description` 最稳妥。`name` 用小写 kebab-case，必须与父目录名一致；`description` 是触发 skill 的主要依据，写清“做什么”和“何时使用”。

完整规范见 [docs/skill-authoring.md](docs/skill-authoring.md)：职责边界、按需资源、写法、自包含、校验与评测。

## 开发

需要 Node.js >= 24 和 pnpm（CI 覆盖 Node 24 与 26）。

```bash
pnpm install
pnpm check   # 提交前门禁：lint + 测试
pnpm lint   # Prettier + markdownlint + skill 结构
pnpm test   # 校验器回归测试
```

单独运行：

```bash
pnpm check:skills   # skills/*/SKILL.md 结构与命名
```

## 分支与合并

`main` 受仓库规则集 `main-protection` 保护（作用于默认分支）：不能直接 push、强推或删除，改动必须走 PR，且以下检查通过后才能合并（0 人审批，可自行合并）：

- `技能结构与格式 (Node 24)`
- `技能结构与格式 (Node 26)`
- `提交信息`

合并前 PR 分支必须与 `main` 保持最新，且全部 review 对话已解决（仓库启用了 Update branch）。仓库只允许 squash 合并；规则集没有 bypass actor，管理员也必须走 PR，紧急修复同样如此。

```bash
git switch -c feat/your-change
pnpm check
git add -A && git commit -m "…"
git push -u origin feat/your-change
gh pr create --fill
gh pr checks --watch
gh pr merge --squash --delete-branch
git switch main && git pull
```

- 检查来自 `.github/workflows/validate.yml`；改工作流名或作业名时要同步规则集，否则 PR 永远等不到这个检查。

## 行为评测

[tests/scenarios.md](tests/scenarios.md) 是人工/定期的行为评测场景，覆盖负触发、角色编译、角色组、缺材料和降级，以及指令注入、权限边界、独立结论真实性和总判聚合。它不进入 CI；按文件中的步骤在干净会话中运行，并用 `Pass` / `Partial` / `Fail` 记录结果。

提交走 commitlint 约定式格式，Husky 负责本地钩子；CI 在 `.github/workflows/validate.yml`。

提交模板 `.gitmessage` 不会自动生效，首次克隆后按需启用：

```bash
git config --local commit.template .gitmessage
```

## License

MIT
