const screens = [...document.querySelectorAll('.screen')];
const modeCards = [...document.querySelectorAll('.mode-card')];
const confirmButton = document.querySelector('[data-action="confirm-mode"]');
const toast = document.querySelector('#toast');
const lessonContent = document.querySelector('#lesson-content');
let selectedMode = 'tutorial';
let toastTimer;
let lessonStage = 0;
let demoPlayed = false;
let hiddenDemoPlayed = false;
let demoFrame = 0;
let demoTimer;
let selectedConnection = null;
let lessonWeights = { two: {}, hidden: {} };
let quizAnswer = null;
let activeChapter = 1;
const completedChapters = new Set();
let chapterState = {};
const chapterInfo = {
  2: { title: '卷積核', intro: '卷積核會在圖片上移動，逐格計算，找出特定特徵。這次請你調整 3×3 卷積核，讓它辨認橫線。', demo: '小鈴示範：讓卷積核的中排對準橫線，輸出就會對橫線有較強反應。', icon: '▦' },
  3: { title: 'Activation 裝備', intro: 'Activation Function 會轉換神經元的輸出，讓網路能處理不同任務。依照情境選用 ReLU、Sigmoid 或 Softmax。', demo: '小鈴示範：ReLU 適合保留正值並壓掉負值；Sigmoid 表示二元機率；Softmax 比較多個類別的機率。', icon: '◉' },
  4: { title: '特徵拼圖', intro: 'CNN 會由簡單線條逐漸組成物體部件，再辨認完整物體。把每張特徵卡分配到合適的 Layer。', demo: '小鈴示範：邊緣和線條放淺層，物體部件放中層，完整物體放深層。可以拖曳，也可以先點卡片再點 Layer。', icon: '◫' },
  5: { title: 'Layer 順序', intro: 'CNN 的各種 Layer 會依序處理圖片。把卷積、ReLU、池化和 Softmax 排成正確的流程。', demo: '小鈴示範：先用卷積擷取特徵，再經 ReLU 活化，接著池化整理特徵，最後由 Softmax 輸出分類機率。', icon: '⇄' },
  6: { title: '實戰演練', intro: '把前面學到的操作串起來，提交辨認、查看提示、修正並比較結果，也可以暫停任務。', demo: '小鈴示範：先提交目前辨認，查看回饋後調整選擇；提示可以隨時查看，暫停時任務不會前進。', icon: '⚡' },
};

const lessonTasks = {
  two: {
    title: '小關 1 · 兩層網路',
    description: '調整輸入層到輸出層的連線，讓同一組權重通過兩組輸入測試。',
    layers: [['x₁', 'x₂'], ['y₁', 'y₂']],
    layerNames: ['輸入層', '輸出層'],
    edges: [
      { id: 'x1-y1', from: 'x₁', to: 'y₁', fromId: 'x1', toId: 'y1' },
      { id: 'x2-y1', from: 'x₂', to: 'y₁', fromId: 'x2', toId: 'y1' },
      { id: 'x1-y2', from: 'x₁', to: 'y₂', fromId: 'x1', toId: 'y2' },
      { id: 'x2-y2', from: 'x₂', to: 'y₂', fromId: 'x2', toId: 'y2' },
    ],
    cases: [
      { name: '輸入組 A', values: { x1: 1, x2: 1 }, targets: { y1: 3, y2: 4 } },
      { name: '輸入組 B', values: { x1: 2, x2: 1 }, targets: { y1: 5, y2: 7 } },
    ],
    outputs: ['y1', 'y2'],
    formulaNodes: ['y1', 'y2'],
  },
  hidden: {
    title: '小關 2 · 加入隱藏層',
    description: '多一個隱藏 Layer！這次只設定輸出神經元的目標，找出能讓兩組輸入都通過的權重。',
    layers: [['x₁', 'x₂'], ['h₁', 'h₂'], ['y']],
    layerNames: ['輸入層', '隱藏層', '輸出層'],
    edges: [
      { id: 'x1-h1', from: 'x₁', to: 'h₁', fromId: 'x1', toId: 'h1' },
      { id: 'x2-h1', from: 'x₂', to: 'h₁', fromId: 'x2', toId: 'h1' },
      { id: 'x1-h2', from: 'x₁', to: 'h₂', fromId: 'x1', toId: 'h2' },
      { id: 'x2-h2', from: 'x₂', to: 'h₂', fromId: 'x2', toId: 'h2' },
      { id: 'h1-y', from: 'h₁', to: 'y', fromId: 'h1', toId: 'y' },
      { id: 'h2-y', from: 'h₂', to: 'y', fromId: 'h2', toId: 'y' },
    ],
    cases: [
      { name: '輸入組 A', values: { x1: 1, x2: 1 }, targets: { y: 4 } },
      { name: '輸入組 B', values: { x1: 2, x2: 1 }, targets: { y: 7 } },
    ],
    outputs: ['y'],
    formulaNodes: ['h1', 'h2', 'y'],
  },
};

function showScreen(id) {
  screens.forEach((screen) => {
    const active = screen.id === id;
    screen.hidden = !active;
    screen.classList.toggle('active', active);
  });
  document.querySelector('#main').focus({ preventScroll: true });
  window.scrollTo({ top: 0 });
}

function startChapterOne() {
  activeChapter = 1;
  document.querySelector('#lesson-title').textContent = '神經網路與 Layer';
  document.querySelector('.lesson-title-wrap .eyebrow').textContent = '新手教學 · 第 1 章';
  lessonStage = 0;
  demoPlayed = false;
  hiddenDemoPlayed = false;
  demoFrame = 0;
  lessonWeights = { two: {}, hidden: {} };
  quizAnswer = null;
  selectedConnection = null;
  renderLesson();
  showScreen('chapter-one');
}

