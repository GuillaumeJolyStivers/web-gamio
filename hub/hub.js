const list = document.getElementById('games');
const empty = document.getElementById('empty');
const filters = document.getElementById('filters');

const games = await fetch('games.json').then(r => (r.ok ? r.json() : [])).catch(() => []);
let active = null;

function render() {
  list.replaceChildren();
  const shown = games.filter(g => !active || g.tags.includes(active));
  empty.hidden = shown.length > 0;
  for (const g of shown) {
    const li = document.createElement('li');
    const a = document.createElement('a');
    a.href = g.url;
    a.className = 'card';
    const thumb = document.createElement('div');
    thumb.className = 'thumb';
    if (g.thumbnail) {
      const img = document.createElement('img');
      img.src = g.thumbnail;
      img.alt = '';
      img.loading = 'lazy';
      thumb.append(img);
    } else {
      thumb.textContent = g.title.slice(0, 1);
    }
    const h = document.createElement('h2');
    h.textContent = g.title;
    const p = document.createElement('p');
    p.textContent = g.description;
    const tags = document.createElement('div');
    tags.className = 'tags';
    for (const t of g.tags) {
      const s = document.createElement('span');
      s.textContent = t;
      tags.append(s);
    }
    a.append(thumb, h, p, tags);
    li.append(a);
    list.append(li);
  }
}

const allTags = [...new Set(games.flatMap(g => g.tags))].sort();
for (const t of [null, ...allTags]) {
  const b = document.createElement('button');
  b.textContent = t ?? 'Tous';
  b.setAttribute('aria-pressed', String(t === active));
  b.onclick = () => {
    active = t;
    for (const x of filters.children) x.setAttribute('aria-pressed', String(x === b));
    render();
  };
  filters.append(b);
}
if (allTags.length === 0) filters.hidden = true;

render();
