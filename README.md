# 角色召唤师（role-summoner）

角色召唤师（role-summoner）是一个 Agent Skill：按任务现场编译并召唤有边界、可验收的专用角色 agent，支持单角色与角色组协同，不依赖预设角色库；适用于 Claude Code、Codex、DSH 等兼容 SKILL.md 的宿主。

**按你的情况开始：**

- 第一次使用：先看[安装与验证](docs/install.md)，再看[使用角色召唤师](docs/using-role-summoner.md)。
- 已经装好：直接看[使用角色召唤师](docs/using-role-summoner.md)。
- 想新增或修改 skill：看 [Skill 开发规范](docs/skill-authoring.md)。
- 负责维护仓库：看[维护规范](docs/maintenance.md)和[行为评测](tests/scenarios.md)。
- 想了解项目定位：看[项目定位](docs/positioning.md)。

## 快速开始

`role-summoner` 以目录式 skill 分发，入口是 `skills/role-summoner/SKILL.md`。复制下面任意一段完整命令即可安装（均为用户级，所有项目可用）。

**Claude Code**

```bash
npx skills add ai-magpie/role-summoner --skill role-summoner -a claude-code -g -y
```

**Codex 或 DSH（共享 `.agents/skills/`）**

```bash
npx skills add ai-magpie/role-summoner --skill role-summoner -a codex -g -y
```

项目级安装、其他宿主、手动安装、验证、更新与排障见[安装与验证](docs/install.md)。装好后新开一个会话，直接描述任务，例如：

> 审一下这次改动能不能合并，给出 verdict、findings 和 unverified，不要修改代码。

提示词示例和结果解读见[使用角色召唤师](docs/using-role-summoner.md)。

## 技能

| Skill                                           | 说明                                                                                           |
| ----------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| [role-summoner](skills/role-summoner/README.md) | 按任务现场编译并召唤有边界、可验收的专用角色 agent，支持单角色与角色组协同，不依赖预设角色库。 |

role-summoner 不依赖预设角色库：每个角色在任务现场编译。仓库根的 `presets/` 是可选参考库，不参与召唤。

## 仓库结构

```text
.
├── skills/role-summoner/       # 可独立安装的 skill
│   ├── SKILL.md                # agent 入口（必须）
│   ├── README.md               # 给人看的说明
│   └── references/             # 角色规格与场景示例（按需读取）
├── docs/
│   ├── install.md              # 安装、验证、更新与排障
│   ├── using-role-summoner.md  # 从第一次请求到常见任务
│   ├── skill-authoring.md      # skill 编写与评测规范
│   ├── maintenance.md          # 定期维护检查
│   └── positioning.md          # 项目定位与官方描述
├── presets/                    # 可选参考库；召唤不读取
├── scripts/                    # 仓库级校验工具
├── tests/                      # 校验器测试与人工行为评测场景
├── .github/                    # CI、issue / PR 模板与安全策略
├── AGENTS.md                   # 给 coding agent 的仓库说明
├── CLAUDE.md                   # Claude Code 的入口，指向 AGENTS.md
└── package.json                # 开发依赖与脚本
```

- 每个 skill 是 `skills/<name>/` 下的自包含目录，目录名必须与 `SKILL.md` frontmatter 的 `name` 一致。
- `SKILL.md` 是唯一必须的 skill 入口；`README.md`、`scripts/`、`references/`、`assets/` 按需添加。
- 规范依据：[Agent Skills specification](https://agentskills.io/specification)。

## 参考库（可选）

[presets/](presets/README.md) 提供角色、人物、方法、交付物、验收清单、任务模式、领域约束和证据来源等参考条目，只用于启发。它不参与召唤，也不是 skill 的依赖；安装 skill 不需要它。参考条目要按当前任务补齐完整 agent 规格，不要直接套用。

## 开发

需要 Node.js >= 24 和 pnpm（CI 覆盖 Node 24 与 26）。只使用已安装的 skill 不需要这些。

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

新增或修改 skill 看 [Skill 开发规范](docs/skill-authoring.md)；仓库级约定见 [AGENTS.md](AGENTS.md) 与 [CLAUDE.md](CLAUDE.md)。项目规范文档在 [docs/](docs/)，安全漏洞请按 [SECURITY.md](.github/SECURITY.md) 私下上报。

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
