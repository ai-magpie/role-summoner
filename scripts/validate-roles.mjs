#!/usr/bin/env node
/**
 * 校验 roles.json 与 SKILL.md 的结构、命名与字段约束。
 *
 * 用法：node scripts/validate-roles.mjs
 * 退出码：0 全部通过 / 1 有不合规项
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SKILL_NAME = 'role-summoner';
const MAX_BYTES = 20000;

const failures = [];
const fail = (msg) => {
  failures.push(msg);
  console.error(`FAIL: ${msg}`);
};
const pass = (msg) => console.log(`PASS: ${msg}`);
const read = (rel) => readFileSync(join(ROOT, rel), 'utf8');
const charLen = (s) => [...s].length;

// ---- 1. roles.json 可解析 ----
let db;
try {
  db = JSON.parse(read('roles.json'));
} catch (err) {
  fail(`roles.json 不是合法 JSON：${err.message}`);
  process.exit(1);
}

// ---- 2. 顶层结构 ----
if (db.version !== 1) fail(`version 应为 1，实际为 ${db.version}`);
const fields = db.finding_fields ?? [];
for (const f of ['severity', 'where', 'evidence', 'fix']) {
  if (!fields.includes(f)) fail(`finding_fields 缺少 ${f}`);
}

// ---- 3. 逐个角色 ----
const REQUIRED = ['id', 'name', 'stance', 'focus', 'ignore', 'checks', 'output', 'source', 'enabled'];
const OUTPUT_KEYS = ['verdict', 'findings', 'unverified'];
const ids = new Map();
const aliases = new Map();

for (const role of db.roles ?? []) {
  const id = role.id ?? '(无 id)';
  for (const key of REQUIRED) {
    if (role[key] === undefined) fail(`${id}: 缺少字段 ${key}`);
  }
  if (!/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(id)) fail(`${id}: id 不是 kebab-case 小写命名`);
  if (ids.has(id)) fail(`${id}: id 重复`);
  ids.set(id, role);

  if (charLen(role.stance ?? '') > 40) fail(`${id}: stance 超过 40 字`);
  for (const key of ['focus', 'ignore', 'checks']) {
    const list = role[key];
    if (!Array.isArray(list) || list.length === 0) {
      fail(`${id}: ${key} 必须是非空数组`);
      continue;
    }
    if (list.length > 5) fail(`${id}: ${key} 超过 5 条`);
    if (list.some((s) => typeof s !== 'string' || !s.trim())) fail(`${id}: ${key} 含空项`);
  }
  if (!Array.isArray(role.output) || role.output.length === 0) {
    fail(`${id}: output 必须是非空数组`);
  } else {
    if (role.output.length > 4) fail(`${id}: output 超过 4 项`);
    for (const key of role.output) {
      if (!OUTPUT_KEYS.includes(key)) fail(`${id}: output 含未知字段 ${key}`);
    }
  }
  if (!['builtin', 'custom'].includes(role.source)) fail(`${id}: source 只能是 builtin 或 custom`);
  if (typeof role.enabled !== 'boolean') fail(`${id}: enabled 必须是布尔值`);

  for (const alias of role.aliases ?? []) {
    if (alias === id) fail(`${id}: alias 与自身 id 重复`);
    if (ids.has(alias)) fail(`${alias}: alias 与已有 id 冲突`);
    if (aliases.has(alias)) fail(`${alias}: alias 重复（${aliases.get(alias)} / ${id}）`);
    aliases.set(alias, id);
  }
}

// ---- 4. SKILL.md ----
const skillPath = join(ROOT, 'SKILL.md');
let skill;
try {
  skill = read('SKILL.md');
} catch {
  fail('缺少 SKILL.md');
}

if (skill) {
  if (Buffer.byteLength(skill) >= MAX_BYTES) fail(`SKILL.md 超过 ${MAX_BYTES} 字节`);

  const fm = skill.match(/^---\n([\s\S]*?)\n---/);
  if (!fm) {
    fail('SKILL.md 缺少 frontmatter');
  } else {
    const name = (fm[1].match(/^name:\s*(.+)$/m) ?? [])[1]?.trim();
    const desc = (fm[1].match(/^description:\s*(.+)$/m) ?? [])[1]?.trim();
    if (name !== SKILL_NAME) fail(`name 应为 ${SKILL_NAME}，实际为 ${name ?? '(空)'}`);
    if (!desc) {
      fail('缺少 description');
    } else {
      const len = charLen(desc);
      if (len < 20) fail(`description 过短（${len} 字）`);
      if (len > 250) fail(`description 过长（${len} 字）`);
      if (!desc.includes('使用')) fail('description 未说明使用时机');
    }
  }

  if (!/^# /m.test(skill)) fail('SKILL.md 缺少一级标题');
  if (/(待填写|待补充|TBD)/.test(skill)) fail('SKILL.md 含未完成标记');
}

// ---- 5. README 必须提到这个 skill ----
const readme = read('README.md');
if (!readme.includes(SKILL_NAME)) fail(`README.md 未提到 ${SKILL_NAME}`);

// ---- 结果 ----
console.log();
if (failures.length === 0) {
  pass(`全部通过：${db.roles?.length ?? 0} 个角色，SKILL.md 与 README 结构合规`);
  process.exit(0);
}
console.error(`共 ${failures.length} 项不合规`);
process.exit(1);
