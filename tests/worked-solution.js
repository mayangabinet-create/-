// Worked solutions and the practice sheet (app.js: renderSolution,
// solutionController, markChanges, normalisePracticeSheet). Lifts the pure
// parts out of the shipping source, the way the other app.js suites do, and
// runs the controller against a minimal stand-in for the DOM.
// Run: node tests/worked-solution.js
const fs = require('fs');
const src = fs.readFileSync(process.argv[2] || require('path').join(__dirname, '..', 'app.js'), 'utf8');

function grab(decl) {
  const idx = src.indexOf(decl);
  if (idx < 0) throw new Error('not found: ' + decl);
  if (decl.startsWith('function')) {
    let i = src.indexOf('{', src.indexOf(')', idx)), depth = 0;
    for (; i < src.length; i++) {
      if (src[i] === '{') depth++;
      else if (src[i] === '}') { depth--; if (depth === 0) return src.slice(idx, i + 1); }
    }
    throw new Error('unbalanced: ' + decl);
  }
  let depth = 0, inTpl = false;
  for (let i = idx; i < src.length; i++) {
    const c = src[i];
    if (c === '`') inTpl = !inTpl;
    if (inTpl) continue;
    if ('([{'.includes(c)) depth++;
    else if (')]}'.includes(c)) depth--;
    else if (c === ';' && depth === 0) return src.slice(idx, i + 1);
  }
  throw new Error('no statement end: ' + decl);
}

const names = [
  'function esc(', 'function escAttr(',
  'const RTL_CHARS', 'const FORMULA_RUN', 'const FORMULA_SIGN', 'function formulaRuns(', 'function writingDir(',
  'const ANSWER_LABEL', 'const sameWorking', 'function markChanges(', 'function renderSolution(', 'function solutionController(',
  'const PRACTICE_SHEET_SIZE', 'function normalisePracticeSheet(',
  'let solutionSeq', 'function stagedVisual(',
];
let code = `
const document = { createElement: () => ({ textContent: '', get innerHTML() {
  return String(this.textContent).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); } }) };
const prefersReducedMotion = () => true;
const courseLanguage = () => 'Hebrew';
const renderVisual = v => v ? '<figure class="visual">' + v.type + '</figure>' : '';
`;
for (const n of names) code += grab(n) + '\n';
code += 'module.exports = { formulaRuns, writingDir, markChanges, renderSolution, solutionController, normalisePracticeSheet, PRACTICE_SHEET_SIZE, stagedVisual };';
const P = new Function('module', code + '\nreturn module.exports;')({});

let passed = 0, failed = 0;
function ok(name, cond, detail = '') {
  if (cond) { passed++; console.log('  ok   ' + name); }
  else { failed++; console.log('  FAIL ' + name + (detail ? '\n       ' + detail : '')); }
}

console.log('\n== formulas in a right-to-left line ==');
{
  const runs = t => P.formulaRuns(t).map(r => t.slice(r.start, r.end));
  ok('a formula inside a Hebrew sentence is found whole', runs('הופך סכום למכפלה: מ־3x + 12 אל 3(x + 4).').join('|') === '3x + 12|3(x + 4)');
  ok("the sentence's full stop stays outside it", !runs('אל 3(x + 4).')[0].endsWith('.'));
  ok('a bare number or word is left alone', runs('את 6 ואת 9').length === 0 && runs('Answer').length === 0);
  ok('an option that is all formula is one run', runs('4(x − 3)').join('|') === '4(x − 3)');
  ok('the hyphen after a Hebrew prefix is not a minus', runs('הנקודה ו-B נמצאת למטה').length === 0
     && runs('מ-3x + 12').join('|') === '3x + 12' && runs('הערך −5 + x').join('|') === '−5 + x');
  ok('a squared term and an equation count', runs('x² − 9 = 0').join('|') === 'x² − 9 = 0');
}

console.log('\n== which way a line reads ==');
{
  ok('a formula reads left to right', P.writingDir('(x − 3)(x + 3)') === 'ltr' && P.writingDir('4x − 12') === 'ltr');
  ok('Hebrew reads right to left', P.writingDir('מוציאים את 3') === 'rtl');
  ok('a Hebrew sentence that starts with a number is still Hebrew', P.writingDir('3 מחלק את שניהם') === 'rtl');
}

console.log('\n== what a step changed ==');
{
  const marked = (a, b) => (P.markChanges(a, b).match(/<mark>(.*?)<\/mark>/g) || []).map(m => m.replace(/<\/?mark>/g, '')).join(' ');
  ok('only what is new is marked', marked('8x − 12 = 20', '8x = 32') === '32', marked('8x − 12 = 20', '8x = 32'));
  ok('a decimal is one number', marked('2.5 + 1 = y', '3.5 = y') === '3.5');
  ok('a number carried over is not new, however often it appears', marked('3(x + 4)', '3·x + 3·4') === '');
  ok('a new one is marked everywhere it appears', marked('x² − 49 = 0', '(x − 7)(x + 7) = 0') === '7 7');
  const html = P.renderSolution({ problem: 'פרקו: x² + 7x + 10', lines: [
    { text: 'המספרים הם 2 ו־5' }, { text: 'x² + 7x + 10 = (x + 2)(x + 5)' }] });
  ok('a sentence in between does not hide what the next line adds',
     (html.match(/<mark>(.*?)<\/mark>/g) || []).join('') === '<mark>2</mark><mark>5</mark>', html);
  ok('nothing is marked when everything is new', marked('a = b', '7 = 9') === '');
  ok('nor in a sentence, nor on a first line', marked('x = 1', 'לכן x = 2') === '' && marked('', 'x = 2') === '');
  ok('the text itself is untouched and escaped',
     P.markChanges('1 < 2', '1 < 5').replace(/<\/?mark>/g, '') === '1 &lt; 5');
}

