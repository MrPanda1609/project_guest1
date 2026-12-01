const menu = document.querySelector('.menu');
const menuToggle = menu.querySelector('summary');

document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.open) {
    menu.open = false;
    menuToggle.focus();
  }
});
document.addEventListener('click', event => {
  if (menu.open && !menu.contains(event.target)) menu.open = false;
});

for (const carousel of document.querySelectorAll('[data-carousel]')) {
  const slides = Array.from(carousel.querySelectorAll('[data-slide]'));
  const controls = carousel.querySelector('.carousel-controls');
  const dots = carousel.querySelector('.carousel-dots');
  let selected = 0;

  function show(index) {
    selected = (index + slides.length) % slides.length;
    slides.forEach((slide, position) => {
      slide.hidden = position !== selected;
      slide.classList.toggle('is-entering', position === selected);
    });
    dots?.querySelectorAll('button').forEach((button, position) => {
      if (position === selected) button.setAttribute('aria-current', 'true');
      else button.removeAttribute('aria-current');
    });
  }

  controls.hidden = false;
  controls.querySelector('[data-previous]').addEventListener('click', () => show(selected - 1));
  controls.querySelector('[data-next]').addEventListener('click', () => show(selected + 1));
  if (dots) {
    dots.hidden = false;
    dots.firstElementChild.setAttribute('aria-current', 'true');
    dots.addEventListener('click', event => {
      const button = event.target.closest('[data-goto]');
      if (button) show(Number(button.dataset.goto));
    });
  }
}

for (const close of document.querySelectorAll('.promo-close')) {
  close.hidden = false;
  close.addEventListener('click', () => { close.closest('.promo').hidden = true; });
}

const searchResults = document.querySelector('[data-search-results]');
if (searchResults) {
  const normalize = value => value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replaceAll('đ','d');
  const term = (new URLSearchParams(location.search).get('q') || '').trim().slice(0,100);
  const words = normalize(term).split(/\s+/).filter(Boolean);
  const collection = document.getElementById('search-items').content;
  const matches = Array.from(collection.children).filter(item => {
    const searchable = normalize(item.textContent);
    return words.length && words.every(word => searchable.includes(word));
  });
  searchResults.append(...matches.map(item => item.cloneNode(true)));
  const status = document.querySelector('[data-search-status]');
  status.textContent = words.length
    ? matches.length ? matches.length + ' bài viết cho “' + term + '”' : 'Không tìm thấy bài viết cho “' + term + '”.'
    : 'Nhập từ khóa để tìm bài viết.';
  document.querySelector('.search input').value = term;
}

const comments = document.querySelector('[data-comments]');
if (comments) {
  const storedKey = 'tgda-local-comments-hexed';
  const list = document.querySelector('[data-comment-list]');
  const status = comments.querySelector('[role=status]');
  const input = comments.elements.comment;
  let saved = [];

  function render() {
    list.replaceChildren(...saved.map(text => {
      const item = document.createElement('li');
      item.textContent = text;
      return item;
    }));
  }

  try {
    const value = JSON.parse(localStorage.getItem(storedKey) || '[]');
    if (Array.isArray(value)) saved = value.filter(text => typeof text === 'string').slice(0,30);
  } catch {
    status.textContent = 'Trình duyệt hiện không đọc được bình luận đã lưu.';
  }

  comments.hidden = false;
  render();
  comments.addEventListener('submit', event => {
    event.preventDefault();
    const text = input.value.trim();
    if (text.split(/\s+/).filter(Boolean).length < 10) {
      status.textContent = 'Vui lòng nhập ít nhất 10 từ.';
      input.focus();
      return;
    }

    const next = [text, ...saved].slice(0,30);
    try {
      localStorage.setItem(storedKey, JSON.stringify(next));
    } catch {
      status.textContent = 'Trình duyệt hiện không cho phép lưu bình luận.';
      return;
    }
    saved = next;
    render();
    comments.reset();
    status.textContent = 'Đã lưu bình luận trên trình duyệt này.';
  });
}
