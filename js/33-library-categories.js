(function () {
  function initLibraryCategories() {
    const list = document.getElementById('bookPageList');
    if (!list || list.dataset.categoryFilterReady) return;
    list.dataset.categoryFilterReady = '1';
    const buttons = [...document.querySelectorAll('[data-lore-filter]')];
    const cards = [...list.querySelectorAll('[data-book-group]')];
    buttons.forEach(button => {
      button.addEventListener('click', () => {
        const category = button.dataset.loreFilter;
        buttons.forEach(item => item.classList.toggle('active', item === button));
        cards.forEach(card => {
          card.hidden = category !== 'all' && card.dataset.bookGroup !== category;
        });
      });
    });
    cards.forEach(card => { card.hidden = false; });
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initLibraryCategories, { once: true });
  } else {
    initLibraryCategories();
  }
})();
