#!/usr/bin/env node
/**
 * 校验 role-summoner 的可选预设 roles.json 的结构、命名与字段约束。
 *
 * 用法：node scripts/validate-roles.mjs [roles.json]
 * 退出码：0 全部通过 / 1 有不合规项
 */
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const ROLES_PATH = resolve(process.argv[2] ?? join(ROOT, 'roles.json'));

const REQUIRED_ROLE_KEYS = ['id', 'name', 'stance', 'focus', 'ignore', 'checks', 'output', 'source', 'enabled'];
const OUTPUT_KEYS = ['verdict', 'findings', 'unverified'];
const FINDING_FIELDS = ['severity', 'where', 'evidence', 'fix'];
const ID_PATTERN = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;

const failures = [];
const fail = (message) => {
  failures.push(message);
  console.error(`FAIL: ${message}`);
};
const pass = (message) => console.log(`PASS: ${message}`);
const charLen = (value) => [...value].length;
const normalize = (value) => value.trim().toLowerCase();

let db;
try {
  db = JSON.parse(readFileSync(ROLES_PATH, 'utf8'));
} catch (error) {
  fail(`roles.json 不是合法 JSON：${error.message}`);
  process.exit(1);
}

if (db === null || typeof db !== 'object' || Array.isArray(db)) {
  fail('roles.json 顶层必须是对象');
} else {
  if (db.version !== 1) fail(`version 应为 1，实际为 ${db.version}`);
  if (!Array.isArray(db.finding_fields)) {
    fail('finding_fields 必须是数组');
  } else {
    if (!db.finding_fields.every((field) => typeof field === 'string')) {
      fail('finding_fields 只能包含字符串');
    }
    for (const field of FINDING_FIELDS) {
      if (!db.finding_fields.includes(field)) fail(`finding_fields 缺少 ${field}`);
    }
  }
}

const roles = Array.isArray(db?.roles) ? db.roles : [];
if (!Array.isArray(db?.roles)) {
  fail('roles 必须是数组');
} else if (roles.length === 0) {
  fail('roles 不能为空');
}

const ids = new Set();
const aliasOwners = new Map();

for (const role of roles) {
  if (role === null || typeof role !== 'object' || Array.isArray(role)) {
    fail('角色条目必须是对象');
    continue;
  }

  const id = typeof role.id === 'string' ? role.id : '(无 id)';
  for (const key of REQUIRED_ROLE_KEYS) {
    if (role[key] === undefined) fail(`${id}: 缺少字段 ${key}`);
  }

  if (typeof role.id !== 'string' || !ID_PATTERN.test(role.id)) {
    fail(`${id}: id 必须是小写 kebab-case，且以字母开头`);
  } else {
    if (ids.has(role.id)) fail(`${id}: id 重复`);
    ids.add(role.id);
  }

  if (typeof role.name !== 'string' || !role.name.trim()) {
    fail(`${id}: name 必须是非空字符串`);
  }
  if (typeof role.stance !== 'string' || !role.stance.trim()) {
    fail(`${id}: stance 必须是非空字符串`);
  } else if (charLen(role.stance) > 40) {
    fail(`${id}: stance 超过 40 字`);
  }

  for (const key of ['focus', 'ignore', 'checks']) {
    const list = role[key];
    if (!Array.isArray(list) || list.length === 0) {
      fail(`${id}: ${key} 必须是非空数组`);
      continue;
    }
    if (list.length > 5) fail(`${id}: ${key} 超过 5 条`);
    if (list.some((item) => typeof item !== 'string' || !item.trim())) {
      fail(`${id}: ${key} 只能包含非空字符串`);
    }
  }

  if (!Array.isArray(role.output) || role.output.length === 0) {
    fail(`${id}: output 必须是非空数组`);
  } else {
    for (const key of OUTPUT_KEYS) {
      if (!role.output.includes(key)) fail(`${id}: output 缺少 ${key}`);
    }
    if (new Set(role.output).size !== role.output.length) fail(`${id}: output 有重复项`);
    for (const key of role.output) {
      if (!OUTPUT_KEYS.includes(key)) fail(`${id}: output 含未知字段 ${key}`);
    }
  }

  if (role.aliases !== undefined) {
    if (!Array.isArray(role.aliases)) {
      fail(`${id}: aliases 必须是数组`);
    } else if (role.aliases.some((alias) => typeof alias !== 'string' || !alias.trim())) {
      fail(`${id}: aliases 只能包含非空字符串`);
    }
  }

  if (role.refs !== undefined) {
    if (!Array.isArray(role.refs)) {
      fail(`${id}: refs 必须是数组`);
    } else if (role.refs.some((ref) => typeof ref !== 'string' || !ref.trim())) {
      fail(`${id}: refs 只能包含非空字符串`);
    }
  }

  if (!['builtin', 'custom'].includes(role.source)) fail(`${id}: source 只能是 builtin 或 custom`);
  if (typeof role.enabled !== 'boolean') fail(`${id}: enabled 必须是布尔值`);
  if (role.gate !== undefined && typeof role.gate !== 'boolean') fail(`${id}: gate 必须是布尔值`);
}

for (const role of roles) {
  if (role === null || typeof role !== 'object' || Array.isArray(role) || !Array.isArray(role.aliases)) {
    continue;
  }

  const roleId = typeof role.id === 'string' ? role.id : '(无 id)';
  for (const rawAlias of role.aliases) {
    if (typeof rawAlias !== 'string' || !rawAlias.trim()) continue;
    const alias = normalize(rawAlias);

    if (typeof role.id === 'string' && normalize(role.id) === alias) {
      fail(`${roleId}: alias "${rawAlias}" 与自身 id 重复`);
    }
    if (ids.has(alias)) {
      fail(`${roleId}: alias "${rawAlias}" 与角色 id 冲突`);
    }
    if (aliasOwners.has(alias)) {
      fail(`${roleId}: alias "${rawAlias}" 重复（${aliasOwners.get(alias)} / ${roleId}）`);
    } else {
      aliasOwners.set(alias, roleId);
    }
  }
}

console.log();
if (failures.length === 0) {
  pass(`全部通过：${roles.length} 个角色`);
} else {
  console.error(`共 ${failures.length} 项不合规`);
  process.exitCode = 1;
}