function startChapter(chapter) {
  activeChapter = Number(chapter);
  lessonStage = 0;
  chapterState = {
    demo: false, kernel: Array(9).fill(0), activationStep: 0, assignments: {},
    order: ['池化', '卷積', 'Softmax', 'ReLU'], prediction: '', submitted: false,
    previousPrediction: '', paused: false, comparison: '',
  };
  document.querySelector('#lesson-title').textContent = chapterInfo[activeChapter].title;
  document.querySelector('.lesson-title-wrap .eyebrow').textContent = `新手教學 · 第 ${activeChapter} 章`;
  renderLesson();
  showScreen('chapter-one');
}

function setLessonMarkup(markup) {
  const focused = document.activeElement;
  const restoreFocus = lessonContent.contains(focused);
  lessonContent.innerHTML = markup;
  if (!restoreFocus) return;

  const controls = [...lessonContent.querySelectorAll('button:not(:disabled), select, input')];
  const matchingControl = controls.find((control) => {
    if (focused.hasAttribute('data-move')) {
      return control.getAttribute('aria-label') === focused.getAttribute('aria-label');
    }
    return Object.keys(focused.dataset).length > 0
      && Object.entries(focused.dataset).every(([key, value]) => control.dataset[key] === value);
  });

  if (matchingControl && !['lesson-next', 'lesson-prev'].includes(focused.dataset.action)) {
    matchingControl.focus({ preventScroll: true });
    return;
  }

  const heading = lessonContent.querySelector('h2');
  heading.tabIndex = -1;
  heading.focus();
}

function updateLessonProgress(total) {
  const complete = lessonStage >= total;
  const step = complete ? total : lessonStage + 1;
  document.querySelector('#step-count').textContent = complete ? '章節完成' : `第 ${step} / ${total} 步`;
  const progress = document.querySelector('#lesson-progress');
  progress.max = total;
  progress.value = step;
}


