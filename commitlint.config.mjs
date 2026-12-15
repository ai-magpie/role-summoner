/**
 * 提交信息校验：type 表与 `.gitmessage` 模板保持一致，
 * 由 tests/config-consistency.test.mjs 守护，改这里请同步模板。
 */
import localPlugin from './commitlint-plugin-local.mjs';

const TYPES = ['feat', 'fix', 'docs', 'style', 'refactor', 'perf', 'test', 'build', 'ci', 'chore', 'revert'];

export default {
  extends: ['@commitlint/config-conventional'],
  plugins: [localPlugin],
  rules: {
    // 与 `.gitmessage` 同一张表；继承的默认值已含这些类型，这里显式列出作为文档
    'type-enum': [2, 'always', TYPES],
    // 标题总长 100、描述（subject）72：与模板口径一致
    'header-max-length': [2, 'always', 100],
    'subject-max-length': [2, 'always', 72],
    // 中文正文与长 URL 很容易突破 100 列，降为警告而不是报错
    'body-max-line-length': [1, 'always', 100],
    'footer-max-line-length': [1, 'always', 100],
    // 正文与 footer 前必须有空行（继承默认是警告，这里升级为错误）
    'body-leading-blank': [2, 'always'],
    'footer-leading-blank': [2, 'always'],
    // 中文没有大小写，这两条只会误伤
    'subject-case': [0],
    'scope-case': [0],
    // 英文句点由继承的 subject-full-stop 拦截，中文标点由本地插件拦
    'subject-no-cjk-full-stop': [2, 'always'],
  },
};
