// 共用正式關卡引擎的最小垂直切片：可調卷積核 → CNN 前向運算 → 預測與提交。
const engineRoot = document.querySelector('#engine-content');
const testImage = [
  [0,0,0,0,0], [0,0,0,0,0], [1,1,1,1,1], [0,0,0,0,0], [0,0,0,0,0],
];
let kernel = [[0,0,0],[0,0,0],[0,0,0]];
function cnnForward() {
  const feature = [];
  for (let y=0; y<3; y++) for(let x=0; x<3; x++) {
    let sum=0;
    for(let ky=0; ky<3; ky++) for(let kx=0; kx<3; kx++) sum += testImage[y+ky][x+kx] * kernel[ky][kx];
    feature.push(Math.max(0,sum)); // ReLU activation
  }
  const pooled=[];
  for(let y=0;y<2;y++) for(let x=0;x<2;x++) pooled.push(Math.max(feature[y*3+x],feature[y*3+x+1],feature[(y+1)*3+x],feature[(y+1)*3+x+1]));
  const logits=[pooled.reduce((a,b)=>a+b,0), 4]; // 凍結的分類層偏置：錯誤類別起始分數較高
  const exps=logits.map(Math.exp), total=exps.reduce((a,b)=>a+b,0);
  return {feature,pooled,prob:exps.map(v=>v/total)}; // Softmax
}
function drawEngine() {
  if (!engineRoot) return;
  const { feature, pooled, prob } = cnnForward();
  const currentCell = document.activeElement.dataset.kernel;
  const cells = kernel.flatMap((row, y) => row.map((value, x) => {
    const label = `第 ${y + 1} 列第 ${x + 1} 欄，權重 ${value}`;
    return `<button type="button" class="kernel-cell ${value ? 'kernel-on' : ''}" data-kernel="${y},${x}" aria-label="${label}">${value > 0 ? '+1' : value}</button>`;
  })).join('');
  const pixels = testImage.flat().map((value) => `<i class="${value ? 'pixel-lit' : ''}"></i>`).join('');
  const renderValues = (values) => values.map((value) => {
    const strength = Math.min(value * 9, 38);
    return `<i style="--strength:${strength}%">${value}</i>`;
  }).join('');
  const probabilities = ['橫線', '直線'].map((name, index) => {
    const percent = Math.round(prob[index] * 100);
    return `<div class="probability"><b>${name}</b><span>${percent}%</span><meter min="0" max="100" value="${percent}" aria-label="${name}機率">${percent}%</meter></div>`;
  }).join('');

  engineRoot.innerHTML = `<div class="lesson-panel engine-panel">
    <div class="engine-grid">
      <section class="network-visual">
        <h2>輸入圖片</h2>
        <div class="pixel-grid" role="img" aria-label="五乘五像素圖，第三列為橫線">${pixels}</div>
        <h2>調整卷積核</h2>
        <p>點選格子，在 −1、0、1 之間切換。</p>
        <div class="kernel-grid">${cells}</div>
      </section>
      <section class="network-visual">
        <h2>特徵圖</h2>
        <div class="feature-grid">${renderValues(feature)}</div>
        <h2>池化輸出</h2>
        <div class="feature-grid small-grid">${renderValues(pooled)}</div>
      </section>
      <section class="weight-panel">
        <h2>分類機率</h2>
        ${probabilities}
        <p id="engine-feedback" class="task-status" role="status">${prob[0] >= .7 ? 'AI 已準備好提交。' : '特徵反應不足，試著調整卷積核。'}</p>
        <div class="engine-actions">
          <button class="button button-secondary" type="button" data-engine-hint>取得提示</button>
          <button class="button button-primary" type="button" data-engine-submit>提交辨認</button>
        </div>
      </section>
    </div>
  </div>`;

  engineRoot.querySelectorAll('[data-kernel]').forEach((cell) => {
    cell.onclick = () => {
      const [y, x] = cell.dataset.kernel.split(',').map(Number);
      kernel[y][x] = kernel[y][x] === 1 ? -1 : kernel[y][x] + 1;
      drawEngine();
    };
    if (cell.dataset.kernel === currentCell) cell.focus({ preventScroll: true });
  });

  const feedback = engineRoot.querySelector('#engine-feedback');
  engineRoot.querySelector('[data-engine-hint]').onclick = () => {
    feedback.textContent = '觀察特徵圖的亮度分布，想想橫向模式如何被卷積核回應。';
  };
  engineRoot.querySelector('[data-engine-submit]').onclick = () => {
    feedback.textContent = prob[0] >= .7 ? '修復成功！CNN 正確辨認橫線。' : '辨認尚未成功。可調整模型後重試；錯誤不扣分。';
  };
}

document.addEventListener('click',e=>{
  if(e.target.closest('#level-list .level-card')) { kernel=[[0,0,0],[0,0,0],[0,0,0]]; showScreen('game-level'); drawEngine(); }
  if(e.target.closest('[data-action="leave-level"]')) showScreen('level-list');
});