function renderLesson() {
  if (activeChapter > 1) {
    renderOtherChapter();
    return;
  }
  updateLessonProgress(6);
  if (lessonStage === 0) {
    setLessonMarkup(`<div class="lesson-intro lesson-panel"><div class="lesson-illustration" aria-hidden="true"><div class="neuron-orbit"><span>✳</span></div><span class="intro-caption">NEURAL NETWORK / LAYER 01</span></div><div class="lesson-copy"><span class="lesson-kicker">任務簡報</span><h2>神經網路，<br>從一條連線開始。</h2><p>神經網路由一層一層的神經元組成。每個神經元接收上一層的訊號，再透過連線上的<strong>權重</strong>調整訊號大小，傳給下一層。</p><div class="concept-chips"><span>Neuron 神經元</span><span>Layer 層</span><span>Weight 權重</span></div><button class="weight-tip-trigger" data-action="weight-tip" type="button"><span aria-hidden="true">ⓘ</span> 真實模型如何調整 Weight？</button><dialog class="weight-tip-dialog" aria-labelledby="weight-tip-title"><form method="dialog"><button class="tip-close" aria-label="關閉提示">×</button></form><span class="lesson-kicker">補充小知識</span><h3 id="weight-tip-title">真實模型會自己學習權重</h3><p>訓練時，模型會用 <strong>Loss Function（損失函數）</strong>衡量預測誤差，再由訓練程序（例如最佳化器）根據誤差逐步更新權重，讓預測變得更準確。</p><p>這裡讓你親手調整，是為了觀察權重如何改變訊號與輸出。</p><form method="dialog"><button class="button button-primary" type="submit">知道了</button></form></dialog><div class="lesson-callout"><span>小鈴</span><p>「先看我示範，再換你來調整！這一章不使用 Activation Function，我們先專心看懂連線和權重。」</p></div><button class="button button-primary" data-action="lesson-next" type="button">開始示範 <span>→</span></button></div></div>`);
    return;
  }
  if (lessonStage === 1) {
    setLessonMarkup(`<div class="lesson-panel demo-panel"><div class="lesson-section-heading"><div><span class="lesson-kicker">小鈴示範 · 2 → 2</span><h2>權重會改變訊號的大小</h2><p>看看輸入如何乘上權重，再加總成輸出。</p></div><span class="demo-badge">${demoPlayed ? '示範完成' : demoFrame ? '示範播放中' : '可重播'}</span></div><div class="demo-network"><div class="demo-layer"><small>輸入層</small><span class="demo-node ${demoFrame >= 1 ? 'node-lit' : ''}">x₁ <i>1</i></span><span class="demo-node ${demoFrame >= 1 ? 'node-lit' : ''}">x₂ <i>1</i></span></div><div class="demo-connections"><span class="demo-weight ${demoFrame >= 2 ? 'weight-lit' : ''}">× 2</span><span class="demo-weight ${demoFrame >= 2 ? 'weight-lit' : ''}">× 1</span></div><div class="demo-layer"><small>輸出層</small><span class="demo-node output-node ${demoFrame >= 3 ? 'node-lit' : ''}">y₁ <i>${demoFrame >= 3 ? '3' : '?'}</i></span><span class="demo-node output-node ${demoFrame >= 3 ? 'node-lit' : ''}">y₂ <i>${demoFrame >= 3 ? '4' : '?'}</i></span></div></div><div class="demo-equation ${demoFrame >= 3 ? 'equation-lit' : ''}"><span>y₁</span> = (1 × 2) + (1 × 1) = <b>${demoFrame >= 3 ? '3' : '?'}</b><span class="equation-divider"></span><span>y₂</span> = (1 × 3) + (1 × 1) = <b>${demoFrame >= 3 ? '4' : '?'}</b></div><div class="demo-controls"><button class="button button-secondary" data-action="play-demo" type="button">${demoPlayed ? '↻ 重播示範' : demoFrame ? '示範播放中…' : '▶ 播放示範'}</button><span>訊號 × 權重，再把所有連線加總</span></div><div class="lesson-nav"><button class="button button-secondary" data-action="lesson-prev" type="button">上一步</button><button class="button button-primary" data-action="lesson-next" type="button" ${demoPlayed ? '' : 'disabled'}>換你試試 <span>→</span></button></div></div>`);
    return;
  }
  if (lessonStage === 2 || lessonStage === 4) {
    renderTaskLesson(lessonStage === 2 ? 'two' : 'hidden');
    return;
  }
  if (lessonStage === 3) {
    setLessonMarkup(`<div class="lesson-panel hidden-demo-panel"><span class="lesson-kicker">小鈴示範 · 2 → 2 → 1</span><h2>多一層，訊號就多一站。</h2><p>先由輸入層計算隱藏層的 activation，再把它們傳給輸出層。這章仍不使用 Activation Function。</p><div class="hidden-demo-network"><div class="hidden-demo-layer"><small>輸入</small><span>x₁ <b>1 / 2</b></span><span>x₂ <b>1 / 1</b></span></div><span class="layer-arrow">→</span><div class="hidden-demo-layer"><small>隱藏層</small><span>h₁ <b class="${hiddenDemoPlayed ? 'demo-revealed' : ''}">${hiddenDemoPlayed ? '3 / 5' : '?'}</b></span><span>h₂ <b class="${hiddenDemoPlayed ? 'demo-revealed' : ''}">${hiddenDemoPlayed ? '1 / 2' : '?'}</b></span></div><span class="layer-arrow">→</span><div class="hidden-demo-layer"><small>輸出</small><span>y <b class="${hiddenDemoPlayed ? 'demo-revealed' : ''}">${hiddenDemoPlayed ? '4 / 7' : '?'}</b></span></div></div><div class="hidden-demo-equation">A：h₁ = 1×2 + 1×1 = 3；h₂ = 1×1 + 1×0 = 1；y = 3 + 1 = 4<br>B：h₁ = 2×2 + 1×1 = 5；h₂ = 2×1 + 1×0 = 2；y = 5 + 2 = 7</div><div class="lesson-nav"><button class="button button-secondary" data-action="lesson-prev" type="button">上一步</button><button class="button button-secondary" data-action="hidden-demo" type="button">${hiddenDemoPlayed ? '重新播放示範 ↻' : '播放隱藏層示範 ▶'}</button><button class="button button-primary" data-action="lesson-next" type="button" ${hiddenDemoPlayed ? '' : 'disabled'}>換你操作 <span>→</span></button></div></div>`);
    return;
  }
  if (lessonStage === 5) {
    const answerIsCorrect = quizAnswer === 'weighted-sum';
    setLessonMarkup(`<div class="lesson-panel quiz-panel"><span class="lesson-kicker">最後確認 · 小測驗</span><h2>Activation（活化值）代表什麼？</h2><p>它是神經元傳給下一層的輸出訊號。本章不套用 Activation Function，所以輸出就是輸入乘上權重後的總和。</p><div class="quiz-options"><button class="quiz-option ${quizAnswer === 'weighted-sum' ? 'correct' : ''}" type="button" data-answer="weighted-sum"><span>A</span>神經元傳給下一層的輸出訊號</button><button class="quiz-option ${quizAnswer === 'weights-only' ? 'wrong' : ''}" type="button" data-answer="weights-only"><span>B</span>所有連線權重直接相加的結果</button><button class="quiz-option ${quizAnswer === 'layer-count' ? 'wrong' : ''}" type="button" data-answer="layer-count"><span>C</span>這個網路裡 Layer 的數量</button></div>${quizAnswer ? `<div class="quiz-feedback ${answerIsCorrect ? 'feedback-correct' : 'feedback-wrong'}">${answerIsCorrect ? '答對了！' : '再想一想。'} ${answerIsCorrect ? 'Activation 是神經元輸出的訊號；本章的輸出由加權總和計算，後續章節再加入 Activation Function。' : '提示：想想神經元計算後，會把什麼傳給下一層。'}</div>` : '<p class="quiz-hint">可以重複作答，答錯不算失敗。</p>'}<div class="lesson-nav"><button class="button button-secondary" data-action="lesson-prev" type="button">上一步</button><button class="button button-primary" data-action="lesson-next" type="button" ${answerIsCorrect ? '' : 'disabled'}>完成章節 <span>→</span></button></div></div>`);
    return;
  }
  setLessonMarkup(`<div class="lesson-panel lesson-complete"><div class="complete-orb" aria-hidden="true">✓</div><span class="lesson-kicker">維修訓練完成</span><h2>第一層基礎，<br>已經修復。</h2><p>你已經認識 Neuron、Layer 與權重，也讓兩組輸入通過了神經網路。</p><div class="complete-summary"><span>✓ 神經元與 Layer</span><span>✓ 連線與權重</span><span>✓ 2 → 2 → 1 隱藏層網路</span></div><div class="lesson-nav"><button class="button button-secondary" data-action="leave-chapter" type="button">回到章節列表</button><button class="button button-primary" data-action="back-modes" type="button">返回模式選擇</button></div></div>`);
}

