import { cp, mkdir, readFile, readdir, unlink, writeFile } from 'node:fs/promises';

const posts = JSON.parse(await readFile('content/stories.json', 'utf8'));
const review = JSON.parse(await readFile('content/hexed.json', 'utf8'));
const sections = {
  'moi-nhat': 'Mới nhất',
  'dien-anh': 'Điện ảnh',
  'truyen-hinh': 'Truyền hình',
  sao: 'Sao',
  'van-hoa-giai-tri': 'Văn hóa & Giải trí',
  'trai-nghiem-song': 'Trải nghiệm sống',
  'duong-toi-kich-ban': 'Đường tới kịch bản',
};
const events = {
  'ngoi-sao-xanh': 'Ngôi Sao Xanh',
  'canh-dieu-vang': 'Cánh Diều Vàng',
  'bong-sen-vang': 'Bông Sen Vàng',
  haniff: 'HANIFF',
  oscar: 'Oscar',
  cannes: 'Cannes',
  venice: 'Venice',
};
const categories = { ...sections, ...events };
const actions = {
  menu: '<path d="M2 4h20M2 12h20M2 20h20"/>',
  home: '<path fill="currentColor" stroke="none" d="m12 2 10.7 9.1a1 1 0 0 1-.7 1.8h-2V22h-5.6v-7.4H9.6V22H4v-9.1H2a1 1 0 0 1-.7-1.8L12 2Z"/>',
  search: '<circle cx="10.3" cy="10.3" r="6.8"/><path d="m15.4 15.4 5.2 5.2"/>',
  left: '<path d="m15 3-9 9 9 9"/>',
  right: '<path d="m9 3 9 9-9 9"/>',
  down: '<path d="m4 9 8 7 8-7"/>',
  close: '<path d="m5 5 14 14M19 5 5 19"/>',
  star: '<path fill="currentColor" stroke="none" d="m12 1.2 3 7.1 7.7.6-5.9 5 1.9 7.5-6.7-4-6.7 4 1.9-7.5-5.9-5 7.7-.6z"/>',
};
const esc = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const articleLink = (post, root = '') => root + 'bai-viet/' + post.id + '.html';
const categoryLink = (id, root = '') => root + 'chuyen-muc/' + id + '.html';
const archive = rail => posts.filter(post => post.rail === rail);
const postsFor = id => posts.filter(post => id === 'moi-nhat' || post.category === id || post.topics?.includes(id));
const postById = id => posts.find(post => post.id === id);
const headingFor = post => post.deck ? post.title + ' – ' + post.deck : post.title;
const asset = (name, root = '') => root + 'assets/' + name + '.webp';
const assets = new Set(await readdir('public/assets'));
const intrinsicSizes = {
  'hexed-poster': [550, 783],
  'hexed-dark': [1400, 788],
  'hexed-witches': [1600, 900],
  'hexed-magic': [1200, 675],
  'hexed-credits': [750, 1112],
  'forgotten-poster': [750, 1125],
  promo: [736, 736],
};
const ids = new Set();
const isText = value => typeof value === 'string' && value.trim().length > 0;
const isWebLink = value => typeof value === 'string' && URL.canParse(value) && ['https:', 'http:'].includes(new URL(value).protocol);

for (const post of posts) {
  const { id, title, image, thumbnail, category, topics = [], body = [], tags = [], sources = [] } = post;
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id) || ids.has(id) || !title?.trim() ||
      !Object.hasOwn(sections, category) || topics.some(topic => !Object.hasOwn(categories, topic)) ||
      !assets.has(image + '.webp') || (thumbnail && !assets.has(thumbnail + '.webp')) ||
      !Array.isArray(tags) || tags.some(tag => typeof tag !== 'string' || !tag.trim() || tag.length > 100)) {
    throw new Error('Kiểm tra ID, tiêu đề, chuyên mục và ảnh của bài ' + id);
  }
  if (!Array.isArray(body) || body.some(block => {
    if (!block?.image) return !isText(block?.paragraph) && !isText(block?.heading);
    const { credit, size } = block;
    return !assets.has(block.image + '.webp') || !isText(block.alt) ||
      (size !== undefined && (!Array.isArray(size) || size.length !== 2 || size.some(side => !Number.isInteger(side) || side < 1))) ||
      (credit && (!isText(credit.name) || (credit.url && !isWebLink(credit.url)) ||
        (credit.licenseUrl && (!isWebLink(credit.licenseUrl) || !isText(credit.license)))));
  })) throw new Error('Kiểm tra văn bản hoặc ảnh trong thân bài ' + id);
  if (!Array.isArray(sources) || sources.some(source => !isText(source?.label) || !isWebLink(source?.url))) {
    throw new Error('Kiểm tra nguồn tham khảo của bài ' + id);
  }
  ids.add(id);
}

