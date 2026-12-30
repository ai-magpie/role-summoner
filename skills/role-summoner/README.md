# 角色召唤师 · role-summoner

> 按任务现场编译并召唤有边界、可验收的专用角色 agent，支持单角色与角色组协同，不依赖预设角色库。

把「需要一个能做成这件事的角色」变成一次现场编译：从任务出发，写清角色要交付什么、怎样算合格、依据什么证据。

角色不是人设，而是由**使命、输入、工作流程、规约、交付物、验收标准、输出与完成、权限**组成的工作契约。领域知识由模型自带；这个 skill 负责把任务编译成这样的工作契约。它不提供预设角色库，也不代替宿主。

## 什么时候用

适合需要明确交付物、证据或独立视角的任务：

- 写一份可评审的产品需求文档、方案、计划或评审稿。
- 评审一个改动、方案或上线计划，判断能不能通过。
- 排查问题，区分已证实的原因和待验证的假设。
- 上线前需要多个相互独立的专业视角。
- 把已编译的角色整理成可复用规格；在你指定位置、确认后再保存。

不适用：简单问答、事实查询、翻译、格式改写、纯角色扮演、普通编码实现或小改动，以及不需要明确验收标准的日常写作（如周报、通知）。不确定时可以直接描述任务，让它判断边界。

## 第一次使用

1. 按下面的「安装」装好。
2. **新开一个会话**。安装记录或列表里有 `role-summoner`，不表示当前会话已经加载；第一次请在第一条请求里显式点名 `role-summoner`，不要等宿主自动选择。
3. 把任务和材料一起贴出，再看结果是否给出了明确交付物、证据和未验证项。评审型应有 `verdict`、`findings` 和 `unverified`；产出型应有交付物、假设/未确认和下一步。

完整可复制的自包含首用任务（材料在提示里，不依赖你的 diff）、结果字段解释、结构示意和失败时的追问方式，见[在线使用指南](https://github.com/ai-magpie/role-summoner/blob/main/docs/using-role-summoner.md)。这份指南不在 skill 副本里，需要联网查看。

## 安装

默认用外部 `skills` CLI 装到**用户级**（所有项目可用）。运行它需要 Node.js 24+、npm 11+ 和网络；本 skill 只有 Markdown 文件，没有需要安装的运行依赖，不需要 pnpm。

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

DSH 会读取共享的 `.agents/skills/`，所以用 Codex 的命令安装到这个目录。项目级安装、DSH 专用的 `.dsh/skills/`、其他宿主、手动复制、Windows、更新、卸载和排障，见[在线安装指南](https://github.com/ai-magpie/role-summoner/blob/main/docs/install.md)（需联网，不在 skill 副本里）。

也可以不用 CLI：把整个 `role-summoner` 目录复制或链接到宿主的技能根，最终要有 `<技能根>/role-summoner/SKILL.md`。**不要把仓库根当作 skill 目录**，`SKILL.md` 不在仓库根。

## 角色怎么来

每次召唤都从任务的交付物推导角色：交付物 → 验收标准 → 需要的判断和证据 → 角色与流程。

- 可以是单角色，也可以是由多个角色构成的角色组；角色组是本次执行计划，不存成固定团队。
- 多角色时先写角色组计划：材料分配、顺序/并行、覆盖矩阵、合并与失败处理；无子代理时按顺序内联并标注“非独立结论”。
- 角色规格只写本次需要的内容；不在 skill 里维护固定角色目录。
- 仓库根的 `presets/` 是可选参考库，不随本 skill 分发，也不参与召唤；安装 skill 不需要它。

也可以点名视角，但把它当职责提示，不是人设：

```text
用一个安全工程师的视角看一下这个接口
让产品和运维分别评估这次发布
```

多角色时关注点要正交，否则一个角色就够。

## 文件

- [`SKILL.md`](SKILL.md)：给 agent 读取的入口（编译协议、质量门槛、输出契约）。
- [`references/agent-spec.md`](references/agent-spec.md)：角色与角色组的规格模板、字段写法和子代理装配提示。
- [`references/scenarios.md`](references/scenarios.md)：产品文档、需求分析、代码审查、排障、角色组、数据分析等场景示例。
- `README.md`：本文件，给人阅读。

## 怎样判断结果是否合格

- 开头说明本次角色、严格度（`自查`/`门禁`）和形态（`内联`/`子代理`）。
- 有明确交付物；评审型的 `findings` 带位置和证据，`unverified` 单列，不能确认的内容没有写成结论。
- 覆盖了你给出的验收要求，没有假装读过没提供的材料或跑过没给的测试。

本仓库目前没有可核验的当前版本行为评测记录，安装说明也不等于“已在所有宿主验证”。你遇到的实际结果、宿主和版本，可以帮助改进，见下面的反馈入口。

## 反馈

- 普通问题、文档或安装问题、功能建议：[GitHub Issues](https://github.com/ai-magpie/role-summoner/issues/new/choose)。
- 安全漏洞不要开公开 issue；按[安全策略](https://github.com/ai-magpie/role-summoner/blob/main/.github/SECURITY.md)或[私密漏洞上报](https://github.com/ai-magpie/role-summoner/security/advisories/new)提交。

## License

MIT。
