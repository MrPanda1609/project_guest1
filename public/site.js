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

if (typeof HTMLElement.prototype.showPopover === 'function') {
  const sectionNav = document.querySelector('.sections-nav');
  for (const toggle of sectionNav.querySelectorAll('.section-toggle')) {
    const panel = document.getElementById(toggle.getAttribute('popovertarget'));
    panel.addEventListener('beforetoggle', event => {
      if (event.newState !== 'open') return;
      const bounds = toggle.closest('.section-tab').getBoundingClientRect();
      const viewport = document.documentElement;
      const panelWidth = Math.min(304, viewport.clientWidth - 24);
      const left = Math.min(Math.max(12, bounds.left), viewport.clientWidth - panelWidth - 12);
      const below = viewport.clientHeight - bounds.bottom - 16;
      const above = bounds.top - 16;
      const alignAbove = below < 170 && above > below;

      panel.style.setProperty('--flyout-left', left + 'px');
      panel.style.setProperty('--flyout-top', alignAbove ? 'auto' : bounds.bottom + 6 + 'px');
      panel.style.setProperty('--flyout-bottom', alignAbove ? viewport.clientHeight - bounds.top + 6 + 'px' : 'auto');
      panel.style.setProperty('--flyout-height', Math.max(60, alignAbove ? above : below) + 'px');
    });
    toggle.hidden = false;
  }
  const closeFlyout = () => sectionNav.querySelector('.section-flyout:popover-open')?.hidePopover();
  sectionNav.addEventListener('scroll', closeFlyout, { passive: true });
  window.addEventListener('scroll', closeFlyout, { passive: true });
  window.addEventListener('resize', closeFlyout);
}

for (const carousel of document.querySelectorAll('[data-carousel]')) {
  const slides = Array.from(carousel.querySelectorAll('[data-slide]'));
  const controls = carousel.querySelector('.carousel-controls');
  const dots = carousel.querySelector('.carousel-dots');
  let selected = 0;
  let gesture;
  let suppressTap = false;

  function show(index, direction = Math.sign(index - selected)) {
    const next = (index + slides.length) % slides.length;
    if (next === selected) return;
    selected = next;
    slides.forEach((slide, position) => {
      slide.hidden = position !== selected;
      slide.classList.toggle('is-entering', position === selected);
      if (position === selected) slide.dataset.direction = direction > 0 ? 'next' : 'previous';
    });
    dots?.querySelectorAll('button').forEach((button, position) => {
      if (position === selected) button.setAttribute('aria-current', 'true');
      else button.removeAttribute('aria-current');
    });
  }

  controls.hidden = false;
  controls.querySelector('[data-previous]').addEventListener('click', () => show(selected - 1));
  controls.querySelector('[data-next]').addEventListener('click', () => show(selected + 1));

  carousel.addEventListener('pointerdown', event => {
    if (!event.isPrimary) return;
    suppressTap = false;
    if (event.pointerType === 'touch' && slides[selected].contains(event.target)) {
      gesture = { id: event.pointerId, x: event.clientX, y: event.clientY, slide: slides[selected] };
    }
  });
  carousel.addEventListener('pointermove', event => {
    if (gesture?.id !== event.pointerId) return;
    const dx = event.clientX - gesture.x;
    const dy = event.clientY - gesture.y;
    if (!suppressTap) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 8) return;
      if (Math.abs(dy) >= Math.abs(dx)) {
        gesture = undefined;
        return;
      }
      suppressTap = true;
      gesture.slide.classList.remove('is-entering');
      gesture.slide.classList.add('is-dragging');
    }
    gesture.slide.style.setProperty('--drag-x', Math.max(-64, Math.min(64, dx * .55)) + 'px');
  });
  function endGesture(event) {
    if (gesture?.id !== event.pointerId) return;
    const { slide, x } = gesture;
    gesture = undefined;
    slide.classList.remove('is-dragging');
    slide.style.removeProperty('--drag-x');
    const dx = event.clientX - x;
    if (event.type === 'pointerup' && suppressTap && Math.abs(dx) >= 44) {
      show(selected + (dx < 0 ? 1 : -1));
    }
  }
  carousel.addEventListener('pointerup', endGesture);
  carousel.addEventListener('pointercancel', endGesture);
  carousel.addEventListener('click', event => {
    if (suppressTap && event.detail && event.target.closest('[data-slide]')) {
      event.preventDefault();
      suppressTap = false;
    }
  }, true);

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
    const searchable = normalize(item.textContent + ' ' + (item.dataset.searchTags || ''));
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
  const template = document.getElementById('comment-item').content;
  const status = comments.querySelector('[role=status]');
  const input = comments.elements.comment;
  let saved = [];

  function render() {
    list.replaceChildren(...saved.map(text => {
      const item = template.firstElementChild.cloneNode(true);
      item.querySelector('p').textContent = text;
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
