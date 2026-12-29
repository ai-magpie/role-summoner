#!/usr/bin/env node
/**
 * 校验 skills/ 下每个 skill 是否符合 Agent Skills 规范与本仓库的可分发约定：
 * frontmatter 及可选字段、name/description 长度与格式、一级标题、正文体量上限、
 * 全部 Markdown 的链接（用 Markdown 解析器识别；相对目标必须存在、是文件、留在
 * skill 目录内且不穿过符号链接越界）、
 * 不允许嵌套 SKILL.md，skills 根下只允许 skill 目录。
 *
 * 用法：node scripts/validate-skills.mjs [路径...]
 *   路径可以是 skills 根目录、单个 skill 目录，或 SKILL.md 文件本身（lint-staged 传的是文件）。
 *   省略时校验仓库的 skills/ 目录。
 * 退出码：0 全部通过 / 1 有不合规项
 */
import { existsSync, readFileSync, readdirSync, realpathSync, statSync } from 'node:fs';
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import MarkdownIt from 'markdown-it';
import { parse } from 'yaml';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SKILLS_ROOT = resolve(join(ROOT, 'skills'));
const SKILL_NAME = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const MAX_NAME_CHARS = 64;
const MAX_DESCRIPTION_CHARS = 1024;
const MAX_COMPATIBILITY_CHARS = 500;
const MAX_BODY_LINES = 500;
const MAX_BODY_CHARS = 12000;
const URI_SCHEME = /^[a-z][a-z0-9+.-]*:/i;
const DRIVE_PATH = /^[a-z]:[\\/]/i;
const markdown = new MarkdownIt({ html: true });

const failures = [];
const fail = (message) => {
  failures.push(message);
  console.error(`FAIL: ${message}`);
  process.exitCode = 1;
};
const pass = (message) => console.log(`PASS: ${message}`);
const charLen = (value) => [...value].length;
const isPlainObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);

/** 判断目标路径是否越出 root。 */
function escapesRoot(root, target) {
  const rel = relative(root, target);
  return rel === '..' || rel.startsWith(`..${sep}`) || isAbsolute(rel);
}

/** @param {string} text */
function parseFrontmatter(text) {
  const source = text.replace(/^\uFEFF/, '');
  const match = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(source);
  if (!match) return { error: '缺少 YAML frontmatter' };

  try {
    const data = parse(match[1]);
    if (data === null || typeof data !== 'object' || Array.isArray(data)) {
      return { error: 'frontmatter 必须是 YAML 对象' };
    }
    return { data, body: source.slice(match[0].length) };
  } catch (error) {
    return { error: `frontmatter 不是合法 YAML：${error.message}` };
  }
}

/** 判断目录项是否指向目录（兼容符号链接）。 */
function isDirectory(entry, path) {
  if (entry.isDirectory()) return true;
  if (!entry.isSymbolicLink()) return false;
  try {
    return statSync(path).isDirectory();
  } catch {
    return false;
  }
}

/**
 * 递归列出 skill 目录内的文件；跳过依赖与 Git 元数据。
 * 符号链接必须留在 skill 目录内；目录按 realpath 去重，避免链接成环。
 */
function walkSkillFiles(root, dirName) {
  const files = [];
  const realRoot = realpathSync.native(root);
  const visitedDirs = new Set([realRoot]);

  function walk(dir) {
    let entries;
    try {
      entries = readdirSync(dir, { withFileTypes: true });
    } catch (error) {
      fail(`${dirName}: 无法读取目录 ${relative(root, dir) || '.'}：${error.message}`);
      return;
    }

    entries.sort((a, b) => a.name.localeCompare(b.name));
    for (const entry of entries) {
      if (entry.name === 'node_modules' || entry.name === '.git') continue;
      const path = join(dir, entry.name);
      const rel = relative(root, path);
      let isDirectoryEntry = entry.isDirectory();
      let isFileEntry = entry.isFile();

      if (entry.isSymbolicLink()) {
        let realPath;
        try {
          realPath = realpathSync.native(path);
        } catch (error) {
          fail(`${dirName}: 无法解析符号链接 ${rel}：${error.message}`);
          continue;
        }
        if (escapesRoot(realRoot, realPath)) {
          fail(`${dirName}: 符号链接越出 skill 目录：${rel}`);
          continue;
        }
        try {
          const stats = statSync(path);
          isDirectoryEntry = stats.isDirectory();
          isFileEntry = stats.isFile();
        } catch (error) {
          fail(`${dirName}: 无法读取符号链接 ${rel}：${error.message}`);
          continue;
        }
      }

      if (isDirectoryEntry) {
        let realDirPath;
        try {
          realDirPath = realpathSync.native(path);
        } catch {
          continue;
        }
        if (visitedDirs.has(realDirPath)) continue;
        visitedDirs.add(realDirPath);
        walk(path);
      } else if (isFileEntry) {
        files.push(path);
      }
    }
  }

  walk(root);
  return files;
}

