import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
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

function writeSkillFile(skillsRoot, dirName, body, fields = '') {
  const dir = join(skillsRoot, dirName);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'SKILL.md'), `---\nname: ${dirName}\ndescription: 测试。\n${fields}---\n${body}`);
  return dir;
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

test('validate-skills: 无参数时默认校验仓库 skills/ 目录', () => {
  const result = run(VALIDATE_SKILLS);
  assert.equal(result.status, 0, result.stderr || result.stdout);
  assert.match(result.stdout, /role-summoner/);
});

test('validate-skills: 无参数且 skills/ 缺失时退出码非零', () =>
  withTemp((dir) => {
    mkdirSync(join(dir, 'scripts'));
    copyFileSync(VALIDATE_SKILLS, join(dir, 'scripts', 'validate-skills.mjs'));
    symlinkSync(join(ROOT, 'node_modules'), join(dir, 'node_modules'), 'dir');

    const result = spawnSync(process.execPath, ['scripts/validate-skills.mjs'], {
      cwd: dir,
      encoding: 'utf8',
    });
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /skills 目录不存在/);
  }));

test('validate-skills: 经符号链接与 .. 的路径越界失败', () =>
  withTemp((dir) => {
    const skillsRoot = join(dir, 'skills');
    const skillDir = writeSkillFile(
      skillsRoot,
      'demo-skill',
      '\n# Test Skill\n\n[指南](references/link/../guide.md)\n',
    );
    mkdirSync(join(skillDir, 'references'), { recursive: true });
    writeFileSync(join(skillDir, 'references', 'guide.md'), '# Inside\n');
    mkdirSync(join(dir, 'outside', 'sub'), { recursive: true });
    writeFileSync(join(dir, 'outside', 'guide.md'), '# Outside\n');
    symlinkSync(join(dir, 'outside', 'sub'), join(skillDir, 'references', 'link'), 'dir');

    const result = run(VALIDATE_SKILLS, [skillsRoot]);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /链接经符号链接越出 skill 目录/);
  }));

test('validate-skills: 符号链接的 SKILL.md 越出 skill 目录失败', () =>
  withTemp((dir) => {
    const skillDir = join(dir, 'skills', 'demo-skill');
    mkdirSync(skillDir, { recursive: true });
    writeFileSync(
      join(dir, 'real-skill.md'),
      '---\nname: demo-skill\ndescription: 测试。\n---\n\n# Test Skill\n\n[x](missing.md)\n',
    );
    symlinkSync(join(dir, 'real-skill.md'), join(skillDir, 'SKILL.md'));

    const result = run(VALIDATE_SKILLS, [join(dir, 'skills')]);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /符号链接越出 skill 目录/);
  }));

test('validate-skills: 围栏代码块里的 # 不算一级标题', () =>
  withTemp((dir) => {
    const skillsRoot = join(dir, 'skills');
    writeSkillFile(skillsRoot, 'demo-skill', '\n```md\n# fake\n```\n');

    const result = run(VALIDATE_SKILLS, [skillsRoot]);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /缺少一级标题/);
  }));

test('validate-skills: 缩进 ATX 与 Setext 一级标题通过', () => {
  withTemp((dir) => {
    const skillsRoot = join(dir, 'skills');
    writeSkillFile(skillsRoot, 'demo-skill', '\n   # Real H1\n');
    const result = run(VALIDATE_SKILLS, [skillsRoot]);
    assert.equal(result.status, 0, result.stderr || result.stdout);
  });
  withTemp((dir) => {
    const skillsRoot = join(dir, 'skills');
    writeSkillFile(skillsRoot, 'demo-skill', '\nReal H1\n========\n');
    const result = run(VALIDATE_SKILLS, [skillsRoot]);
    assert.equal(result.status, 0, result.stderr || result.stdout);
  });
});

test('validate-skills: 引用式链接断链失败，有效引用链接通过', () => {
  withTemp((dir) => {
    const skillsRoot = join(dir, 'skills');
    writeSkillFile(skillsRoot, 'demo-skill', '\n# Test Skill\n\n[指南][guide]\n\n[guide]: references/missing.md\n');
    const result = run(VALIDATE_SKILLS, [skillsRoot]);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /链接目标不存在/);
  });
  withTemp((dir) => {
    const skillsRoot = join(dir, 'skills');
    const skillDir = writeSkillFile(
      skillsRoot,
      'demo-skill',
      '\n# Test Skill\n\n[指南][guide]\n\n[guide]: references/guide.md\n',
    );
    mkdirSync(join(skillDir, 'references'), { recursive: true });
    writeFileSync(join(skillDir, 'references', 'guide.md'), '# Guide\n');
    const result = run(VALIDATE_SKILLS, [skillsRoot]);
    assert.equal(result.status, 0, result.stderr || result.stdout);
  });
});

test('validate-skills: 链接目标是目录时失败', () =>
  withTemp((dir) => {
    const skillsRoot = join(dir, 'skills');
    const skillDir = writeSkillFile(skillsRoot, 'demo-skill', '\n# Test Skill\n\n[references](references)\n');
    mkdirSync(join(skillDir, 'references'), { recursive: true });

    const result = run(VALIDATE_SKILLS, [skillsRoot]);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /链接目标不是文件/);
  }));

