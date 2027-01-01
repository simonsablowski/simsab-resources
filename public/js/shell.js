/**
 * The sidebar of the assessment-app look (css/app.css).
 *
 * On the library page it lists the collections and drives the collection filter.
 * On a resource page it lists the resources of that collection by module.
 */
(async function () {
  const shell = document.querySelector('.page-shell');
  if (!shell) return;

  const ICONS = {
    'all': '<path d="M4 5h6v6H4zM14 5h6v6h-6zM4 15h6v4H4zM14 15h6v4h-6z"/>',
    'coordination-collaboration-ai': '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>',
    'conflict-and-feedback': '<path d="M4 5h12v9H9l-5 4zM16 9h4v8l-3-2h-6"/>',
    'effective-meetings': '<path d="M5 6h14v14H5zM5 10h14M9 4v4M15 4v4"/>',
    'product-discovery-ai': '<circle cx="11" cy="11" r="6"/><path d="M16 16l4 4"/>',
  };
  const icon = (key) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[key] || ICONS.all}</svg>`;
  const esc = (s) => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

  const data = await fetch('/data/search-index.json').then((r) => r.json());
  const here = location.pathname.replace(/\.html$/, '');
  const current = data.resources.find((r) => r.url === here);
  const collections = [...new Map(data.resources.map((r) => [r.collection, r.collectionTitle])).entries()];

  const aside = document.createElement('aside');
  aside.className = 'sidebar';
  aside.innerHTML = '<a class="sidebar-title" href="/">Resource library</a>'
    + '<button type="button" class="sidebar-menu" aria-expanded="false">Menu</button>'
    + '<nav class="sidebar-nav" aria-label="Collections"></nav>'
    + '<p class="sidebar-foot">&copy; Simon Sablowski &amp; Giuseppe De Simone</p>';
  document.body.prepend(aside);
  const nav = aside.querySelector('nav');
  const menu = aside.querySelector('.sidebar-menu');
  menu.addEventListener('click', () => {
    menu.setAttribute('aria-expanded', String(aside.classList.toggle('open')));
  });

  /* ------------------------------------------------------- resource page */

  if (current) {
    const own = data.resources.filter((r) => r.collection === current.collection)
      .sort((a, b) => a.number.localeCompare(b.number));
    let html = `<a class="nav-item" href="/">${icon('all')}<span>All resources</span></a>`;
    html += collections.map(([slug, title]) =>
      `<a class="nav-item" href="/?collection=${slug}"${slug === current.collection ? ' aria-current="true"' : ''}>${icon(slug)}<span>${esc(title)}</span></a>`).join('');
    let module = null;
    for (const r of own) {
      const name = r.moduleTitle || 'Resources';
      if (name !== module) { html += `<h2>${esc(name)}</h2>`; module = name; }
      html += `<a class="nav-item sub" href="${r.url}"${r.url === current.url ? ' aria-current="page"' : ''}>${esc(r.title)}</a>`;
    }
    nav.innerHTML = html;
    return;
  }

  /* -------------------------------------------------------- library page */

  const form = document.getElementById('library-search');
  if (!form) return;
  const chips = (name) => [...form.querySelectorAll(`.chip[data-filter="${name}"]`)];
  const groups = Object.fromEntries(['collection', 'module', 'topic']
    .map((n) => [n, chips(n)[0] && chips(n)[0].closest('.filter-group')]));
  for (const [name, group] of Object.entries(groups)) if (group) group.dataset.group = name;

  nav.innerHTML = [['', 'All resources'], ...collections].map(([slug, title]) =>
    `<button type="button" class="nav-item" data-collection="${slug}">${icon(slug || 'all')}<span>${esc(title)}</span></button>`).join('');

  const pressed = (chip) => chip.getAttribute('aria-pressed') === 'true';
  const heading = document.querySelector('.hero h1');
  const names = new Map(collections);

  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'topics-toggle';
  if (groups.topic) {
    groups.topic.before(toggle);
    groups.topic.hidden = !chips('topic').some(pressed);
    toggle.addEventListener('click', () => { groups.topic.hidden = !groups.topic.hidden; sync(); });
  }

  /** Reflect the filter state of library.js in the sidebar and the controls. */
  function sync() {
    const chosen = chips('collection').filter(pressed).map((c) => c.dataset.value);
    const collection = chosen.length === 1 ? chosen[0] : '';
    if (heading) heading.textContent = names.get(collection) || 'All resources';
    nav.querySelectorAll('button').forEach((b) => b.setAttribute('aria-current', String(b.dataset.collection === collection)));
    const own = chips('module').filter((c) => c.dataset.value.startsWith(`${collection}:`));
    chips('module').forEach((c) => {
      c.hidden = !own.includes(c);
      c.classList.toggle('first', c === own[0]);
      c.classList.toggle('last', c === own[own.length - 1]);
    });
    if (groups.module) groups.module.hidden = !collection || !own.length;
    const topics = chips('topic').filter(pressed).length;
    toggle.textContent = topics ? `Topics (${topics})` : 'Topics';
    toggle.setAttribute('aria-expanded', String(groups.topic ? !groups.topic.hidden : false));
  }

  nav.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    // One collection at a time; its module filter starts empty.
    chips('module').filter(pressed).forEach((c) => c.click());
    chips('collection').forEach((c) => {
      if (pressed(c) !== (c.dataset.value === button.dataset.collection)) c.click();
    });
    aside.classList.remove('open');
    sync();
    window.scrollTo({ top: 0 });
  });

  form.addEventListener('click', () => setTimeout(sync, 0));
  document.getElementById('reset-filters')?.addEventListener('click', () => setTimeout(sync, 0));
  sync();
})();