function renderOtherChapter() {
  const info = chapterInfo[activeChapter];
  updateLessonProgress(3);
  if (lessonStage === 0) {
    setLessonMarkup(`<div class="lesson-panel other-intro"><div class="complete-orb" aria-hidden="true">${info.icon}</div><span class="lesson-kicker">任務簡報 · 第 ${activeChapter} 章</span><h2>${info.title}</h2><p>${info.intro}</p><div class="lesson-callout"><span>小鈴</span><p>「先看我示範，接著換你操作。這裡答錯不會失敗，提示也可以一直使用。」</p></div><button class="button button-primary" data-action="lesson-next" type="button">開始示範 <span>→</span></button></div>`);
    return;
  }
  if (lessonStage === 1) {
    setLessonMarkup(`<div class="lesson-panel other-intro"><span class="lesson-kicker">小鈴示範</span><h2>${info.title}：先看一次</h2><p>${info.demo}</p><div class="demo-example">${renderOtherDemo()}</div><div class="lesson-nav"><button class="button button-secondary" data-action="lesson-prev" type="button">上一步</button><button class="button button-primary" data-action="other-demo-confirm" type="button">我看懂了，開始操作 <span>→</span></button></div></div>`);
    return;
  }
  if (lessonStage === 2) {
    renderOtherTask();
    return;
  }
  setLessonMarkup(`<div class="lesson-panel lesson-complete"><div class="complete-orb" aria-hidden="true">✓</div><span class="lesson-kicker">第 ${activeChapter} 章完成</span><h2>${info.title}<br>訓練完成。</h2><p>${activeChapter < 6 ? '小鈴已記錄你完成這個章節。下一章現在已解鎖。' : '六個新手教學章節都完成了！你已經可以進入簡單模式開始維修 CNN。'}</p><div class="lesson-nav"><button class="button button-secondary" data-action="leave-chapter" type="button">回到章節列表</button>${activeChapter < 6 ? '<button class="button button-primary" data-action="next-chapter" type="button">繼續下一章 <span>→</span></button>' : '<button class="button button-primary" data-action="open-easy" type="button">進入簡單模式 →</button>'}</div></div>`);
}

function renderOtherDemo() {
  if (activeChapter === 2) return '<div class="conv-demo"><div class="sample-image"><small>輸入圖片</small><span>·····</span><span>·····</span><span class="sample-line">━━━━━</span><span>·····</span><span>·····</span></div><span class="layer-arrow">→</span><div><small>3×3 卷積核</small><div class="kernel-preview">－　－　－<br>＋　＋　＋<br>－　－　－</div></div><span class="layer-arrow">→</span><div class="feature-response"><small>Feature Map</small><b>＋3</b><small>橫線反應</small></div></div><p>卷積核逐格滑過圖片；中央橫排對準橫線時，計算出較強的反應。</p>';
  if (activeChapter === 3) return '<div class="concept-chips"><span>負值 → ReLU</span><span>二元機率 → Sigmoid</span><span>多類別 → Softmax</span></div>';
  if (activeChapter === 4) return '<div class="concept-chips"><span>線條 → 淺層</span><span>部件 → 中層</span><span>完整物體 → 深層</span></div>';
  if (activeChapter === 5) return '<div class="concept-chips"><span>卷積</span><span>→ ReLU</span><span>→ 池化</span><span>→ Softmax</span></div>';
  return '<div class="concept-chips"><span>提交辨認</span><span>提示</span><span>修正與比較</span><span>暫停</span></div>';
}

