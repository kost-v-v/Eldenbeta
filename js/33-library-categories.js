(function () {
  const SUBCATEGORIES = {
    history: [
      ['all', 'Вся история'],
      ['origins', 'Происхождение мира'],
      ['erdtree', 'Эра Древа Эрд'],
      ['conflicts', 'Войны, изгнание и Вечные города'],
      ['shattering', 'Ночь Чёрных Ножей и Раскол']
    ],
    demigods: [
      ['all', 'Все полубоги'],
      ['golden-line', 'Золотой род'],
      ['caria', 'Дом Карии'],
      ['miquella', 'Микелла и Маления']
    ],
    powers: [
      ['all', 'Все внешние силы'],
      ['overview', 'Общие сведения'],
      ['mother', 'Аморфная Мать'],
      ['frenzy', 'Яростное Пламя'],
      ['fell-god', 'Падший бог и великаны'],
      ['rot', 'Воплощение гнили']
    ],
    factions: [
      ['all', 'Все организации'],
      ['golden-order', 'Золотой Порядок'],
      ['volcano-manor', 'Вулканово поместье'],
      ['dragon-cult', 'Культ древних драконов'],
      ['mohgwyn', 'Династия Могвин'],
      ['godskin', 'Культ божественной кожи'],
      ['dragon-communion', 'Драконье причастие']
    ]
  };

  function initLibraryCategories() {
    const list = document.getElementById('bookPageList');
    const subnav = document.getElementById('librarySubcategoryTabs');
    if (!list || !subnav || list.dataset.categoryFilterReady) return;
    list.dataset.categoryFilterReady = '1';
    const mainButtons = [...document.querySelectorAll('[data-lore-filter]')];
    const cards = [...list.querySelectorAll('[data-book-category]')];
    let activeCategory = 'all';
    let activeSubcategory = 'all';

    function renderSubcategories() {
      const options = SUBCATEGORIES[activeCategory];
      subnav.replaceChildren();
      if (!options) {
        subnav.hidden = true;
        return;
      }
      options.forEach(([value, label], index) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'lore-filter' + (index === 0 ? ' active' : '');
        button.dataset.loreSubfilter = value;
        button.textContent = label;
        button.addEventListener('click', () => {
          activeSubcategory = value;
          subnav.querySelectorAll('[data-lore-subfilter]').forEach(item =>
            item.classList.toggle('active', item === button)
          );
          renderCards();
        });
        subnav.appendChild(button);
      });
      subnav.hidden = false;
    }

    function renderCards() {
      cards.forEach(card => {
        const categoryMatches = activeCategory === 'all' ||
          card.dataset.bookCategory === activeCategory;
        const subcategoryMatches = activeSubcategory === 'all' ||
          card.dataset.bookSubcategory === activeSubcategory;
        card.hidden = !(categoryMatches && subcategoryMatches);
      });
    }

    mainButtons.forEach(button => {
      button.addEventListener('click', () => {
        activeCategory = button.dataset.loreFilter;
        activeSubcategory = 'all';
        mainButtons.forEach(item => item.classList.toggle('active', item === button));
        renderSubcategories();
        renderCards();
      });
    });
    renderCards();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initLibraryCategories, { once: true });
  } else {
    initLibraryCategories();
  }
})();
