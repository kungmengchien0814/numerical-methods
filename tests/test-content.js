/* 檢查課程內容：數學式都能排版、手算題的答案都是有效數字、選項與欄位齊全。用法：node tests/test-content.js */
'use strict';
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..');
global.window = global;
const katex = require(path.join(root, 'vendor/katex/katex.min.js'));
require(path.join(root, 'js/figures.js'));
fs.readdirSync(path.join(root, 'js')).filter(n => /^lessons-/.test(n)).sort((a, b) => ['fdm', 'fvm', 'fem', 'gen'].findIndex(k => a.includes(k)) - ['fdm', 'fvm', 'fem', 'gen'].findIndex(k => b.includes(k))).forEach(n => require(path.join(root, 'js', n)));
const bad = []; let nMath = 0, nCalc = 0, nQuiz = 0;
function math(where, html) {
  const re = /\$\$([\s\S]+?)\$\$|\$([^$]+?)\$/g; let m;
  while ((m = re.exec(html))) { nMath++; try { katex.renderToString((m[1] || m[2]).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&'), { throwOnError: true, strict: false }); } catch (e) { bad.push(where + ' 數學式：' + e.message); } }
  if ((html.replace(re, '').match(/\$/g) || []).length) bad.push(where + ' 有落單的 $');
}
for (const l of LESSONS) {
  math(l.id, l.body); if (l.ex && (l.ex.steps.length < 3 || l.ex.steps.some(s => s.length !== 2))) bad.push(l.id + ' 例題的步驟不對'); if (l.ex) math(l.id + ' 例題', l.ex.q + l.ex.steps.map(s => s.join(' ')).join(' '));
  for (const k of ['short', 'title', 'sub', 'lead', 'ex', 'say', 'read', 'terms']) if (!l[k]) bad.push(l.id + ' 缺 ' + k);
  if (l.py && !fs.existsSync(path.join(root, 'python', l.py + '.py'))) bad.push(l.id + ' 找不到 python/' + l.py);
  l.calc.forEach((g, i) => { for (let t = 0; t < 300; t++) { const c = g(); nCalc++; if (!Number.isFinite(c.ans) || !(c.rel || c.abs)) { bad.push(l.id + ' 手算 ' + i); break; } if (/NaN|undefined|Infinity/.test(c.q + c.sol)) { bad.push(l.id + ' 手算文字 ' + i); break; } if (t < 20) math(l.id + ' 手算 ' + i, c.q + c.sol); } });
  l.quiz.forEach((q, i) => { nQuiz++; if (q.a.length !== 4 || new Set(q.a).size !== 4 || !q.why) bad.push(l.id + ' 觀念題 ' + i); });
}
// 正確選項如果常常是最長的，不讀題也猜得到
{ const Q = LESSONS.flatMap(l => l.quiz), n = Q.filter(q => q.a[0].length > Math.max(...q.a.slice(1).map(s => s.length))).length; if (n > Q.length * .3) bad.push(`有 ${n}／${Q.length} 題的正確選項單獨最長，太容易猜`); }
// 每張示意圖都有放進課文
for (const k in FIG) if (!LESSONS.some(l => (l.body + (l.ex ? l.ex.steps.map(s => s[1]).join('') : '')).includes(FIG[k]))) bad.push('示意圖 ' + k + ' 沒有用到');
console.log(`${LESSONS.length} 課，數學式 ${nMath} 次，手算 ${nCalc} 次，觀念題 ${nQuiz} 題`);
console.log(bad.length ? '有問題：\n' + [...new Set(bad)].join('\n') : '全部通過');
process.exit(bad.length ? 1 : 0);
