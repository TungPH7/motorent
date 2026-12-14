// Fails when an upload-artifact step of the workflow file (path on argv[2]) names a path under a
// folder or file that starts with a dot without include-hidden-files: true. upload-artifact skips
// hidden files by default and only warns, so such a report would come out empty when it is needed.
import { readFileSync } from 'node:fs';

const lines = readFileSync(process.argv[2], 'utf8').split(/\r?\n/);
const indentOf = (line) => line.length - line.trimStart().length;
const problems = [];
let steps = 0;

for (let i = 0; i < lines.length; i += 1) {
  const start = lines[i].match(/^(\s*)- uses: actions\/upload-artifact@/);
  if (!start) continue;
  steps += 1;
  const stepIndent = start[1].length;
  const body = [];
  for (let j = i + 1; j < lines.length; j += 1) {
    if (lines[j].trim() !== '' && indentOf(lines[j]) <= stepIndent) break;
    body.push(lines[j]);
  }

  const paths = [];
  const includeHidden = body.some((line) => /^\s*include-hidden-files:\s*true\s*$/.test(line));
  const name = body.map((line) => line.match(/^\s*name:\s*(.+)$/)?.[1]).find(Boolean) ?? '?';
  body.forEach((line, k) => {
    const path = line.match(/^(\s*)path:\s*(.*)$/);
    if (!path) return;
    if (path[2] !== '|') {
      paths.push(path[2]);
      return;
    }
    for (const next of body.slice(k + 1)) {
      if (next.trim() !== '' && indentOf(next) <= path[1].length) break;
      if (next.trim() !== '') paths.push(next.trim());
    }
  });

  const hidden = paths.filter((p) => p.split('/').some((part) => /^\.[^./]/.test(part)));
  if (hidden.length > 0 && !includeHidden)
    problems.push(`${name}: ${hidden.join(', ')} is hidden and include-hidden-files is not true`);
}

if (steps === 0) problems.push('no upload-artifact step found');
if (problems.length > 0) {
  console.error(`FAIL ci artifacts: ${problems.join('; ')}`);
  process.exit(1);
}
console.log(`ok   ${steps} upload-artifact steps keep their hidden paths`);
