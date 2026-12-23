'use strict';

const $ = selector => document.querySelector(selector);
const all = selector => Array.from(document.querySelectorAll(selector));
const root = document.documentElement;
const platforms = all('.platform[data-os]');
const quick = $('#quick-download');
const navigation = $('#navigation');
const mobileMenu = $('.burger');
const gallery = $('#screenshots');
const shotNames = {
  ru: ['Главное окно', 'Настройки', 'Аккаунты'],
  en: ['Main window', 'Settings', 'Accounts'],
};

function readPreference(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}

function savePreference(key, value) {
  try { localStorage.setItem(key, value); } catch { /* The current tab still works. */ }
}

function detectPlatform() {
  const ua = navigator.userAgent;
  if (/CrOS/i.test(ua)) return 'chromeos';
  if (/Android|iPhone|iPad|iPod|Mobile/i.test(ua) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) return null;
  if (/Windows/i.test(ua)) return 'windows';
  if (/Macintosh/i.test(ua)) return 'macos';
  if (/Linux/i.test(ua)) return 'linux';
  return null;
}

const detected = platforms.find(link => link.dataset.os === detectPlatform());
let language = 'ru';
const release = window.legacyRelease;
let shotIndex = 0;
let sceneIndex = 0;
let hintTimer;

// The same source links feed the main button, platform picker and download section.
for (const link of all('.platform[data-mirror]')) {
  link.target = '_blank';
  link.rel = 'noopener';
  const backup = document.createElement('a');
  backup.href = 'https://github.com/bUmmy1337/legacylauncher/releases/download/launcher/' + link.dataset.mirror;
  backup.append(link.firstElementChild.cloneNode(true), link.querySelector('strong').cloneNode(true));
  backup.append(link.lastElementChild.cloneNode(true));
  $('.backup-list').append(backup);
}
for (const link of platforms) {
  const option = link.cloneNode(true);
  option.className = '';
  option.querySelector('small').remove();
  option.querySelector('.action').remove();
  $('#platforms a:last-child').before(option);
}
if (detected) {
  detected.classList.add('detected');
  quick.href = detected.href;
  quick.target = '_blank';
  quick.rel = 'noopener';
  if (detected.dataset.mirror) quick.dataset.mirror = detected.dataset.mirror;
}

const colors = {
  yellow: ['#ffbf39', '#ffe294', 'Золотой', 'Gold'],
  orange: ['#ff985c', '#ffc098', 'Оранжевый', 'Orange'],
  pink: ['#ff80ae', '#ffc7dc', 'Розовый', 'Pink'],
  purple: ['#b494ff', '#dbcbff', 'Фиолетовый', 'Purple'],
  blue: ['#6eb5ff', '#b1d9ff', 'Синий', 'Blue'],
  mint: ['#55dcb3', '#a2f2cf', 'Мятный', 'Mint'],
};

function setColor(value) {
  const swatch = all('.swatches button').find(button => button.dataset.theme === value)
    || $('.swatches button');
  root.style.setProperty('--accent', swatch.style.getPropertyValue('--color'));
  for (const button of all('.swatches button')) {
    button.setAttribute('aria-pressed', String(button === swatch));
  }
}

for (const [i, tone] of ['vibrant', 'pastel'].entries()) {
  for (const [name, palette] of Object.entries(colors)) {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.theme = tone + '-' + name;
    button.style.setProperty('--color', palette[i]);
    button.setAttribute('aria-label', (i ? 'Пастельный · ' : '') + palette[2]);
    button.dataset.label = (i ? 'Pastel · ' : '') + palette[3];
    button.addEventListener('click', () => {
      setColor(button.dataset.theme);
      savePreference('selectedTheme', button.dataset.theme);
    });
    $('.swatches').append(button);
  }
}
setColor(readPreference('selectedTheme'));

const translations = all('[data-en]').map(element => [element, element.textContent]);
const labels = all('[data-label]').map(element => [element, element.getAttribute('aria-label')]);
function setLanguage(lang) {
  language = lang === 'en' ? 'en' : 'ru';
  const english = language === 'en';
  root.lang = language;
  document.title = english
    ? 'Legacy Launcher for Minecraft — LegacyMirror'
    : 'Legacy Launcher для Minecraft — LegacyMirror';
  for (const [el, original] of translations) el.textContent = english ? el.dataset.en : original;
  for (const [el, original] of labels) el.setAttribute('aria-label', english ? el.dataset.label : original);
  $('.lang-button span').textContent = language.toUpperCase();
  for (const option of all('[data-lang]')) {
    option.setAttribute('aria-pressed', String(option.dataset.lang === language));
  }
  for (const link of all('a[href^="https://docs.llaun.ch/"]')) {
    const url = new URL(link.href);
    link.href = url.origin + (english ? '/en' : '') + url.pathname.replace(/^\/en(?=\/|$)/, '');
  }
  if (detected) {
    const os = detected.querySelector('strong').textContent;
    const label = detected.dataset.os === 'chromeos'
      ? (english ? 'Set up on ' : 'Установка на ')
      : (english ? 'Download for ' : 'Скачать для ');
    $('#quick-download span').textContent = label + os;
  }
  showRelease();
}

for (const button of all('[data-lang]')) {
  button.addEventListener('click', () => {
    setLanguage(button.dataset.lang);
    savePreference('selectedLanguage', language);
    closeMenus(true);
  });
}
setLanguage(readPreference('selectedLanguage') || (navigator.language.startsWith('en') ? 'en' : 'ru'));

