(() => {
  document.addEventListener('click', (event) => {
    const closeButton = event.target.closest('[data-close-menu]');
    if (closeButton) {
      const menu = closeButton.closest('details');
      if (menu) menu.open = false;
    }

    const menuLink = event.target.closest('.mobile-menu__list a');
    if (menuLink) {
      const menu = menuLink.closest('details');
      if (menu) menu.open = false;
    }
  });

  const contactForm = document.querySelector('[data-demo-contact-form]');
  const contactStatus = document.querySelector('[data-demo-contact-status]');
  if (contactForm && contactStatus) {
    contactForm.addEventListener('submit', (event) => {
      event.preventDefault();
      contactStatus.hidden = false;
      contactForm.reset();
    });
  }
})();
