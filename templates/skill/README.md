# {{title}}

{{description}}

## 安装

把本目录作为直接子目录链接或复制到宿主的技能根，详见仓库根 README。

## 用法

```text
用户会怎样说 / 会提交什么输入
```

说明运行后应该得到什么、不会做什么。

## 文件构成

- `SKILL.md`：给 agent 读取的入口。
- `README.md`：给人阅读的说明。

## 验收

- [ ] `description` 能匹配真实的用户说法。
- [ ] 在真实任务上验证一次，结果符合预期；越界请求会说明不适用。
- [ ] `pnpm lint` 和 `pnpm test` 通过。

## 开发

在仓库根运行 `pnpm lint` 和 `pnpm test`。
