import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import * as prettier from 'prettier';
import { parse as parseYaml } from 'yaml';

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
  assert.doesNotMatch(skill, /roles\.json/, 'SKILL.md 不应引用已移除的预设文件');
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

test('根 README 的技能表与 skills/ 目录双向一致', () => {
  const readme = readFileSync(join(ROOT, 'README.md'), 'utf8');
  const listed = new Set([...readme.matchAll(/^\|\s*\[[^\]]+\]\(skills\/([^/)]+)\/README\.md\)/gm)].map((m) => m[1]));
  const actual = new Set(
    readdirSync(join(ROOT, 'skills'), { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name),
  );

  assert.deepEqual([...listed].sort(), [...actual].sort(), 'README 技能表与 skills/ 目录不一致');
});

test('presets/README.md 的清单与 presets/*.md 一致', () => {
  const readme = readFileSync(join(ROOT, 'presets', 'README.md'), 'utf8');
  const listed = new Set([...readme.matchAll(/^\|\s*\[([^\]]+\.md)\]\(([^)]+\.md)\)/gm)].map((m) => m[2]));
  const actual = new Set(
    readdirSync(join(ROOT, 'presets')).filter((file) => file.endsWith('.md') && file !== 'README.md'),
  );

  assert.deepEqual([...listed].sort(), [...actual].sort(), 'presets/README.md 清单与 presets/ 文件不一致');
});

test('SKILL.md 不引用 presets/ 参考库', () => {
  const skill = readFileSync(join(ROOT, 'skills', 'role-summoner', 'SKILL.md'), 'utf8');
  assert.doesNotMatch(skill, /presets\//, 'SKILL.md 不应把 presets/ 作为运行时依赖');
});

test('.nvmrc 的 Node 主版本满足 engines 且出现在 CI 矩阵中', () => {
  const major = Number.parseInt(readFileSync(join(ROOT, '.nvmrc'), 'utf8').trim(), 10);
  const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
  const minimum = Number.parseInt(/(\d+)/.exec(pkg.engines.node)[1], 10);
  assert.ok(major >= minimum, `.nvmrc (${major}) 低于 engines.node (${pkg.engines.node})`);

  const workflow = readFileSync(join(ROOT, '.github', 'workflows', 'validate.yml'), 'utf8');
  const matrix = /node:\s*\[([^\]]+)\]/.exec(workflow);
  assert.ok(matrix, 'validate.yml 应声明 Node 版本矩阵');
  const versions = matrix[1].split(',').map((value) => Number.parseInt(value.trim(), 10));
  assert.ok(versions.includes(major), `CI 矩阵 ${versions.join('/')} 未覆盖 .nvmrc 的 Node ${major}`);
});

test('package.json 的校验门禁命令都在 CI validate job 中执行', () => {
  const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
  const workflow = parseYaml(readFileSync(join(ROOT, '.github', 'workflows', 'validate.yml'), 'utf8'));
  const validate = workflow.jobs?.validate;
  assert.ok(validate, 'workflow 应包含 validate job');
  assert.equal(validate.if, undefined, 'validate job 不应被 if 条件禁用');

  const commands = [
    ...new Set([...[...pkg.scripts.lint.matchAll(/pnpm\s+([\w:]+)/g)].map((match) => match[1]), 'test']),
  ];
  assert.ok(commands.includes('test'), 'CI 必须运行校验器测试');

  const steps = (validate.steps ?? []).filter((step) => typeof step.run === 'string');
  for (const command of commands) {
    const step = steps.find((candidate) => candidate.run.trim() === `pnpm ${command}`);
    assert.ok(step, `CI validate job 缺少命令：pnpm ${command}`);
    assert.equal(step.if, undefined, `CI 的 pnpm ${command} 步骤不应被条件跳过`);
  }

  assert.ok(workflow.on?.push?.branches?.includes('main'), 'push 触发应覆盖 main');
  assert.ok(workflow.on?.pull_request?.branches?.includes('main'), 'pull_request 触发应覆盖 main');
  assert.ok(Object.hasOwn(workflow.on ?? {}, 'workflow_dispatch'), '应支持手动触发校验');
});

test('package.json 的 check 脚本聚合 lint 与测试', () => {
  const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
  assert.equal(pkg.scripts.check, 'pnpm lint && pnpm test');
  assert.match(readFileSync(join(ROOT, 'AGENTS.md'), 'utf8'), /pnpm check/);
  assert.match(readFileSync(join(ROOT, 'docs', 'skill-authoring.md'), 'utf8'), /pnpm check/);
});

