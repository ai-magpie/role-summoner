# 角色召唤师 · role-summoner

把「用一个专家视角看这件事」变成可调用的资产。

只靠同一个上下文自查，容易顺着原来的思路走。这个 skill 提供一张**角色库**（`roles.json`）和三个动作——**创建角色、管理角色、召唤角色**——让 AI 在需要时按指定立场和判据做事，而不是用通用口吻给意见。

角色不是人设，是**立场、关注点、明确不看什么、硬判据**。所以角色卡里最关键的字段是 `stance`、`ignore` 和 `checks`；输出契约由 `SKILL.md` 统一规定。

本目录是一个独立 skill：

- `SKILL.md`：给 agent 读取的入口。
- `roles.json`：角色数据。
- `scripts/validate-roles.mjs`：角色库校验脚本。
- `README.md`：本文件，给人阅读。

## 安装

使用 [仓库](../../README.md) 里的 `skills/role-summoner/` 目录作为 skill 目录，链接或复制到宿主的技能目录即可。**不要把整个仓库根当作 skill 目录**：`SKILL.md` 不在仓库根。

## 用法

召唤单个角色：

```text
召唤 code-reviewer 审查这次改动
让测试工程师看看这段逻辑的边界
用架构师的视角评一下这个模块划分
```

召唤多个角色（关注点要正交，否则一个就够）：

```text
召唤 code-reviewer 和 security-auditor 并行审这个 PR
```

创建新角色：

```text
创建一个「DBA」角色：只用索引和查询计划说话，不看业务逻辑
```

AI 会继续补问关注点和硬判据；给出的信息越完整，建出来的角色卡越可用。

管理：

```text
列出所有角色
看下 devil-advocate 的完整卡片
停用 tech-writer
```

普通问答、翻译或纯格式改写不需要套用这个 skill。

## 角色字段

角色卡的字段定义、必填项、长度/数量限制、输出契约和总判规则在 [SKILL.md](SKILL.md) 中维护。`roles.json` 顶层有 `version` 和 `finding_fields`，`roles` 数组里是角色条目。

自定义条目把 `source` 标成 `custom`，创建角色时默认就是 `custom`。

## 自定义与升级

`roles.json` 就在 skill 目录里，直接改就是你的角色库。

`git pull` 升级可能更新 `roles.json` 里的 `builtin` 条目，**可能覆盖你的修改**。两个办法：把自定义条目单独记一份备份，或者 fork 本仓库当自己的角色库。重要定制建议先复制成新的 `custom` 角色，不要直接改 `builtin`。

## 验收

不要只看文档，分两层验收：

- **结构验收**：在仓库根运行 `pnpm lint`；或在本 skill 目录运行 `node scripts/validate-roles.mjs`，确认字段、命名和引用约束。
- **功能验收**：拿手头一段真实代码召唤一次 `code-reviewer`。结果应该按角色卡给出 `verdict` / `findings` / `unverified`，引用该角色的 `checks` 和 `ignore`，并且和“你是资深审查员”的普通回答有可见区别。如果没区别，回去加强 `ignore` 和 `checks`。

行为效果目前仍需人工评估；角色卡是否比通用提示词更好，应通过实际任务对比验证。

## 开发

在仓库根运行：

```bash
pnpm install
pnpm lint   # Prettier + markdownlint + skill 结构 + roles.json 字段校验
pnpm test   # 校验器回归测试
```

单独校验角色库：

```bash
node skills/role-summoner/scripts/validate-roles.mjs
```

## License

MIT
