/**
 * Conventional Commits — bắt buộc cho mọi commit (kiểm ở git hook commit-msg).
 * Ví dụ hợp lệ: `feat(users): add refresh token rotation`
 * type: feat | fix | docs | style | refactor | perf | test | build | ci | chore | revert
 */
export default {
  extends: ['@commitlint/config-conventional'],
};
