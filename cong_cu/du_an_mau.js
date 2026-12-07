// du_an_mau.js - dựng repo luyện tập từ ứng dụng Todo của nhóm chị Linh (trạng thái cuối Lesson 03).
// Các bài C4, N3, P2 gọi hàm taoRepo(); không cần sửa tệp này.
'use strict';
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

// Ứng dụng Todo sau Lesson 03: 4 test, 4 qua (chép từ _ma_nguon/S01L04/todo-app, commit 3c0c1ed).
const TODO_APP = {
  'package.json': `{
  "name": "todo-app",
  "scripts": { "test": "node --test" }
}
`,
  'src/app.js': `const { tasks } = require('./tasks');
const { renderTitle } = require('./render');
console.log(renderTitle(tasks, new Date()));
`,
  'src/filters.js': `function todayLocal(now) {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return \`\${y}-\${m}-\${d}\`;
}
function overdue(tasks, now) {
  const today = todayLocal(now);
  return tasks.filter(t => !t.done && t.due < today);
}
module.exports = { todayLocal, overdue };
`,
  'src/render.js': `const { overdue } = require('./filters');
function renderTitle(tasks, now) {
  const n = overdue(tasks, now).length;
  return \`Việc của nhóm · \${n} quá hạn\`;
}
module.exports = { renderTitle };
`,
  'src/tasks.js': `const tasks = [
  { id: 'T1', title: 'Gửi báo cáo tuần', due: '2026-12-06', done: false },
  { id: 'T2', title: 'Họp nhóm', due: '2026-12-07', done: false },
  { id: 'T3', title: 'Duyệt giao diện', due: '2026-12-06', done: true },
];
function markDone(list, id) {
  return list.map(t => (t.id === id ? { ...t, done: true } : t));
}
module.exports = { tasks, markDone };
`,
  'test/filters.test.js': `const test = require('node:test');
const assert = require('node:assert');
const { tasks } = require('../src/tasks');
const { overdue } = require('../src/filters');
const ids = r => r.map(t => t.id).join(',');
test('09:00 ngày 07/12: chỉ T1 quá hạn', () => {
  assert.strictEqual(ids(overdue(tasks, new Date(2026, 11, 7, 9, 0))), 'T1');
});
test('06:30 ngày 08/12: T1 và T2 quá hạn', () => {
  assert.strictEqual(ids(overdue(tasks, new Date(2026, 11, 8, 6, 30))), 'T1,T2');
});
`,
  'test/render.test.js': `const test = require('node:test');
const assert = require('node:assert');
const { tasks } = require('../src/tasks');
const { renderTitle } = require('../src/render');
test('tiêu đề đếm việc quá hạn lúc 09:00 ngày 07/12', () => {
  assert.strictEqual(renderTitle(tasks, new Date(2026, 11, 7, 9, 0)), 'Việc của nhóm · 1 quá hạn');
});
`,
  'test/tasks.test.js': `const test = require('node:test');
const assert = require('node:assert');
const { tasks, markDone } = require('../src/tasks');
test('đánh dấu T2 đã xong, không đổi danh sách gốc', () => {
  const after = markDone(tasks, 'T2');
  assert.strictEqual(after.find(t => t.id === 'T2').done, true);
  assert.strictEqual(tasks.find(t => t.id === 'T2').done, false);
});
`,
};

// Dòng Nam thêm vào src/app.js ở Lesson 04.
const DONG_CUA_NAM = "console.log('Cập nhật lúc', new Date().toLocaleString('vi-VN'));\n";

// Đổi tên trường ngày hạn trong một nội dung tệp.
function doiTenDue(noiDung) {
  return noiDung.replace(/\bdue:/g, 'dueDate:').replace(/t\.due\b/g, 't.dueDate');
}

function git(thuMuc, thamSo, ngay) {
  const env = { ...process.env, GIT_AUTHOR_NAME: 'Nam', GIT_AUTHOR_EMAIL: 'nam@example.com',
    GIT_COMMITTER_NAME: 'Nam', GIT_COMMITTER_EMAIL: 'nam@example.com' };
  if (ngay) { env.GIT_AUTHOR_DATE = ngay; env.GIT_COMMITTER_DATE = ngay; }
  const r = spawnSync('git', thamSo, { cwd: thuMuc, env, encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`git ${thamSo.join(' ')}: ${r.stderr}`);
  return r.stdout;
}

function ghi(thuMuc, tep, noiDung) {
  const day = path.join(thuMuc, tep);
  fs.mkdirSync(path.dirname(day), { recursive: true });
  fs.writeFileSync(day, noiDung);
}

// cacCommit: [{ thongDiep, tep: { duongDan: noiDung } }] ; sauCung: thay đổi chưa commit (null = xóa tệp)
function taoRepo(thuMuc, cacCommit, sauCung) {
  if (fs.existsSync(thuMuc)) {
    if (!process.argv.includes('--lam-lai')) {
      console.log(`Thư mục ${thuMuc} đã có. Muốn dựng lại từ đầu (mất mọi thay đổi trong đó) thì chạy thêm --lam-lai.`);
      process.exit(1);
    }
    fs.rmSync(thuMuc, { recursive: true, force: true });
  }
  fs.mkdirSync(thuMuc, { recursive: true });
  git(thuMuc, ['init', '-q', '-b', 'main']);
  git(thuMuc, ['config', 'core.autocrlf', 'false']);
  cacCommit.forEach((c, i) => {
    for (const [tep, noiDung] of Object.entries(c.tep)) ghi(thuMuc, tep, noiDung);
    git(thuMuc, ['add', '.']);
    git(thuMuc, ['commit', '-q', '-m', c.thongDiep], `2026-12-07T08:${String(10 + i * 5).padStart(2, '0')}:00+07:00`);
  });
  for (const [tep, noiDung] of Object.entries(sauCung || {})) {
    if (noiDung === null) fs.rmSync(path.join(thuMuc, tep), { force: true }); else ghi(thuMuc, tep, noiDung);
  }
  console.log(`Đã dựng repo ${path.basename(thuMuc)}:`);
  console.log(git(thuMuc, ['log', '--oneline']).trimEnd());
  console.log(git(thuMuc, ['status', '--short']).trimEnd() || '(git status --short không in gì)');
}

module.exports = { TODO_APP, DONG_CUA_NAM, doiTenDue, taoRepo, git };

// Dữ liệu thật của nhóm (bài N3, P2): nằm trong data/, bị .gitignore bỏ qua.
const DU_LIEU_THAT = `[
  { "id": "T1", "title": "Gửi báo cáo tuần", "due": "2026-12-06", "done": false },
  { "id": "T2", "title": "Họp nhóm", "due": "2026-12-07", "done": false },
  { "id": "T3", "title": "Duyệt giao diện", "due": "2026-12-06", "done": true }
]
`;
const GITIGNORE = 'data/\nnode_modules/\n';
module.exports.DU_LIEU_THAT = DU_LIEU_THAT;
module.exports.GITIGNORE = GITIGNORE;
