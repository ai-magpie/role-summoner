# 改了什么

<!-- 一段话说清：改了哪个 skill / 哪个角色 / 哪条协议 / 哪条校验 -->

## 为什么

<!-- 触发场景、问题背景；不要复述 diff -->

## 影响面

<!-- 是否新增或删除 skill；是否改动已有角色 id 或 aliases（会影响召唤路由）；是否需要迁移用户自定义条目 -->

## 自检

- [ ] `pnpm lint`、`pnpm test` 通过
- [ ] 新增 skill 已放进 `skills/<name>/`，目录名与 `SKILL.md` 的 `name` 一致，并在根 `README.md` 的技能表登记
- [ ] `description` 说清「什么时候用」与能做/不能做的边界
- [ ] 修改了某个 skill 的数据文件时，已运行对应校验，并确认自定义条目的 `source`/`enabled` 等字段符合约定
- [ ] 没有使用 `--no-verify`、没有对 `main` 强推

## 关联

<!-- Closes: #123 / Refs: #456 -->
