'use strict';

(() => {
  const triggers = [...document.querySelectorAll('[data-site-menu]')];
  const drawer = document.createElement('dialog');
  if (!triggers.length || typeof drawer.showModal !== 'function') return;

  const root = document.currentScript.src;
  const links = [
    ['Contact Support', 'support.html'],
    ['About NELOA Ads', 'ads.html'],
    ['Privacy Policy', 'privacy-policy.html'],
    ['Terms of Use', 'terms.html'],
    ['Community Guidelines', 'community-guidelines.html'],
    ['Child Safety Standards', 'child-safety.html'],
    ['Delete Account', 'account-deletion.html'],
  ];
  drawer.className = 'help-drawer';
  drawer.id = 'help-drawer';
  drawer.setAttribute('aria-labelledby', 'help-drawer-title');

  const panel = document.createElement('div');
  panel.className = 'help-drawer-panel';
  const heading = document.createElement('div');
  heading.className = 'help-drawer-heading';
  const title = document.createElement('h2');
  title.id = 'help-drawer-title';
  title.textContent = 'Help & Policies';
  const close = document.createElement('button');
  close.type = 'button';
  close.textContent = 'Close';
  close.autofocus = true;
  close.addEventListener('click', () => drawer.close());
  heading.append(title, close);

  function makeLink(label, path) {
    const link = document.createElement('a');
    link.href = new URL(path, root).href;
    link.textContent = label;
    if (new URL(link.href).pathname === location.pathname) link.setAttribute('aria-current', 'page');
    return link;
  }

  const nav = document.createElement('nav');
  nav.setAttribute('aria-label', 'Help and policy pages');
  nav.append(...links.map(([label, path]) => makeLink(label, path)));
  const careers = makeLink('Careers', 'careers/');
  careers.className = 'help-drawer-careers';
  panel.append(heading, nav, careers);
  drawer.append(panel);
  document.body.append(drawer);

  let opener;
  for (const trigger of triggers) {
    trigger.setAttribute('aria-haspopup', 'dialog');
    trigger.setAttribute('aria-controls', drawer.id);
    trigger.setAttribute('aria-expanded', 'false');
    trigger.addEventListener('click', (event) => {
      if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      opener = trigger;
      drawer.showModal();
      trigger.setAttribute('aria-expanded', 'true');
      close.focus();
    });
  }
  drawer.addEventListener('click', (event) => {
    if (event.target === drawer) drawer.close();
  });
  drawer.addEventListener('close', () => {
    opener?.setAttribute('aria-expanded', 'false');
    opener?.focus();
  });
})();