function icon(name) {
  return '<svg class="icon" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + actions[name] + '</svg>';
}

function photo(name, root, { eager = false, alt = '', sizes, size = intrinsicSizes[name] || [] } = {}) {
  const responsive = sizes && assets.has(name + '-800.webp')
    ? ' srcset="' + asset(name + '-800', root) + ' 800w, ' + asset(name, root) + (name === 'hexed' ? ' 1800w' : name === 'forgotten' ? ' 900w' : ' 1200w') + '" sizes="' + sizes + '"'
    : '';
  const [width, height] = size;
  const dimensions = width ? ' width="' + width + '" height="' + height + '"' : '';
  return '<img src="' + asset(name, root) + '"' + responsive + dimensions + ' alt="' + esc(alt) + '" decoding="async"' +
    (eager ? ' fetchpriority="high"' : ' loading="lazy"') + '>';
}

function masthead(root, active) {
  const home = root + 'index.html';
  const sectionItems = Object.entries(sections).map(([id, label]) => {
    const current = active === id ? ' aria-current="page"' : '';
    const href = categoryLink(id, root);
    const link = '<a href="' + href + '"' + current + '>' + esc(label) + '</a>';
    const submenu = 'section-' + id;
    const entries = postsFor(id).slice(0,3).map(post =>
      '<a href="' + articleLink(post, root) + '">' + esc(post.short || post.title) + '</a>').join('');
    return {
      link,
      tab: `<div class="section-tab">${link}
        <button type="button" class="section-toggle" popovertarget="${submenu}" aria-label="Mở mục ${esc(label)}" hidden>${icon('down')}</button>
        <div id="${submenu}" class="section-flyout" popover="auto">
          <a class="section-all" href="${href}">Xem tất cả <span class="visually-hidden">${esc(label)}</span></a>
          ${entries}
        </div>
      </div>`,
    };
  });
  const eventLinks = Object.entries(events).map(([id, label]) =>
    '<a href="' + categoryLink(id, root) + '"' + (active === id ? ' aria-current="page"' : '') + '>' + esc(label) + '</a>').join('');
  return `<a class="skip" href="#noi-dung">Đến nội dung</a>
  <header class="masthead">
    <nav class="events" aria-label="Giải thưởng và liên hoan phim"><div class="shell events-links">${eventLinks}</div></nav>
    <div class="identity shell">
      <a class="brand" href="${home}" aria-label="Thế Giới Điện Ảnh, trang chủ"><img src="${root}assets/logo.png" alt="Thế Giới Điện Ảnh"></a>
      <div class="tools">
        <details class="menu">
          <summary aria-label="Mở chuyên mục">${icon('menu')}</summary>
          <div class="menu-panel"><a href="${home}">Trang chủ</a>${sectionItems.map(item => item.link).join('')}</div>
        </details>
        <form class="search" action="${root}tim-kiem.html" role="search">
          <button type="submit" aria-label="Tìm kiếm">${icon('search')}</button>
          <input type="search" name="q" aria-label="Tìm kiếm bài viết" placeholder="Tìm kiếm" maxlength="100" required>
        </form>
      </div>
    </div>
    <div class="nav-bar">
      <nav class="shell sections-nav" aria-label="Chuyên mục">
        <a class="nav-home" href="${home}" aria-label="Trang chủ"${active === 'home' ? ' aria-current="page"' : ''}>${icon('home')}</a>
        ${sectionItems.map(item => item.tab).join('')}
      </nav>
    </div>
  </header>`;
}

