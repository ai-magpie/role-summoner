#!/usr/bin/env node
/**
 * 从 templates/skill 创建一个新 skill。
 *
 * 用法：node scripts/new-skill.mjs <name> --description "说明……" [--title "显示标题"]
 */
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const TEMPLATE_DIR = join(ROOT, 'templates', 'skill');
const SKILLS_DIR = join(ROOT, 'skills');
const SKILL_NAME = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const USAGE = `用法：pnpm new:skill <name> --description "这个 skill 做什么，以及何时使用" [--title "显示标题"]
       node scripts/new-skill.mjs <name> -d "……" [-t "……"]

name 使用小写 kebab-case，最长 64 个字符；title 省略时由 name 生成可读标题。`;

let values;
let positionals;
try {
  ({ values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      description: { type: 'string', short: 'd' },
      title: { type: 'string', short: 't' },
      help: { type: 'boolean', short: 'h' },
    },
  }));
} catch (error) {
  console.error(`${error.message}\n\n${USAGE}`);
  process.exit(1);
}

if (values.help) {
  console.log(USAGE);
  process.exit(0);
}
if (positionals.length !== 1) {
  console.error(`${USAGE}`);
  process.exit(1);
}

const name = positionals[0];
const description = values.description?.trim();
const defaultTitle = name
  .split('-')
  .map((part) => `${part.charAt(0).toUpperCase()}${part.slice(1)}`)
  .join(' ');
const title = values.title?.trim() || defaultTitle;

if ([...name].length > 64 || !SKILL_NAME.test(name)) {
  console.error('name 必须是 1–64 个字符的小写 kebab-case。');
  process.exit(1);
}
if (!description) {
  console.error('缺少 --description。description 是触发 skill 的主要依据，请写清做什么、何时使用。');
  process.exit(1);
}
if (/[\r\n]/.test(description)) {
  console.error('description 必须是一行文本。');
  process.exit(1);
}
if (/[\r\n]/.test(title)) {
  console.error('title 必须是一行文本。');
  process.exit(1);
}
if ([...description].length > 1024) {
  console.error('description 超过 1024 个字符。');
  process.exit(1);
}
if (!existsSync(TEMPLATE_DIR)) {
  console.error(`模板目录不存在：${TEMPLATE_DIR}`);
  process.exit(1);
}

const targetDir = join(SKILLS_DIR, name);
if (existsSync(targetDir)) {
  console.error(`skill 已存在：skills/${name}`);
  process.exit(1);
}

mkdirSync(SKILLS_DIR, { recursive: true });
mkdirSync(targetDir, { recursive: true });
cpSync(TEMPLATE_DIR, targetDir, { recursive: true });

function markdownFiles(dir) {
  const files = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) files.push(...markdownFiles(path));
    else if (entry.isFile() && entry.name.endsWith('.md')) files.push(path);
  }
  return files;
}

for (const file of markdownFiles(targetDir)) {
  const isSkillFile = dirname(file) === targetDir && basename(file) === 'SKILL.md';
  let content = readFileSync(file, 'utf8');
  content = content.replaceAll('{{name}}', () => name);
  content = content.replaceAll('{{title}}', () => title);
  content = content.replaceAll('{{description}}', () => description);
  if (isSkillFile) {
    // 直接替换 frontmatter 的整行，避免依赖模板当前的引号风格。
    content = content.replace(/^name:.*$/m, () => `name: ${JSON.stringify(name)}`);
    content = content.replace(/^description:.*$/m, () => `description: ${JSON.stringify(description)}`);
  }
  writeFileSync(file, content);
}

console.log(`已创建 skills/${name}`);
console.log('下一步：');
console.log(`  1. 编辑 skills/${name}/SKILL.md，补齐工作流、约束和验证方式`);
console.log('  2. 在仓库根 README 的技能表中登记');
console.log('  3. 运行 pnpm lint 和 pnpm test');
