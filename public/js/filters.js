/**
 * Drop-downs for the library filters (with css/app.css).
 *
 * The filter buttons written by scripts/build.mjs stay in the page, hidden, and
 * library.js keeps listening to them. Choosing an option here presses them.
 */
(function () {
  const form = document.getElementById('library-search');
  if (!form) return;
  const chips = (name) => [...form.querySelectorAll(`.chip[data-filter="${name}"]`)];
  const pressed = (chip) => chip.getAttribute('aria-pressed') === 'true';
  const collectionOf = (chip) => chip.dataset.value.split(':')[0];

  const row = document.createElement('div');
  row.className = 'selects';

  const selects = [['collection', 'Collection', 'All collections'], ['module', 'Module', 'All modules'], ['topic', 'Topic', 'All topics']]
    .filter(([name]) => chips(name).length)
    .map(([name, label, all]) => {
      chips(name)[0].closest('.filter-group').hidden = true;
      const wrap = document.createElement('label');
      wrap.className = 'select-field';
      const select = document.createElement('select');
      const caption = document.createElement('span');
      caption.textContent = label;
      wrap.append(caption, select);
      row.append(wrap);
      select.addEventListener('change', () => {
        chips(name).forEach((c) => { if (pressed(c) !== (c.dataset.value === select.value)) c.click(); });
        // A module of another collection must not keep filtering.
        if (name === 'collection' && select.value) {
          chips('module').filter((c) => pressed(c) && collectionOf(c) !== select.value).forEach((c) => c.click());
        }
        sync();
      });
      return { name, all, select };
    });
  form.append(row);

  const option = (chip) => new Option(chip.textContent.trim(), chip.dataset.value);

  /** Show the filter state of library.js in the drop-downs. */
  function sync() {
    const chosen = chips('collection').filter(pressed).map((c) => c.dataset.value);
    for (const { name, all, select } of selects) {
      const active = chips(name).filter(pressed);
      select.replaceChildren(new Option(all, ''));
      if (name === 'module') {
        // The modules of the chosen collection, or all of them grouped by collection.
        for (const collection of chips('collection')) {
          const slug = collection.dataset.value;
          if (chosen.length && !chosen.includes(slug)) continue;
          const own = chips('module').filter((c) => collectionOf(c) === slug);
          if (!own.length) continue;
          const group = document.createElement('optgroup');
          group.label = collection.textContent.trim();
          group.append(...own.map(option));
          select.append(group);
        }
      } else {
        select.append(...chips(name).map(option));
      }
      // A shared link can carry several values of one filter.
      if (active.length > 1) {
        select.add(new Option(`${active.length} selected`, '*'), 1);
        select.value = '*';
      } else {
        select.value = active.length ? active[0].dataset.value : '';
      }
      // Some collections have no modules.
      select.disabled = select.options.length === 1;
    }
  }

  document.getElementById('reset-filters')?.addEventListener('click', () => setTimeout(sync, 0));
  sync();
})();
