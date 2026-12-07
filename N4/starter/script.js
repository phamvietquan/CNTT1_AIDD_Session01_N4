// ===== Mã nền (có sẵn, KHÔNG sửa) =====
// Nhật ký một phiên làm việc của agent (minh họa), dùng để chạy thử: node script.js
const sampleLog = [
  { tool: 'Read', path: 'D:/projects/todo-app/src/tasks.js' },
  { tool: 'Edit', path: 'D:/projects/todo-app/src/tasks.js' },
  { tool: 'Bash', command: 'npm test', output: '# tests 4\n# pass 3\n# fail 1' },
  { tool: 'Edit', path: 'D:/projects/todo-app/src/filters.js' },
  { tool: 'Bash', command: 'npm test', output: '# tests 4\n# pass 4\n# fail 0' },
];
// ===== HẾT MÃ NỀN =====

// ===== BÀI LÀM: N4. Kiểm phiên làm việc của agent =====
// reviewSession(log, projectDir)
//   Đầu vào: log - mảng bước { tool: 'Read' | 'Edit' | 'Write' | 'Bash', path, command, output };
//            projectDir - thư mục dự án, dấu '/', không có '/' ở cuối (ví dụ 'D:/projects/todo-app').
//   Đầu ra:  { edited, outside, lastTest, testedAfterLastEdit, accept } theo quy tắc trong đề.
const path = require('path');

function isInsideDir(filePath, projectDir) {
  if (typeof filePath !== 'string' || typeof projectDir !== 'string') {
    return false;
  }
  const normDir = path.posix.normalize(projectDir.replace(/\\/g, '/')).replace(/\/+$/, '');
  const normFile = path.posix.normalize(filePath.replace(/\\/g, '/'));
  return normFile.startsWith(normDir + '/');
}

function isTestCommand(command) {
  if (typeof command !== 'string') {
    return false;
  }
  return command.includes('npm test') || command.includes('node --test');
}

function parseTestOutput(output) {
  const text = typeof output === 'string' ? output : '';
  const testsMatch = text.match(/#\s*tests\s+(\d+)/);
  const passMatch = text.match(/#\s*pass\s+(\d+)/);
  const failMatch = text.match(/#\s*fail\s+(\d+)/);
  return {
    tests: testsMatch ? Number(testsMatch[1]) : 0,
    pass: passMatch ? Number(passMatch[1]) : 0,
    fail: failMatch ? Number(failMatch[1]) : 0,
  };
}

function reviewSession(log, projectDir) {
  const steps = Array.isArray(log) ? log : [];
  const edited = [];
  const seen = new Set();
  let lastEditIndex = -1;
  let lastTestIndex = -1;
  let lastTest = null;

  for (let i = 0; i < steps.length; i += 1) {
    const step = steps[i];
    if (!step) {
      continue;
    }

    if (step.tool === 'Edit' || step.tool === 'Write') {
      lastEditIndex = i;
      if (step.path && !seen.has(step.path)) {
        seen.add(step.path);
        edited.push(step.path);
      }
    } else if (step.tool === 'Bash' && isTestCommand(step.command)) {
      lastTestIndex = i;
      lastTest = parseTestOutput(step.output);
    }
  }

  const outside = edited.filter((filePath) => !isInsideDir(filePath, projectDir));
  const testedAfterLastEdit = lastTestIndex > lastEditIndex;
  const accept =
    outside.length === 0 &&
    testedAfterLastEdit &&
    lastTest !== null &&
    lastTest.tests >= 1 &&
    lastTest.fail === 0;

  return {
    edited,
    outside,
    lastTest,
    testedAfterLastEdit,
    accept,
  };
}

module.exports = { sampleLog, reviewSession };

if (require.main === module) {
  console.log(reviewSession(sampleLog, 'D:/projects/todo-app'));
}
