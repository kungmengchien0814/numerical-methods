/* 把 python/*.py 收進 js/pycode.js，讓網頁直接開檔也能顯示程式。改過 python/ 之後執行：node tools/bundle-python.js */
'use strict';
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..'), dir = path.join(root, 'python');
const o = {};
for (const n of fs.readdirSync(dir).filter(n => n.endsWith('.py')).sort()) o[n.slice(0, -3)] = fs.readFileSync(path.join(dir, n), 'utf8').replace(/\r\n/g, '\n').trimEnd() + '\n';
const out = '/* 由 tools/bundle-python.js 產生，不要直接改這個檔 */\nwindow.PY = ' + JSON.stringify(o, null, 1) + ';\n', file = path.join(root, 'js', 'pycode.js');
if (process.argv[2] === '--check') { const same = fs.existsSync(file) && fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n') === out; console.log(same ? 'pycode.js 和 python/ 一致' : 'pycode.js 過期，請重新產生'); process.exit(same ? 0 : 1); }
fs.writeFileSync(file, out); console.log('已寫入', Object.keys(o).length, '支程式');