console.log('\n== a worked solution ==');
const lines = [{ text: 'x² − 9', note: 'הפרש ריבועים' }, { text: '(x − 3)(x + 3)', note: 'לפי הנוסחה' }];
const steps = html => (html.match(/data-solution-line/g) || []).length;
{
  const html = P.renderSolution({ id: 'b', problem: 'פרקו x² − 9', lines, answer: '(x − 3)(x + 3)' });
  ok('the exercise is at the top', /class="sol-problem"[^>]*>פרקו x² − 9/.test(html));
  ok('every step starts hidden', (html.match(/data-solution-line hidden/g) || []).length === 2);
  ok('the reason comes before its result', (html.match(/<span dir/g) || []).length === 2 && html.indexOf('הפרש ריבועים') < html.indexOf('>x² − 9<'));
  ok('an answer that is the last line again is not written twice', steps(html) === 2 && /is-final/.test(html));
  const separate = P.renderSolution({ lines, answer: 'x = ±3' });
  ok('a different answer is its own last step, labelled in the lesson language',
     steps(separate) === 3 && separate.includes('תשובה') && /is-final[^]*x = ±3/.test(separate));
  ok('a formula and a Hebrew reason each get their own direction',
     /<span dir="rtl">הפרש ריבועים/.test(html) && /class="sol-line" dir="ltr">x² − 9/.test(html));
  ok('everything is escaped', !P.renderSolution({ lines: [{ text: '<b>x</b>' }] }).includes('<b>'));
}

console.log('\n== an equation plays itself ==');
{
  const eq = { type: 'equation', lines: [
    { expr: 'x² − 5x + 6 = 0', note: 'start' },
    { expr: '(x − 2)(x − 3) = 0', note: 'מפרקים' },
    { expr: 'x = 2 או x = 3', note: 'כל גורם שווה 0' }] };
  const html = P.stagedVisual(eq);
  ok('its first line is the one shown large', /sol-problem[^>]*>x² − 5x \+ 6 = 0/.test(html));
  ok('every later line arrives with its note', steps(html) === 2 && html.includes('מפרקים') && !html.includes('>start<'));
  ok('the last one is the result', (html.match(/is-final/g) || []).length === 1 && /is-final[^]*x = 2/.test(html));
  ok('it plays by itself', /data-solution-auto/.test(html));
  ok('any other figure is drawn as it always was', P.stagedVisual({ type: 'venn' }) === '<figure class="visual">venn</figure>');
  ok('no figure is nothing', P.stagedVisual(null) === '');
  ok('a one-line equation is not a solution', !/data-solution/.test(P.stagedVisual({ type: 'equation', lines: [{ expr: 'x = 1' }] })));
}

console.log('\n== playing it one tap at a time ==');
{
  const parts = [0, 1, 2].map(() => ({ hidden: true }));
  const root = { querySelectorAll: () => parts };
  let changes = 0;
  const ctl = P.solutionController(root, { onChange: () => changes++ });
  ok('nothing is shown before the first tap', parts.every(p => p.hidden) && ctl.written() === 0);
  ctl.step();
  ok('one tap plays one step', !parts[0].hidden && parts[1].hidden && ctl.written() === 1 && changes === 1);
  ctl.all();
  ok('"all" plays the rest', parts.every(p => !p.hidden) && ctl.done());
  ok('and a tap past the end does nothing', ctl.step() === false);
  ok('a missing solution is an empty one, not a crash', P.solutionController(null).done());
}

console.log('\n== a practice sheet ==');
{
  const sheet = P.normalisePracticeSheet({ exercises: [
    { problem: 'פרקו 5x − 15', steps: [{ line: '5(x − 3)', why: 'גורם משותף 5' }], answer: '5(x − 3)', answerNumber: null },
    { problem: 'פתרו x² = 4x', steps: ['x² − 4x = 0', { action: 'x(x − 4) = 0' }], answer: 'x = 0 או x = 4', answerNumber: 'abc' },
    { problem: 'כמה זה 2+3', steps: [{ line: '5' }], answer: '5', answerNumber: '5' },
    { problem: '', steps: [{ line: 'x' }], answer: '1' },
    { problem: 'no working', steps: [], answer: '1' },
  ] });
  ok('exercises with no problem or no working are dropped', sheet.exercises.length === 3);
  ok('steps given as plain strings or as actions are read', sheet.exercises[1].steps.map(s => s.line).join('|') === 'x² − 4x = 0|x(x − 4) = 0');
  ok('a numeric answer is kept as a number', sheet.exercises[2].answerNumber === 5);
  ok('a non-number answerNumber becomes null, so it is not checked', sheet.exercises[1].answerNumber === null && sheet.exercises[0].answerNumber === null);
  ok('the sheet is dated', typeof sheet.createdAt === 'string');
  ok('nothing usable is no sheet', P.normalisePracticeSheet({ exercises: [{ problem: 'x' }] }) === null && P.normalisePracticeSheet(null) === null);
  const many = P.normalisePracticeSheet({ exercises: Array.from({ length: 20 }, (_, i) => ({ problem: 'p' + i, steps: ['s'], answer: 'a' })) });
  ok('and an overlong one is cut to size', many.exercises.length === P.PRACTICE_SHEET_SIZE + 2);
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