test('仓库规范入口齐全且彼此可达', () => {
  for (const path of [
    'AGENTS.md',
    'CLAUDE.md',
    'CONTRIBUTING.md',
    'docs/product-plan.md',
    'docs/skill-authoring.md',
    'docs/maintenance.md',
    'docs/install.md',
    'docs/using-role-summoner.md',
    '.github/ISSUE_TEMPLATE/bug_report.yml',
    '.github/ISSUE_TEMPLATE/feature_request.yml',
    '.github/ISSUE_TEMPLATE/config.yml',
    '.github/SECURITY.md',
  ]) {
    assert.ok(existsSync(join(ROOT, path)), `缺少规范入口文件：${path}`);
  }

  assert.match(readFileSync(join(ROOT, 'AGENTS.md'), 'utf8'), /docs\/skill-authoring\.md/);
  assert.match(readFileSync(join(ROOT, 'AGENTS.md'), 'utf8'), /docs\/maintenance\.md/);
  assert.match(readFileSync(join(ROOT, 'CLAUDE.md'), 'utf8'), /AGENTS\.md/);
  assert.match(readFileSync(join(ROOT, 'README.md'), 'utf8'), /docs\/skill-authoring\.md/);
  assert.match(readFileSync(join(ROOT, 'README.md'), 'utf8'), /docs\/maintenance\.md/);
  assert.match(readFileSync(join(ROOT, 'README.md'), 'utf8'), /docs\/install\.md/);
  assert.match(readFileSync(join(ROOT, 'README.md'), 'utf8'), /docs\/using-role-summoner\.md/);
  assert.match(readFileSync(join(ROOT, 'README.md'), 'utf8'), /CONTRIBUTING\.md/);
  assert.match(readFileSync(join(ROOT, 'CONTRIBUTING.md'), 'utf8'), /docs\/product-plan\.md/);
});

test('安全策略位于 .github/SECURITY.md 并由 README 引用', () => {
  assert.ok(existsSync(join(ROOT, '.github', 'SECURITY.md')));
  assert.equal(existsSync(join(ROOT, 'SECURITY.md')), false, '安全策略应只保存在 .github/SECURITY.md');
  assert.match(readFileSync(join(ROOT, 'README.md'), 'utf8'), /\(\.github\/SECURITY\.md\)/);
});

test('安装指南为 Claude Code、Codex / DSH 提供完整可复制命令', () => {
  const install = readFileSync(join(ROOT, 'docs', 'install.md'), 'utf8');
  const commands = [
    'npx skills add ai-magpie/role-summoner --skill role-summoner -a claude-code -g -y',
    'npx skills add ai-magpie/role-summoner --skill role-summoner -a claude-code -p -y',
    'npx skills add ai-magpie/role-summoner --skill role-summoner -a codex -g -y',
    'npx skills add ai-magpie/role-summoner --skill role-summoner -a codex -p -y',
  ];
  for (const command of commands) assert.ok(install.includes(command), `安装指南缺少完整命令：${command}`);

  const readme = readFileSync(join(ROOT, 'README.md'), 'utf8');
  assert.ok(readme.includes(commands[0]), 'README 应直接给出 Claude Code 的完整安装命令');
  assert.ok(readme.includes(commands[2]), 'README 应直接给出 Codex / DSH 的完整安装命令');
});

test('首次使用要在新会话中显式点名 role-summoner 的说明在各入口一致', () => {
  for (const path of [
    'README.md',
    'docs/install.md',
    'docs/using-role-summoner.md',
    'skills/role-summoner/README.md',
  ]) {
    const text = readFileSync(join(ROOT, path), 'utf8');
    assert.match(text, /显式点名/, `${path} 应说明第一次使用要显式点名 role-summoner`);
    assert.match(text, /新开(一个)?会话|新开会话/, `${path} 应说明需要新开会话`);
  }
});

test('项目定位文档、package.json 与 README 的描述一致', () => {
  const positioning = readFileSync(join(ROOT, 'docs', 'positioning.md'), 'utf8');
  const formal = /## 正式描述\s*\n+```text\n([^\n]+)\n```/.exec(positioning)?.[1];
  const short = /## 短描述\s*\n+```text\n([^\n]+)\n```/.exec(positioning)?.[1];
  assert.ok(formal, 'docs/positioning.md 应包含「正式描述」文本块');
  assert.ok(short, 'docs/positioning.md 应包含「短描述」文本块');

  const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
  assert.equal(pkg.description, formal);

  const readme = readFileSync(join(ROOT, 'README.md'), 'utf8');
  assert.ok(readme.includes(`\n${formal}\n`), 'README 开头应包含正式描述');
  assert.ok(readme.includes(short), 'README 技能表应包含短描述');

  const skillReadme = readFileSync(join(ROOT, 'skills', 'role-summoner', 'README.md'), 'utf8');
  assert.ok(skillReadme.includes(short), 'skill README 开头应包含短描述');

  const skill = readFileSync(join(ROOT, 'skills', 'role-summoner', 'SKILL.md'), 'utf8');
  assert.match(skill, /^description: 按用户任务现场编译并召唤有边界、可验收的专用角色 agent：/m);
});
