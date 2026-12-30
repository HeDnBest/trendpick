const trendsHelp = 'https://support.google.com/trends/answer/4365538?hl=zh-Hans';
function trendsUrl(g, terms) {
  return (
    'https://trends.google.com/trends/explore?' +
    new URLSearchParams({ date: 'today 3-m', geo: g, q: terms.join(','), hl: 'zh-CN' })
  );
}
function external(url, name, cls = 'link') {
  return `<a class="${cls}" href="${escapeText(url)}" target="_blank" rel="noopener noreferrer">${name}${icon('external', 15)}</a>`;
}
function dialog(title, html) {
  modal.innerHTML = `<div class="dialogHead"><h2>${title}</h2><button data-do="close" title="关闭">${icon('close', 21)}</button></div><div class="dialogBody">${html}</div>`;
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
}
function help() {
  dialog(
    '数据说明',
    `
 <h3>数据来自哪里？</h3>
 <p>默认榜单是模拟数据，商品图片为 AI 生成的示意图。平台没有接入实时销量或个人行为追踪。导入后，每个国家单独使用一份数据，不会混入演示值。</p>
 <h3>热度指数与趋势</h3>
 <p>以文件最后一天为截止日。Google Trends 使用同一次对比的每日相对搜索指数（0–100，&lt;1 估为 0.5）。自有汇总表按「当日指标 ÷ 全表单日最高值 × 100」换算。按所选期间的日均指数降序排名，同分沿用列顺序。</p>
 <p>趋势图展示排名前三的日指数。迷你图按各商品自身高低点缩放。类目和搜索只筛选表格，保留市场内原排名。</p>
 <h3>环比增长与飙升榜</h3>
 <p>（本期日均 ÷ 上一期日均 − 1）× 100%。上一期为紧邻的等长周期，基期为零或天数不足时不计算。飙升榜展示正增长最快的四项，低基数可能放大增幅。</p>
 <h3>选品与使用边界</h3>
 <p>榜单仅覆盖候选词，搜索兴趣不等于销量。请勿直接拼接不同批次的 Google Trends 指数或跨国比较分值。建议复核当地售价、物流、准入和利润，再小批量试销。</p>
 <p>仅导入有权分析的非个人汇总数据。手动导入保存在当前浏览器，批量生成的数据保存在文件内。外部链接会向 Google 发送查询词和国家。公开或商业使用前请核对数据授权、署名要求和当地法规。</p>
 <div class="actions">${external(trendsHelp, 'Google 数据使用说明')}<button class="primary" data-do="import">导入数据</button></div>`,
  );
}
function detail(p) {
  dialog(
    '商品详情',
    `
 <div class="detailHead">${photo(p)}<div><h2>${escapeText(p.name)}</h2><p>${escapeText(p.term)} · ${markets[geo]} · ${p.cat}</p></div>${favorite(p)}</div>
 <div class="metrics"><div>热度排名<strong>#${p.rank}</strong></div><div>热度指数<strong>${p.score.toFixed(1)}</strong></div><div>环比增长<strong>${change(p)}</strong></div></div>
 <h3>${labelPeriod(n)}热度走势</h3><div class="plot"></div>
 <p>本期 ${set.dates.at(-n)} 至 ${set.dates.at(-1)}，最高 ${Math.max(...p.series).toFixed(1)}，最低 ${Math.min(...p.series).toFixed(1)}。${p.prev === null ? '缺少完整上一期。' : '上一期日均 ' + p.prev.toFixed(1) + '。' + (Math.abs(p.growth) > 999 ? '实际增幅 ' + p.growth.toFixed(1) + '%。' : '')}</p>
 <p>来源 · ${kindName(set)}${set.kind === 'demo' ? '（模拟，不能用于采购决策）' : ' / ' + escapeText(set.title)}</p>
 <div class="actions">${external(trendsUrl(geo, [p.term]), '在 Google Trends 核对')}<button class="outline" data-do="exportOne" data-rank="${p.rank}">${icon('export', 16)}导出日指数</button></div>`,
  );
  drawChart([p]);
}
function renderFiles() {
  main.innerHTML = `<section class="pageHead"><h1>数据管理</h1>${marketSelect('country', geo)}</section>
 <section class="panel library"><div class="chartHead"><h2>${markets[geo]}的数据集</h2><button class="link" data-do="import">+ 导入新数据</button></div>
 ${[...files.filter((s) => s.geo === geo).reverse(), demo(geo)]
   .map((s) => {
     const active = (selected[geo] || 'demo-' + geo) === s.id;
     return `<div class="fileRow"><div><strong>${escapeText(s.title)}</strong><p>${s.kind === 'demo' ? '模拟热度' : kindName(s)} · ${s.dates[0]} 至 ${s.dates.at(-1)} · ${s.items.length} 个商品</p></div>
  <div class="row">${active ? '<span class="badge">使用中</span>' : ''}<button class="outline" data-do="pick" data-id="${s.id}">${active ? '查看榜单' : '切换使用'}</button>
  ${s.synced ? '<span class="muted tiny">文件内置</span>' : s.kind === 'demo' ? '' : `<button class="remove" data-do="delete" data-id="${s.id}">删除</button>`}</div></div>`;
   })
   .join('')}
 <p>手动导入的记录仅保存在此浏览器。清除网站数据、无痕浏览或移动本地文件可能导致记录丢失，请保留原始 CSV。删除当前数据集后会切回演示。${synced.length ? '本地批量版每次打开优先使用内置数据，更新或移除内置数据需重新生成文件。' : ''}收藏按国家和关键词单独保存。</p>
 <button data-do="clearStars" class="link">清空${markets[geo]}收藏</button></section>
 <section class="panel library"><h2>获取免费数据</h2><p>在 Google Trends 比较同一国家的 2–5 个当地商品关键词，导出同一份按日的「热度随时间变化」CSV。也可以下载模板填入自有的商品汇总指标。</p>
 <div class="row wraprow">${external(
   trendsUrl(
     geo,
     catalog.slice(0, 5).map((_, i) => product(i, geo).term),
   ),
   '对比当地候选词',
   'outline',
 )}<button class="outline" data-do="template">${icon('export', 16)}下载自有数据模板</button></div></section>`;
}
let draftGeo, draftKind, checkedIds;
function startImport() {
  draftGeo = geo;
  draftKind = 'trends';
  checkedIds = [0, 1, 2, 3, 4];
  dialog(
    '导入数据',
    `<div class="row formline"><span>目标市场</span><div id="importCountry">${marketSelect('importGeo', draftGeo)}</div></div>
 <div class="tabs"><button data-do="trends">Google Trends</button><button data-do="own">自有汇总数据</button></div>
 <div id="instructions"></div>
 <label class="field">数据集名称<input id="dataset" maxlength="55" placeholder="选填，例如 泰国夏季选品"></label>
 <label class="filePick">${icon('upload', 22)}<span id="filename">选择 CSV 文件（UTF-8，最大 1 MB）</span><input type="file" id="csv" accept=".csv,text/csv"></label>
 <label class="consent"><input type="checkbox" id="consent">我已核对国家及使用权限，文件只含商品汇总数据，不含个人信息。</label>
 <div id="error" role="alert"></div>
 <div class="actions"><span class="muted tiny">仅在本地读取，不上传文件</span><button class="primary" data-do="load">生成榜单</button></div>`,
  );
  instructions();
}
function instructions() {
  $('#instructions').innerHTML =
    draftKind === 'trends'
      ? `
 <p>选择 1–5 个候选词，或前往 Google Trends 自行替换。设置过去 90 天，下载「热度随时间变化」图表的 CSV。限同一次对比、同一国家的日数据。</p>
 <details><summary>编辑候选商品（<span id="count"></span>/5）</summary><div class="checks">
 ${catalog.map((p, i) => `<label title="${product(i, draftGeo).term}"><input type="checkbox" name="keyword" value="${i}" ${checkedIds.includes(i) ? 'checked' : ''}>${p[0]}</label>`).join('')}</div></details><div id="compare"></div>`
      : `<p>每行一天，首列为日期（YYYY-MM-DD），其他列以商品名为表头。请填入同一国家、同一口径的非负指标，如每日商品浏览量。支持 2–366 个连续日期、最多 100 件商品，不要包含买家信息。</p><button class="link" data-do="template">${icon('export', 16)}下载空白模板（60 天）</button>`;
  if (draftKind === 'trends') compare();
  modal
    .querySelectorAll('.tabs button')
    .forEach((b) => b.classList.toggle('active', b.dataset.do === draftKind));
  $('#error').textContent = '';
}
function compare() {
  $('#count').textContent = checkedIds.length;
  $('#compare').innerHTML = checkedIds.length
    ? external(
        trendsUrl(
          draftGeo,
          checkedIds.map((i) => product(i, draftGeo).term),
        ),
        '在 Google Trends 对比' + markets[draftGeo] + '关键词',
      )
    : '请至少选择一个词';
  modal
    .querySelectorAll('[name=keyword]')
    .forEach((el) => (el.disabled = !el.checked && checkedIds.length >= 5));
}
function activate(s) {
  geo = s.geo;
  selected[geo] = s.id;
  page = 'home';
  n = s.dates.length >= 30 ? 30 : s.dates.length >= 7 ? 7 : s.dates.length;
  resetFilters();
  save();
  render();
  window.scrollTo(0, 0);
}
async function loadFile() {
  const error = $('#error'),
    input = $('#csv'),
    file = input.files[0];
  try {
    if (!file || !file.name.toLowerCase().endsWith('.csv') || file.size > 1048576)
      throw Error('请选择 1 MB 以内的 CSV 文件。');
    if (!$('#consent').checked) throw Error('请先确认国家、数据使用权限及隐私要求。');
    const kind = draftKind,
      g = draftGeo,
      title = $('#dataset').value.trim() || markets[g] + ' · ' + kindName({ kind }) + ' ' + iso(new Date());
    const raw = await file.text();
    if (
      !modal.open ||
      input !== $('#csv') ||
      file !== input.files[0] ||
      draftGeo !== g ||
      kind !== draftKind ||
      !$('#consent').checked
    )
      return;
    const s = readDataset(raw, g, kind, title);
    files.push(s);
    modal.close();
    activate(s);
  } catch (e) {
    error.textContent = e.message;
  }
}
function download(rows, name) {
  const cell = (v) => {
    let str = String(v ?? '');
    if (typeof v === 'string' && /^[\s]*[=+@\-＝＋－＠]/u.test(str)) str = "'" + str;
    return '"' + str.replaceAll('"', '""') + '"';
  };
  const body = rows.map((row) => row.map(cell).join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob(['\uFEFF', body], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = 'TrendPick-' + name + '.csv';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
function template() {
  const g = modal.open ? draftGeo : geo;
  const now = new Date();
  download(
    [
      ['日期', ...catalog.slice(0, 5).map((p) => p[0])],
      ...Array.from({ length: 60 }, (_, i) => [iso(new Date(now - (60 - i) * 86400000)), '', '', '', '', '']),
    ],
    g + '-空白模板',
  );
}
function exportTable() {
  download(
    [
      [
        '国家',
        '数据类型',
        '数据集',
        '开始日期',
        '结束日期',
        '热度排名',
        '商品',
        '关键词',
        '类目',
        '日均热度',
        '环比变化',
        '收藏',
      ],
      ...visible.map((p) => [
        markets[geo],
        kindName(set),
        set.title,
        set.dates.at(-n),
        set.dates.at(-1),
        p.rank,
        p.name,
        p.term,
        p.cat,
        p.score.toFixed(2),
        p.growth === null ? '暂无' : p.growth.toFixed(2) + '%',
        starred(p) ? '是' : '否',
      ]),
    ],
    geo + '-' + kindName(set) + '-' + set.dates.at(-1) + '-' + n + '天',
  );
}
function toggleStar(p) {
  const key = idFor(p);
  if (stars.has(key)) stars.delete(key);
  else stars.add(key);
  save();
  renderTable();
  if (modal.open) modal.querySelector('.star').outerHTML = favorite(p);
}
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-do]');
  if (!el) return;
  const { do: action, rank: r, key, id } = el.dataset;
  const p = ranked?.[r - 1];
  if (Object.hasOwn(nav, action)) {
    page = action;
    resetFilters();
    render();
    window.scrollTo(0, 0);
    return;
  }
  switch (action) {
    case 'help':
      help();
      break;
    case 'import':
      startImport();
      break;
    case 'close':
      modal.close();
      break;
    case 'star':
      toggleStar(p);
      break;
    case 'detail':
      detail(p);
      break;
    case 'sort':
      descending = order === key ? !descending : true;
      order = key;
      offset = 0;
      renderTable();
      break;
    case 'next':
    case 'prev':
      offset += action === 'next' ? 10 : -10;
      renderTable();
      $('.list').scrollIntoView({ block: 'start' });
      break;
    case 'export':
      exportTable();
      break;
    case 'exportOne':
      download(
        [
          ['国家', '来源', '数据集', '商品', '关键词', '日期', '热度指数'],
          ...p.series.map((v, i) => [
            markets[geo],
            kindName(set),
            set.title,
            p.name,
            p.term,
            set.dates.at(i - n),
            +v.toFixed(5),
          ]),
        ],
        geo + '-' + kindName(set) + '-日指数-' + r,
      );
      break;
    case 'template':
      template();
      break;
    case 'trends':
    case 'own':
      draftKind = action;
      $('#consent').checked = false;
      instructions();
      break;
    case 'load':
      loadFile();
      break;
    case 'pick':
      activate(files.find((s) => s.id === id) || demo(geo));
      break;
    case 'clearStars':
      if (confirm('确定清空' + markets[geo] + '的商品收藏吗？')) {
        for (const k of stars) if (JSON.parse(k)[0] === geo) stars.delete(k);
        if (save()) notify('已清空收藏');
      }
      break;
    case 'delete':
      if (confirm('确认删除这份本地数据集？删除后无法恢复。')) {
        const i = files.findIndex((s) => s.id === id && s.geo === geo);
        if (i !== -1) files.splice(i, 1);
        if (selected[geo] === id) delete selected[geo];
        save();
        render();
      }
      break;
  }
});
document.addEventListener('change', ({ target: el }) => {
  if (el.name === 'keyword') {
    checkedIds = Array.from(modal.querySelectorAll('[name=keyword]:checked'), (x) => +x.value);
    compare();
    return;
  }
  switch (el.id) {
    case 'country':
      geo = el.value;
      resetFilters();
      save();
      render();
      break;
    case 'period':
      n = Number(el.value);
      offset = 0;
      render();
      break;
    case 'category':
      category = el.value;
      offset = 0;
      render();
      break;
    case 'importGeo':
      draftGeo = el.value;
      $('#importCountry').innerHTML = marketSelect('importGeo', draftGeo);
      $('#consent').checked = false;
      instructions();
      break;
    case 'csv':
      $('#filename').textContent = el.files[0]?.name || '选择 CSV 文件';
      $('#error').textContent = '';
      break;
  }
});
document.addEventListener('input', ({ target: el }) => {
  if (el.id === 'query') {
    query = el.value;
    offset = 0;
    renderTable();
  }
});
modal.addEventListener('click', (e) => {
  const rect = modal.getBoundingClientRect();
  if (
    e.target === modal &&
    (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom)
  )
    modal.close();
});
modal.addEventListener('close', () => {
  modal.innerHTML = '';
  if (page === 'home') drawChart(ranked.slice(0, 3));
});
render();
