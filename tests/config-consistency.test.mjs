import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import * as prettier from 'prettier';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const MARKDOWNLINT_PKG = join(ROOT, 'node_modules', 'markdownlint-cli2');
const MARKDOWNLINT = join(
  MARKDOWNLINT_PKG,
  JSON.parse(readFileSync(join(MARKDOWNLINT_PKG, 'package.json'), 'utf8')).bin['markdownlint-cli2'],
);
const COMMITLINT = join(ROOT, 'node_modules', '@commitlint', 'cli', 'cli.js');

test('commitlint 的 type 表与 .gitmessage 模板一致', async () => {
  const { default: config } = await import('../commitlint.config.mjs');
  const template = readFileSync(join(ROOT, '.gitmessage'), 'utf8');
  const line = /^#\s+type 取\s+(.+)$/m.exec(template);
  assert.ok(line, '.gitmessage 应包含「#   type 取 ...」一行');

  const fromTemplate = line[1]
    .split('/')
    .map((type) => type.trim())
    .filter(Boolean);
  const fromConfig = config.rules['type-enum'][2];

  assert.deepEqual([...fromConfig].sort(), [...fromTemplate].sort(), '两处 type 表不一致，改一处请同步另一处');
});

test('role-summoner 的入口指令不依赖预设角色库', () => {
  const skill = readFileSync(join(ROOT, 'skills', 'role-summoner', 'SKILL.md'), 'utf8');
  assert.doesNotMatch(skill, /roles\.json/, 'SKILL.md 不应要求读取 roles.json');
});

test('markdownlint 的斜体风格与 Prettier 输出一致', async () => {
  const formatted = await prettier.format('# Sample\n\nText *em* here.\n', { parser: 'markdown' });
  assert.equal(formatted, '# Sample\n\nText _em_ here.\n', 'Prettier 3 会把斜体规范成下划线');

  const dir = mkdtempSync(join(tmpdir(), 'role-summoner-md-'));
  const file = join(dir, 'sample.md');
  writeFileSync(file, formatted);

  try {
    // 用仓库真实的 markdownlint 配置检查 Prettier 的输出，防止 MD049/MD050 再次与 Prettier 打架
    const result = spawnSync(
      process.execPath,
      [MARKDOWNLINT, '--config', join(ROOT, '.markdownlint-cli2.jsonc'), '--no-globs', file],
      { encoding: 'utf8', cwd: ROOT },
    );
    assert.equal(result.status, 0, `markdownlint 拒绝了 Prettier 的输出：\n${result.stdout}\n${result.stderr}`);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('中英文句号结尾都会被 commitlint 拦下', () => {
  const run = (message) =>
    spawnSync(process.execPath, [COMMITLINT], { input: `${message}\n`, encoding: 'utf8', cwd: ROOT });

  assert.notEqual(run('feat: 中文结束。').status, 0, '中文句号应被本地规则拦下');
  assert.notEqual(run('feat: add x.').status, 0, '英文句点应被继承规则拦下');
  assert.equal(run('feat: 中文正常').status, 0, '正常提交应通过');
});
