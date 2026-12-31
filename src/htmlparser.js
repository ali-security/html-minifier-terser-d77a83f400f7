/*!
 * HTML Parser By John Resig (ejohn.org)
 * Modified by Juriy "kangax" Zaytsev
 * Original code by Erik Arvidsson, Mozilla Public License
 * http://erik.eae.net/simplehtmlparser/simplehtmlparser.js
 */

/*
 * // Use like so:
 * HTMLParser(htmlString, {
 *     start: function(tag, attrs, unary) {},
 *     end: function(tag) {},
 *     chars: function(text) {},
 *     comment: function(text) {}
 * });
 *
 * // or to get an XML string:
 * HTMLtoXML(htmlString);
 *
 * // or to get an XML DOM Document
 * HTMLtoDOM(htmlString);
 *
 * // or to inject into an existing document/DOM node
 * HTMLtoDOM(htmlString, document);
 * HTMLtoDOM(htmlString, document.body);
 *
 */

/* global ActiveXObject, DOMDocument */

class CaseInsensitiveSet extends Set {
  has(str) {
    return super.has(str.toLowerCase());
  }
}

// Regular Expressions for parsing tags and attributes
const singleAttrIdentifier = /([^\s"'<>/=]+)/;
const singleAttrAssigns = [/=/];
const singleAttrValues = [
  // attr value double quotes
  /"([^"]*)"+/.source,
  // attr value, single quotes
  /'([^']*)'+/.source,
  // attr value, no quotes
  /([^ \t\n\f\r"'`=<>]+)/.source
];
// https://www.w3.org/TR/1999/REC-xml-names-19990114/#NT-QName
const { qnameCapture, ncnameChar } = (function () {
  // based on https://www.npmjs.com/package/ncname
  const combiningChar = '\\u0300-\\u0345\\u0360\\u0361\\u0483-\\u0486\\u0591-\\u05A1\\u05A3-\\u05B9\\u05BB-\\u05BD\\u05BF\\u05C1\\u05C2\\u05C4\\u064B-\\u0652\\u0670\\u06D6-\\u06E4\\u06E7\\u06E8\\u06EA-\\u06ED\\u0901-\\u0903\\u093C\\u093E-\\u094D\\u0951-\\u0954\\u0962\\u0963\\u0981-\\u0983\\u09BC\\u09BE-\\u09C4\\u09C7\\u09C8\\u09CB-\\u09CD\\u09D7\\u09E2\\u09E3\\u0A02\\u0A3C\\u0A3E-\\u0A42\\u0A47\\u0A48\\u0A4B-\\u0A4D\\u0A70\\u0A71\\u0A81-\\u0A83\\u0ABC\\u0ABE-\\u0AC5\\u0AC7-\\u0AC9\\u0ACB-\\u0ACD\\u0B01-\\u0B03\\u0B3C\\u0B3E-\\u0B43\\u0B47\\u0B48\\u0B4B-\\u0B4D\\u0B56\\u0B57\\u0B82\\u0B83\\u0BBE-\\u0BC2\\u0BC6-\\u0BC8\\u0BCA-\\u0BCD\\u0BD7\\u0C01-\\u0C03\\u0C3E-\\u0C44\\u0C46-\\u0C48\\u0C4A-\\u0C4D\\u0C55\\u0C56\\u0C82\\u0C83\\u0CBE-\\u0CC4\\u0CC6-\\u0CC8\\u0CCA-\\u0CCD\\u0CD5\\u0CD6\\u0D02\\u0D03\\u0D3E-\\u0D43\\u0D46-\\u0D48\\u0D4A-\\u0D4D\\u0D57\\u0E31\\u0E34-\\u0E3A\\u0E47-\\u0E4E\\u0EB1\\u0EB4-\\u0EB9\\u0EBB\\u0EBC\\u0EC8-\\u0ECD\\u0F18\\u0F19\\u0F35\\u0F37\\u0F39\\u0F3E\\u0F3F\\u0F71-\\u0F84\\u0F86-\\u0F8B\\u0F90-\\u0F95\\u0F97\\u0F99-\\u0FAD\\u0FB1-\\u0FB7\\u0FB9\\u20D0-\\u20DC\\u20E1\\u302A-\\u302F\\u3099\\u309A';
  const digit = '0-9\\u0660-\\u0669\\u06F0-\\u06F9\\u0966-\\u096F\\u09E6-\\u09EF\\u0A66-\\u0A6F\\u0AE6-\\u0AEF\\u0B66-\\u0B6F\\u0BE7-\\u0BEF\\u0C66-\\u0C6F\\u0CE6-\\u0CEF\\u0D66-\\u0D6F\\u0E50-\\u0E59\\u0ED0-\\u0ED9\\u0F20-\\u0F29';
  const extender = '\\xB7\\u02D0\\u02D1\\u0387\\u0640\\u0E46\\u0EC6\\u3005\\u3031-\\u3035\\u309D\\u309E\\u30FC-\\u30FE';
  const letter = 'A-Za-z\\xC0-\\xD6\\xD8-\\xF6\\xF8-\\u0131\\u0134-\\u013E\\u0141-\\u0148\\u014A-\\u017E\\u0180-\\u01C3\\u01CD-\\u01F0\\u01F4\\u01F5\\u01FA-\\u0217\\u0250-\\u02A8\\u02BB-\\u02C1\\u0386\\u0388-\\u038A\\u038C\\u038E-\\u03A1\\u03A3-\\u03CE\\u03D0-\\u03D6\\u03DA\\u03DC\\u03DE\\u03E0\\u03E2-\\u03F3\\u0401-\\u040C\\u040E-\\u044F\\u0451-\\u045C\\u045E-\\u0481\\u0490-\\u04C4\\u04C7\\u04C8\\u04CB\\u04CC\\u04D0-\\u04EB\\u04EE-\\u04F5\\u04F8\\u04F9\\u0531-\\u0556\\u0559\\u0561-\\u0586\\u05D0-\\u05EA\\u05F0-\\u05F2\\u0621-\\u063A\\u0641-\\u064A\\u0671-\\u06B7\\u06BA-\\u06BE\\u06C0-\\u06CE\\u06D0-\\u06D3\\u06D5\\u06E5\\u06E6\\u0905-\\u0939\\u093D\\u0958-\\u0961\\u0985-\\u098C\\u098F\\u0990\\u0993-\\u09A8\\u09AA-\\u09B0\\u09B2\\u09B6-\\u09B9\\u09DC\\u09DD\\u09DF-\\u09E1\\u09F0\\u09F1\\u0A05-\\u0A0A\\u0A0F\\u0A10\\u0A13-\\u0A28\\u0A2A-\\u0A30\\u0A32\\u0A33\\u0A35\\u0A36\\u0A38\\u0A39\\u0A59-\\u0A5C\\u0A5E\\u0A72-\\u0A74\\u0A85-\\u0A8B\\u0A8D\\u0A8F-\\u0A91\\u0A93-\\u0AA8\\u0AAA-\\u0AB0\\u0AB2\\u0AB3\\u0AB5-\\u0AB9\\u0ABD\\u0AE0\\u0B05-\\u0B0C\\u0B0F\\u0B10\\u0B13-\\u0B28\\u0B2A-\\u0B30\\u0B32\\u0B33\\u0B36-\\u0B39\\u0B3D\\u0B5C\\u0B5D\\u0B5F-\\u0B61\\u0B85-\\u0B8A\\u0B8E-\\u0B90\\u0B92-\\u0B95\\u0B99\\u0B9A\\u0B9C\\u0B9E\\u0B9F\\u0BA3\\u0BA4\\u0BA8-\\u0BAA\\u0BAE-\\u0BB5\\u0BB7-\\u0BB9\\u0C05-\\u0C0C\\u0C0E-\\u0C10\\u0C12-\\u0C28\\u0C2A-\\u0C33\\u0C35-\\u0C39\\u0C60\\u0C61\\u0C85-\\u0C8C\\u0C8E-\\u0C90\\u0C92-\\u0CA8\\u0CAA-\\u0CB3\\u0CB5-\\u0CB9\\u0CDE\\u0CE0\\u0CE1\\u0D05-\\u0D0C\\u0D0E-\\u0D10\\u0D12-\\u0D28\\u0D2A-\\u0D39\\u0D60\\u0D61\\u0E01-\\u0E2E\\u0E30\\u0E32\\u0E33\\u0E40-\\u0E45\\u0E81\\u0E82\\u0E84\\u0E87\\u0E88\\u0E8A\\u0E8D\\u0E94-\\u0E97\\u0E99-\\u0E9F\\u0EA1-\\u0EA3\\u0EA5\\u0EA7\\u0EAA\\u0EAB\\u0EAD\\u0EAE\\u0EB0\\u0EB2\\u0EB3\\u0EBD\\u0EC0-\\u0EC4\\u0F40-\\u0F47\\u0F49-\\u0F69\\u10A0-\\u10C5\\u10D0-\\u10F6\\u1100\\u1102\\u1103\\u1105-\\u1107\\u1109\\u110B\\u110C\\u110E-\\u1112\\u113C\\u113E\\u1140\\u114C\\u114E\\u1150\\u1154\\u1155\\u1159\\u115F-\\u1161\\u1163\\u1165\\u1167\\u1169\\u116D\\u116E\\u1172\\u1173\\u1175\\u119E\\u11A8\\u11AB\\u11AE\\u11AF\\u11B7\\u11B8\\u11BA\\u11BC-\\u11C2\\u11EB\\u11F0\\u11F9\\u1E00-\\u1E9B\\u1EA0-\\u1EF9\\u1F00-\\u1F15\\u1F18-\\u1F1D\\u1F20-\\u1F45\\u1F48-\\u1F4D\\u1F50-\\u1F57\\u1F59\\u1F5B\\u1F5D\\u1F5F-\\u1F7D\\u1F80-\\u1FB4\\u1FB6-\\u1FBC\\u1FBE\\u1FC2-\\u1FC4\\u1FC6-\\u1FCC\\u1FD0-\\u1FD3\\u1FD6-\\u1FDB\\u1FE0-\\u1FEC\\u1FF2-\\u1FF4\\u1FF6-\\u1FFC\\u2126\\u212A\\u212B\\u212E\\u2180-\\u2182\\u3007\\u3021-\\u3029\\u3041-\\u3094\\u30A1-\\u30FA\\u3105-\\u312C\\u4E00-\\u9FA5\\uAC00-\\uD7A3';
  const ncnameChar = '[' + letter + digit + '\\.\\-_' + combiningChar + extender + ']';
  const ncname = '[' + letter + '_]' + ncnameChar + '*';
  return {
    qnameCapture: '(' + ncname + '(?::' + ncname + ')?)',
    ncnameChar
  };
})();
// Browsers take in all that follows the start of a tag name up to whitespace, a slash, or a `>`
// (`<textarea@x>` is no `textarea` element)
const startTagOpen = new RegExp('^<(' + qnameCapture + '[^\\t\\n\\f\\r />]*)');
const startTagClose = /^\s*(\/?)>/;
// The name is read as far as it goes, so that, where no `>` follows, the pattern doesn't try
// every shorter one
export const endTag = new RegExp('^<\\/' + qnameCapture + '(?!' + ncnameChar + ')[^>]*>');
const endTagOpen = new RegExp('^<\\/(' + qnameCapture + '[^\\t\\n\\f\\r />]*)');
const doctype = /^<!DOCTYPE\s?[^>]+>/i;

// Whether a tag name ends at a character (or at the end of the input), so that `</scriptx>`
// names a different element and does not end this one
function endsTagName(character) {
  return character === '' || /[\t\n\f\r />]/.test(character);
}

/**
 * Find the `>` that ends a tag for browsers, where only a quote right after a `=` opens a value
 * https://html.spec.whatwg.org/multipage/parsing.html#before-attribute-name-state
 * @param {string} html
 * @param {number} pos - Position right after the tag name
 * @returns {number} -1 if nothing ends it
 */
function findTagEnd(html, pos) {
  const length = html.length;
  const skip = function (pattern, matching) {
    while (pos < length && pattern.test(html.charAt(pos)) === matching) {
      pos++;
    }
  };
  while (pos < length) {
    skip(/[\t\n\f\r /]/, true);
    if (html.charAt(pos) === '>') {
      return pos;
    }
    // A name may start with a `=`
    pos++;
    skip(/[\t\n\f\r />=]/, false);
    skip(/[\t\n\f\r ]/, true);
    if (html.charAt(pos) !== '=') {
      continue;
    }
    pos++;
    skip(/[\t\n\f\r ]/, true);
    const quote = html.charAt(pos);
    if (quote === '"' || quote === '\'') {
      const end = html.indexOf(quote, pos + 1);
      if (end === -1) {
        return -1;
      }
      pos = end + 1;
    } else {
      skip(/[\t\n\f\r >]/, false);
    }
  }
  return -1;
}

/**
 * @param {string} text - The input from the start of the content on
 * @param {string} tag - Lowercase element name
 * @returns {{content: string, length: number} | null} What the element holds and how far it
 *   reaches (-1 where its end tag is never closed), or `null` where no end tag of its own follows
 */
function findRawTextEnd(text, tag) {
  const nameEnd = tag.length + 2;
  for (let candidate = text.indexOf('</'); candidate !== -1; candidate = text.indexOf('</', candidate + 2)) {
    if (text.slice(candidate + 2, candidate + nameEnd).toLowerCase() !== tag || !endsTagName(text.charAt(candidate + nameEnd))) {
      continue;
    }
    // What follows the name is not part of it, and the tag ends at the next bracket outside
    // its attribute values
    const end = findTagEnd(text, candidate + nameEnd);
    return { content: text.slice(0, candidate), length: end === -1 ? -1 : end + 1 };
  }
  return null;
}

/**
 * @param {string} input
 * @returns {{name: string, end: number} | null} The end tag `input` starts with, and the position
 *   of the `>` that ends it (-1 where none does), or `null` where none starts there
 */
function matchEndTag(input) {
  const open = input.match(endTagOpen);
  if (!open) {
    return null;
  }
  return { name: open[1], end: findTagEnd(input, open[0].length) };
}

// Markup browsers read past the start of text: a tag, comment, or the like
const reMarkupWithin = /<(?:\/|!|\?|[a-z])/i;

// Elements whose content browsers read up to their end tag, as no markup
const rawTextElements = new Set(['iframe', 'noembed', 'noframes', 'noscript', 'plaintext', 'script', 'style', 'textarea', 'title', 'xmp']);

/**
 * @param {string} text - Starting with `<!--`
 * @returns {number} Where the comment browsers read there ends, or -1 where it never does
 */
function findCommentEnd(text) {
  // `<!-->` and `<!--->` end right away
  if (text.charAt(4) === '>') {
    return 5;
  }
  if (text.startsWith('->', 4)) {
    return 6;
  }
  const match = /--!?>/.exec(text.slice(4));
  return match ? 4 + match.index + match[0].length : -1;
}

/**
 * @param {string} text - Starting with the `<` of a start or end tag
 * @returns {number} The position of the `>` browsers end that tag at, or -1 where none does
 */
function findTagClose(text) {
  const endTagMatch = matchEndTag(text);
  if (endTagMatch) {
    return endTagMatch.end;
  }
  const start = text.match(startTagOpen);
  return start ? findTagEnd(text, start[0].length) : -1;
}

/**
 * @param {string} text
 * @param {number} pos - Where markup starts
 * @returns {number} Where what browsers read from there ends (for an element whose content is no
 *   markup, with that content and its end tag), or -1 where it never does
 */
function findMarkupEnd(text, pos) {
  const rest = text.slice(pos);
  if (rest.startsWith('<!--')) {
    const end = findCommentEnd(rest);
    return end === -1 ? -1 : pos + end;
  }
  // Bogus comments, which end at the next `>`
  if (/^<(?:[!?]|\/(?![a-z]))/i.test(rest)) {
    const end = rest.indexOf('>', 2);
    return end === -1 ? -1 : pos + end + 1;
  }
  const start = rest.match(startTagOpen);
  const close = findTagClose(rest);
  if (close === -1 || !start) {
    return close === -1 ? -1 : pos + close + 1;
  }
  const tag = start[1].toLowerCase();
  if (!rawTextElements.has(tag)) {
    return pos + close + 1;
  }
  const rawText = tag === 'plaintext' ? null : findRawTextEnd(rest.slice(close + 1), tag);
  return rawText && rawText.length !== -1 ? pos + close + 1 + rawText.length : -1;
}

/**
 * Whether browsers, reading text where they read markup, end up within a tag, comment, or the
 * content of an element that is no markup (where text a template or `htmlmin:ignore` block
 * holds opens it, they read what follows differently than the parser does)
 * @param {string} text
 */
function leavesMarkupOpen(text) {
  let pos = text.search(reMarkupWithin);
  while (pos !== -1) {
    const end = findMarkupEnd(text, pos);
    if (end === -1) {
      return true;
    }
    const next = text.slice(end).search(reMarkupWithin);
    pos = next === -1 ? -1 : end + next;
  }
  return false;
}

let IS_REGEX_CAPTURING_BROKEN = false;
'x'.replace(/x(.)?/g, function (m, g) {
  IS_REGEX_CAPTURING_BROKEN = g === '';
});

// Empty Elements
const empty = new CaseInsensitiveSet(['area', 'base', 'basefont', 'br', 'col', 'embed', 'frame', 'hr', 'img', 'input', 'isindex', 'keygen', 'link', 'meta', 'param', 'source', 'track', 'wbr']);

// Inline Elements
const inline = new CaseInsensitiveSet(['a', 'abbr', 'acronym', 'applet', 'b', 'basefont', 'bdo', 'big', 'br', 'button', 'cite', 'code', 'del', 'dfn', 'em', 'font', 'i', 'iframe', 'img', 'input', 'ins', 'kbd', 'label', 'map', 'noscript', 'object', 'q', 's', 'samp', 'script', 'select', 'small', 'span', 'strike', 'strong', 'sub', 'sup', 'svg', 'textarea', 'tt', 'u', 'var']);

// Elements that you can, intentionally, leave open
// (and which close themselves)
const closeSelf = new CaseInsensitiveSet(['colgroup', 'dd', 'dt', 'li', 'option', 'p', 'td', 'tfoot', 'th', 'thead', 'tr', 'source']);

// Attributes that have their values filled in disabled='disabled'
const fillAttrs = new CaseInsensitiveSet(['checked', 'compact', 'declare', 'defer', 'disabled', 'ismap', 'multiple', 'nohref', 'noresize', 'noshade', 'nowrap', 'readonly', 'selected']);

// Special Elements (can contain anything)
const special = new CaseInsensitiveSet(['script', 'style']);

// Elements whose content browsers read as raw text (`noscript` with scripting enabled), which
// ends at the first end tag of that name, even within an attribute value, comment, or script
export const fallback = new CaseInsensitiveSet(['noembed', 'noframes', 'noscript']);

// HTML5 tags https://html.spec.whatwg.org/multipage/indices.html#elements-3
// Phrasing Content https://html.spec.whatwg.org/multipage/dom.html#phrasing-content
const nonPhrasing = new CaseInsensitiveSet(['address', 'article', 'aside', 'base', 'blockquote', 'body', 'caption', 'col', 'colgroup', 'dd', 'details', 'dialog', 'div', 'dl', 'dt', 'fieldset', 'figcaption', 'figure', 'footer', 'form', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'head', 'header', 'hgroup', 'hr', 'html', 'legend', 'li', 'menuitem', 'meta', 'ol', 'optgroup', 'option', 'param', 'rp', 'rt', 'source', 'style', 'summary', 'tbody', 'td', 'tfoot', 'th', 'thead', 'title', 'tr', 'track', 'ul']);

function attrForHandler(handler) {
  let pattern = singleAttrIdentifier.source +
    '(?:\\s*(' + joinSingleAttrAssigns(handler) + ')' +
    '[ \\t\\n\\f\\r]*(?:' + singleAttrValues.join('|') + '))?';
  if (handler.customAttrSurround) {
    const attrClauses = [];
    for (let i = handler.customAttrSurround.length - 1; i >= 0; i--) {
      attrClauses[i] = '(?:' +
        '(' + handler.customAttrSurround[i][0].source + ')\\s*' +
        pattern +
        '\\s*(' + handler.customAttrSurround[i][1].source + ')' +
        ')';
    }
    attrClauses.push('(?:' + pattern + ')');
    pattern = '(?:' + attrClauses.join('|') + ')';
  }
  return new RegExp('^\\s*' + pattern);
}

function joinSingleAttrAssigns(handler) {
  return singleAttrAssigns.concat(
    handler.customAttrAssign || []
  ).map(function (assign) {
    return '(?:' + assign.source + ')';
  }).join('|');
}

export class HTMLParser {
  constructor(html, handler) {
    this.html = html;
    this.handler = handler;
  }

  async parse() {
    let html = this.html;
    const handler = this.handler;
    const fullHtml = html;

    const stack = []; let lastTag;
    // The positions in `stack` of the open elements by lowercase name, innermost last, for
    // `findTag`; walking down the stack instead took quadratic time on stray end tags in deeply
    // nested elements. Kept in step by `pushStack` and `truncateStack`
    const openPositions = new Map();
    const attribute = attrForHandler(handler);
    let last, prevTag, nextTag;
    // Where browsers end the `noscript`, `noframes`, or `noembed` elements entered: at the first
    // end tag of that name after the start tag, also within comments or raw text
    let fallbackEnds = [];
    while (html) {
      last = html;
      // Make sure we're not in a script or style element
      if (!lastTag || !special.has(lastTag)) {
        let textEnd = html.indexOf('<');
        if (textEnd === 0) {
          // Comment:
          if (/^<!--/.test(html)) {
            const commentEnd = html.indexOf('-->');

            if (commentEnd >= 0) {
              if (await keepsRest(commentEnd + 3) || await keepsApartComment(commentEnd + 3)) {
                continue;
              }
              if (handler.comment) {
                await handler.comment(html.substring(4, commentEnd));
              }
              html = html.substring(commentEnd + 3);
              prevTag = '';
              continue;
            }
          }

          // https://en.wikipedia.org/wiki/Conditional_comment#Downlevel-revealed_conditional_comment
          if (/^<!\[/.test(html)) {
            const conditionalEnd = html.indexOf(']>');

            if (conditionalEnd >= 0) {
              if (await keepsRest(conditionalEnd + 2) || await keepsApartMarkup(conditionalEnd + 2)) {
                continue;
              }
              if (handler.comment) {
                await handler.comment(html.substring(2, conditionalEnd + 1), true /* non-standard */);
              }
              html = html.substring(conditionalEnd + 2);
              prevTag = '';
              continue;
            }
          }

          // Doctype:
          const doctypeMatch = html.match(doctype);
          if (doctypeMatch) {
            if (await keepsRest(doctypeMatch[0].length) || await keepsApartMarkup(doctypeMatch[0].length)) {
              continue;
            }
            if (handler.doctype) {
              handler.doctype(doctypeMatch[0]);
            }
            html = html.substring(doctypeMatch[0].length);
            prevTag = '';
            continue;
          }

          // End tag:
          const endTagMatch = matchEndTag(html);
          if (endTagMatch) {
            // Browsers drop an end tag that is never closed with all that follows
            if (endTagMatch.end === -1) {
              warnUnclosed();
              await keepRest();
              continue;
            }
            const endTagLength = endTagMatch.end + 1;
            // Unless it is the end tag browsers go by itself
            if (await keepsRest(endTagLength, 1) || await keepsApartMarkup(endTagLength)) {
              continue;
            }
            const endTagText = html.substring(0, endTagLength);
            html = html.substring(endTagLength);
            await parseEndTag(endTagText, endTagMatch.name);
            prevTag = '/' + endTagMatch.name.toLowerCase();
            continue;
          }

          // Start tag:
          const startTagMatch = parseStartTag(html);
          if (startTagMatch) {
            if (await keepsRest(html.length - startTagMatch.rest.length) || await keepsApartTag(startTagMatch)) {
              continue;
            }
            html = startTagMatch.rest;
            await handleStartTag(startTagMatch);
            prevTag = startTagMatch.tagName.toLowerCase();
            continue;
          }

          // A placeholder may hold the end browsers give the tag here
          if (await hidesTagEnd()) {
            continue;
          }

          // Treat `<` as text
          if (handler.continueOnParseError) {
            // Browsers read `<!` without a comment, doctype, or CDATA section, and `</` without
            // a letter for a name, as a bogus comment up to the next `>` (or the end of the
            // input), never as text, and drop `</>`
            if (/^<(?:!(?!--|\[|doctype)|\/[^a-zA-Z])/i.test(html)) {
              const bogusEnd = html.indexOf('>', 2);
              const bogusLength = bogusEnd === -1 ? html.length : bogusEnd + 1;
              if (await keepsRest(bogusLength) || await keepsApartMarkup(bogusLength)) {
                continue;
              }
              if (html.substring(0, bogusLength) !== '</>') {
                if (handler.comment) {
                  // The markup stays as written, where the comment is kept
                  await handler.comment(html.substring(2, bogusEnd === -1 ? html.length : bogusEnd), true /* non-standard */, html.substring(0, bogusLength));
                }
                prevTag = '';
              }
              html = html.substring(bogusLength);
              continue;
            }
            // Changing what follows a `<` that browsers read as the start of a tag, comment,
            // or the like, or writing that `<` as text, could bring to life what they read as
            // part of it, so everything from there on is kept as written
            if (/^<[a-zA-Z!/?]/.test(html)) {
              if (handler.warn) {
                handler.warn('Kept everything from here as written: ' + getPosition(fullHtml.length - html.length));
              }
              await keepRest();
              continue;
            }
            textEnd = html.indexOf('<', 1);
          }
        }

        if (await keepsRest(textEnd >= 0 ? textEnd : html.length) ||
          await keepsApartText(textEnd >= 0 ? html.substring(0, textEnd) : html)) {
          continue;
        }
        let text;
        if (textEnd >= 0) {
          text = html.substring(0, textEnd);
          html = html.substring(textEnd);
        } else {
          text = html;
          html = '';
        }

        // next tag
        let nextTagMatch = parseStartTag(html);
        if (nextTagMatch) {
          nextTag = nextTagMatch.tagName;
        } else {
          nextTagMatch = matchEndTag(html);
          if (nextTagMatch && nextTagMatch.end !== -1) {
            nextTag = '/' + nextTagMatch.name;
          } else {
            nextTag = '';
          }
        }

        if (handler.chars) {
          await handler.chars(text, prevTag, nextTag);
        }
        prevTag = '';
      } else {
        const stackedTag = lastTag.toLowerCase();
        // The end tag is read as browsers read it: Its name ends as in `endsTagName`, and the
        // tag ends at the next `>` outside quoted attribute values
        const rawText = findRawTextEnd(html, stackedTag);
        if (rawText && rawText.length !== -1 && await keepsRest(rawText.length)) {
          continue;
        }
        // Browsers drop an end tag that is never closed with all that follows, so what the
        // element holds is kept as written, too
        if (rawText && rawText.length === -1) {
          warnUnclosed(rawText.content.length);
          await keepRest();
          continue;
        }
        // Where a placeholder holds an end tag of the element, or hides the one the parser ends
        // it at, browsers end it elsewhere
        const rawSources = sourcesOf(rawText ? html.slice(0, rawText.length) : html);
        if (rawSources && rawSources.some(function (source) {
          const end = findRawTextEnd(source, stackedTag);
          return rawText ? !end || end.length !== source.length : end !== null;
        })) {
          await keepsApart();
          continue;
        }

        if (rawText) {
          let text = rawText.content;
          if (stackedTag !== 'script' && stackedTag !== 'style' && stackedTag !== 'noscript') {
            text = text
              .replace(/<!--([\s\S]*?)-->/g, '$1')
              .replace(/<!\[CDATA\[([\s\S]*?)]]>/g, '$1');
          }

          html = html.substring(rawText.length);
          if (handler.chars) {
            await handler.chars(text);
          }
        }

        await parseEndTag('</' + stackedTag + '>', stackedTag);
      }

      if (html === last) {
        throw new Error('Parse Error: ' + html);
      }
    }

    if (!handler.partialMarkup) {
      // Clean up any remaining tags
      await parseEndTag();
    }

    function findFallbackEnd(tag, pos) {
      // A tag name ends as in `endsTagName`
      const pattern = new RegExp('</' + tag + '[\\t\\n\\f\\r />]', 'gi');
      pattern.lastIndex = pos;
      const match = pattern.exec(fullHtml);
      return match ? match.index : fullHtml.length;
    }

    function getPosition(index) {
      const lines = fullHtml.slice(0, index).split('\n');
      return 'line ' + lines.length + ', column ' + (lines[lines.length - 1].length + 1);
    }

    // Keeps the rest of the input as written, without end tags for what is open
    async function keepRest() {
      if (handler.ignore) {
        // With what custom fragment and `htmlmin:ignore` placeholders stand for as written, as
        // browsers read that with the markup around it
        await handler.ignore(handler.toSource ? handler.toSource(html) : html);
      }
      html = '';
      truncateStack(0);
      lastTag = '';
      fallbackEnds = [];
    }

    // What text holding placeholders stands for, as written and as written out (without the
    // comments around `htmlmin:ignore` blocks), or `null` where it holds none
    function sourcesOf(text) {
      if (!handler.toSource) {
        return null;
      }
      const source = handler.toSource(text);
      return source === text ? null : [source, handler.toOutput ? handler.toOutput(text) : source];
    }

    // A custom fragment or `htmlmin:ignore` block may start in one value or text and end in
    // another (as when untrusted text holds the delimiters), so that browsers read the markup
    // after it differently than the parser does, and only the source is safe to write
    async function keepsApart() {
      if (handler.warn) {
        handler.warn('Kept everything from ' + getPosition(fullHtml.length - html.length) +
          ' as written, as a custom fragment or `htmlmin:ignore` block there spans other markup');
      }
      await keepRest();
      return true;
    }

    // Whether a placeholder in a value stands for text with the quote that ends the value, or,
    // as quoting the value could then end it early, with any quote where the value is unquoted
    // (or a `>`, where browsers end the tag)
    function holdsQuote(attr) {
      for (let i = 1; i < attr.length; i++) {
        const value = attr[i];
        const sources = value ? sourcesOf(value) : null;
        if (!sources) {
          continue;
        }
        const before = attr[0].slice(0, attr[0].lastIndexOf(value)).trimEnd();
        const quote = before.charAt(before.length - 1);
        if (sources.some(function (source) {
          return quote === '"' || quote === '\'' ? source.indexOf(quote) !== -1 : quote === '=' && /["'>]/.test(source);
        })) {
          return true;
        }
      }
      return false;
    }

    // A start tag with such a placeholder stays as written where browsers end it where the parser
    // does, or before only text; elsewhere, so does everything from there on
    async function keepsApartTag(match) {
      if (!handler.toSource || !match.attrs.some(holdsQuote)) {
        return false;
      }
      const length = html.length - match.rest.length;
      const sources = sourcesOf(html.slice(0, length));
      const keepsTag = sources.every(function (source) {
        const close = findTagEnd(source, 1 + match.tagName.length);
        return close === source.length - 1 ||
          (close !== -1 && !special.has(match.tagName) && source.slice(close + 1).search(reMarkupWithin) === -1);
      });
      if (!keepsTag) {
        return keepsApart();
      }
      // All between name and end, the slash included
      match.written = handler.toSource(html.slice(1 + match.tagName.length, length - 1));
      return false;
    }

    // Whether a placeholder hides the end browsers give the tag at the start of the rest
    async function hidesTagEnd() {
      const sources = /^<\/?[a-z]/i.test(html) ? sourcesOf(html) : null;
      if (sources && sources.some(function (source) {
        const close = findTagClose(source);
        return close !== -1 && !html.startsWith(source.slice(0, close + 1));
      })) {
        return keepsApart();
      }
      return false;
    }

    // For a comment, doctype, end tag, or the like, which browsers end elsewhere
    async function keepsApartMarkup(length) {
      const sources = sourcesOf(html.slice(0, length));
      if (sources && sources.some(function (source) {
        return findMarkupEnd(source, 0) !== source.length;
      })) {
        return keepsApart();
      }
      return false;
    }

    async function keepsApartComment(length) {
      // Without the `<`, as an `htmlmin:ignore` placeholder is a comment itself…
      const sources = sourcesOf(html.slice(1, length));
      if (sources) {
        return keepsApartMarkup(length);
      }
      // …which may leave markup open
      return keepsApartText(html.slice(0, length));
    }

    async function keepsApartText(text) {
      const sources = sourcesOf(text);
      if (sources && sources.some(leavesMarkupOpen)) {
        return keepsApart();
      }
      return false;
    }

    // Browsers drop an end tag that is never closed with all that follows
    function warnUnclosed(offset = 0) {
      if (handler.warn) {
        handler.warn('Kept everything from ' + getPosition(fullHtml.length - html.length + offset) +
          ' as written, as the end tag there is never closed');
      }
    }

    // Where the markup that is next holds the end tag browsers end a `noscript`, `noframes`, or
    // `noembed` element at, they read what follows differently than the parser does (as markup
    // within a tag, comment, or raw text, or as raw text of the element), so that from there on,
    // only the source is safe to write
    async function keepsRest(length, from = 0) {
      const pos = fullHtml.length - html.length;
      const fallbackEnd = fallbackEnds.find(function (end) {
        return end.index >= pos + from && end.index < pos + length;
      });
      if (!fallbackEnd) {
        return false;
      }
      if (handler.warn) {
        handler.warn('Kept everything from ' + getPosition(fallbackEnd.index) +
          ' as written, as browsers end the `' + fallbackEnd.tag + '` element there');
      }
      await keepRest();
      return true;
    }

    function parseStartTag(input) {
      const start = input.match(startTagOpen);
      if (start) {
        const match = {
          // The whole name browsers read
          tagName: start[1],
          attrs: []
        };
        input = input.slice(start[0].length);
        let end, attr;
        while (!(end = input.match(startTagClose)) && (attr = input.match(attribute))) {
          input = input.slice(attr[0].length);
          match.attrs.push(attr);
        }
        if (end) {
          match.unarySlash = end[1];
          match.rest = input.slice(end[0].length);
          return match;
        }
      }
    }

    async function closeIfFound(tagName) {
      if (findTag(tagName) >= 0) {
        await parseEndTag('', tagName);
        return true;
      }
    }

    async function handleStartTag(match) {
      const tagName = match.tagName;
      let unarySlash = match.unarySlash;

      if (handler.html5) {
        if (lastTag === 'p' && nonPhrasing.has(tagName)) {
          await parseEndTag('', lastTag);
        } else if (tagName === 'tbody') {
          await closeIfFound('thead');
        } else if (tagName === 'tfoot') {
          if (!await closeIfFound('tbody')) {
            await closeIfFound('thead');
          }
        }
        if (tagName === 'col' && findTag('colgroup') < 0) {
          lastTag = 'colgroup';
          pushStack({ tag: lastTag, attrs: [] });
          if (handler.start) {
            await handler.start(lastTag, [], false, '');
          }
        }
      }

      if (!handler.html5 && !inline.has(tagName)) {
        while (lastTag && inline.has(lastTag)) {
          await parseEndTag('', lastTag);
        }
      }

      if (closeSelf.has(tagName) && lastTag === tagName) {
        await parseEndTag('', tagName);
      }

      const unary = empty.has(tagName) || (tagName === 'html' && lastTag === 'head') || !!unarySlash;

      const attrs = match.attrs.map(function (args) {
        let name, value, customOpen, customClose, customAssign, quote;
        const ncp = 7; // number of captured parts, scalar

        // hackish work around FF bug https://bugzilla.mozilla.org/show_bug.cgi?id=369778
        if (IS_REGEX_CAPTURING_BROKEN && args[0].indexOf('""') === -1) {
          if (args[3] === '') { delete args[3]; }
          if (args[4] === '') { delete args[4]; }
          if (args[5] === '') { delete args[5]; }
        }

        function populate(index) {
          customAssign = args[index];
          value = args[index + 1];
          if (typeof value !== 'undefined') {
            return '"';
          }
          value = args[index + 2];
          if (typeof value !== 'undefined') {
            return '\'';
          }
          value = args[index + 3];
          if (typeof value === 'undefined' && fillAttrs.has(name)) {
            value = name;
          }
          return '';
        }

        let j = 1;
        if (handler.customAttrSurround) {
          for (let i = 0, l = handler.customAttrSurround.length; i < l; i++, j += ncp) {
            name = args[j + 1];
            if (name) {
              quote = populate(j + 2);
              customOpen = args[j];
              customClose = args[j + 6];
              break;
            }
          }
        }

        if (!name && (name = args[j])) {
          quote = populate(j + 1);
        }

        return {
          name,
          value,
          customAssign: customAssign || '=',
          customOpen: customOpen || '',
          customClose: customClose || '',
          quote: quote || ''
        };
      });

      // Browsers ignore the slash of a start tag here, too
      if (fallback.has(tagName)) {
        const lowerTag = tagName.toLowerCase();
        const pos = fullHtml.length - html.length;
        fallbackEnds = fallbackEnds.filter(function (end) {
          return end.index >= pos;
        });
        // One of the same name still ahead is at the first end tag after this one, too
        if (!fallbackEnds.some(function (end) { return end.tag === lowerTag; })) {
          fallbackEnds.push({ tag: lowerTag, index: findFallbackEnd(lowerTag, pos) });
        }
      }

      if (!unary) {
        pushStack({ tag: tagName, attrs });
        lastTag = tagName;
        unarySlash = '';
      }

      if (handler.start) {
        await handler.start(tagName, attrs, unary, unarySlash, false, match.written);
      }
    }

    // The position of the innermost open element of a name, or -1
    function findTag(tagName) {
      const positions = openPositions.get(tagName.toLowerCase());
      return positions ? positions[positions.length - 1] : -1;
    }

    function pushStack(entry) {
      const lowerTag = entry.tag.toLowerCase();
      const positions = openPositions.get(lowerTag);
      if (positions) {
        positions.push(stack.length);
      } else {
        openPositions.set(lowerTag, [stack.length]);
      }
      stack.push(entry);
    }

    // Takes the open elements off the stack from the top down to `length`; each is the innermost
    // of its name, so its position is the last one indexed for that name
    function truncateStack(length) {
      while (stack.length > length) {
        const lowerTag = stack.pop().tag.toLowerCase();
        const positions = openPositions.get(lowerTag);
        positions.pop();
        if (!positions.length) {
          openPositions.delete(lowerTag);
        }
      }
    }

    async function parseEndTag(tag, tagName) {
      let pos;

      // Find the closest opened tag of the same type
      if (tagName) {
        pos = findTag(tagName);
      } else { // If no tag name is provided, clean shop
        pos = 0;
      }

      if (pos >= 0) {
        // Close all the open elements, up the stack
        for (let i = stack.length - 1; i >= pos; i--) {
          if (handler.end) {
            handler.end(stack[i].tag, stack[i].attrs, i > pos || !tag);
          }
        }

        // Remove the open elements from the stack
        truncateStack(pos);
        lastTag = pos && stack[pos - 1].tag;
      } else if (tagName.toLowerCase() === 'br') {
        if (handler.start) {
          await handler.start(tagName, [], true, '');
        }
      } else if (tagName.toLowerCase() === 'p') {
        if (handler.start) {
          await handler.start(tagName, [], false, '', true);
        }
        if (handler.end) {
          handler.end(tagName, []);
        }
      }
    }
  }
}

export const HTMLtoXML = (html) => {
  let results = '';

  const parser = new HTMLParser(html, {
    start: function (tag, attrs, unary) {
      results += '<' + tag;

      for (let i = 0, len = attrs.length; i < len; i++) {
        results += ' ' + attrs[i].name + '="' + (attrs[i].value || '').replace(/"/g, '&#34;') + '"';
      }

      results += (unary ? '/' : '') + '>';
    },
    end: function (tag) {
      results += '</' + tag + '>';
    },
    chars: function (text) {
      results += text;
    },
    comment: function (text) {
      results += '<!--' + text + '-->';
    },
    ignore: function (text) {
      results += text;
    }
  });

  parser.parse();

  return results;
};

export const HTMLtoDOM = (html, doc) => {
  // There can be only one of these elements
  const one = {
    html: true,
    head: true,
    body: true,
    title: true
  };

  // Enforce a structure for the document
  const structure = {
    link: 'head',
    base: 'head'
  };

  if (doc) {
    doc = doc.ownerDocument || (doc.getOwnerDocument && doc.getOwnerDocument()) || doc;
  } else if (typeof DOMDocument !== 'undefined') {
    doc = new DOMDocument();
  } else if (typeof document !== 'undefined' && document.implementation && document.implementation.createDocument) {
    doc = document.implementation.createDocument('', '', null);
  } else if (typeof ActiveX !== 'undefined') {
    doc = new ActiveXObject('Msxml.DOMDocument');
  }

  const elems = [];
  const documentElement = doc.documentElement || (doc.getDocumentElement && doc.getDocumentElement());

  // If we're dealing with an empty document then we
  // need to pre-populate it with the HTML document structure
  if (!documentElement && doc.createElement) {
    (function () {
      const html = doc.createElement('html');
      const head = doc.createElement('head');
      head.appendChild(doc.createElement('title'));
      html.appendChild(head);
      html.appendChild(doc.createElement('body'));
      doc.appendChild(html);
    })();
  }

  // Find all the unique elements
  if (doc.getElementsByTagName) {
    for (const i in one) {
      one[i] = doc.getElementsByTagName(i)[0];
    }
  }

  // If we're working with a document, inject contents into
  // the body element
  let curParentNode = one.body;

  const parser = new HTMLParser(html, {
    start: function (tagName, attrs, unary) {
      // If it's a pre-built element, then we can ignore
      // its construction
      if (one[tagName]) {
        curParentNode = one[tagName];
        return;
      }

      const elem = doc.createElement(tagName);

      for (const attr in attrs) {
        elem.setAttribute(attrs[attr].name, attrs[attr].value);
      }

      if (structure[tagName] && typeof one[structure[tagName]] !== 'boolean') {
        one[structure[tagName]].appendChild(elem);
      } else if (curParentNode && curParentNode.appendChild) {
        curParentNode.appendChild(elem);
      }

      if (!unary) {
        elems.push(elem);
        curParentNode = elem;
      }
    },
    end: function (/* tag */) {
      elems.length -= 1;

      // Init the new parentNode
      curParentNode = elems[elems.length - 1];
    },
    chars: function (text) {
      curParentNode.appendChild(doc.createTextNode(text));
    },
    comment: function (/* text */) {
      // create comment node
    },
    ignore: function (/* text */) {
      // What to do here?
    }
  });

  parser.parse();

  return doc;
};
