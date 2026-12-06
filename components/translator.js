'use strict';

const americanOnly = require('./american-only.js');
const americanToBritishSpelling = require('./american-to-british-spelling.js');
const americanToBritishTitles = require('./american-to-british-titles.js');
const britishOnly = require('./british-only.js');

function invertMap(obj) {
  const inverted = {};
  for (const [key, val] of Object.entries(obj)) {
    inverted[val] = key;
  }
  return inverted;
}

const britishToAmericanSpelling = invertMap(americanToBritishSpelling);
const britishToAmericanTitles = invertMap(americanToBritishTitles);

function preserveCase(source, replacement) {
  if (!source) return replacement;
  if (source === source.toUpperCase() && source.length > 1) {
    return replacement.toUpperCase();
  }
  if (source[0] === source[0].toUpperCase()) {
    return replacement[0].toUpperCase() + replacement.slice(1);
  }
  return replacement;
}

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function wrapHighlight(text, highlight) {
  return highlight ? `<span class="highlight">${text}</span>` : text;
}

class Translator {
  translate(text, locale, highlight = false) {
    if (locale !== 'american-to-british' && locale !== 'british-to-american') {
      return { error: 'Invalid value for locale field' };
    }

    let output = text;
    let changed = false;

    const applyReplacements = (entries, isTitle = false) => {
      // Sort longer phrases first so multi-word matches run before single words
      const sortedEntries = Object.entries(entries).sort(
        (a, b) => b[0].length - a[0].length
      );

      for (const [fromKey, toVal] of sortedEntries) {
        const escapedKey = escapeRegExp(fromKey);
        const pattern = isTitle
          ? new RegExp(`(?<![\\w-])${escapedKey}(?=\\s|$|[.,!?;:])`, 'gi')
          : new RegExp(`(?<![\\w-])${escapedKey}(?![\\w-])`, 'gi');

        output = output.replace(pattern, (match) => {
          changed = true;
          const cased = preserveCase(match, toVal);
          return wrapHighlight(cased, highlight);
        });
      }
    };

    if (locale === 'american-to-british') {
      applyReplacements(americanOnly, false);
      applyReplacements(americanToBritishSpelling, false);
      applyReplacements(americanToBritishTitles, true);

      // Time format: 12:15 -> 12.15
      output = output.replace(/\b(\d{1,2}):(\d{2})\b/g, (match, h, m) => {
        changed = true;
        return wrapHighlight(`${h}.${m}`, highlight);
      });
    } else {
      applyReplacements(britishOnly, false);
      applyReplacements(britishToAmericanSpelling, false);
      applyReplacements(britishToAmericanTitles, true);

      // Time format: 4.30 -> 4:30
      output = output.replace(/\b(\d{1,2})\.(\d{2})\b/g, (match, h, m) => {
        changed = true;
        return wrapHighlight(`${h}:${m}`, highlight);
      });
    }

    return {
      text,
      translation: changed ? output : 'Everything looks good to me!'
    };
  }
}

module.exports = Translator;