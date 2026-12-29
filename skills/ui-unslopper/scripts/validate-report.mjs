import { readFile } from 'node:fs/promises';

const usage = 'Usage: node scripts/validate-report.mjs <report.json>';
const nonempty = value => typeof value === 'string' && value.trim().length > 0;
function fields(value, path, keys) {
  if (!value || typeof value !== 'object' || Array.isArray(value) ||
      Object.keys(value).length !== keys.length || !keys.every(key => Object.hasOwn(value, key))) {
    throw new Error(`${path} must contain exactly: ${keys.join(', ')}`);
  }
}

function validate(report) {
  fields(report, 'report', ['url', 'summary_score', 'issues']);
  const url = typeof report.url === 'string' && URL.canParse(report.url) && new URL(report.url);
  if (!url || !['http:', 'https:'].includes(url.protocol) || url.username || url.password) {
    throw new Error('report.url must be an http or https URL without credentials');
  }
  const scores = ['visual_ui', 'usability', 'accessibility'];
  fields(report.summary_score, 'summary_score', scores);
  for (const key of scores) {
    const value = report.summary_score[key];
    const notEvaluated = key === 'visual_ui' && ['No evaluado', 'Not evaluated'].includes(value);
    if (!notEvaluated && (typeof value !== 'string' || !/^(?:[0-9]|10)\/10$/.test(value))) {
      throw new Error(`summary_score.${key} must be scored 0/10 through 10/10${key === 'visual_ui' ? ', No evaluado or Not evaluated' : ''}`);
    }
  }
  if (!Array.isArray(report.issues)) throw new Error('issues must be an array');
  const ids = new Set();
  const prose = ['element', 'problem', 'impact', 'fix_recommendation', 'suggested_code'];
  for (const [i, issue] of report.issues.entries()) {
    const at = `issues[${i}]`;
    fields(issue, at, ['id', 'category', 'severity', ...prose]);
    if (typeof issue.id !== 'string' || !/^UI-\d{3,}$/.test(issue.id)) throw new Error(`${at}.id must use UI-001 format`);
    if (ids.has(issue.id)) throw new Error(`${at}.id is a duplicate`);
    ids.add(issue.id);
    if (!['Visual', 'UX', 'A11y'].includes(issue.category)) throw new Error(`${at}.category must be Visual, UX or A11y`);
    if (!['Crítico', 'Alto', 'Medio', 'Pulido'].includes(issue.severity)) throw new Error(`${at}.severity must be Crítico, Alto, Medio or Pulido`);
    for (const key of prose) if (!nonempty(issue[key])) throw new Error(`${at}.${key} must be a nonempty string`);
  }
}

try {
  const args = process.argv.slice(2);
  if (args.length !== 1) throw new Error(usage);
  if (['--help', '-h'].includes(args[0])) console.log(usage);
  else {
    validate(JSON.parse(await readFile(args[0], 'utf8')));
    console.log('Valid UI Unslopper report');
  }
} catch (error) {
  console.error(`ui-unslopper: ${error.message}`);
  process.exitCode = 1;
}
