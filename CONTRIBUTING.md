# 贡献指南

这是修改 role-summoner 仓库的入口。想改 skill、用户文档、校验脚本、测试、工作流或依赖，或者做一次仓库维护检查，都从这里开始。只安装和使用：读 [README](README.md)，然后按[安装与验证](docs/install.md)与[使用角色召唤师](docs/using-role-summoner.md)走。

产品方向、用户旅程和阶段 0–2 路线见[产品规划](docs/product-plan.md)。

仓库级约定见 [AGENTS.md](AGENTS.md)，Claude Code 入口见 [CLAUDE.md](CLAUDE.md)。先知道三件事：

- 产品是 `skills/role-summoner/`，必须能只复制这个目录独立使用；仓库根的 `presets/` 是可选参考库，不是 skill 的依赖。
- 仓库由单人维护，响应尽力而为。普通问题走 issue，安全漏洞走私密通道，规则见文末。
- 结构检查通过不等于行为有效。目前没有可核验的当前版本行为评测记录；不要填写没跑过的结果。

## 改之前先读

| 你要做的事                        | 先读                                                                                            | 主要位置                                                                    |
| --------------------------------- | ----------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| 改 skill 的行为、触发或输出契约   | [AGENTS.md](AGENTS.md)、[Skill 开发规范](docs/skill-authoring.md)、对应的 `SKILL.md` 与参考文件 | `skills/role-summoner/`                                                     |
| 改用户文档、安装说明或首用路径    | [Skill 开发规范](docs/skill-authoring.md) 的「自包含与分发」、相关页面的当前内容                | `README.md`、`docs/install.md`、`docs/using-role-summoner.md`、skill README |
| 改校验器、测试、CI 或共享配置     | [Skill 开发规范](docs/skill-authoring.md) 的「校验与评测」、[维护规范](docs/maintenance.md)     | `scripts/`、`tests/`、`.github/workflows/`、`package.json`                  |
| 改项目定位或对外描述              | [项目定位](docs/positioning.md)                                                                 | `docs/positioning.md`、`package.json`、README、skill README、GitHub About   |
| 做上游、依赖、CI 或 issue/PR 维护 | [维护规范](docs/maintenance.md)                                                                 | 先只读扫描并报告，等用户选中条目再动手                                      |

每页只负责自己的用户阶段，改文档时不要顺手把别页的内容搬回来：

- [README](README.md)：第一次来判断是否适用、默认安装、第一句和下一步，不承担完整宿主矩阵或贡献者流程。
- [安装与验证](docs/install.md)：安装、确认加载、更新卸载、排障和完整宿主/范围矩阵的唯一权威。第一句必须和新会话里的显式点名一致。
- [使用角色召唤师](docs/using-role-summoner.md)：自包含的首用任务、结果字段与结构示意、失败追问、权限和不适用场景。
- [skill README](skills/role-summoner/README.md)：跟着安装副本走的最小说明。它不能把仓库根文件或 pnpm 命令当作必读；仓库外指南要用公开 URL，并注明需在线查看。
- [Skill 开发规范](docs/skill-authoring.md)与[维护规范](docs/maintenance.md)：规范权威，其他页面只链接，不复述全文。

改文档时不顺手改 `SKILL.md` 的触发 description 或行为协议；那属于行为改动，要按 Skill 开发规范处理，并考虑评测场景。

## 本地检查

校验脚本和测试是 Node.js 直接运行的 ESM，没有构建步骤。要求 Node.js 24+ 和 pnpm（版本要求见 `package.json` 的 `engines` 和 `packageManager`）；只使用 skill 不需要它们。

第一次：

```bash
pnpm install
pnpm check
```

`pnpm check` 先跑 `pnpm lint`（Prettier、markdownlint、skill 结构校验），再跑校验器测试。也可以直接运行对应的两项：

```bash
node scripts/validate-skills.mjs
node --test "tests/**/*.test.mjs"
```