function renderOtherTask() {
  if (activeChapter === 2) {
    const cells = chapterState.kernel.map((value, index) => `<button type="button" class="kernel-cell ${value ? 'kernel-on' : ''}" data-kernel-cell="${index}" aria-label="第 ${Math.floor(index / 3) + 1} 列第 ${index % 3 + 1} 欄，權重 ${value}">${value > 0 ? '+1' : value < 0 ? '−1' : '0'}</button>`).join('');
    const response = chapterState.kernel[3] + chapterState.kernel[4] + chapterState.kernel[5];
    setLessonMarkup(`<div class="lesson-panel other-task"><span class="lesson-kicker">調整卷積核 · 找出橫線</span><h2>把中排設為 1，其餘設為 0。</h2><p>點一下格子可在 0、1、−1 間切換。下方顯示卷積核對橫線影像區塊的即時反應。</p><div class="kernel-grid">${cells}</div><div class="kernel-response">橫線區塊反應 <b>${response}</b> <small>目標：＋3</small></div><div id="other-feedback" class="hint-message" role="status" hidden></div><div class="lesson-nav"><button class="button button-secondary" data-action="other-hint" type="button">? 提示</button><button class="button button-primary" data-action="check-kernel" type="button">檢查卷積核 <span>→</span></button></div></div>`);
  } else if (activeChapter === 3) {
    const questions = [
      ['輸出有正有負，只保留正值', ['ReLU', 'Sigmoid', 'Softmax'], 'ReLU'],
      ['判斷圖片是否包含某個特徵（二元機率）', ['ReLU', 'Sigmoid', 'Softmax'], 'Sigmoid'],
      ['在貓、狗、鳥等多個類別間分配機率', ['ReLU', 'Sigmoid', 'Softmax'], 'Softmax'],
    ];
    const question = questions[chapterState.activationStep];
    setLessonMarkup(`<div class="lesson-panel other-task"><span class="lesson-kicker">Activation 裝備 · 情境 ${chapterState.activationStep + 1} / 3</span><h2>${question[0]}</h2><p>選擇適合這個情境的 Activation Function。</p><div class="activation-options">${question[1].map((item) => `<button class="quiz-option" type="button" data-activation="${item}">${item}</button>`).join('')}</div><div id="other-feedback" class="hint-message" role="status" hidden></div><div class="lesson-nav"><button class="button button-secondary" data-action="other-hint" type="button">? 提示</button></div></div>`);
  } else if (activeChapter === 4) {
    const cards = [['edge', '線條與邊緣', '淺層'], ['part', '輪子等物體部件', '中層'], ['object', '完整汽車', '深層']];
    const assignments = chapterState.assignments;
    const cardMarkup = cards.map(([id, name, target]) => `<button type="button" draggable="true" class="feature-card ${chapterState.selectedFeature === id ? 'feature-selected' : ''}" aria-pressed="${chapterState.selectedFeature === id}" data-feature="${id}">${name}<small>${assignments[id] ? `已放入${assignments[id]}` : '點選或拖曳'}</small></button>`).join('');
    const layers = ['淺層', '中層', '深層'].map((layer) => `<button class="feature-layer" type="button" data-feature-layer="${layer}"><b>${layer}</b><small>${cards.filter(([id]) => assignments[id] === layer).map(([, name]) => name).join('、') || '將特徵放在這裡'}</small></button>`).join('');
    setLessonMarkup(`<div class="lesson-panel other-task"><span class="lesson-kicker">特徵拼圖</span><h2>把特徵放到合適的 Layer。</h2><p>可拖曳卡片，或先點卡片再點 Layer。</p><div class="feature-cards">${cardMarkup}</div><div class="feature-layers">${layers}</div><div id="other-feedback" class="hint-message" role="status" hidden></div><div class="lesson-nav"><button class="button button-secondary" data-action="other-hint" type="button">? 提示</button><button class="button button-primary" data-action="check-features" type="button">檢查拼圖 <span>→</span></button></div></div>`);
  } else if (activeChapter === 5) {
    const order = chapterState.order;
    setLessonMarkup(`<div class="lesson-panel other-task"><span class="lesson-kicker">Layer 順序</span><h2>排好 CNN 的處理流程。</h2><p>使用上下按鈕調整順序，再檢查答案。</p><ol class="order-list">${order.map((name, index) => `<li><span>${index + 1}. ${name}</span><span><button type="button" data-move="${index}" data-direction="-1" ${index === 0 ? 'disabled' : ''} aria-label="${name} 上移">↑</button><button type="button" data-move="${index}" data-direction="1" ${index === order.length - 1 ? 'disabled' : ''} aria-label="${name} 下移">↓</button></span></li>`).join('')}</ol><div id="other-feedback" class="hint-message" role="status" hidden></div><div class="lesson-nav"><button class="button button-secondary" data-action="other-hint" type="button">? 提示</button><button class="button button-primary" data-action="check-order" type="button">檢查順序 <span>→</span></button></div></div>`);
  } else {
    const paused = chapterState.paused;
    setLessonMarkup(`<div class="lesson-panel other-task"><span class="lesson-kicker">實戰演練 · 綜合任務</span><h2>修好 AI 的圖片辨識</h2><p>任務圖片：一隻貓。選出 AI 的辨認結果並提交；可以查看提示、重試、比較或暫停。</p>${paused ? '<div class="task-status">任務已暫停。按「繼續」恢復操作。</div>' : `<div class="activation-options"><button class="quiz-option ${chapterState.prediction === '貓' ? 'correct' : ''}" type="button" aria-pressed="${chapterState.prediction === '貓'}" data-prediction="貓">貓</button><button class="quiz-option ${chapterState.prediction === '狗' ? 'correct' : ''}" type="button" aria-pressed="${chapterState.prediction === '狗'}" data-prediction="狗">狗</button></div>`}<div class="task-status">${chapterState.submitted ? chapterState.prediction === '貓' ? '辨認正確，AI 已修復！' : '辨認錯誤，可以調整後重試。' : '尚未提交辨認。'}</div><div id="other-feedback" class="hint-message" role="status" ${chapterState.comparison ? '' : 'hidden'}>${chapterState.comparison}</div><div class="lesson-nav">${paused ? '<button class="button button-secondary" data-action="resume-mini" type="button">繼續</button>' : `<button class="button button-secondary" data-action="other-hint" type="button">? 提示</button><button class="button button-secondary" data-action="pause-mini" type="button">暫停</button>${chapterState.submitted ? '<button class="button button-secondary" data-action="compare-mini" type="button">比較結果</button><button class="button button-secondary" data-action="retry-mini" type="button">重試</button>' : '<button class="button button-primary" data-action="submit-mini" type="button">提交辨認 →</button>'}`}</div></div>`);
  }
}

function finishOtherTask() {
  markChapterComplete(activeChapter);
  lessonStage = 3;
  renderLesson();
}

function showOtherFeedback(message) {
  const feedback = document.querySelector('#other-feedback');
  if (feedback) {
    feedback.hidden = false;
    feedback.textContent = message;
  } else showToast(message);
}

function showOtherHint() {
  const hints = {
    2: '橫線在 3×3 中央那一列。只讓中間三格為 1，其餘格設為 0。',
    3: ['ReLU 抑制負值', 'Sigmoid 常用於二元機率', 'Softmax 將多類別分數轉成機率分布'][chapterState.activationStep],
    4: '由簡單到複雜：線條在淺層，部件在中層，完整物體在深層。',
    5: '流程是：卷積 → ReLU → 池化 → Softmax。',
    6: '提示：圖片裡的動物有尖耳、鬍鬚和貓的臉型。',
  };
  showOtherFeedback(hints[activeChapter]);
}

function assignFeature(layer) {
  if (!chapterState.selectedFeature) {
    showOtherFeedback('先選一張特徵卡，再選擇要放入的 Layer。');
    return;
  }
  chapterState.assignments[chapterState.selectedFeature] = layer;
  chapterState.selectedFeature = null;
  renderOtherTask();
}

lessonContent.addEventListener('dragstart', (event) => {
  const card = event.target.closest('[data-feature]');
  if (card) event.dataTransfer.setData('text/plain', card.dataset.feature);
});

lessonContent.addEventListener('dragover', (event) => {
  if (event.target.closest('[data-feature-layer]')) event.preventDefault();
});

lessonContent.addEventListener('drop', (event) => {
  const layer = event.target.closest('[data-feature-layer]');
  if (!layer) return;
  event.preventDefault();
  const feature = event.dataTransfer.getData('text/plain');
  if (feature) {
    chapterState.selectedFeature = feature;
    assignFeature(layer.dataset.featureLayer);
  }
});

