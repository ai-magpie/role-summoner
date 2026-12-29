import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const VALIDATE_SKILLS = join(ROOT, 'scripts', 'validate-skills.mjs');

function withTemp(fn) {
  const dir = mkdtempSync(join(tmpdir(), 'role-summoner-'));
  try {
    return fn(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

function run(script, args = []) {
  return spawnSync(process.execPath, [script, ...args], { encoding: 'utf8' });
}

function writeSkill(skillsRoot, dirName, { name = dirName, description = '当用户需要验证 skill 时使用。' } = {}) {
  const dir = join(skillsRoot, dirName);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'SKILL.md'), `---\nname: ${name}\ndescription: ${description}\n---\n\n# Test Skill\n`);
}

test('validate-skills: 当前仓库技能全部通过', () => {
  const result = run(VALIDATE_SKILLS, [join(ROOT, 'skills')]);
  assert.equal(result.status, 0, result.stderr || result.stdout);
});

test('validate-skills: 合法技能通过', () =>
  withTemp((dir) => {
    const skillsRoot = join(dir, 'skills');
    mkdirSync(skillsRoot);
    writeSkill(skillsRoot, 'demo-skill');

    const result = run(VALIDATE_SKILLS, [skillsRoot]);
    assert.equal(result.status, 0, result.stderr || result.stdout);
    assert.match(result.stdout, /demo-skill/);
  }));

test('validate-skills: name 与目录名不一致时失败', () =>
  withTemp((dir) => {
    const skillsRoot = join(dir, 'skills');
    writeSkill(skillsRoot, 'demo-skill', { name: 'other-skill' });

    const result = run(VALIDATE_SKILLS, [skillsRoot]);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /必须与目录名一致/);
  }));

test('validate-skills: 非法 name 失败', () =>
  withTemp((dir) => {
    const skillsRoot = join(dir, 'skills');
    writeSkill(skillsRoot, 'demo-skill', { name: 'demo_skill' });

    const result = run(VALIDATE_SKILLS, [skillsRoot]);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /kebab-case/);
  }));

test('validate-skills: 缺少 description 失败', () =>
  withTemp((dir) => {
    const skillsRoot = join(dir, 'skills');
    mkdirSync(join(skillsRoot, 'demo-skill'), { recursive: true });
    writeFileSync(join(skillsRoot, 'demo-skill', 'SKILL.md'), '---\nname: demo-skill\n---\n\n# Test\n');

    const result = run(VALIDATE_SKILLS, [skillsRoot]);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /description 必须/);
  }));

test('validate-skills: 非法 YAML frontmatter 失败', () =>
  withTemp((dir) => {
    const skillsRoot = join(dir, 'skills');
    mkdirSync(join(skillsRoot, 'demo-skill'), { recursive: true });
    writeFileSync(
      join(skillsRoot, 'demo-skill', 'SKILL.md'),
      '---\nname: demo-skill\ndescription: [unclosed\n---\n\n# Test\n',
    );

    const result = run(VALIDATE_SKILLS, [skillsRoot]);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /frontmatter/);
  }));

test('validate-skills: 目录中没有技能时失败', () =>
  withTemp((dir) => {
    const skillsRoot = join(dir, 'skills');
    mkdirSync(skillsRoot);

    const result = run(VALIDATE_SKILLS, [skillsRoot]);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /没有找到 skill/);
  }));

test('validate-skills: 技能目录缺少 SKILL.md 失败', () =>
  withTemp((dir) => {
    const skillsRoot = join(dir, 'skills');
    mkdirSync(join(skillsRoot, 'demo-skill'), { recursive: true });

    const result = run(VALIDATE_SKILLS, [skillsRoot]);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /缺少 SKILL.md/);
  }));

test('validate-skills: 直接传入 SKILL.md 文件只校验该 skill', () =>
  withTemp((dir) => {
    const skillsRoot = join(dir, 'skills');
    writeSkill(skillsRoot, 'demo-skill');
    writeSkill(skillsRoot, 'broken-skill', { name: 'other-skill' });

    const result = run(VALIDATE_SKILLS, [join(skillsRoot, 'demo-skill', 'SKILL.md')]);
    assert.equal(result.status, 0, result.stderr || result.stdout);
    assert.match(result.stdout, /1 个 skill/);
  }));

