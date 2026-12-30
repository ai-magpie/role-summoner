# 角色召唤师（role-summoner）

角色召唤师（role-summoner）是一个 Agent Skill：按任务现场编译并召唤有边界、可验收的专用角色 agent，支持单角色与角色组协同，不依赖预设角色库；适用于 Claude Code、Codex、DSH 等兼容 SKILL.md 的宿主。

它解决的不是“换个专家口吻”，而是让一个非平凡任务不容易含糊收场：在开始前写清对什么结果负责、读什么、不做什么、怎样算完成；交给单个角色或角色组执行；结果里的结论要能回到证据，不能确认的部分单独列出。

## 先判断是否适合你

适合需要明确交付物、证据或独立视角的任务，例如：

- 写一份可评审的产品需求文档、方案或计划。
- 评审一个改动、设计方案或上线计划，判断能不能通过。
- 排查问题，区分已证实的原因和待验证的假设。
- 上线前让产品、安全、可靠性等角色给出独立结论。

不适合：

- 简单问答、事实查询、翻译、格式改写或纯角色扮演。
- 普通编码实现和小改动。
- 不需要明确验收标准的日常写作，例如周报、通知。

不确定时可以直接描述任务，让它判断边界；不要为了“用上 skill”把简单问题包装成角色任务。

## 默认安装

前提：你已经在用 Claude Code、Codex、DSH 或其他支持 Agent Skills 的宿主。下面的默认路径是用外部 `skills` CLI 安装到**用户级**（所有项目可用）；宿主按你正在用的那一个选。它需要 Node.js 24+、npm 11+ 和能访问 GitHub。role-summoner 本身只有说明文件，没有运行依赖或安装脚本，使用它不需要 pnpm。

**Claude Code**

```bash
npx skills add ai-magpie/role-summoner --skill role-summoner -a claude-code -g -y
```

**Codex / DSH（共享 `.agents/skills/`）**

```bash
npx skills add ai-magpie/role-summoner --skill role-summoner -a codex -g -y
```

每个代码块都是完整命令，无需改参数。`skills` 是外部工具，skill 的来源是本仓库的 `skills/role-summoner/`；本仓库不是这个 CLI 的发布方。项目级安装、其他宿主、手动复制、Windows、更新和卸载见[安装与验证](docs/install.md)。

## 第一句说什么

安装列表里有 `role-summoner` 只说明安装记录存在，不代表当前会话已经加载。**新开一个会话**，第一句显式点名 `role-summoner`，并把任务与材料一起贴出；第一次不要等宿主自动选中。

下面是一条自包含首用任务的开头，整段（含材料、验收要求和要输出的字段）可以直接在[使用角色召唤师](docs/using-role-summoner.md)中复制：

> 请使用 role-summoner，以门禁严格度评审下面这个“订单导出”变更，判断能否按现状上线。只根据我给出的材料，不要读取或修改文件；输出 verdict、findings 和 unverified。

合格的结果会先说明本次角色、严格度（`自查`/`门禁`）和形态（`内联`/`子代理`），并按任务给出交付物。评审型任务要有 `verdict`、带位置和证据的 `findings`，以及单独列出的 `unverified`；产出型任务要有交付物、假设/未确认和下一步。字段解释和一份明确标为结构示意的样例见[结果怎么看](docs/using-role-summoner.md#结果怎么看)。

结果不理想、没有加载或安装异常时，继续看[追问表](docs/using-role-summoner.md#结果不理想时怎么继续)和[安装排障](docs/install.md#故障排查)。

## 当前状态与信任边界

- **结构检查**：CI 在 Node.js 24 和 26 上运行 skill 结构校验、校验器测试、Prettier 和 markdownlint。它证明文件结构、格式和校验器符合仓库规则，不证明 skill 在某个宿主中已被加载或行为有效。
- **行为验证**：[tests/scenarios.md](tests/scenarios.md) 有 21 个人工评测场景，不进入 CI；当前没有留下可核验的运行记录。v0.2.0 Release 的 10/10 是当时 10 个场景的历史自述，没有保留提示词、宿主、模型或原始输出；其后 `SKILL.md` 已变更，所以不能代表当前版本。
- **宿主与安装**：本页和安装页给出 Claude Code、Codex、DSH 等宿主的安装方式，但仓库没有留下真实安装或模型调用的可核验记录；不要把“文档里写了”当成“已经验证支持”。
- **权限与来源**：skill 只有 Markdown 说明，没有运行脚本、依赖或自有安装源；权限来自宿主，角色规格不能提权，也不构成写文件授权。仓库不发布 npm 包或独立站点；安装副本可以脱离仓库使用。请只从你信任的来源安装，并在安装前读 [`SKILL.md`](skills/role-summoner/SKILL.md) 与它按需读取的参考文件。

维护是单人、尽力而为；安全问题按[安全策略](.github/SECURITY.md)私密上报。

## 反馈与贡献

- 安装或使用中遇到问题、发现文档有误、想提功能建议：提交普通 issue，使用仓库现有的[问题反馈](https://github.com/ai-magpie/role-summoner/issues/new?template=bug_report.yml)或[功能建议](https://github.com/ai-magpie/role-summoner/issues/new?template=feature_request.yml)模板，也可以在[全部 issue](https://github.com/ai-magpie/role-summoner/issues)中查看已有问题。提交前删除密钥、令牌和隐私数据。
- 安全漏洞不要开公开 issue；按[安全策略](.github/SECURITY.md)走私密漏洞上报。
- 想改 skill、校验、工作流或文档：从[贡献指南](CONTRIBUTING.md)开始，再按需读 [Skill 开发规范](docs/skill-authoring.md)、[维护规范](docs/maintenance.md)和 [AGENTS.md](AGENTS.md)。只使用 skill 不需要读这些。

## Skill

| Skill                                           | 说明                                                                                           |
| ----------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| [role-summoner](skills/role-summoner/README.md) | 按任务现场编译并召唤有边界、可验收的专用角色 agent，支持单角色与角色组协同，不依赖预设角色库。 |

仓库根的 [presets/](presets/README.md) 是可选参考库，不参与召唤，也不是 skill 的依赖；安装 skill 不需要它。

## License

MIT。见 [LICENSE](LICENSE)。