function footer() {
  return `<footer class="site-footer">
    <div class="shell footer-inner">
      <h2>Tạp chí Thế Giới Điện Ảnh Online</h2>
      <address>
        <p>Cơ quan chủ quản: Hội Điện ảnh Việt Nam</p>
        <p>Giấy phép hoạt động số 457/GP-BTTTT, Bộ Thông tin và Truyền thông cấp ngày 15/12/2023</p>
        <p>Tổng biên tập: Hoàng Anh Tuấn</p>
        <p>Tòa soạn: 51 Trần Hưng Đạo, Phường Cửa Nam, Hà Nội</p>
        <p>Điện thoại: <a href="tel:+842439431492">024 3943 1492</a></p>
        <p>Bài vở cộng tác: <a href="mailto:websitethegioidienanh@gmail.com">websitethegioidienanh@gmail.com</a></p>
      </address>
      <p class="footer-rights">Chỉ được sao chép nội dung khi có sự đồng ý bằng văn bản.</p>
      <p class="footer-follow">Theo dõi Tạp chí Thế Giới Điện Ảnh Online tại <a href="https://thegioidienanh.vn/">thegioidienanh.vn</a>.</p>
      <p class="footer-note">Bản xem trước giao diện</p>
    </div>
  </footer>`;
}

function document({root = '', title, description, active, main}) {
  return `<!doctype html>
<html lang="vi">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#242443">
  <meta name="description" content="${esc(description)}">
  <title>${esc(title)} | Thế Giới Điện Ảnh</title>
  <link rel="stylesheet" href="${root}styles.css">
  <link rel="icon" href="${root}assets/logo.png" type="image/png">
  <script defer src="${root}site.js"></script>
</head>
<body>
${masthead(root, active)}
${main}
${footer()}
</body>
</html>
`;
}

function line(label, level = 'h2', emblem = '') {
  return '<' + level + ' class="section-title">' + (emblem ? icon(emblem) : '') + '<span>' + esc(label) + '</span></' + level + '>';
}

function card(post, root = '', mode = 'row', short = false) {
  const title = short ? post.short || post.title : post.title;
  const summary = ['row', 'lead'].includes(mode) && (post.summary || post.deck);
  const tags = post.tags?.length ? ' data-search-tags="' + esc(post.tags.join(' ')) + '"' : '';
  return `<a class="story story--${mode}" href="${articleLink(post, root)}"${tags}>
    <div class="story-media">${photo(post.thumbnail || post.image, root)}</div>
    <div class="story-text"><h3>${esc(title)}</h3>
    ${mode === 'overlay' && !post.short && post.deck ? '<p>' + esc(post.deck) + '</p>' : ''}
    ${summary ? '<p>' + esc(summary) + '</p>' : ''}</div>
  </a>`;
}

const cards = (items, root, mode, short) => items.map(post => card(post, root, mode, short)).join('');

function banner(post, root, { primary = false, slide = false } = {}) {
  const heading = post.id === 'hexed'
    ? '<strong>' + esc(post.title) + '</strong><span> – ' + esc(post.deck) + '</span>'
    : '<strong>' + esc(post.title) + '</strong>' + (post.deck ? '<span>' + esc(post.deck) + '</span>' : '');
  const tag = slide ? 'h2' : 'h1';
  const inner = `<div class="hero-photo">${photo(post.image, root, {eager:primary || !slide, sizes:'(max-width: 760px) 96vw, (max-width: 1800px) 76vw, 1440px'})}</div>
    <div class="hero-text">
      <span class="hero-category">${esc(sections[post.category])}</span>
      <${tag}>${heading}</${tag}>
      ${!slide && post.author ? '<p class="byline">Bài viết của ' + esc(post.author) + '</p>' : ''}
    </div>`;
  return slide ? '<a class="hero" href="' + articleLink(post, root) + '">' + inner + '</a>' : '<div class="hero">' + inner + '</div>';
}