function renderTaskLesson(taskKey, preserveSlider = false) {
  const task = lessonTasks[taskKey];
  const weights = lessonWeights[taskKey];
  if (!selectedConnection || !task.edges.some((edge) => edge.id === selectedConnection)) selectedConnection = task.edges[0].id;
  const currentEdge = task.edges.find((edge) => edge.id === selectedConnection);
  const currentWeight = weights[currentEdge.id] ?? 0;
  const allConnections = task.edges.map((edge) => `<button type="button" class="connection-row ${edge.id === currentEdge.id ? 'connection-active' : ''}" aria-pressed="${edge.id === currentEdge.id}" data-select-edge="${edge.id}"><span>${edge.from} → ${edge.to}</span><b>${formatWeight(weights[edge.id])}</b></button>`).join('');
  const layerDiagram = task.layers.map((layer, index) => `<div class="network-layer"><small>${task.layerNames[index]}</small>${layer.map((node) => `<span class="network-neuron ${node === currentEdge.from || node === currentEdge.to ? 'neuron-active' : ''}">${node}</span>`).join('')}</div>${index < task.layers.length - 1 ? '<span class="layer-arrow">→</span>' : ''}`).join('');
  const outputs = task.formulaNodes.map((output) => {
    const incoming = task.edges.filter((edge) => edge.toId === output);
    return `<article class="output-formula"><h4>輸出 ${labelFor(output)}</h4>${task.cases.map((testCase) => {
      const parts = incoming.map((edge) => {
        const activation = valueForNode(task, weights, testCase, edge.fromId);
        const weight = weights[edge.id] ?? 0;
        const active = edge.id === currentEdge.id;
        return `<span class="formula-part ${active ? 'formula-highlight' : ''}" title="${edge.from} 的 activation × 權重">${formatNumber(activation)} × ${formatNumber(weight)}</span>`;
      });
      const result = outputValue(task, weights, testCase, output);
      const target = testCase.targets[output];
      return `<div class="formula-case"><span class="case-label">${testCase.name}</span><div class="formula-line">${labelFor(output)} = ${parts.join(' + ')} <b>= ${formatNumber(result)}</b>${target === undefined ? '' : `<span class="target-value">目標 ${target}</span>`}</div></div>`;
    }).join('')}</article>`;
  }).join('');
  const success = taskIsSolved(task, weights);
  const markup = `<div class="lesson-panel task-panel"><div class="lesson-section-heading"><div><span class="lesson-kicker">${task.title}</span><h2>${taskKey === 'two' ? '一套權重，通過兩組測試。' : '隱藏層也會接力傳遞訊號。'}</h2><p>${task.description}</p></div><button type="button" class="hint-button" data-action="lesson-hint">? 提示</button></div><div class="task-workspace"><div class="network-visual"><div class="network-visual-head"><span>神經網路結構</span><small>選擇連線後調整權重</small></div><div class="network-layers">${layerDiagram}</div><div class="connection-title">連線清單 <small>（未設定的連線以 0 計算）</small></div><div class="connection-list">${allConnections}</div></div><div class="weight-panel"><div class="selected-edge-label">目前調整</div><h3>${currentEdge.from} <span>→</span> ${currentEdge.to}</h3><p>權重會放大、縮小或反轉傳入的訊號。</p><div class="mobile-edge-select"><label for="edge-select">選擇連線</label><select id="edge-select" data-edge-select>${task.edges.map((edge) => `<option value="${edge.id}" ${edge.id === currentEdge.id ? 'selected' : ''}>${edge.from} → ${edge.to}</option>`).join('')}</select></div><div class="weight-readout">${formatWeight(currentWeight)}</div><input class="weight-slider" type="range" min="-5" max="5" step="0.1" value="${currentWeight}" aria-label="連線權重" data-weight-slider><div class="range-labels"><span>−5</span><span>0</span><span>+5</span></div><div class="target-note">目標容許誤差 <b>± 0.1</b></div></div></div><div class="formula-board"><div class="formula-heading"><span>即時算式</span><small>每個 Layer 輸出＝傳入 activation × 權重的總和</small></div>${outputs}</div><div class="task-status ${success ? 'task-solved' : ''}" role="status">${success ? '✓ 兩組輸入都達成目標！可以繼續。' : '調整權重，讓所有目標值都在 ±0.1 以內。'}</div><div id="hint-message" class="hint-message" role="status" hidden></div><div class="lesson-nav"><button class="button button-secondary" data-action="lesson-prev" type="button">上一步</button><button class="button button-primary" data-action="submit-task" type="button">${success ? '繼續下一步' : '檢查結果'} <span>→</span></button></div></div>`;
  if (!preserveSlider) {
    setLessonMarkup(markup);
    return;
  }
  const updated = document.createElement('div');
  updated.innerHTML = markup;
  ['.network-layers', '.connection-list', '.formula-board', '.task-status', '.lesson-nav'].forEach((selector) => {
    lessonContent.querySelector(selector)?.replaceWith(updated.querySelector(selector));
  });
  lessonContent.querySelector('.weight-readout').textContent = formatWeight(currentWeight);
}

function labelFor(node) {
  return ({ x1: 'x₁', x2: 'x₂', h1: 'h₁', h2: 'h₂', y1: 'y₁', y2: 'y₂', y: 'y' })[node] || node;
}

function formatNumber(number) {
  return Number.isInteger(number) ? String(number) : number.toFixed(1);
}

function formatWeight(number) {
  if (number === undefined || number === null) return '未設定';
  return `${number > 0 ? '+' : ''}${Number(number).toFixed(1)}`;
}

function valueForNode(task, weights, testCase, node) {
  if (Object.hasOwn(testCase.values, node)) return testCase.values[node];
  const incoming = task.edges.filter((edge) => edge.toId === node);
  return incoming.reduce((sum, edge) => sum + valueForNode(task, weights, testCase, edge.fromId) * (weights[edge.id] ?? 0), 0);
}