/**
 * 用 Markdown 解析器提取链接目标与一级标题。
 * 代码块、行内代码和 HTML 注释中的内容不会成为链接/标题；引用式链接和图片会被解析。
 */
function analyzeMarkdown(text) {
  const tokens = markdown.parse(text, {});
  const linkTargets = [];
  let hasH1 = false;

  for (const token of tokens) {
    if (token.type === 'heading_open' && token.tag === 'h1') hasH1 = true;
    if (token.type !== 'inline' || !token.children) continue;
    for (const child of token.children) {
      let target = null;
      if (child.type === 'link_open') target = child.attrGet('href');
      else if (child.type === 'image') target = child.attrGet('src');
      if (typeof target === 'string' && target.trim()) linkTargets.push(target);
    }
  }

  return { hasH1, linkTargets };
}

/** 校验 Markdown 中的链接：目标必须存在、是文件，且不能越出 skill 目录。 */
function checkLinks(filePath, dir, dirName, linkTargets) {
  const label = relative(dir, filePath) || basename(filePath);
  const baseDir = dirname(filePath);
  const realDir = realpathSync.native(dir);
  const seen = new Set();

  for (const rawTarget of linkTargets) {
    const trimmed = rawTarget.trim();
    if (!trimmed || trimmed.startsWith('#') || trimmed.startsWith('?') || trimmed.startsWith('//')) continue;
    const target = trimmed.split('#')[0].split('?')[0];
    if (!target || seen.has(target)) continue;
    seen.add(target);

    if (DRIVE_PATH.test(target)) {
      fail(`${dirName}: ${label} 链接不能使用绝对路径：${target}`);
      continue;
    }
    if (URI_SCHEME.test(target)) continue;

    let decoded = target;
    try {
      decoded = decodeURIComponent(target);
    } catch {
      // 保留原样，按字面路径检查
    }

    const resolved = resolve(baseDir, decoded);
    if (escapesRoot(dir, resolved)) {
      fail(`${dirName}: ${label} 链接越出 skill 目录：${target}`);
      continue;
    }

    // 不要先做词法归约：`link/../file` 中的 `..` 要在符号链接之后由 OS 解析。
    const rawPath = `${baseDir}${sep}${decoded.split('/').join(sep)}`;
    if (!existsSync(rawPath)) {
      fail(`${dirName}: ${label} 链接目标不存在：${target}`);
      continue;
    }

    let realPath;
    try {
      realPath = realpathSync.native(rawPath);
    } catch (error) {
      fail(`${dirName}: ${label} 链接无法解析：${target}（${error.message}）`);
      continue;
    }
    if (escapesRoot(realDir, realPath)) {
      fail(`${dirName}: ${label} 链接经符号链接越出 skill 目录：${target}`);
      continue;
    }

    try {
      if (!statSync(realPath).isFile()) {
        fail(`${dirName}: ${label} 链接目标不是文件：${target}`);
      }
    } catch (error) {
      fail(`${dirName}: ${label} 链接无法读取：${target}（${error.message}）`);
    }
  }
}

