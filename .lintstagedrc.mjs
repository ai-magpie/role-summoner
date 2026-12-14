/**
 * 只处理暂存区文件。格式化与结构检查在这里自动修，
 * 修不了的内容（如缺语言标记的围栏之外的语义问题）留给 CI 与 review。
 */
export default {
  '*.md': ['prettier --write', 'markdownlint-cli2 --fix'],
  '*.{json,jsonc,mjs,cjs,js,yml,yaml}': ['prettier --write'],
  'skills/*/SKILL.md': ['node scripts/validate-skills.mjs'],
  'skills/role-summoner/roles.json': ['node skills/role-summoner/scripts/validate-roles.mjs'],
  '*.sh': ['bash -n'],
};
