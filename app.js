'use strict';

const drinks = [
  {
    key:'matcha', name:['Ягодная','матча'], bg:'#f4f9f2', kcal:310, product:34829,
    description:'Матча со льдом, клубничное пюре и воздушная малиновая пенка.',
    alt:'Холодная матча с клубничным пюре и малиновой пенкой',
    ingredients:'Зелёный чай матча, молоко, клубничное пюре, классический сироп, лёд и холодная сливочная пенка со вкусом малины.',
    decorations:['leaf','raspberry','ice','berry','leaf']
  },
  {
    key:'caramel', name:['Карамельный','макиато'], bg:'#fff8ee', kcal:250, product:413,
    description:'Эспрессо с холодным молоком, ванильным сиропом и карамелью.',
    alt:'Молочный айс макиато с эспрессо, льдом и карамельным соусом',
    ingredients:'Эспрессо, молоко, ванильный сироп, лёд и карамельный соус. Кофе наливают поверх молока, чтобы сохранить контрастные слои.',
    decorations:['bean','ice','bean','toffee','bean']
  },
  {
    key:'mango', name:['Манго и','питайя'], bg:'#fff5f6', kcal:100, product:40501,
    description:'Сочный манго, кусочки питайи и лёд в ярком тропическом рефрешере.',
    alt:'Ярко-розовый напиток со льдом и кусочками питайи',
    ingredients:'Фруктовая основа со вкусом манго и питайи, вода, лёд, экстракт зелёного кофе и кусочки сублимированной питайи. Напиток содержит кофеин.',
    decorations:['leaf','fruit','ice','dragonfruit','leaf']
  }
];

const $ = selector => document.querySelector(selector);
const all = selector => Array.from(document.querySelectorAll(selector));
const scene = $('.scene');
const picker = all('.picker button');
const dialog = $('dialog');
const panel = $('#panel');
const saveButton = $('#save');
const storageKey = 'summer-drinks:favorites:1';
let current = 0;
let saved = new Set();
let timer;
try {
  const values = JSON.parse(localStorage.getItem(storageKey) || '[]');
  if (Array.isArray(values)) saved = new Set(values.filter(key => drinks.some(d => d.key === key)));
} catch { /* The same controls work in memory when storage is disabled. */ }

function updateSaved() {
  const active = saved.has(drinks[current].key);
  saveButton.setAttribute('aria-pressed',String(active));
  saveButton.setAttribute('aria-label',active ? 'Убрать из избранного' : 'Добавить в избранное');
  saveButton.title = saveButton.getAttribute('aria-label');
  $('.count').textContent = saved.size;
  $('.count').hidden = !saved.size;
}

function toast(message) {
  const el = $('#toast');
  clearTimeout(timer);
  el.textContent = message;
  el.classList.add('show');
  timer = setTimeout(() => el.classList.remove('show'),2100);
}

saveButton.addEventListener('click',() => {
  const key = drinks[current].key;
  if (saved.has(key)) saved.delete(key);
  else saved.add(key);
  let persistent = true;
  try { localStorage.setItem(storageKey,JSON.stringify([...saved])); }
  catch { persistent = false; }
  updateSaved();
  toast(saved.has(key) ? (persistent ? 'Добавлено в избранное' : 'Сохранено до закрытия страницы') : 'Убрано из избранного');
});

function choose(index) {
  if (current === index || !drinks[index]) return;
  current = index;
  const drink = drinks[current];
  const title = drink.name.join(' ');
  document.body.dataset.flavour = drink.key;
  $('meta[name=theme-color]').content = drink.bg;
  document.title = title + ' — Starbucks · Летняя коллекция';
  $('#line1').textContent = drink.name[0];
  $('#line2').textContent = drink.name[1];
  $('.description').textContent = drink.description;
  $('.drink').src = 'assets/' + drink.key + '.webp';
  $('.drink').alt = drink.alt;
  scene.setAttribute('aria-label',title);
  all('.garnish').forEach((el,i) => { el.src = 'assets/' + drink.decorations[i] + '.webp'; });
  picker.forEach((b,i) => b.setAttribute('aria-pressed', String(current === i)));
  updateSaved();
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !scene.animate) return;
  [scene,$('h1'),$('.description')].forEach((el,i) => {
    el.getAnimations().forEach(a => a.cancel());
    el.animate([{opacity:.35,transform:i ? 'translateY(6px)' : 'scale(.94) rotate(-4deg)'},{opacity:1,transform:'none'}],
      {duration:i ? 270 : 420,easing:'cubic-bezier(.16,.76,.23,1)'});
  });
}

