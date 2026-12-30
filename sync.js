/**
 * Rebuild a private dashboard from local, authorized, aggregate CSV reports.
 * No network, background service, package installation or account required.
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { markets, readDataset } = require('./src/model');

function readReports(dir) {
  const reports = [];
  for (const geo of Object.keys(markets)) {
    for (const kind of ['trends', 'own']) {
      const file = geo + '.' + kind + '.csv';
      const full = path.join(dir, file);
      if (!fs.existsSync(full)) continue;
      if (reports.some((s) => s.geo === geo)) throw Error(geo + ' 有多个来源，请每个市场仅保留一种。');
      const stat = fs.lstatSync(full);
      if (!stat.isFile() || stat.size > 1048576) throw Error(file + ' 必须为不超过 1 MB 的普通文件。');
      try {
        const s = readDataset(fs.readFileSync(full, 'utf8'), geo, kind, file);
        s.id = 'local-' + geo;
        s.synced = true;
        reports.push(s);
      } catch (e) {
        throw Error(file + ' · ' + e.message);
      }
    }
  }
  if (!reports.length) throw Error('请将已授权的汇总数据放入 local 目录，例如 TH.trends.csv 或 TH.own.csv。');
  return reports;
}

function bundle(template, reports) {
  const marker = '/*LOCAL_REPORTS*/[]';
  if (!template.includes(marker)) throw Error('请使用未嵌入数据的 TrendPick.html。');
  const data = JSON.stringify(reports).replaceAll('<', '\\u003c');
  return template.replace(marker, () => data);
}

if (require.main === module) {
  try {
    const input = path.join(__dirname, 'local');
    const output = path.join(__dirname, 'private');
    fs.mkdirSync(input, { recursive: true, mode: 0o700 });
    const reports = readReports(input);
    const html = bundle(fs.readFileSync(path.join(__dirname, 'TrendPick.html'), 'utf8'), reports);
    fs.mkdirSync(output, { recursive: true, mode: 0o700 });
    const temp = path.join(output, 'TrendPick-' + process.pid + '.tmp');
    fs.writeFileSync(temp, html, { flag: 'wx', mode: 0o600 });
    fs.renameSync(temp, path.join(output, 'TrendPick.html'));
    console.log('已生成 private/TrendPick.html，仅供本地使用。');
    for (const s of reports) console.log(s.title, s.dates.at(-1), s.items.length + ' 个商品');
  } catch (e) {
    console.error('未更新榜单。' + e.message);
    process.exitCode = 1;
  }
}
module.exports = { readReports, bundle };
