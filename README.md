# 切格子：數值方法互動教材

用中文學有限差分、有限體積、有限元素。同一個方形管用三種方法各解一次，在瀏覽器裡現場計算，再和理論值 f·Re = 56.91 對答案。

- 15 課：1 課共通概念、差分 4 課、體積 4 課、元素 3 課、比較與應用 3 課。
- 每課有觀念、互動實驗、例題、手算（數字隨機）、觀念題、Python 程式、「說給別人聽」和延伸教材。
- 練習頁會隔 1、2、4、7、15、30 天再問觀念題。進度只存在瀏覽器，可以匯出、匯入。

網站：https://kungmengchien.uk/numerical-methods/

## 打開

純靜態網站，不用安裝或編譯。在自己的電腦上，直接點兩下 `index.html`，或在這個資料夾執行：

```
python -m http.server 8960
```

再開 http://localhost:8960 。標題字型從 Google Fonts 載入，沒有網路時會改用系統字型。

## 檔案

| 位置 | 內容 |
|---|---|
| `js/solvers.js` | 三種方法的計算核心 |
| `js/labs.js` | 每一課的互動實驗 |
| `js/lessons-*.js` | 課文、例題、手算題、觀念題、名詞 |
| `js/figures.js` | 觀念段落和例題的示意圖 |
| `js/resources.js` | 教材清單 |
| `js/ui.js`、`js/app.js` | 畫面零件；換頁、題目、進度 |
| `python/` | 可以單獨執行的程式，只需要 numpy |
| `vendor/katex/` | 數學式排版（KaTeX，MIT 授權） |

改課文就改 `js/lessons-*.js`。觀念題的第一個選項是正確答案，顯示時會自動打散；四個選項的長度要接近，不然會猜得到（`test-content.js` 會檢查）。「試試看」每一題的第三項是一鍵設定：`{ 按鈕文字: [[控制項標籤, 值], '要按的按鈕'] }`，標籤要和 `labs.js` 裡的一樣（`test-browser.js labs` 會檢查）。例題寫在 `ex`：`q` 是題目，`steps` 是一步一步的 `[小標, 內容]`；數字要能用求解器重算，並加進 `test-facts.js`。改過 `python/` 之後要執行 `node tools/bundle-python.js`。

顏色：`--fdm`、`--fvm`、`--fem` 只代表三種方法。同一課裡要比較不同做法，用 `--c1`、`--c2`、`--c3`；中央差分固定用 `--c1`（`test-browser.js labs` 會檢查有沒有借用別的方法的顏色）。

改過 `css/` 或 `js/` 之後，把 `index.html` 裡的 `?v=` 都換成新的日期，看過網站的人才不會拿到新舊混在一起的檔案。

## 測試

需要 Node.js 22 以上；`test-browser.js` 另外需要 Chrome 或 Edge。

```
node tests/test-solvers.js      計算核心和理論解比對
node tests/test-content.js      數學式、題目格式
node tests/test-facts.js        課文裡的數字、手算題答案
node tests/test-browser.js labs     操作每個實驗（另有 flow、pages-pc、pages-pad、pages-phone）
node tools/bundle-python.js --check
```
