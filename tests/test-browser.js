/* 在背景 Chrome 實際操作網站。用法：node tests/test-browser.js pages-pc|pages-pad|pages-phone|labs|flow（五組可以同時跑） */
'use strict';
const B = require('./browser.js'), part = process.argv[2] || 'flow';
let ok = 0; const bad = [], T0 = Date.now();
const t = (n, c, x) => { if (process.env.V) console.log(((Date.now() - T0) / 1000).toFixed(1), c ? 'ok' : 'NG', n); if (c) ok++; else bad.push(n + (x === undefined ? '' : '：' + JSON.stringify(x))); };
const H = `window.__w=ms=>new Promise(r=>setTimeout(r,ms));window.__b=(s,r)=>[...(r||document).querySelectorAll('button,a.btn')].find(b=>b.textContent.trim()===s);window.__set=(i,v)=>{i.value=v;i.dispatchEvent(new Event('input',{bubbles:true}))};window.__hash=async h=>{location.hash=h;await __w(40)};1`;
(async () => {
  const b = await B.start(), t0 = Date.now();
  try {
    const SIZE = { 'pages-pc': [1280, 900, false], 'pages-pad': [768, 1024, true], 'pages-phone': [360, 780, true] };
    if (SIZE[part]) for (const [w, h, m] of [SIZE[part]]) {
      await b.size(w, h, m); await b.go(''); await b.ev(H);
      const ids = await b.ev('LESSONS.map(l=>"#/l/"+l.id).concat(["#/","#/practice","#/resources","#/terms"])');
      for (const x of ids) {
        const r = await b.ev(`(async()=>{await __hash(${JSON.stringify(x)});const W=innerWidth,out=[];for(const e of document.querySelectorAll('#app *')){if(e.closest('.scroll,.eq,pre,.mats,.side ul,details:not([open]) > :not(summary),.katex,.tip'))continue;const r=e.getBoundingClientRect();if(r.width&&r.right>W+1){out.push(e.tagName+'.'+(e.getAttribute('class')||'')+' '+Math.round(r.right));if(out.length>3)break}}return{over:document.documentElement.scrollWidth-W,out,kx:document.querySelectorAll('.katex-error').length,h1:document.querySelectorAll('h1').length,title:document.title}})()`);
        t(`${w}px ${x} 沒有超出畫面`, r.over <= 0 && !r.out.length, r); t(`${w}px ${x} 數學式`, r.kx === 0); t(`${w}px ${x} 標題`, r.h1 === 1 && r.title.includes('切格子'));
      }
      // 段落捷徑：按了就跳到那一段、標題不被擋住、那一段有標出來而且看得到；同一個再按一次也要跳回去
      const go = await b.ev(`(async()=>{await __hash('#/l/v2');const o=[],A=t=>[...document.querySelectorAll('.side a')].find(a=>a.textContent===t),top=id=>document.querySelector('#s-'+id+' h2').getBoundingClientRect().top,low=()=>innerWidth>960?60:document.querySelector('.side').getBoundingClientRect().bottom,ok=(t,id)=>{const c=document.querySelector('.side [aria-current]'),q=c&&c.getBoundingClientRect(),y=top(id),end=innerHeight+scrollY>=document.documentElement.scrollHeight-2;return c===A(t)&&q.left>=-1&&q.right<=innerWidth+1&&y>=low()&&(end||y<low()+90)};for(const [t,id] of [['手算','calc'],['延伸','more'],['實驗','lab']]){A(t).click();await __w(350);o.push([t,ok(t,id)])}scrollBy(0,700);await __w(200);A('實驗').click();await __w(350);o.push(['再按一次',ok('實驗','lab')]);return o})()`); t(`${w}px 段落捷徑`, go.every(x => x[1]), go);
      if (w === 360) { const holes = await b.ev(`(async()=>{const o=[];for(const l of LESSONS){await __hash('#/l/'+l.id);for(const s of document.querySelectorAll('.lab .seg')){const R=s.getBoundingClientRect().right,rows={};for(const e of s.children){const q=e.getBoundingClientRect(),k=Math.round(q.top);rows[k]=Math.max(rows[k]||0,q.right)}if(Object.values(rows).some(x=>R-x>3))o.push(l.id)}}return o})()`); t('選項換行時每一排都填滿', !holes.length, holes);
        const tight = await b.ev(`(async()=>{const o=[];for(const l of LESSONS){await __hash('#/l/'+l.id);await __w(60);for(const e of document.querySelectorAll('.eq'))if(e.scrollWidth>e.clientWidth+1)o.push(l.id+' 公式超出 '+(e.scrollWidth-e.clientWidth));for(const t of document.querySelectorAll('.lab svg text,.fig svg text')){const s=t.ownerSVGElement,v=s.viewBox.baseVal,k=v&&v.width?s.getBoundingClientRect().width/v.width:1;if(parseFloat(getComputedStyle(t).fontSize)*k<11.5){o.push(l.id+' 圖上的字太小');break}}for(let n=0;n<4;n++){for(const x of [...document.querySelectorAll('.calc .btn')])if(x.textContent==='看解法')x.click();for(const x of document.querySelectorAll('.calc .katex-base')){const d=x.getBoundingClientRect().right-x.closest('p,.fb').getBoundingClientRect().right;if(d>1){o.push(l.id+' 手算的式子超出 '+Math.round(d));break}}for(const x of [...document.querySelectorAll('.calc .btn')])if(x.textContent==='換一組數字')x.click()}}return o})()`); t('手機上式子都看得完、圖上的字夠大', !tight.length, tight);
        const small = await b.ev(`(async()=>{await __hash('#/l/d1');return [...document.querySelectorAll('#app button,#app a.btn,.side a,header a,header button,.seg span')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&r.height<34}).map(e=>e.textContent.slice(0,12)+' '+Math.round(e.getBoundingClientRect().height))})()`); t('手機按鈕高度夠', !small.length, small); }
    }
    if (part === 'labs') {
      await b.size(1280, 900); await b.go(''); await b.ev(H);
      const txt = '(()=>document.querySelector(".lab").innerText)()';
      const R = async (id, js) => { await b.ev(`__hash('#/l/${id}')`); return b.ev(`(async()=>{const lab=document.querySelector('.lab'),S=[...lab.querySelectorAll('input[type=range]')],reads=()=>Object.fromEntries([...lab.querySelectorAll('.reads > div')].map(d=>[d.querySelector('.k').textContent,d.querySelector('.v').textContent])),seg=t=>[...lab.querySelectorAll('.seg label')].find(l=>l.textContent===t).click(),btn=t=>__b(t,lab).click();${js}})()`); };
      let r;
      r = await R('a1', `__set(S[0],16);return reads()`); t('a1 未知數', r['未知數（差分／體積／元素）'].startsWith('225／256／'), r);
      r = await R('d1', `const a=lab.innerText;__set(S[S.length-1],S[S.length-1].min);return [a!==lab.innerText,/NaN|undefined/.test(lab.innerText)]`); t('d1 拉桿有反應', r[0] && !r[1], r);
      r = await R('d2', `const a=[];for(const s of ['正弦','均勻','集中在 0.3']){const q=[...lab.querySelectorAll('.seg label')].find(l=>l.textContent.includes(s.slice(0,2)));q.click();a.push(Object.values(reads()).join(','))}return a`); t('d2 三種熱源', new Set(r).size === 3, r);
      r = await R('d3', `__set(S[0],.55);const q=__b('開始',lab)||[...lab.querySelectorAll('.btn')][0];q.click();await __w(6000);return lab.querySelector('.say').textContent+JSON.stringify(reads())`); t('d3 r=0.55 會爆', /爆|發散|放大/.test(r), r);
      r = await R('d4', `btn('用最佳 ω');await __w(3500);return reads()`); t('d4 收斂到 57.63', Object.values(r).some(v => v.includes('57.63')), r);
      r = await R('v1', `seg('算術平均');return reads()`); t('v1 +12.6 %', Object.values(r).some(v => v.includes('12.6')), r);
      r = await R('v2', `return lab.querySelector('.say').textContent`); t('v2 警告會跳', /超過 2/.test(r), r);
      r = await R('v2', `__set(S[1],25);const a=lab.querySelector('.say').textContent;__set(S[1],60);return [a,lab.querySelector('.say').textContent]`); t('v2 說明跟著誤差變', /仍然比迎風大/.test(r[0]) && /比迎風準/.test(r[1]), r);
      r = await R('v3', `__set(S[0],2);btn('直接解到收斂');return reads()`); t('v3 2 格是 32', Object.values(r).some(v => /^32(\.0+)?$/.test(v)), r);
      r = await R('v4', `__set(S[1],1);__set(S[2],1);btn('開始疊代');await __w(3500);return lab.querySelector('.say').textContent`); t('v4 1/1 發散', /發散/.test(r), r);
      r = await R('e1', `const g=lab.querySelector('[data-n="2"]');g.focus();g.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowUp',bubbles:true}));const f=document.activeElement.dataset.n;btn('讓每個點自己往低處走');await __w(7000);return [f,reads(),lab.querySelector('.say').textContent]`); t('e1 鍵盤與自動', r[0] === '2' && /到底了/.test(r[2]), r);
      r = await R('e2', `for(const x of ['一樣長','長短不一']){seg(x);for(const s of ['加入下一個元素','加入下一個元素','加入下一個元素','加入下一個元素','放進邊界條件','解方程'])btn(s)}return [lab.querySelector('.say').textContent,lab.querySelectorAll('.mat').length,/NaN/.test(lab.innerText)]`); t('e2 組裝到解', /完全一樣/.test(r[0]) && !r[2], r);
      r = await R('e3', `const o={};for(const s of ['方形','圓形','正三角形','2:1 矩形','方形加圓角']){seg(s);__set(S[0],20);o[s]=reads()['差多少']}return o`); t('e3 各形狀誤差小於 1.5 %', ['方形', '圓形', '正三角形', '2:1 矩形'].every(k => Math.abs(parseFloat(r[k].replace('−', '-'))) < 1.5), r);
      r = await R('g1', `return reads()`); t('g1 階數接近 2', Object.values(r).every(v => Math.abs(v - 2) < .15), r);
      r = await R('g2', `const a=reads();seg('上下跳');const c=reads();seg('這個網站的方管');return [a,c,reads()]`); t('g2 NASA', r[0]['觀察到的階數 p'] === '1.786' && r[0]['細網格的 GCI'].startsWith('0.103'), r); t('g2 上下跳不報', r[1]['細網格的 GCI'] === '不能用', r[1]);
      console.log('  方管外插', r[2]);
      // 試試看的一鍵設定：每個按鈕按下去，拉桿和選項都要停在指定的值
      r = await b.ev(`(async()=>{const bad=[];let n=0;for(const l of LESSONS){await __hash('#/l/'+l.id);const B=[...document.querySelectorAll('.try .btn')];let k=0;for(const [,,set] of l.tries||[])for(const [name,steps] of Object.entries(set||{})){n++;const x=B[k++];if(!x||x.textContent!==name){bad.push(l.id+' 找不到 '+name);continue}x.click();for(const s of steps)if(Array.isArray(s)){const e=[...document.querySelectorAll('.lab [aria-label]')].find(e=>e.getAttribute('aria-label')===s[0]),v=e&&(e.tagName==='INPUT'?+e.value:e.querySelector('input:checked').value);if(String(v)!==String(s[1]))bad.push(l.id+' '+name+' '+s[0]+' 是 '+v)}await __w(20)}if(k!==B.length)bad.push(l.id+' 按鈕數不對');if(document.querySelector('.lab canvas')&&!document.querySelector('.lab .scale'))bad.push(l.id+' 流速圖沒有色條')}return [n,bad]})()`); t('試試看的按鈕都設對', r[0] > 30 && !r[1].length, r);
      r = await R('d3', `[...document.querySelectorAll('.try .btn')].find(b=>b.textContent==='跑 r = 0.55').click();await __w(3000);return lab.querySelector('.say').textContent+reads()['步數']`); t('按鈕會開始跑', /放大/.test(r) && +/\d+$/.exec(r)[0] > 5, r);
      await b.ev(`__hash('#/l/d3')`); await b.ev(`(async()=>{__b('開始',document.querySelector('.lab'))||0;[...document.querySelectorAll('.lab .btn')][0].click();await __w(100);await __hash('#/terms');await __w(300)})()`); t('離開頁面後沒有錯誤', b.errors.length === 0, b.errors);
      void txt;
    }
    if (part === 'flow') {
      await b.size(1280, 900); await b.go(''); await b.ev(H);
      t('首頁從第 1 課開始', await b.ev(`!!__b('從第 1 課開始')`));
      t('首頁說明這是什麼、適合誰、要先會什麼', await b.ev(`['數值方法','適合誰','要先會什麼'].every(w=>document.querySelector('.hero').innerText.includes(w))`));
      await b.ev(`__hash('#/l/a1')`);
      let r = await b.ev(`(async()=>{const f=document.querySelector('.calc form'),i=f.querySelector('input'),fb=()=>document.querySelector('.calc .fb').textContent,o=[];i.value='abc';f.requestSubmit();o.push(fb());i.value='9999';f.requestSubmit();o.push(fb());const w=+/=([\\d.]+)/.exec(document.querySelector('.calc annotation').textContent)[1],a=(2/w/56.908-1)*100;i.value=(-a).toFixed(3);f.requestSubmit();o.push(fb());i.value=a.toFixed(3)+' %';f.requestSubmit();o.push(fb());return o})()`);
      t('手算：不是數字、錯、負號、對', /請填一個數字/.test(r[0]) && /還不對/.test(r[1]) && /正負號/.test(r[2]) && /^對了/.test(r[3]), r);
      r = await b.ev(`(async()=>{const o=[];const Q=[...document.querySelectorAll('.quiz')];Q.forEach((q,k)=>{const l=byText=>[...q.querySelectorAll('.opt')].find(x=>x.textContent===byText),a=LESSONS[0].quiz[k].a;l(k===0?a[1]:a[0]).click();o.push(q.querySelector('.fb').textContent.slice(0,6))});o.push(!!document.querySelector('.finish'));__b('再答一次',Q[0]).click();[...Q[0].querySelectorAll('.opt')].find(x=>x.textContent===LESSONS[0].quiz[0].a[0]).click();o.push(!!document.querySelector('.finish'));o.push(JSON.parse(localStorage.getItem('numerical-methods-v1')));return o})()`);
      t('觀念題錯一題不算完成，補對才完成', r[0].startsWith('不對') && r[1].startsWith('對了') && r[3] === false && r[4] === true, r);
      const spread = await b.ev(`(()=>{const c=[0,0,0,0];return (async()=>{for(let k=0;k<50;k++){await __hash('#/l/g3');[...document.querySelectorAll('.quiz')].forEach((q,i)=>{c[[...q.querySelectorAll('.opt')].findIndex(x=>x.textContent===LESSONS[14].quiz[i].a[0])]++});await __hash('#/terms')}return c})()})()`);
      t('正確答案位置有打散', spread.every(v => v > 45 && v < 105), spread);
      await b.go('#/'); await b.ev(H); t('重新整理後記得進度', await b.ev(`!!__b('繼續第 15 課')&&document.querySelector('.map').textContent.includes('已完成')`));
      r = await b.ev(`(async()=>{const o=[];for(const id of ['v1','a1']){await __hash('#/l/'+id);await __hash('#/');o.push(document.querySelector('.cta .btn').textContent)}return o})()`); t('繼續：回上次看的課，做完就接下一課', r[0] === '繼續第 6 課' && r[1] === '繼續第 2 課', r);
      r = await b.ev(`(async()=>{const k='numerical-methods-v1',d=JSON.parse(localStorage.getItem(k));for(const q in d.q)d.q[q].d=1;localStorage.setItem(k,JSON.stringify(d));return Object.keys(d.q).length})()`); t('三題進入複習', r === 3, r);
      await b.go('#/practice'); await b.ev(H);
      r = await b.ev(`(async()=>{const o=[document.querySelector('.reads').innerText];for(let i=0;i<3;i++){const q=document.querySelector('.quiz'),t=q.querySelector('p').textContent.replace(/\\u00a0/g,' '),it=LESSONS[0].quiz.find(x=>x.q===t);[...q.querySelectorAll('.opt')].find(x=>x.textContent===it.a[i===2?1:0]).click();(__b('下一題',q)||__b('看結果',q)).click();await __w(50)}o.push(document.querySelector('.part').innerText);__b('再問一次').click();o.push(!!document.querySelector('.quiz'));const d=JSON.parse(localStorage.getItem('numerical-methods-v1'));o.push(Object.values(d.q).map(v=>v.b));return o})()`);
      t('複習：做完、答錯可再問', /3 題/.test(r[0]) && /剛才答錯的 1 題/.test(r[1]) && r[2], r); t('複習：答對的往後排', r[3].filter(v => v >= 2).length >= 1 && r[3].includes(0), r[3]);
      r = await b.ev(`(async()=>{const n=new Set();for(const s of ['差分','體積','元素','共通']){[...document.querySelectorAll('.seg label')].find(l=>l.textContent===s).click();for(let i=0;i<12;i++){__b('換一種題目').click();n.add(document.querySelector('.calc .small').textContent.trim())}}__b('看解法').click();return [n.size,document.querySelector('.calc .fb').textContent.slice(0,2)]})()`); t('練習手算涵蓋大部分課', r[0] >= 12 && r[1] === '解法', r);
      r = await b.ev(`(async()=>{const inp=document.querySelector('input[type=file]'),put=async s=>{const d=new DataTransfer();d.items.add(new File([s],'a.json',{type:'application/json'}));inp.files=d.files;inp.dispatchEvent(new Event('change'));await __w(150);return [...document.querySelectorAll('.part')].pop().innerText};const before=localStorage.getItem('numerical-methods-v1');const a=await put('{"x":1}'),same=before===localStorage.getItem('numerical-methods-v1');const c=await put(JSON.stringify({v:1,q:{'d1-q0':{b:3,d:99999,ok:true},'bad-q9':{b:1,d:1,ok:true}},c:{'d1-c0':5,'<img>':3},last:'zz'}));const d=JSON.parse(localStorage.getItem('numerical-methods-v1'));return [a,same,c,d.q['d1-q0'],d.q['bad-q9']||null,d.c]})()`);
      t('匯入：壞檔不動資料', /沒有匯入任何東西/.test(r[0]) && r[1], r); t('匯入：合併且濾掉不認得的', /合併/.test(r[2]) && r[3].b === 3 && r[4] === null && !r[5]['<img>'] && r[5]['a1-c0'] === 1, r);
      await b.go('#/terms'); await b.ev(H); r = await b.ev(`(()=>{const i=document.querySelector('.find');__set(i,'upwind');const n=document.querySelectorAll('dl.terms > div').length;__set(i,'沒有這個字');return [n,document.querySelector('.sheet > p[hidden]')===null,document.querySelectorAll('dl.terms > div').length]})()`); t('名詞搜尋', r[0] === 1 && r[1] && r[2] === 0, r);
      r = await b.ev(`(async()=>{const a=document.documentElement.dataset.theme;document.querySelector('#theme').click();const c=document.documentElement.dataset.theme;return [a,c,localStorage.getItem('numerical-methods-theme')]})()`); t('換底色會記住', r[0] !== r[1] && r[1] === r[2], r);
      await b.go('#/l/nothing'); t('亂打網址回首頁', await b.ev(`!!document.querySelector('.hero')`));
      await b.go('#/l/v2/lab'); t('可以直接連到段落', await b.ev(`Math.abs(document.querySelector('#s-lab').getBoundingClientRect().top)<200`), await b.ev(`document.querySelector('#s-lab').getBoundingClientRect().top`));
      r = await b.ev(`(()=>{document.querySelector('.skip').click();return [document.activeElement.id,location.hash]})()`); t('跳到內容不會換頁', r[0] === 'app' && r[1] === '#/l/v2/lab', r);
    }
    t('沒有程式錯誤', b.errors.length === 0, b.errors.slice(0, 5));
  } catch (e) { bad.push('測試中斷：' + e.message); }
  await b.stop();
  console.log(`${part}：${ok} 項通過，${((Date.now() - t0) / 1000).toFixed(0)} 秒`); if (bad.length) { console.log('有問題：\n' + bad.slice(0, 25).join('\n').slice(0, 5000)); process.exit(1); }
  process.exit(0);
})();