function outputValue(task, weights, testCase, output) {
  return valueForNode(task, weights, testCase, output);
}

function taskIsSolved(task, weights) {
  return task.cases.every((testCase) => task.outputs.every((output) => Math.abs(outputValue(task, weights, testCase, output) - testCase.targets[output]) <= 0.1));
}

function updateWeight(value) {
  const taskKey = lessonStage === 2 ? 'two' : 'hidden';
  lessonWeights[taskKey][selectedConnection] = Number(value);
  renderTaskLesson(taskKey, true);
}

function playDemo() {
  if (demoTimer) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    demoPlayed = true;
    demoFrame = 3;
    renderLesson();
    return;
  }
  demoPlayed = false;
  demoFrame = 0;
  renderLesson();
  let frame = 0;
  demoTimer = window.setInterval(() => {
    frame += 1;
    demoFrame = frame;
    if (frame >= 3) {
      window.clearInterval(demoTimer);
      demoTimer = null;
      demoPlayed = true;
    }
    renderLesson();
  }, 850);
}

function nextLessonStep() {
  if (lessonStage === 1 && !demoPlayed) return;
  if (lessonStage === 3 && !hiddenDemoPlayed) return;
  if (lessonStage === 5 && quizAnswer !== 'weighted-sum') return;
  if (lessonStage === 5) {
    markChapterComplete(1);
  }
  lessonStage = Math.min(lessonStage + 1, 6);
  renderLesson();
}

function markChapterComplete(chapter) {
  completedChapters.add(chapter);
  document.querySelectorAll('[data-chapter]').forEach((button) => {
    const number = Number(button.dataset.chapter);
    const unlocked = number === 2 || completedChapters.has(number - 1);
    button.disabled = !unlocked;
    const status = button.querySelector('.chapter-state');
    status.textContent = completedChapters.has(number)
      ? '已完成 · 重玩 ↻'
      : unlocked ? '開始學習 →' : `完成第 ${number - 1} 章解鎖`;
  });
  document.querySelectorAll('[data-action="start-chapter-one"] .chapter-state').forEach((status) => { status.textContent = completedChapters.has(1) ? '已完成 · 重玩 ↻' : '開始學習 →'; });
}

function previousLessonStep() {
  if (lessonStage > 0) lessonStage -= 1;
  renderLesson();
}

function submitTask() {
  const taskKey = lessonStage === 2 ? 'two' : 'hidden';
  const task = lessonTasks[taskKey];
  const weights = lessonWeights[taskKey];
  const missing = task.edges.filter((edge) => weights[edge.id] === undefined);
  if (!missing.length && taskIsSolved(task, weights)) {
    lessonStage += 1;
    renderLesson();
    return;
  }
  missing.forEach((edge) => { weights[edge.id] = 0; });
  renderTaskLesson(taskKey);
  if (missing.length) showToast(`${missing.length} 條未設定的連線已補為權重 0；看看即時算式再調整`);
  else showToast('還沒達標，看看每組輸入的即時算式再試一次');
}

function selectMode(card) {
  selectedMode = card.dataset.mode;
  modeCards.forEach((item) => {
    const selected = item === card;
    item.classList.toggle('selected', selected);
    item.tabIndex = selected ? 0 : -1;
    item.setAttribute('aria-checked', String(selected));
  });
  const requiresLogin = selectedMode === 'normal' || selectedMode === 'hard';
  confirmButton.disabled = requiresLogin;
  if (requiresLogin) {
    showToast('此模式需登入或註冊後才能遊玩');
    document.querySelector('.login-prompt').classList.add('attention');
    window.setTimeout(() => document.querySelector('.login-prompt').classList.remove('attention'), 1000);
  }
}

function confirmMode() {
  if (selectedMode === 'tutorial') showScreen('tutorial-list');
  if (selectedMode === 'easy') showScreen('level-list');
}

document.addEventListener('click', (event) => {
  if (event.target.closest('[data-action="open-settings"]')) document.querySelector('#settings-dialog').showModal();
});
const themeChoice = document.querySelector('#theme-choice');
const savedTheme = localStorage.getItem('cnn-theme') || 'dark';
document.documentElement.dataset.theme = savedTheme;
themeChoice.value = savedTheme;
themeChoice.addEventListener('change', () => {
  document.documentElement.dataset.theme = themeChoice.value;
  localStorage.setItem('cnn-theme', themeChoice.value);
});

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('show');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove('show'), 2400);
}

