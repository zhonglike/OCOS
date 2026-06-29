const _DEFAULT_LANG = 'en';
let _currentLang = localStorage.getItem('ocos_lang') || _DEFAULT_LANG;

function getString(key) {
  var str = LANG[key];
  if (str === undefined) {
    return key;
  }
  var args = Array.prototype.slice.call(arguments, 1);
  if (args.length > 0) {
    var idx = 0;
    str = str.replace(/\{(\w+)\}/g, function (match, name) {
      if (name === 'n' || name === 'count') {
        return args[idx] !== undefined ? args[idx] : match;
      }
      return args[idx] !== undefined ? args[idx++] : match;
    });
  }
  return str;
}

function translateElement(el) {
  var key = el.getAttribute('data-i18n');
  if (!key) return;
  var value = getString(key);
  if (value !== key) {
    el.textContent = value;
  }
}

async function setLanguage(lang) {
  try {
    const response = await fetch('locales/' + lang + '.json');
    if (!response.ok) throw new Error('Failed to load locale: ' + lang);
    const data = await response.json();
    Object.keys(data).forEach(function (key) { LANG[key] = data[key]; });
    _currentLang = lang;
    localStorage.setItem('ocos_lang', lang);
    document.querySelectorAll('[data-i18n]').forEach(function (el) { translateElement(el); });
    document.dispatchEvent(new CustomEvent('language-changed', { detail: { lang: lang } }));
  } catch (e) {
    console.error('LanguageManager: Failed to set language "' + lang + '"', e);
    if (lang !== _DEFAULT_LANG) {
      setLanguage(_DEFAULT_LANG);
    }
  }
}

const LANG = { getString: getString };
setLanguage(_currentLang);

LANG.setLanguage = setLanguage;
window.LANG = LANG;
window.setLanguage = setLanguage;
window.getString = getString;
window.translateElement = translateElement;

document.addEventListener('DOMContentLoaded', function () {
  setLanguage(_currentLang);
});
