# 改了什么

<!-- 一段话说清：改了哪个角色 / 哪条协议 / 哪条校验 -->

## 为什么

<!-- 触发场景、问题背景；不要复述 diff -->

## 影响面

<!-- 是否改动已有角色 id 或 aliases（会影响召唤路由）；是否需要迁移用户自定义条目 -->

## 自检

- [ ] `pnpm lint` 通过（Prettier、markdownlint、roles.json 字段校验）
- [ ] 新增/删除角色已同步 `README.md` 的角色表？若暂无角色表，已在 PR 说明中列出
- [ ] `description` 仍说明「什么时候用」与边界；改了触发词已在上面单列
- [ ] `roles.json` 里的自定义条目 `source` 标为 `custom`
- [ ] 没有使用 `--no-verify`、没有对 `main` 强推

## 关联

<!-- Closes: #123 / Refs: #456 -->