test('validate-skills: 直接传入单个 skill 目录只校验该 skill', () =>
  withTemp((dir) => {
    const skillsRoot = join(dir, 'skills');
    writeSkill(skillsRoot, 'demo-skill');
    mkdirSync(join(skillsRoot, 'no-skill-md'), { recursive: true });

    const result = run(VALIDATE_SKILLS, [join(skillsRoot, 'demo-skill')]);
    assert.equal(result.status, 0, result.stderr || result.stdout);
  }));

test('validate-skills: 缺少一级标题失败', () =>
  withTemp((dir) => {
    const skillsRoot = join(dir, 'skills');
    mkdirSync(join(skillsRoot, 'demo-skill'), { recursive: true });
    writeFileSync(
      join(skillsRoot, 'demo-skill', 'SKILL.md'),
      '---\nname: demo-skill\ndescription: 测试。\n---\n\n正文\n',
    );

    const result = run(VALIDATE_SKILLS, [skillsRoot]);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /一级标题/);
  }));

test('validate-skills: 缺少 frontmatter 失败', () =>
  withTemp((dir) => {
    const skillsRoot = join(dir, 'skills');
    mkdirSync(join(skillsRoot, 'demo-skill'), { recursive: true });
    writeFileSync(join(skillsRoot, 'demo-skill', 'SKILL.md'), '# Test Skill\n');

    const result = run(VALIDATE_SKILLS, [skillsRoot]);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /frontmatter/);
  }));

test('validate-skills: description 超过 1024 字符失败', () =>
  withTemp((dir) => {
    const skillsRoot = join(dir, 'skills');
    writeSkill(skillsRoot, 'demo-skill', { description: 'a'.repeat(1025) });

    const result = run(VALIDATE_SKILLS, [skillsRoot]);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /1024/);
  }));

test('validate-skills: name 超过 64 字符失败', () =>
  withTemp((dir) => {
    const skillsRoot = join(dir, 'skills');
    const longName = 'a'.repeat(65);
    writeSkill(skillsRoot, longName);

    const result = run(VALIDATE_SKILLS, [skillsRoot]);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /64/);
  }));

test('validate-skills: 路径不存在失败', () =>
  withTemp((dir) => {
    const result = run(VALIDATE_SKILLS, [join(dir, 'missing')]);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /路径不存在/);
  }));

test('validate-skills: 相对链接目标存在时通过', () =>
  withTemp((dir) => {
    const skillsRoot = join(dir, 'skills');
    writeSkill(skillsRoot, 'demo-skill');
    const skillDir = join(skillsRoot, 'demo-skill');
    mkdirSync(join(skillDir, 'references'), { recursive: true });
    writeFileSync(join(skillDir, 'references', 'guide.md'), '# Guide\n');
    writeFileSync(
      join(skillDir, 'SKILL.md'),
      '---\nname: demo-skill\ndescription: 测试。\n---\n\n# Test Skill\n\n见 [指南](references/guide.md#section)。\n',
    );

    const result = run(VALIDATE_SKILLS, [skillsRoot]);
    assert.equal(result.status, 0, result.stderr || result.stdout);
  }));

test('validate-skills: 相对链接断链失败', () =>
  withTemp((dir) => {
    const skillsRoot = join(dir, 'skills');
    writeSkill(skillsRoot, 'demo-skill');
    writeFileSync(
      join(skillsRoot, 'demo-skill', 'SKILL.md'),
      '---\nname: demo-skill\ndescription: 测试。\n---\n\n# Test Skill\n\n见 [指南](references/missing.md)。\n',
    );

    const result = run(VALIDATE_SKILLS, [skillsRoot]);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /链接目标不存在/);
  }));