/** 校验单个 skill 目录，返回该 skill 是否合规。 */
function checkSkill(dir, skillPath) {
  const dirName = basename(dir);
  const before = failures.length;

  if (!existsSync(skillPath)) {
    fail(`${dirName}: 缺少 SKILL.md`);
    return false;
  }

  let skillStats;
  try {
    skillStats = statSync(skillPath);
  } catch (error) {
    fail(`${dirName}: 无法读取 SKILL.md：${error.message}`);
    return false;
  }
  if (!skillStats.isFile()) {
    fail(`${dirName}: SKILL.md 必须是文件`);
    return false;
  }

  let skillText;
  try {
    skillText = readFileSync(skillPath, 'utf8');
  } catch (error) {
    fail(`${dirName}: 无法读取 SKILL.md：${error.message}`);
    return false;
  }

  const fm = parseFrontmatter(skillText);
  if (fm.error) {
    fail(`${dirName}: ${fm.error}`);
    return false;
  }

  const { name, description } = fm.data;
  if (typeof name !== 'string' || !name.trim()) {
    fail(`${dirName}: name 必须是非空字符串`);
    return false;
  }
  if (typeof description !== 'string' || !description.trim()) {
    fail(`${dirName}: description 必须是非空字符串`);
    return false;
  }

  const nameLength = charLen(name);
  if (nameLength > MAX_NAME_CHARS || !SKILL_NAME.test(name)) {
    fail(`${dirName}: name "${name}" 必须是 1–${MAX_NAME_CHARS} 个字符的 kebab-case`);
  }
  if (name !== dirName) {
    fail(`${dirName}: name "${name}" 必须与目录名一致`);
  }

  const descriptionLength = charLen(description.trim());
  if (descriptionLength > MAX_DESCRIPTION_CHARS) {
    fail(`${dirName}: description 超过 ${MAX_DESCRIPTION_CHARS} 个字符（${descriptionLength}）`);
  }

  const { compatibility, license, 'allowed-tools': allowedTools, metadata } = fm.data;
  if (compatibility !== undefined) {
    if (typeof compatibility !== 'string' || !compatibility.trim()) {
      fail(`${dirName}: compatibility 设置时必须是非空字符串`);
    } else if (charLen(compatibility) > MAX_COMPATIBILITY_CHARS) {
      fail(`${dirName}: compatibility 超过 ${MAX_COMPATIBILITY_CHARS} 个字符（${charLen(compatibility)}）`);
    }
  }
  for (const [field, value] of [
    ['license', license],
    ['allowed-tools', allowedTools],
  ]) {
    if (value !== undefined && (typeof value !== 'string' || !value.trim())) {
      fail(`${dirName}: ${field} 设置时必须是非空字符串`);
    }
  }
  if (metadata !== undefined) {
    if (!isPlainObject(metadata)) {
      fail(`${dirName}: metadata 必须是映射`);
    } else {
      for (const [key, value] of Object.entries(metadata)) {
        if (typeof value !== 'string') fail(`${dirName}: metadata.${key} 必须是字符串`);
      }
    }
  }

  const skillMarkdown = analyzeMarkdown(fm.body);
  if (!skillMarkdown.hasH1) {
    fail(`${dirName}: SKILL.md 缺少一级标题`);
  }

  const bodyLines = fm.body.replace(/\r?\n$/, '').split(/\r?\n/).length;
  const bodyChars = charLen(fm.body);
  if (bodyLines > MAX_BODY_LINES) {
    fail(`${dirName}: SKILL.md 正文超过 ${MAX_BODY_LINES} 行（${bodyLines}）`);
  }
  if (bodyChars > MAX_BODY_CHARS) {
    fail(`${dirName}: SKILL.md 正文超过 ${MAX_BODY_CHARS} 个字符（${bodyChars}）`);
  }

  for (const file of walkSkillFiles(dir, dirName)) {
    const rel = relative(dir, file);
    const isSkillFile = resolve(file) === resolve(skillPath);
    if (basename(file) === 'SKILL.md' && !isSkillFile) {
      fail(`${dirName}: 不允许嵌套 SKILL.md：${rel}`);
      continue;
    }
    if (!file.endsWith('.md')) continue;

    let analysis = skillMarkdown;
    if (!isSkillFile) {
      let text;
      try {
        text = readFileSync(file, 'utf8');
      } catch (error) {
        fail(`${dirName}: 无法读取 ${rel}：${error.message}`);
        continue;
      }
      analysis = analyzeMarkdown(text);
    }
    checkLinks(file, dir, dirName, analysis.linkTargets);
  }

  const ok = failures.length === before;
  if (ok) pass(`${dirName}: SKILL.md 结构合规`);
  return ok;
}

/**
 * 把参数解析成待校验的 skill 列表。
 * 支持传 skills 根目录、单个 skill 目录，或直接传 SKILL.md 文件。
 * @returns {Array<{ dir: string, skillPath: string }>}
 */
function collectSkills(target) {
  if (!existsSync(target)) {
    fail(`路径不存在：${target}`);
    return [];
  }

  const stats = statSync(target);
  if (stats.isFile()) {
    if (basename(target) !== 'SKILL.md') {
      fail(`${target}: 只能直接校验 SKILL.md 文件`);
      return [];
    }
    return [{ dir: dirname(target), skillPath: target }];
  }

  // 单个 skill 目录：自身就是待校验项。
  if (existsSync(join(target, 'SKILL.md'))) {
    return [{ dir: target, skillPath: join(target, 'SKILL.md') }];
  }

  // skills 根目录或空目录：逐个扫子目录。
  const entries = readdirSync(target, { withFileTypes: true })
    .filter((entry) => !entry.name.startsWith('.'))
    .sort((a, b) => a.name.localeCompare(b.name));

  const skills = [];
  for (const entry of entries) {
    const dir = join(target, entry.name);
    if (!isDirectory(entry, dir)) {
      fail(`${target}: skills 根目录只能包含 skill 目录，发现文件：${entry.name}`);
      continue;
    }
    skills.push({ dir, skillPath: join(dir, 'SKILL.md') });
  }

  if (skills.length === 0) {
    fail(`${target} 下没有找到 skill 目录`);
  }

  return skills;
}

const targets = process.argv.slice(2);
const resolved = targets.length > 0 ? targets.map((target) => resolve(target)) : [SKILLS_ROOT];

if (targets.length === 0 && !existsSync(SKILLS_ROOT)) {
  fail(`skills 目录不存在：${SKILLS_ROOT}`);
} else {
  let checked = 0;
  for (const target of resolved) {
    for (const { dir, skillPath } of collectSkills(target)) {
      checked += 1;
      checkSkill(dir, skillPath);
    }
  }

  console.log();
  if (failures.length > 0) {
    console.error(`共 ${failures.length} 项不合规`);
    process.exitCode = 1;
  } else {
    pass(`全部通过：${checked} 个 skill`);
  }
}
