/**
 * 本地 commitlint 规则：拦截以中文标点结尾的提交描述。
 *
 * 原生 subject-full-stop 只能匹配单个字符，配成英文句点就拦不住「。」；
 * 这里补一条本地规则，和继承来的英文句点规则并用。
 */
export default {
  rules: {
    'subject-no-cjk-full-stop': ({ subject }) => {
      if (typeof subject !== 'string' || subject.trim() === '') return [true];
      const bad = /[。！？；]$/u.test(subject.trim());
      return [!bad, '描述不要以中文标点结尾（。！？；）'];
    },
  },
};
