/**
 * 只处理暂存区文件。格式化与结构检查在这里自动修，
 * 修不了的内容（如缺语言标记的围栏之外的语义问题）留给 CI 与 review。
 *
 * 顺序有讲究：先跑 markdownlint --fix，再让 Prettier 定稿。
 * 反过来会让 markdownlint 的修复结果覆盖 Prettier 的排版（MD049 曾因此互相打架）。
 */
export default {
  '*.md': ['markdownlint-cli2 --fix', 'prettier --write'],
  '*.{json,jsonc,mjs,cjs,js,yml,yaml}': ['prettier --write'],
  '*.{mjs,cjs,js}': ['node --check'],
  'skills/*/SKILL.md': ['node scripts/validate-skills.mjs'],
  'skills/role-summoner/roles.json': ['node skills/role-summoner/scripts/validate-roles.mjs'],
  '*.sh': ['bash -n'],
  // husky 钩子没有扩展名，*.sh 匹配不到，单独兜一层
  '.husky/*': ['bash -n'],
};