function showRelease() {
  const lines = release?.notes?.[language] || [];
  const texts = lines.length ? lines : [language === 'en'
    ? 'Check the official manifest for the latest version and changes.'
    : 'Посмотреть актуальную версию и список изменений можно в официальном манифесте.'];
  $('#notes').replaceChildren(...texts.map(line => {
    const item = document.createElement('li');
    item.textContent = line;
    return item;
  }));
  for (const el of all('[data-version]')) el.textContent = release?.version || '';
  if (!release) return;
  $('#checksum code').textContent = release.bootstrapSha256;
  $('#checksum').hidden = false;
  if (release.mirroredJar) {
    $('#jar').href = 'downloads/LegacyLauncher.jar';
    $('#jar').download = 'LegacyLauncher.jar';
    $('#jar').removeAttribute('target');
    $('.local-jar').hidden = false;
  }
}

function closeMenus(returnFocus = false) {
  for (const button of all('button[aria-expanded="true"]')) {
    const panel = document.getElementById(button.getAttribute('aria-controls'));
    if (panel === navigation) {
      navigation.classList.remove('open');
      mobileMenu.querySelector('use').setAttribute('href', '#icon-menu');
    } else {
      panel.hidden = true;
    }
    button.setAttribute('aria-expanded', 'false');
    if (returnFocus) button.focus();
  }
}

for (const button of all('button[aria-controls]')) {
  button.addEventListener('click', () => {
    const open = button.getAttribute('aria-expanded') === 'false';
    closeMenus();
    if (!open) return;
    button.setAttribute('aria-expanded', 'true');
    const panel = document.getElementById(button.getAttribute('aria-controls'));
    if (panel === navigation) {
      navigation.classList.add('open');
      mobileMenu.querySelector('use').setAttribute('href', '#icon-close');
      navigation.firstElementChild.focus({ preventScroll: true });
    } else {
      panel.hidden = false;
      if (panel.id === 'platforms') {
        const rect = button.getBoundingClientRect();
        panel.classList.toggle('above', rect.bottom + panel.offsetHeight + 16 > innerHeight && rect.top > panel.offsetHeight + 16);
      }
    }
  });
}
document.addEventListener('click', event => {
  const element = event.target;
  if (element.closest('a') || !element.closest('.popover, .burger, nav')) closeMenus();
  if (element.closest('.local-jar')) $('#download-hint').hidden = true;
  if (element.closest('a[data-mirror][target="_blank"]')) {
    $('#download-hint').hidden = false;
    clearTimeout(hintTimer);
    hintTimer = setTimeout(() => { $('#download-hint').hidden = true; }, 30000);
  }
});
document.addEventListener('focusin', event => {
  const open = $('button[aria-expanded="true"]');
  if (!open) return;
  const panel = document.getElementById(open.getAttribute('aria-controls'));
  if (!panel.contains(event.target) && event.target !== open) closeMenus();
});
window.matchMedia('(max-width: 960px)').addEventListener('change', () => closeMenus());

const navLinks = all('nav a');
const targets = navLinks.map(link => $(link.hash));
let activeSection;
function highlightSection() {
  const nearBottom = window.scrollY + innerHeight >= root.scrollHeight - 5;
  const current = nearBottom ? targets.length - 1
    : targets.findLastIndex(element => element.getBoundingClientRect().top <= innerHeight * .34);
  if (activeSection === current) return;
  activeSection = current;
  navLinks.forEach((link, i) => {
    if (i === current) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}
window.addEventListener('scroll', highlightSection, { passive: true });
highlightSection();

function changeShot(step) {
  const shots = shotNames[language];
  shotIndex = (shotIndex + step + shots.length) % shots.length;
  $('#shot').src = 'assets/screenshot' + (shotIndex + 1) + '.webp';
  $('#shot').alt = shots[shotIndex];
  $('.gallery-nav span').textContent = shots[shotIndex] + '  ·  ' + (shotIndex + 1) + ' / ' + shots.length;
}

for (const button of all('[data-shot]')) button.addEventListener('click', () => changeShot(Number(button.dataset.shot)));
for (const button of all('[data-dialog]')) {
  button.addEventListener('click', () => {
    const dialog = document.getElementById(button.dataset.dialog);
    if (dialog === gallery) changeShot(0);
    dialog.showModal();
    $('#download-hint').hidden = true;
  });
}
for (const dialog of all('dialog')) {
  dialog.querySelector('.close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });
}
$('#download-hint .close').addEventListener('click', () => { $('#download-hint').hidden = true; });
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    closeMenus(true);
    $('#download-hint').hidden = true;
  }
  if (!gallery.open) return;
  if (event.key === 'ArrowLeft') changeShot(-1);
  if (event.key === 'ArrowRight') changeShot(1);
});

const scenes = all('.landscape canvas');
const dots = all('.dots button');
function changeScene(index) {
  sceneIndex = (index + scenes.length) % scenes.length;
  const canvas = scenes[sceneIndex];
  if (!canvas.dataset.drawn) {
    drawLandscape(canvas);
    canvas.dataset.drawn = 'true';
  }
  $('.support canvas').getContext('2d').drawImage(canvas, 0, 0);
  scenes.forEach((scene, i) => {
    scene.classList.toggle('active', i === sceneIndex);
    dots[i].setAttribute('aria-pressed', String(i === sceneIndex));
  });
}
changeScene(0);
dots.forEach((dot, i) => dot.addEventListener('click', () => changeScene(i)));
for (const arrow of all('[data-scene-step]')) {
  arrow.addEventListener('click', () => changeScene(sceneIndex + Number(arrow.dataset.sceneStep)));
}