CI 的 [validate 工作流](.github/workflows/validate.yml)在 Node.js 24 与 26 上运行 `pnpm check:skills`、`pnpm test`、`pnpm format:check` 和 `pnpm lint:md`；PR 还会运行 commitlint。不要弱化校验、删除测试或用 `--no-verify` 绕过。

结构检查只能说明文件结构、格式和校验器符合规则。改了 skill 内资源或链接时，按 Skill 开发规范做单独复制 skill 目录的检查，确认它仍然自包含。

## 行为验证与证据

结构检查通过不代表 skill 行为有效，也不代表某个宿主加载成功。[tests/scenarios.md](tests/scenarios.md) 有 21 个人工场景，分阶段 A 的触发选择预检和阶段 B 的加载后行为，不进入 CI。仓库当前有场景定义，但结果表为空，没有当前版本可核验的运行记录，也没有留下可核验的真实安装或模型会话记录。不要把没观察到的结果写成 `Pass` 或“已测试”。

v0.2.0 Release 的 10/10 是当时 10 个场景的历史自述；没有保留提示词、宿主、版本、模型或原始输出。当前已有 21 个场景，`SKILL.md` 也在该标签之后改过，所以旧声明不代表当前 `main` 有效。

如果你改动了触发条件、行为、降级或输出契约，按 [Skill 开发规范](docs/skill-authoring.md)和 [tests/scenarios.md](tests/scenarios.md) 的方法在干净会话里运行受影响场景，并记录日期、精确提交、宿主及版本、模型、范围、原样提示与材料、观察、`Pass` / `Partial` / `Fail` 和未验证项。只填你实际观察到的内容。只改文档不需要重跑全部行为场景，但要说明没有跑行为评测，不能用结构检查代替它。安装与首次成功路径目前也没有可核验记录；文档里命令能复制，不等于已经有人安装或加载成功。

## 分支、提交与合并

`main` 受 `main-protection` 规则集保护（作用于默认分支）：不能直接 push、强推或删除，改动必须走 PR。合并前需要以下检查通过：

- `技能结构与格式 (Node 24)`
- `技能结构与格式 (Node 26)`
- `提交信息`

0 人审批，可以自行合并；PR 分支必须与 `main` 保持最新，全部 review 对话已解决（仓库启用了 Update branch）。仓库只允许 squash 合并，规则集没有 bypass actor，管理员也必须走 PR，紧急修复同样如此。

```bash
git switch -c feat/your-change
pnpm check
git add -A && git commit -m "docs: 更新安装说明"
git push -u origin feat/your-change
gh pr create --fill
gh pr checks --watch
gh pr merge --squash --delete-branch
git switch main && git pull
```

提交前填好 [PR 模板](.github/pull_request_template.md)，并确认上面的自检项属实。提交信息使用 commitlint 的约定式格式，Husky 负责本地钩子；`type` 列表和格式见 [.gitmessage](.gitmessage) 与 [commitlint 配置](commitlint.config.mjs)。提交模板不会自动启用，需要时：

```bash
git config --local commit.template .gitmessage
```

检查来自 [validate 工作流](.github/workflows/validate.yml)。改工作流名或作业名时，要同步 `main-protection` 规则集，否则 PR 永远等不到那个检查。

## 反馈

- 普通问题、文档或安装问题、功能建议：[问题反馈](https://github.com/ai-magpie/role-summoner/issues/new?template=bug_report.yml)、[功能建议](https://github.com/ai-magpie/role-summoner/issues/new?template=feature_request.yml)或[全部 issue](https://github.com/ai-magpie/role-summoner/issues)。带上宿主和版本、安装范围、原样提示或命令、实际与期望输出，并删掉密钥、令牌和隐私数据。
- 安全漏洞不要开公开 issue；按[安全策略](.github/SECURITY.md)或[私密漏洞上报](https://github.com/ai-magpie/role-summoner/security/advisories/new)提交。响应预期和安全范围在安全策略里，不在本页重复。
- 使用后 Agent 输出不符合预期，通常属于行为或改进问题，走普通 issue 或 PR，不是安全漏洞。

## License

MIT。
