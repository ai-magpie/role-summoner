# 项目定位

本文件是角色召唤师（role-summoner）对外描述的单一来源。GitHub About、[package.json](../package.json)、[README](../README.md) 与 [skill 简介](../skills/role-summoner/README.md) 都以这里的定位和文本变体为准；调整定位时先改本文件，再同步这些位置。

## 正式描述

```text
角色召唤师（role-summoner）是一个 Agent Skill：按任务现场编译并召唤有边界、可验收的专用角色 agent，支持单角色与角色组协同，不依赖预设角色库；适用于 Claude Code、Codex、DSH 等兼容 SKILL.md 的宿主。
```

用于 GitHub About、`package.json` 的 `description` 和根 README 的开头。正式描述必须覆盖：

- 名称：角色召唤师（role-summoner）
- 形态：Agent Skill，以及兼容的宿主范围
- 核心动作：按任务现场编译并召唤专用角色 agent
- 质量约束：有边界、可验收
- 协作范围：单角色与角色组协同
- 差异点：不依赖预设角色库

## 短描述

```text
按任务现场编译并召唤有边界、可验收的专用角色 agent，支持单角色与角色组协同，不依赖预设角色库。
```

用于根 README 技能表和 skill 简介。短描述不得加入正式描述没有的能力或承诺。

## 定位边界

- 它是角色 agent 规格的现场编译器，不是预设角色库，也不是“你是资深 X”式的人设提示。
- 它面向需要明确交付物、验收标准、独立视角或分工的实际任务；通用问答、翻译、格式改写与纯角色扮演不触发。
- 它不承诺超出模型能力的准确性；结论要能回到证据，未验证项必须标出。

## 描述入口

| 位置                                           | 使用的文本 | 说明                                                                      |
| ---------------------------------------------- | ---------- | ------------------------------------------------------------------------- |
| GitHub About、`package.json`、README 开头      | 正式描述   | 对外介绍项目时使用同一句完整定位。                                        |
| 根 README 技能表、skill README 开头            | 短描述     | 空间较小时使用，不改变含义。                                              |
| `skills/role-summoner/SKILL.md` 的 description | 触发描述   | 给宿主判断是否加载 skill 用；保留完整的使用与不适用条件，不得与定位冲突。 |

## 写作约定

- 用事实陈述“是什么、怎么工作、对谁适用”，不使用“万能”“最强”这类无法验证的形容词。
- 优先中文；`Agent Skill`、`SKILL.md` 与宿主名称保留原文。
- 用“按任务现场编译”描述核心动作，不用“自动匹配”；它是现场编译，不是从固定角色库中选择。
- 改正式描述时同步 GitHub About，并更新本文件、[package.json](../package.json)、[README](../README.md) 与 [skill README](../skills/role-summoner/README.md)；仓库内一致性由测试守护。
