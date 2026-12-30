const $ = (s) => document.querySelector(s);
const main = $('#main'),
  modal = $('#modal');
const escapeText = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
const icons = {
  trend: 'M3 17 10 10l4 4 7-8m-6 0h6v6',
  chart: 'M4 20V12m8 8V4m8 16V9',
  db: 'M4 6a8 3.2 0 1 0 16 0 8 3.2 0 1 0-16 0v12a8 3.2 0 1 0 16 0V6M4 12a8 3.2 0 1 0 16 0',
  star: 'm12 2 3 6.4 7 1-5 5 .99 7L12 18l-6.1 3.4L7 14.5l-5-5 7-1.1z',
  help: 'M22 12A10 10 0 1 1 2 12a10 10 0 0 1 20 0M9 9a3 3 0 1 1 4.5 2.6Q12 12.5 12 14m0 3v.1',
  upload: 'M12 15V3m-5 5 5-5 5 5M4 14v5q0 2 2 2h12q2 0 2-2v-5',
  down: 'm6 9 6 6 6-6',
  calendar: 'M4 5h16a1 1 0 0 1 1 1v14H3V6a1 1 0 0 1 1-1m-1 5h18M8 3v4m8-4v4',
  clock: 'M22 12A10 10 0 1 1 2 12a10 10 0 0 1 20 0M12 6v6l4 2',
  info: 'M22 12A10 10 0 1 1 2 12a10 10 0 0 1 20 0M12 11v5m0-9v.2',
  fire: 'M12 2c2 5-6 7-2 12-2 0-4-2-4-4C0 18 9 23 12 22c-3-2-2-5 1-8 0 2 4 4 1 8 11-3 8-14-2-20Z',
  search: 'M17.5 10.5a7 7 0 1 1-14 0 7 7 0 1 1 14 0M16 16l5 5',
  export: 'M12 3v12m-5-5 5 5 5-5M4 15v4q0 2 2 2h12q2 0 2-2v-4',
  sort: 'm4 9 4-4 4 4M8 5v14m4-4 4 4 4-4M16 5v14',
  asc: 'M12 20V4M6 10l6-6 6 6',
  desc: 'M12 4v16m-6-6 6 6 6-6',
  up: 'M5 19 19 5M6 5h13v13',
  fall: 'm5 5 14 14M6 19h13V6',
  close: 'M6 6l12 12M6 18 18 6',
  box: 'm12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5m-9 5v10',
  left: 'm15 6-6 6 6 6',
  right: 'm9 6 6 6-6 6',
  external: 'M13 4h7v7m0-7L10 14m-1-9H4v15h15v-5',
  grid: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
};
function icon(key, size = 18, fill = false) {
  return `<svg class="ic" aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="${fill ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="${fill && key === 'fire' ? 1 : 1.8}" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[key]}"/></svg>`;
}
function photo(p) {
  if (p.id < 0) return '<span class="photo unknown">' + icon('box', 23) + '</span>';
  return `<span class="photo" style="background-position:${((p.id % 4) * 100) / 3}% ${(Math.floor(p.id / 4) * 100) / 3}%"></span>`;
}
let timer;
function notify(msg) {
  clearTimeout(timer);
  $('#toast').textContent = msg;
  $('#toast').className = 'show';
  timer = setTimeout(() => ($('#toast').className = ''), 3200);
}
// prettier-ignore
const synced=/*LOCAL_REPORTS*/[];
const storageKey = synced.length ? 'trendpick.private.v1' : 'trendpick.v1';
function restore() {
  try {
    return JSON.parse(localStorage.getItem(storageKey)) || {};
  } catch {
    return {};
  }
}
const store = restore(),
  files = [...synced, ...(store.files ?? [])],
  selected = store.selected ?? {},
  stars = new Set(store.stars ?? []);
let geo = synced[0]?.geo || store.geo || 'TH',
  page = 'home',
  n = 30,
  set,
  ranked,
  visible,
  offset = 0,
  category = '',
  query = '',
  order = 'score',
  descending = true;