function carouselControls(label) {
  return `<div class="carousel-controls" hidden>
    <button type="button" data-previous aria-label="${label} trước">${icon('left')}</button>
    <button type="button" data-next aria-label="${label} tiếp theo">${icon('right')}</button>
  </div>`;
}

function promo(root = '') {
  return `<aside class="promo" aria-label="Quảng cáo mẫu">
    ${photo('promo', root, {alt:'Banner VNPAY Cả nhà xem phim'})}
    <span class="promo-label">Ad</span>
    <button type="button" class="promo-close" aria-label="Đóng quảng cáo" hidden>${icon('close')}</button>
  </aside>`;
}

function homePage() {
  const slides = [postById('spider-verse'), postById('hexed'), postById('hon-dao-quen-lang')];
  const picks = [...archive('picks'), postById('arcane'), postById('doraemon-45'), postById('hon-dao-quen-lang'), postById('minions'), postById('tangled-live-action'), postById('hexed')];
  return document({
    title:'Tin điện ảnh, truyền hình và văn hóa', description:'Tin điện ảnh, truyền hình, văn hóa và giải trí.', active:'home',
    main:`<main id="noi-dung" class="shell home-content">
      <h1 class="visually-hidden">Thế Giới Điện Ảnh</h1>
      <section class="featured" aria-label="Tin nổi bật">
        <div class="hero-carousel" data-carousel>
          ${slides.map((post,index) => '<div class="hero-slide" data-slide' + (index ? ' hidden' : '') + '>' + banner(post, '', {primary:index === 0,slide:true}) + '</div>').join('')}
          ${carouselControls('Bài nổi bật')}
        </div>
        <div class="highlights">${cards(archive('highlight'), '', 'overlay', true)}</div>
      </section>
      <section class="television">
        ${line(sections['truyen-hinh'])}
        <div class="tv-grid">
          <div class="tv-list">${cards(archive('tv'), '', 'mini')}</div>
          ${card(archive('tv-lead')[0], '', 'lead')}
        </div>
      </section>
      <div class="editorial-grid">
        <section class="film-column">
          ${line(sections['dien-anh'])}
          <div class="film-list">${cards(archive('film'), '', 'row')}</div>
        </section>
        <aside class="culture-column">
          <section>${line(sections['van-hoa-giai-tri'])}
            <div class="culture-list">${cards(archive('culture'), '', 'square')}</div>
          </section>
          ${promo()}
        </aside>
      </div>
      <section class="picks">
        ${line('Đừng bỏ lỡ', 'h2', 'star')}
        <div class="picks-carousel" data-carousel>
          ${[0,3,6].map((index) => '<div class="picks-grid" data-slide' + (index ? ' hidden' : '') + '>' + cards(picks.slice(index,index+3), '', 'pick', true) + '</div>').join('')}
          ${carouselControls('Nhóm bài')}
          <div class="carousel-dots" hidden>${[1,2,3].map((index) => '<button type="button" data-goto="' + (index-1) + '" aria-label="Nhóm bài ' + index + '"></button>').join('')}</div>
        </div>
      </section>
    </main>`,
  });
}

function breadcrumb(post, root) {
  return `<nav class="breadcrumb" aria-label="Đường dẫn">
    <span class="breadcrumb-label">Bạn đang ở</span>
    <a href="${root}index.html">Trang chủ</a>
    <a href="${categoryLink(post.category, root)}">${esc(sections[post.category])}</a>
    <span aria-current="page">${esc(headingFor(post))}</span>
  </nav>`;
}
function figure(name, root, alt, caption = '', {size, credit} = {}) {
  const creditName = credit?.url
    ? '<a href="' + esc(credit.url) + '">' + esc(credit.name) + '</a>'
    : esc(credit?.name || '');
  const license = credit?.licenseUrl
    ? '<a href="' + esc(credit.licenseUrl) + '">' + esc(credit.license) + '</a>'
    : esc(credit?.license || '');
  const attribution = credit ? '<span class="image-credit">' + creditName +
    (license ? ' · ' + license : '') + (credit.edits ? ' · ' + esc(credit.edits) : '') + '</span>' : '';
  const layout = size?.[1] > size?.[0] ? ' class="figure--portrait"' : '';
  return '<figure' + layout + '>' + photo(name,root,{alt,size}) +
    (caption || credit ? '<figcaption>' + esc(caption) + attribution + '</figcaption>' : '') + '</figure>';
}

