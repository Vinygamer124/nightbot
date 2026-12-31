// Thêm tiểu bang/tỉnh vào ny/all2.json
const fs = require('fs');
const { State } = require('country-state-city');
const tzlookup = require('tz-lookup');

// Thứ tự ưu tiên khi trùng tên. Thêm mã nước vào đây nếu muốn.
const COUNTRIES = ['US','CA','AU','BR','MX','RU','ID','CN','IN','VN','JP','KR','PH','MY','TH','DE','GB','FR','ES','IT','AR','PK'];
const FILE = 'ny/all2.json', LIST = 'ny/generated.json';

const norm = s => s.toLowerCase().replace(/đ/g,'d').normalize('NFD').replace(/\p{M}/gu,'').replace(/[^a-z]+/g,' ').trim();

// Số phút (epoch) của 00:00 ngày 1/1/2027 theo múi giờ zone
function midnight(zone) {
  const utc = Date.UTC(2027, 0, 1);
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: zone, hourCycle: 'h23',
    year:'numeric', month:'numeric', day:'numeric', hour:'numeric', minute:'numeric' })
    .formatToParts(new Date(utc)).map(x => [x.type, +x.value]));
  const off = (Date.UTC(p.year, p.month-1, p.day, p.hour, p.minute) - utc) / 60000;
  return { time: utc/60000 - off, off };
}

const data = JSON.parse(fs.readFileSync(FILE));
if (fs.existsSync(LIST)) for (const k of JSON.parse(fs.readFileSync(LIST))) delete data[k];
const added = [];

for (const cc of COUNTRIES) {
  const flag = String.fromCodePoint(...[...cc].map(c => 127397 + c.charCodeAt(0)));
  for (const s of State.getStatesOfCountry(cc)) {
    if (!s.latitude || !s.longitude) continue;
    const { time, off } = midnight(tzlookup(+s.latitude, +s.longitude));
    const a = Math.abs(off), label = `UTC${off<0?'-':'+'}${a/60|0}${a%60 ? ':'+a%60 : ''}`;
    const name = norm(s.name);
    const short = name.replace(/ (province|state|oblast|krai|region|prefecture|republic)$/, '');
    for (const k of new Set([name, short])) {
      if (k.length < 3 || data[k]) continue;
      data[k] = [time, `${flag} (${label}) Until 2027:`, `${flag} Happy New Year! 🎆`, 0, ['d','h','m']];
      added.push(k);
    }
  }
}

// Tên dài đứng trước để lệnh chọn đúng
const sorted = Object.fromEntries(Object.entries(data).sort((a,b) => b[0].length - a[0].length));
fs.writeFileSync(FILE, JSON.stringify(sorted));
fs.writeFileSync(LIST, JSON.stringify(added));
console.log('Added', added.length, 'places,', fs.statSync(FILE).size, 'bytes');
