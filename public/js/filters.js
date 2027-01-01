/**
 * Simpler filters on the library page (with css/app.css): modules appear only
 * for the chosen collections, and the topics sit behind a button.
 */
(function () {
  const form = document.getElementById('library-search');
  if (!form) return;
  const chips = (name) => [...form.querySelectorAll(`.chip[data-filter="${name}"]`)];
  const groups = Object.fromEntries(['collection', 'module', 'topic']
    .map((n) => [n, chips(n)[0] && chips(n)[0].closest('.filter-group')]));
  for (const [name, group] of Object.entries(groups)) if (group) group.dataset.group = name;

  const pressed = (chip) => chip.getAttribute('aria-pressed') === 'true';

  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'topics-toggle';
  if (groups.topic) {
    groups.topic.before(toggle);
    groups.topic.hidden = !chips('topic').some(pressed);
    toggle.addEventListener('click', () => { groups.topic.hidden = !groups.topic.hidden; sync(); });
  }

  /** Reflect the filter state of library.js in the controls. */
  function sync() {
    const chosen = chips('collection').filter(pressed).map((c) => c.dataset.value);
    const own = chips('module').filter((c) => chosen.includes(c.dataset.value.split(':')[0]));
    // A module of a collection that is no longer chosen must not keep filtering.
    chips('module').filter((c) => chosen.length && pressed(c) && !own.includes(c)).forEach((c) => c.click());
    chips('module').forEach((c) => {
      c.hidden = !own.includes(c);
      c.classList.toggle('first', c === own[0]);
      c.classList.toggle('last', c === own[own.length - 1]);
    });
    if (groups.module) groups.module.hidden = !own.length;
    const topics = chips('topic').filter(pressed).length;
    toggle.textContent = topics ? `Topics (${topics})` : 'Topics';
    toggle.setAttribute('aria-expanded', String(groups.topic ? !groups.topic.hidden : false));
  }

  form.addEventListener('click', () => setTimeout(sync, 0));
  document.getElementById('reset-filters')?.addEventListener('click', () => setTimeout(sync, 0));
  sync();
})();