test('validate-skills: 外链、锚点与代码块中的链接不检查', () =>
  withTemp((dir) => {
    const skillsRoot = join(dir, 'skills');
    writeSkill(skillsRoot, 'demo-skill');
    writeFileSync(
      join(skillsRoot, 'demo-skill', 'SKILL.md'),
      [
        '---',
        'name: demo-skill',
        'description: 测试。',
        '---',
        '',
        '# Test Skill',
        '',
        '见 [规范](https://agentskills.io/specification) 与 [本节](#test-skill)。',
        '',
        '```md',
        '见 [示例](references/not-real.md)。',
        '```',
        '',
      ].join('\n'),
    );

    const result = run(VALIDATE_SKILLS, [skillsRoot]);
    assert.equal(result.status, 0, result.stderr || result.stdout);
  }));

test('validate-skills: 相对链接越出 skill 目录失败', () =>
  withTemp((dir) => {
    const skillsRoot = join(dir, 'skills');
    writeSkill(skillsRoot, 'demo-skill');
    writeFileSync(join(dir, 'outside.md'), '# Outside\n');
    writeFileSync(
      join(skillsRoot, 'demo-skill', 'SKILL.md'),
      '---\nname: demo-skill\ndescription: 测试。\n---\n\n# Test Skill\n\n见 [外部](../../outside.md)。\n',
    );

    const result = run(VALIDATE_SKILLS, [skillsRoot]);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /越出 skill 目录/);
  }));

test('validate-skills: 正文超过 500 行失败', () =>
  withTemp((dir) => {
    const skillsRoot = join(dir, 'skills');
    writeSkill(skillsRoot, 'demo-skill');
    const body = ['---', 'name: demo-skill', 'description: 测试。', '---', '', '# Test Skill', ''];
    for (let i = 0; i < 500; i += 1) body.push(`- 行 ${i}`);
    writeFileSync(join(skillsRoot, 'demo-skill', 'SKILL.md'), `${body.join('\n')}\n`);

    const result = run(VALIDATE_SKILLS, [skillsRoot]);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /超过 500 行/);
  }));

test('validate-skills: 正文超过 12000 字符失败', () =>
  withTemp((dir) => {
    const skillsRoot = join(dir, 'skills');
    writeSkill(skillsRoot, 'demo-skill');
    writeFileSync(
      join(skillsRoot, 'demo-skill', 'SKILL.md'),
      `---\nname: demo-skill\ndescription: 测试。\n---\n\n# Test Skill\n\n${'a'.repeat(12001)}\n`,
    );

    const result = run(VALIDATE_SKILLS, [skillsRoot]);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /超过 12000 个字符/);
  }));

test('validate-skills: 符号链接形式的 skill 目录通过', () =>
  withTemp((dir) => {
    const real = join(dir, 'real', 'demo-skill');
    mkdirSync(real, { recursive: true });
    writeFileSync(join(real, 'SKILL.md'), '---\nname: demo-skill\ndescription: 测试。\n---\n\n# Test Skill\n');
    const skillsRoot = join(dir, 'skills');
    mkdirSync(skillsRoot);
    symlinkSync(real, join(skillsRoot, 'demo-skill'), 'dir');

    const result = run(VALIDATE_SKILLS, [skillsRoot]);
    assert.equal(result.status, 0, result.stderr || result.stdout);
  }));

test('validate-skills: references 中的断链也失败', () =>
  withTemp((dir) => {
    const skillsRoot = join(dir, 'skills');
    writeSkill(skillsRoot, 'demo-skill');
    const skillDir = join(skillsRoot, 'demo-skill');
    mkdirSync(join(skillDir, 'references'), { recursive: true });
    writeFileSync(join(skillDir, 'references', 'guide.md'), '# Guide\n\n见 [缺失](missing.md)。\n');

    const result = run(VALIDATE_SKILLS, [skillsRoot]);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /链接目标不存在/);
    assert.match(result.stderr, /references[\\/]guide\.md/);
  }));

