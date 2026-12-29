# 仓库说明

本仓库维护角色召唤师（role-summoner）这个 Agent Skill。`skills/` 是产品；仓库根放共享规范、校验与配置。文档和说明优先使用中文。

- 修改项目定位或对外描述前，先读 [项目定位](docs/positioning.md)，并保持 GitHub About、`package.json`、README 与 skill 简介一致。
- 新增、修改、审查或删除 skill 前，先读 [skill 开发规范](docs/skill-authoring.md) 和对应的 `skills/<name>/SKILL.md`。
- 做上游规范、依赖、CI 或 issue/PR 的维护检查时，按 [维护规范](docs/maintenance.md) 执行：先只读扫描并给报告，用户选中条目后再动手。
- 普通 skill 改动只改 `skills/<name>/`；新增或删除 skill 时同步根 README 的技能表（由测试守护）。根目录脚本与配置只放跨 skill 的共享逻辑，不要为某个 skill 加特例；确实需要修改时，在 PR 里说明原因并同步测试与文档。
- 可分发 skill 必须自包含：只复制它的目录也要能工作，不能链接仓库根文件、其他 skill 或未随目录分发的资源。
- 提交前在仓库根运行 `pnpm check`。不要弱化校验或删除测试来掩盖内容问题。
- 不要直接 push 到 `main`。创建分支、开 PR，等“技能结构与格式”和“提交信息”检查通过后再合并。
- 校验脚本和测试是 Node.js 直接运行的 ESM JavaScript，没有构建步骤；Node 版本要求见 `package.json` 的 `engines`。
