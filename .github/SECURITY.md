# 安全策略

role-summoner 是一个 Agent Skill 仓库：skill 文档在 `skills/`，校验与测试脚本在 `scripts/`、`tests/`，可选参考库在 `presets/`。仓库本身不接收用户输入，也不运行服务端代码，因此安全问题主要出在构建链、CI 工作流、依赖供应链和分发内容上，而不是运行时。

## 支持范围

只有 `main` 分支的最新提交会得到修复。历史提交、fork 和已安装的旧版本不在范围内。

## 报告漏洞

**请不要开公开 issue。** 使用 GitHub 的私密漏洞上报：

<https://github.com/ai-magpie/role-summoner/security/advisories/new>

也可以在仓库的 Security 标签页里选择 Advisories → Report a vulnerability。

报告里请尽量写清：

- 受影响的文件、提交或工作流
- 复现步骤
- 影响评估，例如能否在 CI 中执行任意代码、能否诱导 Agent 执行危险操作、是否需要额外前提

## 响应预期

单人维护，按尽力而为处理：

| 阶段         | 目标         |
| ------------ | ------------ |
| 确认收到     | 7 天内       |
| 给出初步判断 | 14 天内      |
| 修复或缓解   | 通常 30 天内 |

修复发布后会在此仓库的 Security Advisories 中致谢，除非报告者要求匿名。

## 关注范围

- `scripts/` 与 `.github/workflows/` 中的命令注入、路径穿越、权限过宽
- 依赖供应链：`pnpm-lock.yaml` 完整性、GitHub Actions 以 SHA 固定的绕过
- skill 与 presets 中的提示词注入、越权指令，以及会诱导 Agent 泄露凭据或执行破坏性操作的说明
- 分发链路：目录结构、链接与安装说明被篡改后导致的错误安装或执行

## 不在范围

- 使用 skill 后 Agent 在目标任务中的正常输出偏差，这类属于评测或改进建议，走普通 issue 或 PR 即可
- `presets/` 参考条目的内容更正与新增建议
- 仅指出“缺少某个安全响应头”的自动扫描报告：本仓库不托管站点或服务

## 相关文档

- 构建与校验：`package.json` 的 `lint`、`test` 脚本
- CI：`.github/workflows/validate.yml`
- 分支保护与合并流程：`CONTRIBUTING.md` 的「分支、提交与合并」一节