test('validate-skills: 嵌套 SKILL.md 失败', () =>
  withTemp((dir) => {
    const skillsRoot = join(dir, 'skills');
    writeSkill(skillsRoot, 'demo-skill');
    mkdirSync(join(skillsRoot, 'demo-skill', 'references'), { recursive: true });
    writeFileSync(join(skillsRoot, 'demo-skill', 'references', 'SKILL.md'), '# Nested\n');

    const result = run(VALIDATE_SKILLS, [skillsRoot]);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /嵌套 SKILL\.md/);
  }));

test('validate-skills: skills 根目录里的普通文件失败', () =>
  withTemp((dir) => {
    const skillsRoot = join(dir, 'skills');
    writeSkill(skillsRoot, 'demo-skill');
    writeFileSync(join(skillsRoot, 'notes.md'), 'stray file\n');

    const result = run(VALIDATE_SKILLS, [skillsRoot]);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /skills 根目录只能包含 skill 目录/);
  }));

test('validate-skills: 链接经符号链接越出 skill 目录失败', () =>
  withTemp((dir) => {
    const skillsRoot = join(dir, 'skills');
    writeSkill(skillsRoot, 'demo-skill');
    const skillDir = join(skillsRoot, 'demo-skill');
    mkdirSync(join(skillDir, 'references'), { recursive: true });
    writeFileSync(join(dir, 'outside.md'), '# Outside\n');
    symlinkSync(join(dir, 'outside.md'), join(skillDir, 'references', 'outside.md'));
    writeFileSync(
      join(skillDir, 'SKILL.md'),
      '---\nname: demo-skill\ndescription: 测试。\n---\n\n# Test Skill\n\n见 [外部](references/outside.md)。\n',
    );

    const result = run(VALIDATE_SKILLS, [skillsRoot]);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /符号链接越出 skill 目录/);
  }));

test('validate-skills: 合法的可选 frontmatter 字段通过', () =>
  withTemp((dir) => {
    const skillsRoot = join(dir, 'skills');
    writeSkill(skillsRoot, 'demo-skill');
    writeFileSync(
      join(skillsRoot, 'demo-skill', 'SKILL.md'),
      [
        '---',
        'name: demo-skill',
        'description: 测试。',
        'license: MIT',
        'allowed-tools: Read Write',
        'compatibility: 需要 Node.js 24 或更高版本',
        'metadata:',
        '  owner: team',
        '---',
        '',
        '# Test Skill',
        '',
      ].join('\n'),
    );

    const result = run(VALIDATE_SKILLS, [skillsRoot]);
    assert.equal(result.status, 0, result.stderr || result.stdout);
  }));

test('validate-skills: compatibility 超过 500 字符失败', () =>
  withTemp((dir) => {
    const skillsRoot = join(dir, 'skills');
    writeSkill(skillsRoot, 'demo-skill');
    writeFileSync(
      join(skillsRoot, 'demo-skill', 'SKILL.md'),
      `---\nname: demo-skill\ndescription: 测试。\ncompatibility: ${'a'.repeat(501)}\n---\n\n# Test Skill\n`,
    );

    const result = run(VALIDATE_SKILLS, [skillsRoot]);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /compatibility 超过 500 个字符/);
  }));

test('validate-skills: metadata 的值必须是字符串', () =>
  withTemp((dir) => {
    const skillsRoot = join(dir, 'skills');
    writeSkill(skillsRoot, 'demo-skill');
    writeFileSync(
      join(skillsRoot, 'demo-skill', 'SKILL.md'),
      '---\nname: demo-skill\ndescription: 测试。\nmetadata:\n  owner: 123\n---\n\n# Test Skill\n',
    );

    const result = run(VALIDATE_SKILLS, [skillsRoot]);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /metadata\.owner 必须是字符串/);
  }));

test('validate-skills: license 不是字符串时失败', () =>
  withTemp((dir) => {
    const skillsRoot = join(dir, 'skills');
    writeSkill(skillsRoot, 'demo-skill');
    writeFileSync(
      join(skillsRoot, 'demo-skill', 'SKILL.md'),
      '---\nname: demo-skill\ndescription: 测试。\nlicense: [MIT]\n---\n\n# Test Skill\n',
    );

    const result = run(VALIDATE_SKILLS, [skillsRoot]);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /license 设置时必须是非空字符串/);
  }));