function articleBody(post, root) {
  const lead = post.summary ? '<p class="intro">' + esc(post.summary) + '</p>' : '';
  const content = (post.body || []).map(block => {
    if (block.image) return figure(block.image, root, block.alt, block.caption, block);
    if (block.heading) return '<h2>' + esc(block.heading) + '</h2>';
    return '<p>' + esc(block.paragraph) + '</p>';
  }).join('');
  return lead + content || '<p class="small">Nội dung bài viết đang được cập nhật.</p>';
}

function sourcesFor(post) {
  if (!post.sources?.length) return '';
  const links = post.sources.map(({label, url}) =>
    '<li><a href="' + esc(url) + '">' + esc(label) + '</a></li>').join('');
  return '<section class="article-sources"><h2>Nguồn tham khảo</h2><ul>' + links + '</ul></section>';
}

function tagsFor(post, root) {
  if (!post.tags?.length) return '';
  return `<nav class="article-tags" aria-label="Hashtag">
    <span>Hashtag</span>
    ${post.tags.map(tag => '<a href="' + root + 'tim-kiem.html?q=' + encodeURIComponent(tag) + '">' + esc(tag) + '</a>').join('')}
  </nav>`;
}

function comments(root) {
  const avatar = '<img class="comment-avatar" src="' + asset('comment-avatar', root) + '" width="36" height="36" loading="lazy" alt="">';
  return `<section class="comment-section" id="binh-luan" aria-labelledby="comment-heading">
    <h2 class="section-title" id="comment-heading"><span>Bình luận</span></h2>
    <form class="comment-form" data-comments hidden>
      <label for="comment">Ý kiến của bạn</label>
      <textarea id="comment" name="comment" rows="4" maxlength="1200" required placeholder="Nhập ít nhất 10 từ"></textarea>
      <p class="small">Bình luận thử được lưu trên trình duyệt này.</p>
      <button type="submit">Gửi</button>
      <p role="status" class="comment-status"></p>
    </form>
    <ul class="comments-list" data-comment-list></ul>
    <template id="comment-item"><li>${avatar}<p></p></li></template>
    <div class="sample-comments">
      <p class="small">Bình luận từ bản mẫu</p>
      <ul class="comments-list">${review.comments.map(comment => '<li>' + avatar + '<p>' + esc(comment) + '</p></li>').join('')}</ul>
    </div>
  </section>`;
}

