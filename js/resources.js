/* 教材清單。課程的「延伸」欄用左邊的代號指到這裡。 */
window.RES = {
  ntu: { t: '數值分析，黃美嬌', by: '臺大開放式課程', url: 'https://ocw.aca.ntu.edu.tw/courses/110S101', lang: '中文', cost: '免費', d: '完整的上課錄影，從捨入誤差、矩陣方程講到常微分與偏微分方程。', use: '中文講解的主力。每學完這裡的一課，去看對應的一講。', u: ['fdm'] },
  aae: { t: 'Solving Fields', by: '香港理工大學 AAE Virtual Lab', url: 'https://www.polyu.edu.hk/aae/AAEVirtualLab/modules/numerical-pde/', lang: '英文', cost: '免費', d: '四頁互動實驗：棒子導熱、移動的波、有限體積、有限元素。', use: '和這個網站最接近的互動教材。想看另一種講法時打開。', u: ['fdm', 'fvm', 'fem'] },
  visualpde: { t: 'VisualPDE', by: 'visualpde.com', url: 'https://visualpde.com/', lang: '英文', cost: '免費', d: '在瀏覽器裡即時解偏微分方程，可以自己改方程和參數。', use: '建立直覺用。先看擴散和波動長什麼樣，再來學怎麼算。', u: ['fdm'] },
  barba: { t: 'CFD Python：12 steps to Navier–Stokes', by: 'Lorena Barba 團隊', url: 'https://github.com/barbagroup/CFDPython', lang: '英文', cost: '免費', d: '12 份 Jupyter 筆記本，用有限差分從一維對流一路寫到方腔流。', use: '學完第 5 課就可以開始跟著打。全部寫完，差分法就算會了。', u: ['fdm', 'fvm'] },
  lange: { t: 'Finite Difference Computing with PDEs', by: 'Langtangen、Linge，Springer', url: 'https://link.springer.com/book/10.1007/978-3-319-55456-3', lang: '英文', cost: '免費電子書', d: '開放取用的教科書，每個方法都附 Python 程式和驗證方式。', use: '當字典查。擴散看第 3 章，對流看第 4 章。', u: ['fdm'] },
  mit229: { t: '2.29 Numerical Fluid Mechanics', by: 'MIT OpenCourseWare', url: 'https://ocw.mit.edu/courses/2-29-numerical-fluid-mechanics-spring-2015/', lang: '英文', cost: '免費', d: '研究所程度的完整課程，差分、體積、網格、元素都有。', use: '第二輪再看，數學比較多。講義可以單獨讀。', u: ['fdm', 'fvm', 'fem'] },
  fm101: { t: 'Fluid Mechanics 101', by: 'Aidan Wimshurst', url: 'https://fluidmechanics101.com/', lang: '英文', cost: '影片免費，講義和課程收費', d: 'YouTube 影片，專門解釋 CFD 軟體裡每個設定背後的意思。', use: '學完體積法四課之後看，會發現每個名詞都認得。', u: ['fvm'] },
  foamy: { t: 'FOAMY Lectures', by: 'Cüneyt Sert，METU', url: 'https://users.metu.edu.tr/csert/foamyLectures/', lang: '英文', cost: '免費', d: '用開放原始碼軟體 OpenFOAM 帶你學有限體積法。', use: '想自己裝一套免費的 CFD 軟體練習時看。', u: ['fvm'] },
  versteeg: { t: 'An Introduction to Computational Fluid Dynamics', by: 'Versteeg、Malalasekera', lang: '英文', cost: '教科書，圖書館可借', d: '有限體積法最常用的入門書，例題可以手算。', use: '第 4 章擴散、第 5 章對流、第 6 章 SIMPLE，順序和這裡的第 6～9 課一樣。', u: ['fvm'] },
  patankar: { t: 'Numerical Heat Transfer and Fluid Flow', by: 'Suhas Patankar', lang: '英文', cost: '教科書，圖書館可借', d: '薄薄一本，SIMPLE 的提出者寫的，講道理多過講數學。', use: '想知道 SIMPLE 為什麼這樣設計時看。', u: ['fvm'] },
  ferziger: { t: 'Computational Methods for Fluid Dynamics', by: 'Ferziger、Perić、Street', lang: '英文', cost: '教科書，圖書館可借', d: '流體數值方法的標準參考書，差分和體積都有。', use: '讀論文遇到不懂的格式時查。', u: ['fdm', 'fvm'] },
  mich: { t: 'Introduction to Finite Element Methods', by: 'Krishna Garikipati，密西根大學', url: 'https://open.umich.edu/find/open-educational-resources/engineering/introduction-finite-element-methods', lang: '英文', cost: '免費', d: '從一維弱形式一步一步推導的錄影課。', use: '有限元素的主力課程。先做完第 10、11 課再看，會輕鬆很多。', u: ['fem'] },
  comsol: { t: 'Finite Element Method', by: 'COMSOL Multiphysics Cyclopedia', url: 'https://www.comsol.com/multiphysics/finite-element-method', lang: '英文', cost: '免費', d: '一篇長文，用圖解釋形狀函數、弱形式和誤差。', use: '花半小時看一遍，建立全貌。', u: ['fem'] },
  doit: { t: 'Finite Element Method', by: 'DoITPoMS，劍橋大學', url: 'https://www.doitpoms.ac.uk/tlplib/fem/intro.php', lang: '英文', cost: '免費', d: '短篇的分頁教材，有一維形狀函數和直接勁度法。', use: '搭配第 11 課，換一個講法再走一次組裝。', u: ['fem'] },
  fenics: { t: 'FEniCSx Tutorial', by: 'Jørgen Dokken', url: 'https://jsdokken.com/dolfinx-tutorial/', lang: '英文', cost: '免費', d: '用 Python 寫弱形式，直接解二維、三維問題。', use: '想用有限元素解自己的問題時看。', u: ['fem'] },
  bang: { t: 'deal.II 影片課程', by: 'Wolfgang Bangerth，科羅拉多州立大學', url: 'https://www.math.colostate.edu/~bangerth/videos.html', lang: '英文', cost: '免費', d: '很完整的有限元素錄影，偏數學和寫程式。', use: '要自己寫大型程式時再看。', u: ['fem'] },
  nasa: { t: 'Examining Spatial (Grid) Convergence', by: 'NASA NPARC Alliance', url: 'https://www.grc.nasa.gov/www/wind/valid/tutorial/spatconv.html', lang: '英文', cost: '免費', d: '網格收斂和 GCI 的教學頁，附完整數字例子。', use: '第 14 課的範例就來自這裡，可以對照著算。', u: ['both'] },
  celik: { t: 'Procedure for Estimation and Reporting of Uncertainty Due to Discretization', by: 'Celik 等人，2008，J. Fluids Eng.', url: 'https://doi.org/10.1115/1.2960953', lang: '英文', cost: '期刊論文，用學校網路看', d: '寫論文時 GCI 要怎麼算、怎麼報告的標準做法。', use: '要寫進報告或論文之前讀，只有幾頁。', u: ['both'] }
};
