# 角色召唤师 · role-summoner

把「用一个专家视角看这件事」变成可调用的资产。

AI 默认视角是单一的：写完代码让它自查，它往往只会点头。这个 skill 提供一张**角色库**（`roles.json`）和三个动作——**创建角色、管理角色、召唤角色**——让 AI 在需要时按指定立场和判据做事，而不是用通用口吻给意见。

角色不是人设，是四样东西：**立场（做什么）、边界（不做什么）、判据（按什么判）、输出（怎么给结论）**。所以卡片里最重要的字段是 `ignore` 和 `checks`。

## 安装

```bash
# 全局（所有项目可用）
git clone https://github.com/ai-magpie/role-summoner.git ~/.agents/skills/role-summoner

# 或项目级
git clone https://github.com/ai-magpie/role-summoner.git .agents/skills/role-summoner
```

装好后 `SKILL.md` 的 `name` 必须与目录名一致（都是 `role-summoner`），否则加载不生效。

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

管理：

```text
列出所有角色
看下 devil-advocate 的完整卡片
停用 tech-writer
```

## roles.json 字段

| 字段      | 必填 | 说明                   |
| --------- | ---- | ---------------------- |
| `id`      | ✅   | 小写连字符，唯一       |
| `name`    | ✅   | 中文显示名             |
| `aliases` |      | 召唤时可用别名         |
| `stance`  | ✅   | 一句话立场，≤ 40 字    |
| `focus`   | ✅   | 关注点，≤ 5 条         |
| `ignore`  | ✅   | 明确不看什么，≤ 5 条   |
| `checks`  | ✅   | 硬判据，≤ 5 条         |
| `output`  | ✅   | 要求输出哪几项，≤ 4 项 |
| `refs`    |      | 可借用的其他 skill     |
| `source`  | ✅   | `builtin` 或 `custom`  |
| `enabled` | ✅   | 停用置 `false`，不删   |

输出统一为 `verdict` + `findings[{severity, where, evidence, fix}]` + `unverified`，这样多角色的结论才能合并去重。

## 自定义与升级

`roles.json` 就在 skill 目录里，直接改就是你的角色库。自定义条目把 `source` 标成 `custom`。

`git pull` 升级会更新 `roles.json` 里的内置条目，**可能覆盖你的修改**。两个办法：把自定义条目单独记一份备份，或者 fork 本仓库当自己的角色库。v1 先这样，够用。

## 验收标准

别只看文档。拿手头一段真实代码召唤一次 `code-reviewer`——**如果输出和普通回答没有区别，说明角色卡写废了**，回去加强 `ignore` 和 `checks`。这是这个 skill 唯一的验收方式。

## 开发

```bash
pnpm install
pnpm lint   # Prettier + markdownlint + roles.json 字段校验
```

提交走 commitlint 约定式格式，钩子由 husky 管理；校验逻辑在 `scripts/validate-roles.mjs`。

## License

MIT