test('validate-skills: 含括号与尖括号空格的合法链接通过', () =>
  withTemp((dir) => {
    const skillsRoot = join(dir, 'skills');
    const skillDir = writeSkillFile(
      skillsRoot,
      'demo-skill',
      '\n# Test Skill\n\n[paren](references/a(1).md) and [space](<references/my guide.md>)\n',
    );
    mkdirSync(join(skillDir, 'references'), { recursive: true });
    writeFileSync(join(skillDir, 'references', 'a(1).md'), '# Paren\n');
    writeFileSync(join(skillDir, 'references', 'my guide.md'), '# Space\n');

    const result = run(VALIDATE_SKILLS, [skillsRoot]);
    assert.equal(result.status, 0, result.stderr || result.stdout);
  }));

test('validate-skills: 缩进代码块不会隐藏真实断链，引用块围栏内链接不检查', () => {
  withTemp((dir) => {
    const skillsRoot = join(dir, 'skills');
    writeSkillFile(skillsRoot, 'demo-skill', '\n# Test Skill\n\n    ```js\n\n[broken](missing.md)\n\n    ```\n');
    const result = run(VALIDATE_SKILLS, [skillsRoot]);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /链接目标不存在/);
  });
  withTemp((dir) => {
    const skillsRoot = join(dir, 'skills');
    writeSkillFile(skillsRoot, 'demo-skill', '\n# Test Skill\n\n> ```md\n> [example](not-a-link.md)\n> ```\n');
    const result = run(VALIDATE_SKILLS, [skillsRoot]);
    assert.equal(result.status, 0, result.stderr || result.stdout);
  });
});

test('validate-skills: 协议相对 URL 放行，Windows 盘符绝对路径失败', () => {
  withTemp((dir) => {
    const skillsRoot = join(dir, 'skills');
    writeSkillFile(skillsRoot, 'demo-skill', '\n# Test Skill\n\n[external](//example.com/doc.md)\n');
    const result = run(VALIDATE_SKILLS, [skillsRoot]);
    assert.equal(result.status, 0, result.stderr || result.stdout);
  });
  withTemp((dir) => {
    const skillsRoot = join(dir, 'skills');
    writeSkillFile(skillsRoot, 'demo-skill', '\n# Test Skill\n\n[drive](C:/Users/me/outside.md)\n');
    const result = run(VALIDATE_SKILLS, [skillsRoot]);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /链接不能使用绝对路径/);
  });
});

test('validate-skills: 正文 500 行通过，501 行失败', () => {
  const body = (lineCount) => {
    const lines = ['', '# Test Skill'];
    while (lines.length < lineCount) lines.push(`- 行 ${lines.length}`);
    return `${lines.join('\n')}\n`;
  };

  withTemp((dir) => {
    const skillsRoot = join(dir, 'skills');
    writeSkillFile(skillsRoot, 'demo-skill', body(500));
    const result = run(VALIDATE_SKILLS, [skillsRoot]);
    assert.equal(result.status, 0, result.stderr || result.stdout);
  });
  withTemp((dir) => {
    const skillsRoot = join(dir, 'skills');
    writeSkillFile(skillsRoot, 'demo-skill', body(501));
    const result = run(VALIDATE_SKILLS, [skillsRoot]);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /超过 500 行/);
  });
});

test('validate-skills: 正文 12000 字符通过，12001 字符失败', () => {
  const body = (totalChars) => {
    const prefix = '\n# Test Skill\n\n';
    return `${prefix}${'a'.repeat(totalChars - [...prefix].length - 1)}\n`;
  };

  withTemp((dir) => {
    const skillsRoot = join(dir, 'skills');
    writeSkillFile(skillsRoot, 'demo-skill', body(12000));
    const result = run(VALIDATE_SKILLS, [skillsRoot]);
    assert.equal(result.status, 0, result.stderr || result.stdout);
  });
  withTemp((dir) => {
    const skillsRoot = join(dir, 'skills');
    writeSkillFile(skillsRoot, 'demo-skill', body(12001));
    const result = run(VALIDATE_SKILLS, [skillsRoot]);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /超过 12000 个字符/);
  });
});

test('validate-skills: 可选 frontmatter 的空值与类型错误', () => {
  const cases = [
    ['metadata: [one, two]\n', /metadata 必须是映射/],
    ['metadata: text\n', /metadata 必须是映射/],
    ['allowed-tools: ""\n', /allowed-tools 设置时必须是非空字符串/],
    ['allowed-tools: [Read]\n', /allowed-tools 设置时必须是非空字符串/],
    ['compatibility: ""\n', /compatibility 设置时必须是非空字符串/],
    ['compatibility: [node]\n', /compatibility 设置时必须是非空字符串/],
    ['license: ""\n', /license 设置时必须是非空字符串/],
  ];

  for (const [fields, pattern] of cases) {
    withTemp((dir) => {
      const skillsRoot = join(dir, 'skills');
      writeSkillFile(skillsRoot, 'demo-skill', '\n# Test Skill\n', fields);
      const result = run(VALIDATE_SKILLS, [skillsRoot]);
      assert.notEqual(result.status, 0, fields);
      assert.match(result.stderr, pattern);
    });
  }
});

test('validate-skills: SKILL.md 不是普通文件时给出受控失败', () =>
  withTemp((dir) => {
    const skillDir = join(dir, 'skills', 'demo-skill');
    mkdirSync(join(skillDir, 'SKILL.md'), { recursive: true });

    const result = run(VALIDATE_SKILLS, [join(dir, 'skills')]);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /SKILL\.md 必须是文件/);
    assert.doesNotMatch(result.stderr, /EISDIR/);
  }));