function articlePage(post) {
  const root = '../';
  const isReview = post.id === 'hexed';
  const trends = archive('culture').slice(1);
  const related = isReview
    ? [postById('hexed-phim-hoat-hinh-moi'), postById('disney-gap-kho-voi-hexed'), postById('disney-va-ky-uc')]
    : posts.filter(item => item.id !== post.id && item.category === post.category).slice(0, 3);
  const sidebar = `<aside class="article-sidebar">
    <section>${line('Đang thịnh hành')}<div class="culture-list">${cards(trends,root,'square',true)}</div></section>
    ${related.length ? '<section>' + line('Bài viết liên quan') + '<div class="culture-list">' + cards(related,root,'square',true) + '</div></section>' : ''}
    ${isReview ? '<section>' + line('Đề xuất') + '<a class="recommend" href="' + articleLink(postById('hon-dao-quen-lang'),root) + '">' + photo('forgotten-poster',root,{ alt:'Hòn Đảo Quên Lãng, poster phim' }) + '</a>' + promo(root) + '</section>' + comments(root) : ''}
  </aside>`;
  const filmPhotoCredit = 'Hexed (Ảnh do Disney cung cấp)';
  const reviewBody = `<p class="intro">${esc(review.intro)}</p>
    ${review.opening.map(p => '<p>' + esc(p) + '</p>').join('')}
    <div class="review-triptych">
      ${figure('hexed-poster',root,'Poster phim Hexed')}
      ${figure('hexed-magic',root,'Billie nhìn tia sáng trên bàn tay')}
      <p>${esc(review.aside)}</p>
    </div>
    <h2>${esc(review.sections[0].heading)}</h2>
    <p>${esc(review.sections[0].paragraphs[0])}</p>
    ${figure('hexed-dark',root,'Hai nhân vật trong một cảnh phim',filmPhotoCredit)}
    <p>${esc(review.sections[0].paragraphs[1])}</p>
    <h2>${esc(review.sections[1].heading)}</h2>
    <p>${esc(review.sections[1].paragraphs[0])}</p>
    ${figure('hexed-witches',root,'Ba phù thủy trong khu rừng',filmPhotoCredit)}
    <p>${esc(review.sections[1].paragraphs[1])}</p>
    <details class="credits" open><summary>Xem thêm ${icon('down')}</summary>
      <div class="credits-inner">
        <p class="review-score" aria-label="4 trên 5 sao theo bản mẫu">★★★★☆</p>
        <p class="release">${esc(review.release)}</p>
        <div class="film-facts">
          ${figure('hexed-credits',root,'Poster chính thức của Hexed')}
          <div>
            <dl>${review.credits.map(([name,value]) => '<div><dt>' + esc(name) + '</dt><dd>' + esc(value) + '</dd></div>').join('')}</dl>
            ${tagsFor(post, root)}
          </div>
        </div>
      </div>
    </details>`;
  return document({
    root, title: headingFor(post), description:post.summary || post.deck || post.title, active:post.category,
    main:`<main id="noi-dung" class="shell article-page">
      ${breadcrumb(post,root)}
      <article>
        ${banner(post,root)}
        <div class="reading-grid">
          <div class="article-body">${isReview ? reviewBody : articleBody(post, root) + tagsFor(post, root) + sourcesFor(post)}</div>
          ${sidebar}
        </div>
      </article>
    </main>`,
  });
}

function listing(id) {
  const root = '../';
  const filtered = postsFor(id);
  return document({
    root, title:categories[id], description:'Bài viết trong chuyên mục ' + categories[id], active:id,
    main:`<main id="noi-dung" class="shell listing"><h1>${esc(categories[id])}</h1>
    ${filtered.length ? '<div class="listing-grid">' + cards(filtered, root, 'lead', true) + '</div>' : '<p class="empty">Chuyên mục này chưa có bài viết.</p>'}
    <a class="back" href="../index.html">Về trang chủ</a></main>`,
  });
}

function searchPage() {
  return document({
    title:'Tìm kiếm', description:'Tìm bài viết của Thế Giới Điện Ảnh.',
    main:`<main id="noi-dung" class="shell listing"><h1>Kết quả tìm kiếm</h1>
    <p data-search-status role="status"></p><div class="listing-grid" data-search-results></div>
    <template id="search-items">${cards(posts, '', 'lead')}</template>
    <noscript><p>Bật JavaScript để tìm kiếm bài viết.</p></noscript>
    <a class="back" href="index.html">Về trang chủ</a></main>`,
  });
}

await mkdir('dist/bai-viet', { recursive: true });
await mkdir('dist/chuyen-muc', { recursive: true });
await cp('public', 'dist', { recursive: true });
for (const file of await readdir('dist/bai-viet')) {
  if (file.endsWith('.html') && !ids.has(file.slice(0,-5))) await unlink('dist/bai-viet/' + file);
}
await Promise.all([
  writeFile('dist/index.html', homePage()),
  writeFile('dist/tim-kiem.html', searchPage()),
  ...posts.map(post => writeFile('dist/bai-viet/' + post.id + '.html', articlePage(post))),
  ...Object.keys(categories).map(id => writeFile('dist/chuyen-muc/' + id + '.html', listing(id))),
]);
console.log('Đã tạo trang chủ, ' + posts.length + ' trang tin và ' + Object.keys(categories).length + ' trang chuyên mục.');
