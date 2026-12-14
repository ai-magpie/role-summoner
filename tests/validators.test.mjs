import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const VALIDATE_SKILLS = join(ROOT, 'scripts', 'validate-skills.mjs');
const VALIDATE_ROLES = join(ROOT, 'skills', 'role-summoner', 'scripts', 'validate-roles.mjs');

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

function role(overrides = {}) {
  return {
    id: 'test-role',
    name: '测试角色',
    aliases: ['测试别名'],
    stance: '只做测试',
    focus: ['关注点 A'],
    ignore: ['不在范围 B'],
    checks: ['判据 C'],
    output: ['verdict', 'findings', 'unverified'],
    refs: [],
    source: 'builtin',
    enabled: true,
    ...overrides,
  };
}

function writeRoles(file, roles) {
  writeFileSync(
    file,
    `${JSON.stringify(
      {
        version: 1,
        finding_fields: ['severity', 'where', 'evidence', 'fix'],
        roles,
      },
      null,
      2,
    )}\n`,
  );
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

test('validate-roles: 当前仓库角色库通过', () => {
  const result = run(VALIDATE_ROLES);
  assert.equal(result.status, 0, result.stderr || result.stdout);
});

test('validate-roles: 合法角色库通过', () =>
  withTemp((dir) => {
    const file = join(dir, 'roles.json');
    writeRoles(file, [role()]);

    const result = run(VALIDATE_ROLES, [file]);
    assert.equal(result.status, 0, result.stderr || result.stdout);
  }));

test('validate-roles: alias 与后出现的角色 id 冲突时失败', () =>
  withTemp((dir) => {
    const file = join(dir, 'roles.json');
    writeRoles(file, [role({ id: 'first', aliases: ['second'] }), role({ id: 'second', aliases: [] })]);

    const result = run(VALIDATE_ROLES, [file]);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /alias "second" 与角色 id 冲突/);
  }));

test('validate-roles: alias 大小写不敏感地重复时失败', () =>
  withTemp((dir) => {
    const file = join(dir, 'roles.json');
    writeRoles(file, [role({ id: 'first', aliases: ['QA'] }), role({ id: 'second', aliases: ['qa'] })]);

    const result = run(VALIDATE_ROLES, [file]);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /alias "qa" 重复/);
  }));

test('validate-roles: 空 roles 数组失败', () =>
  withTemp((dir) => {
    const file = join(dir, 'roles.json');
    writeRoles(file, []);

    const result = run(VALIDATE_ROLES, [file]);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /roles 不能为空/);
  }));

test('validate-roles: output 缺少必需项失败', () =>
  withTemp((dir) => {
    const file = join(dir, 'roles.json');
    writeRoles(file, [role({ output: ['verdict', 'findings'] })]);

    const result = run(VALIDATE_ROLES, [file]);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /output 缺少 unverified/);
  }));

test('validate-roles: aliases 含非字符串项失败', () =>
  withTemp((dir) => {
    const file = join(dir, 'roles.json');
    writeRoles(file, [role({ aliases: [123] })]);

    const result = run(VALIDATE_ROLES, [file]);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /aliases 只能包含非空字符串/);
  }));

test('validate-roles: enabled 非布尔值失败', () =>
  withTemp((dir) => {
    const file = join(dir, 'roles.json');
    writeRoles(file, [role({ enabled: 'yes' })]);

    const result = run(VALIDATE_ROLES, [file]);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /enabled 必须是布尔值/);
  }));

test('validate-roles: gate 非布尔值失败', () =>
  withTemp((dir) => {
    const file = join(dir, 'roles.json');
    writeRoles(file, [role({ gate: 'false' })]);

    const result = run(VALIDATE_ROLES, [file]);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /gate 必须是布尔值/);
  }));

test('validate-roles: JSON 损坏失败', () =>
  withTemp((dir) => {
    const file = join(dir, 'roles.json');
    writeFileSync(file, '{"version":1,');

    const result = run(VALIDATE_ROLES, [file]);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /不是合法 JSON/);
  }));

test('new-skill: 生成可以通过结构校验的新 skill', () =>
  withTemp((dir) => {
    mkdirSync(join(dir, 'scripts'), { recursive: true });
    cpSync(join(ROOT, 'scripts', 'new-skill.mjs'), join(dir, 'scripts', 'new-skill.mjs'));
    cpSync(join(ROOT, 'templates'), join(dir, 'templates'), { recursive: true });

    const description = `当用户需要 demo 时使用，包含 '单引号' 和 "双引号"。`;
    const result = run(join(dir, 'scripts', 'new-skill.mjs'), ['demo-skill', '-d', description, '-t', '演示技能']);
    assert.equal(result.status, 0, result.stderr || result.stdout);

    const skill = readFileSync(join(dir, 'skills', 'demo-skill', 'SKILL.md'), 'utf8');
    assert.equal(skill.includes('{{'), false);
    assert.match(skill, /^name: /m);
    assert.match(skill, /^description: /m);
    assert.match(skill, /^# 演示技能$/m);

    const second = run(join(dir, 'scripts', 'new-skill.mjs'), ['another-skill', '-d', description]);
    assert.equal(second.status, 0, second.stderr || second.stdout);
    const secondSkill = readFileSync(join(dir, 'skills', 'another-skill', 'SKILL.md'), 'utf8');
    assert.match(secondSkill, /^# Another Skill$/m);

    const validation = run(VALIDATE_SKILLS, [join(dir, 'skills')]);
    assert.equal(validation.status, 0, validation.stderr || validation.stdout);
  }));