// Fresh batch reports take priority on each opening of a private build.
for (const [g, id] of Object.entries(selected)) {
  if (!files.some((s) => s.geo === g && s.id === id)) delete selected[g];
}
synced.forEach((s) => (selected[s.geo] = s.id));
function save() {
  try {
    localStorage.setItem(
      storageKey,
      JSON.stringify({ geo, files: files.filter((s) => !s.synced), selected, stars: [...stars] }),
    );
    return true;
  } catch {
    notify('浏览器无法保存，更改仅在当前页面生效。');
    return false;
  }
}
const idFor = (p) => JSON.stringify([geo, p.term]);
const starred = (p) => stars.has(idFor(p));
const colors = ['#00ac80', '#478afa', '#ff9944'];
function favorite(p) {
  const on = starred(p);
  return `<button class="star ${on ? 'on' : ''}" data-do="star" data-rank="${p.rank}" title="${on ? '取消收藏' : '收藏商品'}" aria-pressed="${on}">${icon('star', 20, on)}</button>`;
}
const kindName = (s) => ({ demo: '演示数据', own: '自有汇总', trends: 'Google Trends' })[s.kind];
const labelPeriod = (days) => '近 ' + days + ' 天';
function change(p, compact = false) {
  const v = p.growth;
  if (v === null) return '<span class="muted tiny">' + (p.prev === 0 ? '基期为零' : '暂无环比') + '</span>';
  const small = Math.abs(v) < 0.05 && v !== 0;
  return `<span class="delta ${v < 0 ? 'neg' : v === 0 ? 'zero' : ''}">${v ? icon(v > 0 ? 'up' : 'fall', compact ? 15 : 16) : ''}${small ? '&lt;0.1' : Math.abs(v) > 999 ? '&gt;999' : Math.abs(v).toFixed(1)}%</span>`;
}
function select(id, options, value, label, prefix = '') {
  return `<label class="select">${prefix}<span>${escapeText(options.find((x) => x[0] === value)?.[1] || '')}</span>${icon('down', 15)}<select id="${id}" aria-label="${label}">${options.map(([key, text]) => `<option value="${escapeText(key)}" ${key === value ? 'selected' : ''}>${escapeText(text)}</option>`).join('')}</select></label>`;
}
function marketSelect(id, g) {
  return select(id, Object.entries(markets), g, '国家或地区', '<span class="flag f' + g + '"></span>');
}
const nav = { home: ['chart', '热度榜单'], saved: ['star', '我的收藏'], data: ['db', '数据管理'] };
$('#help').innerHTML = icon('help', 17) + '<span>数据说明</span>';
$('#help').title = '数据说明';
$('#upload').innerHTML = icon('upload', 17) + '导入数据';
function resetFilters() {
  query = category = '';
  order = 'score';
  descending = true;
  offset = 0;
}
function render() {
  $('#nav').innerHTML = Object.entries(nav)
    .map(
      ([key, [i, name]]) =>
        `<button class="${page === key ? 'active' : ''}" data-do="${key}">${icon(i)}${name}</button>`,
    )
    .join('');
  if (page === 'data') {
    renderFiles();
    return;
  }
  set = files.find((s) => s.geo === geo && selected[geo] === s.id) || demo(geo);
  const length = set.dates.length;
  const periods = [7, 30, 90].filter((d) => d <= length);
  if (!periods.includes(length)) periods.push(length);
  if (!periods.includes(n)) n = periods.filter((d) => d <= 30).at(-1) || length;
  ranked = rank(set, n);
  const isDemo = set.kind === 'demo';
  const age = Math.floor((Date.now() - Date.parse(set.dates.at(-1))) / 86400000);
  const freshness =
    age > 7 ? ' · 距今已有 ' + age + ' 天，建议更新文件' : age < -1 ? ' · 截止日期晚于今天，请核对文件' : '';
  const cats = categories.filter((c) => ranked.some((p) => p.cat === c));
  const head = page === 'home' ? '海外商品热度榜' : '我的收藏';
  main.innerHTML = `<section class="pageHead"><div class="row title"><h1>${head}</h1>
 <button data-do="${isDemo ? 'help' : 'data'}" class="badge ${isDemo ? 'demo' : ''}"><b></b>${kindName(set)}</button>
 <span class="asof" data-end="${set.dates.at(-1)}">${icon('clock', 15)} 数据截至 ${set.dates.at(-1)}</span></div>
 <div class="row controls">${marketSelect('country', geo)}${select(
   'period',
   periods.map((d) => [d, labelPeriod(d)]),
   n,
   '统计周期',
   icon('calendar'),
 )}</div></section>
 ${isDemo ? '' : `<div class="notice">${escapeText(set.title)} · ${set.kind === 'trends' ? '同组相对搜索热度' : '全文件峰值归一化'} · ${set.dates.at(-n)} 至 ${set.dates.at(-1)}${freshness} ${set.belowOne ? '· &lt;1 按 0.5 计' : ''} <button data-do="data" class="link">切换数据</button></div>`}
 ${page === 'home' ? overview() : `<p class="notice">显示当前国家及数据集内收藏的商品，跨数据集按相同关键词匹配。</p>`}
 <section class="panel list"><div class="toolbar"><div class="row"><h2>${page === 'home' ? '商品排行' : '收藏商品'}</h2>
 ${select('category', [['', '全部类目'], ...cats.map((c) => [c, c])], category, '商品类目')}</div>
 <div class="row"><label class="search">${icon('search', 17)}<input type="search" id="query" aria-label="搜索商品" placeholder="搜索商品名称或关键词" value="${escapeText(query)}"></label>
 <button data-do="export" class="outline">${icon('export', 16)}导出榜单</button></div></div>
 <div class="tablewrap" id="table"></div><div id="pager"></div></section>
 <footer>${isDemo ? '演示数据由程序生成，仅供体验。' : '仅分析当前导入文件中的候选商品。'} 热度指数不代表销量。<button class="link" data-do="help">查看计算方法</button></footer>`;
  renderTable();
  if (page === 'home') drawChart(ranked.slice(0, 3));
}
function overview() {
  const rising = ranked
    .filter((p) => p.growth > 0)
    .sort((a, b) => b.growth - a.growth)
    .slice(0, 4);
  return `<section class="overview">
 <div class="panel trends"><div class="chartHead"><h2>热度趋势<button class="info" data-do="help" title="显示热度前三名的日指数">${icon('info', 16)}</button></h2>
 <div class="legend">${ranked
   .slice(0, 3)
   .map(
     (p, i) =>
       `<button data-do="detail" data-rank="${p.rank}"><b style="background:${colors[i]}"></b><span>${escapeText(p.name)}</span></button>`,
   )
   .join('')}</div></div>
 <div class="plot"></div></div>
 <div class="panel hot"><div class="chartHead"><h2>${icon('fire', 21, true)}飙升榜</h2><span class="muted">环比增幅</span></div>
 <div class="risers">${rising.map((p) => `<button class="riser" data-do="detail" data-rank="${p.rank}">${photo(p)}<span class="rname">${escapeText(p.name)}</span>${spark(p, true)}${change(p, true)}</button>`).join('') || `<div class="empty">${set.dates.length < n * 2 ? '需要至少 ' + 2 * n + ' 天数据才能计算环比' : '暂无可计算的正增长商品'}</div>`}</div></div></section>`;
}
function heading(label, key) {
  return `<button data-do="sort" data-key="${key}" class="th ${order === key ? 'sorted' : ''}">${label}${icon(order === key ? (descending ? 'desc' : 'asc') : 'sort', 15)}</button>`;
}
function renderTable() {
  visible = ranked.filter(
    (p) =>
      (page === 'home' || starred(p)) &&
      (!category || category === p.cat) &&
      (p.name + ' ' + p.term).toLowerCase().includes(query.trim().toLowerCase()),
  );
  visible.sort((a, b) =>
    a[order] === null
      ? b[order] === null
        ? 0
        : 1
      : b[order] === null
        ? -1
        : (a[order] - b[order]) * (descending ? -1 : 1),
  );
  const len = visible.length;
  if (offset >= len) offset = Math.max(0, Math.floor((len - 1) / 10) * 10);
  $('#table').innerHTML =
    `<table><thead><tr><th>排名</th><th>商品名称</th><th>类目</th><th>${heading('热度指数', 'score')}</th><th>${heading('环比增长', 'growth')}</th><th>热度走势</th><th>收藏</th></tr></thead>
 <tbody>${visible
   .slice(offset, offset + 10)
   .map(
     (p) => `<tr data-do="detail" data-rank="${p.rank}">
 <td><span class="place p${p.rank}">${p.rank}</span></td>
 <td><button class="product" data-do="detail" data-rank="${p.rank}">${photo(p)}<span><strong>${escapeText(p.name)}</strong><small>${escapeText(p.term === p.name ? p.cat : p.term)}</small></span></button></td>
 <td><span class="cat c${categories.indexOf(p.cat)}">${p.cat}</span></td>
 <td><div class="score"><strong>${p.score.toFixed(1)}</strong><span><b style="width:${p.score}%"></b></span></div></td>
 <td>${change(p)}</td><td>${spark(p)}</td><td>${favorite(p)}</td></tr>`,
   )
   .join('')}</tbody></table>
 ${len ? '' : `<div class="empty">${page === 'saved' && !category && !query ? '当前市场暂无收藏，点击榜单中的星标添加。' : '没有匹配的商品，请调整关键词或类目。'}<button class="link" data-do="home">查看全部商品</button></div>`}`;
  $('#pager').innerHTML =
    `<span>共 ${len} 件商品</span>${len > 10 ? `<button data-do="prev" ${offset ? '' : 'disabled'} aria-label="上一页">${icon('left', 16)}</button>${offset / 10 + 1} / ${Math.ceil(len / 10)}<button data-do="next" ${offset + 10 < len ? '' : 'disabled'} aria-label="下一页">${icon('right', 16)}</button>` : ''}`;
  $('[data-do="export"]').disabled = !len;
}
function path(points, smooth) {
  return points
    .map(([x, y], i) => {
      if (!i) return 'M' + x + ' ' + y;
      if (!smooth) return 'L' + x + ' ' + y;
      const [u, v] = points[i - 1],
        w = (x - u) / 3;
      // Limit slopes at extrema to keep interpolation inside the daily range.
      const slope = (a, b) => (a * b > 0 ? (2 * a * b) / (a + b) : 0);
      const d = y - v,
        before = i > 1 ? slope(v - points[i - 2][1], d) : d;
      const after = i + 1 < points.length ? slope(d, points[i + 1][1] - y) : d;
      return (
        'C' + (u + w) + ' ' + (v + before / 3) + ',' + (x - w) + ' ' + (y - after / 3) + ',' + x + ' ' + y
      );
    })
    .join('');
}
function spark(p, small = false) {
  const data = p.series,
    lo = Math.min(...data),
    hi = Math.max(...data);
  const pts = data.map((v, i) => [
    (i * 116) / (data.length - 1),
    hi === lo ? 15 : 28 - ((v - lo) / (hi - lo)) * 25,
  ]);
  const line = path(pts, false),
    color = p.growth === null ? '#8996ad' : p.growth < 0 ? '#ef6265' : '#07b189';
  const id = 'mini' + p.rank + (small ? 's' : '');
  return `<svg class="spark" viewBox="0 0 116 33" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="${id}" x2="0" y2="1"><stop stop-color="${color}" stop-opacity=".16"/><stop offset="1" stop-color="${color}" stop-opacity=".01"/></linearGradient></defs><path d="${line}V33H0Z" fill="url(#${id})"/><path d="${line}" fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>`;
}
let chartObserver;
function drawChart(items) {
  const el = $(modal.open ? 'dialog .plot' : '.plot');
  if (!el) return;
  chartObserver?.disconnect();
  function paint() {
    const width = el.clientWidth,
      height = el.clientHeight;
    if (!width || !height) return;
    const x0 = 34,
      x1 = width - 19,
      top = 13,
      bottom = height - 28;
    const x = (i) => x0 + (i * (x1 - x0)) / (n - 1),
      y = (v) => bottom - (v * (bottom - top)) / 100;
    const dates = set.dates.slice(-n),
      ticks = Math.min(n, Math.max(3, Math.min(8, Math.floor(width / 80))));
    const axis =
      [0, 20, 40, 60, 80, 100]
        .map(
          (t) =>
            `<text x="0" y="${y(t) + 4}">${t}</text><path d="M${x0} ${y(t)}H${x1}" stroke="#e5e9ef" stroke-dasharray="4 4"/>`,
        )
        .join('') +
      Array.from({ length: ticks }, (_, j) => {
        const i = Math.round((j * (n - 1)) / (ticks - 1));
        return `<text x="${x(i)}" y="${height - 3}" text-anchor="middle">${dates[i].slice(5).replace('-', '/')}</text>`;
      }).join('');
    const lines = items
      .map((p, i) => {
        const line = path(
          p.series.map((v, j) => [x(j), y(v)]),
          n <= 45,
        );
        return `<path d="${line}V${bottom}H${x0}Z" fill="url(#area${i}${modal.open})"/><path d="${line}" stroke="${colors[i]}" stroke-width="2.6" fill="none" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${x1}" cy="${y(p.series.at(-1))}" r="4.5" fill="${colors[i]}" stroke="white" stroke-width="2"/>`;
      })
      .join('');
    el.innerHTML = `<svg width="${width}" height="${height}" fill="#808a9c" font-size="12"><defs>${colors.map((c, i) => `<linearGradient id="area${i}${modal.open}" x2="0" y2="1"><stop stop-color="${c}" stop-opacity="${i ? '.07' : '.15'}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></linearGradient>`).join('')}</defs>${axis}${lines}<g id="hover"></g></svg><div class="tooltip" hidden></div>`;
    const tip = el.querySelector('.tooltip'),
      mark = el.querySelector('g');
    el.onpointermove = el.onpointerdown = (e) => {
      const j = Math.max(
        0,
        Math.min(
          n - 1,
          Math.round(((e.clientX - el.getBoundingClientRect().left - x0) / (x1 - x0)) * (n - 1)),
        ),
      );
      mark.innerHTML =
        `<path d="M${x(j)} ${top}V${bottom}" stroke="#94a3b8" stroke-dasharray="4 3"/>` +
        items
          .map(
            (p, i) =>
              `<circle cx="${x(j)}" cy="${y(p.series[j])}" r="4.5" fill="${colors[i]}" stroke="white" stroke-width="2"/>`,
          )
          .join('');
      tip.hidden = false;
      tip.innerHTML =
        dates[j] +
        items
          .map(
            (p, i) =>
              `<div><b style="background:${colors[i]}"></b><span>${escapeText(p.name)}</span><strong>${+p.series[j].toFixed(2)}</strong></div>`,
          )
          .join('');
      tip.style.left =
        (x(j) + tip.offsetWidth + 10 < width ? x(j) + 10 : Math.max(0, x(j) - tip.offsetWidth - 10)) + 'px';
    };
    el.onpointerleave = () => {
      tip.hidden = true;
      mark.innerHTML = '';
    };
  }
  chartObserver = new ResizeObserver(paint);
  chartObserver.observe(el);
  paint();
}