document.addEventListener('click', (event) => {
  const card = event.target.closest('.mode-card');
  if (card) selectMode(card);

  const action = event.target.closest('[data-action]')?.dataset.action;
  if (action === 'open-modes') showScreen('modes');
  if (action === 'open-tutorial') showScreen('tutorial-list');
  if (action === 'start-chapter-one') startChapterOne();
  if (action === 'start-chapter') startChapter(event.target.closest('[data-chapter]').dataset.chapter);
  if (action === 'lesson-next') nextLessonStep();
  if (action === 'weight-tip') document.querySelector('.weight-tip-dialog')?.showModal();
  if (action === 'lesson-prev') previousLessonStep();
  if (action === 'play-demo') playDemo();
  if (action === 'hidden-demo') {
    hiddenDemoPlayed = true;
    renderLesson();
  }
  if (action === 'other-demo-confirm') {
    chapterState.demo = true;
    lessonStage = 2;
    renderLesson();
  }
  if (event.target.closest('[data-kernel-cell]')) {
    const index = Number(event.target.closest('[data-kernel-cell]').dataset.kernelCell);
    chapterState.kernel[index] = [0, 1, -1][([0, 1, -1].indexOf(chapterState.kernel[index]) + 1) % 3];
    renderOtherTask();
  }
  if (action === 'check-kernel') {
    const correct = [0, 0, 0, 1, 1, 1, 0, 0, 0].every((value, index) => chapterState.kernel[index] === value);
    if (correct) finishOtherTask();
    else showOtherFeedback('再試試看：要找的是橫線，讓卷積核的中間一排產生反應。');
  }
  if (event.target.closest('[data-activation]')) {
    const choices = ['ReLU', 'Sigmoid', 'Softmax'];
    const expected = choices[chapterState.activationStep];
    const answer = event.target.closest('[data-activation]').dataset.activation;
    if (answer === expected) {
      chapterState.activationStep += 1;
      if (chapterState.activationStep === 3) finishOtherTask();
      else renderOtherTask();
    } else showOtherFeedback('這個選擇不適合目前情境，再看一次小鈴的示範或使用提示。');
  }
  if (event.target.closest('[data-feature]')) {
    chapterState.selectedFeature = event.target.closest('[data-feature]').dataset.feature;
    renderOtherTask();
  }
  if (event.target.closest('[data-feature-layer]')) {
    assignFeature(event.target.closest('[data-feature-layer]').dataset.featureLayer);
  }
  if (event.target.closest('[data-move]')) {
    const control = event.target.closest('[data-move]');
    const index = Number(control.dataset.move);
    const next = index + Number(control.dataset.direction);
    [chapterState.order[index], chapterState.order[next]] = [chapterState.order[next], chapterState.order[index]];
    renderOtherTask();
  }
  if (action === 'check-order') {
    if (chapterState.order.join('|') === '卷積|ReLU|池化|Softmax') finishOtherTask();
    else showOtherFeedback('順序還不對。請先擷取特徵，再活化、整理，最後分類。');
  }
  if (action === 'check-features') {
    const expected = { edge: '淺層', part: '中層', object: '深層' };
    if (Object.keys(expected).every((id) => chapterState.assignments[id] === expected[id])) finishOtherTask();
    else showOtherFeedback('還有特徵沒有放對。請比較線條、部件和完整物體的複雜程度。');
  }
  if (event.target.closest('[data-prediction]')) {
    chapterState.prediction = event.target.closest('[data-prediction]').dataset.prediction;
    renderOtherTask();
  }
  if (action === 'submit-mini') {
    chapterState.submitted = true;
    if (chapterState.prediction === '貓') finishOtherTask();
    else renderOtherTask();
  }
  if (action === 'compare-mini') {
    chapterState.comparison = `上一回辨認為「${chapterState.previousPrediction || '尚無紀錄'}」；目前選擇為「${chapterState.prediction || '尚未選擇'}」。`;
    renderOtherTask();
  }
  if (action === 'retry-mini') {
    chapterState.previousPrediction = chapterState.prediction;
    chapterState.submitted = false;
    chapterState.prediction = '';
    renderOtherTask();
  }
  if (action === 'pause-mini' || action === 'resume-mini') {
    chapterState.paused = action === 'pause-mini';
    renderOtherTask();
  }
  if (action === 'finish-mini') finishOtherTask();
  if (action === 'next-chapter') startChapter(activeChapter + 1);
  if (action === 'open-easy') showScreen('level-list');
  if (action === 'other-hint') showOtherHint();
  if (action === 'submit-task') submitTask();
  if (action === 'leave-chapter') {
    if (demoTimer) window.clearInterval(demoTimer);
    demoTimer = null;
    showScreen('tutorial-list');
  }
  if (action === 'lesson-hint') {
    const hint = document.querySelector('#hint-message');
    if (hint) {
      hint.hidden = false;
      hint.textContent = lessonStage === 2
        ? '小鈴提示：看兩組輸入的差異。x₁ 從 1 變成 2，x₂ 不變；想一想每條線的權重會如何影響輸出差值。'
        : '小鈴提示：先讓 h₁ 傳遞兩組不同的訊號，再讓輸出 y 把 h₁、h₂ 的訊號加總。未用到的連線可以保持 0。';
    }
  }
  if (event.target.closest('[data-answer]')) {
    quizAnswer = event.target.closest('[data-answer]').dataset.answer;
    renderLesson();
  }
  if (event.target.closest('[data-select-edge]')) {
    selectedConnection = event.target.closest('[data-select-edge]').dataset.selectEdge;
    renderTaskLesson(lessonStage === 2 ? 'two' : 'hidden');
  }
  if (action === 'home') {
    event.preventDefault();
    showScreen('home');
  }
  if (action === 'back-modes') showScreen('modes');
  if (action === 'confirm-mode') confirmMode();

  const toastMessage = event.target.closest('[data-toast]')?.dataset.toast;
  if (toastMessage) showToast(toastMessage);
});

lessonContent.addEventListener('input', (event) => {
  if (event.target.matches('[data-weight-slider]')) updateWeight(event.target.value);
});

lessonContent.addEventListener('change', (event) => {
  if (event.target.matches('[data-edge-select]')) {
    selectedConnection = event.target.value;
    renderTaskLesson(lessonStage === 2 ? 'two' : 'hidden');
  }
});

document.addEventListener('keydown', (event) => {
  if (event.target.closest('dialog[open]')) return;
  if (event.target.closest('.mode-card') && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) {
    const current = modeCards.findIndex((card) => card.dataset.mode === selectedMode);
    const next = (current + (event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 1) + modeCards.length) % modeCards.length;
    event.preventDefault();
    selectMode(modeCards[next]);
    modeCards[next].focus();
  }
  if (event.key === 'Escape') {
    if (!document.querySelector('#modes').hidden) showScreen('home');
    else if (!document.querySelector('#chapter-one').hidden) {
      if (demoTimer) window.clearInterval(demoTimer);
      demoTimer = null;
      showScreen('tutorial-list');
    } else if (!document.querySelector('#tutorial-list').hidden || !document.querySelector('#level-list').hidden) showScreen('modes');
  }
});