picker.forEach((button,i) => {
  button.addEventListener('click',()=> choose(i));
  button.addEventListener('keydown',e => {
    if (!['ArrowLeft','ArrowRight','Home','End'].includes(e.key)) return;
    e.preventDefault();
    let next = (i + (e.key === 'ArrowRight' ? 1 : -1) + drinks.length) % drinks.length;
    if (e.key === 'Home') next = 0;
    if (e.key === 'End') next = drinks.length-1;
    choose(next);
    picker[next].focus();
  });
});

let start = null;
scene.addEventListener('pointerdown',e => {
  if (e.isPrimary && e.button === 0) {
    scene.setPointerCapture(e.pointerId);
    start = {x:e.clientX,y:e.clientY,id:e.pointerId};
  }
});
scene.addEventListener('pointercancel',() => { start = null; });
scene.addEventListener('pointerup',e => {
  if (!start || start.id !== e.pointerId) return;
  const dx = e.clientX-start.x, dy = e.clientY-start.y;
  start = null;
  if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)*1.5) {
    choose((current + (dx < 0 ? 1 : -1) + drinks.length) % drinks.length);
  }
});

const heading = title => '<h2 id="modal-heading">' + title + '</h2>';
const row = (drink,i) => '<button class="item" data-choose="' + i + '"><img src="assets/' + drink.key + '.webp" alt="">' + drink.name.join(' ') + '</button>';
const allDrinks = '<button class="primary" data-return>К напиткам</button>';
function openPanel(type) {
  const d = drinks[current];
  if (type === 'details') {
    panel.innerHTML = '<div class="photo"><img alt="" src="assets/' + d.key + '.webp"></div>' + heading(d.name.join(' ')) +
      '<div class="facts"><span>Grande · 473 мл</span><span>' + d.kcal + ' ккал</span></div><p>' + d.ingredients +
      '</p><p class="note">Значения для стандартной порции Grande в меню США. Состав и доступность зависят от страны.</p>' +
      '<a class="link" href="https://www.starbucks.com/menu/product/' + d.product + '/iced" target="_blank" rel="noopener noreferrer">Состав на сайте Starbucks</a>';
  } else if (type === 'about') {
    panel.innerHTML = heading('Летняя коллекция') +
      '<p>Три холодных напитка из меню Starbucks в США. Выбирайте между ягодной матча, кофе с карамелью и тропическим рефрешером.</p>' +
      drinks.map(row).join('') + '<p class="note">Независимый дизайн-концепт. Проект не связан со Starbucks и не принимает заказы. Изображения созданы с помощью ИИ.</p>';
  } else if (type === 'saved') {
    const rows = drinks.map((drink,i) => saved.has(drink.key) ? row(drink,i) : '').join('');
    panel.innerHTML = heading('Избранное') + (rows ? rows + '<p class="note">Избранное хранится в этом браузере.</p>' :
      '<p>Здесь появятся любимые напитки. Нажмите на сердечко рядом с кнопкой «О напитке», чтобы сохранить свой выбор.</p>') + allDrinks;
  } else if (type === 'menu') {
    panel.innerHTML = heading('Меню') + '<button class="item" data-return>Напитки</button><button class="item" data-panel="about">О коллекции</button><button class="item" data-panel="saved">Избранное (' + saved.size + ')</button><a class="item" href="https://www.starbucks.com/store-locator" target="_blank" rel="noopener noreferrer">Найти кофейню</a>';
  } else return;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
  $('#close').focus({preventScroll:true});
}
document.addEventListener('click',e => {
  const button = e.target.closest('button');
  if (!button) return;
  if (button.dataset.panel) openPanel(button.dataset.panel);
  if (button.dataset.choose !== undefined) {
    choose(Number(button.dataset.choose));
    dialog.close();
    picker[current].focus({preventScroll:true});
  }
  if (button.id === 'close' || button.hasAttribute('data-return')) dialog.close();
});
dialog.addEventListener('click',e => { if (e.target === dialog) dialog.close(); });
updateSaved();
