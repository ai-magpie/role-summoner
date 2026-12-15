import assert from 'node:assert/strict';
import { lstatSync, readFileSync, readlinkSync, realpathSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SKILL_DIR = join(ROOT, 'skills', 'role-summoner');
const AGENTS_ENTRY = join(ROOT, '.agents', 'skills', 'role-summoner');
const CLAUDE_ENTRY = join(ROOT, '.claude', 'skills', 'role-summoner');

function assertEntry(entry, target) {
  assert.equal(lstatSync(entry).isSymbolicLink(), true, `${entry} 应是软链，而不是内容副本`);
  assert.equal(statSync(entry).isDirectory(), true, `${entry} 应解析到 skill 目录`);
  assert.equal(readlinkSync(entry), target, `${entry} 应使用稳定的相对目标`);
  assert.equal(realpathSync(entry), realpathSync(SKILL_DIR), `${entry} 应解析到唯一内容源`);
}

test('.agents 技能入口指向唯一内容源', () => {
  assertEntry(AGENTS_ENTRY, '../../skills/role-summoner');
});

test('.claude 技能入口桥接到 .agents 共享入口', () => {
  assertEntry(CLAUDE_ENTRY, '../../.agents/skills/role-summoner');
});

test('共享入口和 Claude 入口读取同一份 SKILL.md', () => {
  const canonical = readFileSync(join(SKILL_DIR, 'SKILL.md'), 'utf8');
  assert.equal(readFileSync(join(AGENTS_ENTRY, 'SKILL.md'), 'utf8'), canonical);
  assert.equal(readFileSync(join(CLAUDE_ENTRY, 'SKILL.md'), 'utf8'), canonical);
});
