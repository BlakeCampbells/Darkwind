import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const root = new URL('../', import.meta.url);
const manifest = JSON.parse(readFileSync(new URL('package.json', root), 'utf8'));
const registration = manifest.contributes.themes[0];
const theme = JSON.parse(readFileSync(new URL(registration.path, root), 'utf8'));
const hexColor = /^#(?:[\da-f]{3}|[\da-f]{4}|[\da-f]{6}|[\da-f]{8})$/i;
const scopesOf = (rule) => Array.isArray(rule.scope) ? rule.scope : rule.scope.split(',');

test('the registered dark theme loads with syntax and workbench colors', () => {
  assert.equal(registration.uiTheme, 'vs-dark');
  assert.equal(theme.type, 'dark');
  assert.ok(theme.tokenColors.length > 0);
  assert.ok(Object.keys(theme.colors).length > 0);
  assert.ok(hexColor.test(theme.colors['editor.background']));
  assert.ok(hexColor.test(theme.colors['editor.foreground']));
});

test('workbench, TextMate, and semantic colors use supported hex notation', () => {
  const colors = Object.entries(theme.colors);
  for (const [index, rule] of theme.tokenColors.entries()) {
    for (const key of ['foreground', 'background']) {
      if (key in rule.settings) colors.push([`tokenColors[${index}].${key}`, rule.settings[key]]);
    }
  }
  for (const [selector, style] of Object.entries(theme.semanticTokenColors)) {
    const color = typeof style === 'string' ? style : style.foreground;
    if (color !== undefined) colors.push([`semanticTokenColors.${selector}`, color]);
  }
  for (const [name, color] of colors) {
    assert.equal(typeof color, 'string', `${name} must be a color string`);
    assert.ok(hexColor.test(color), `${name} has an invalid color: ${color}`);
  }
});

test('TextMate scopes are nonempty and have one unambiguous rule', () => {
  const seen = new Map();
  for (const [index, rule] of theme.tokenColors.entries()) {
    assert.ok(rule.settings && typeof rule.settings === 'object');
    for (const rawScope of scopesOf(rule)) {
      const scope = rawScope.trim();
      assert.ok(scope, `Rule ${index + 1} has an empty scope`);
      assert.ok(!seen.has(scope), `${scope} repeats in rules ${seen.get(scope)} and ${index + 1}`);
      seen.set(scope, index + 1);
    }
  }
});

test('scope selectors have no surrounding whitespace', () => {
  for (const rule of theme.tokenColors) {
    for (const scope of scopesOf(rule)) assert.equal(scope, scope.trim());
  }
});

test('C# labels are styled separately from Markdown headings', () => {
  for (const rule of theme.tokenColors) {
    const scopes = scopesOf(rule).map((scope) => scope.trim());
    if (scopes.includes('entity.name.label.cs')) {
      assert.ok(!scopes.some((scope) => scope.startsWith('markup.heading.')));
    }
  }
});

test('modern indentation colors preserve the legacy fallback colors', () => {
  for (const kind of ['background', 'activeBackground']) {
    const legacy = theme.colors[`editorIndentGuide.${kind}`];
    assert.ok(hexColor.test(legacy));
    assert.equal(theme.colors[`editorIndentGuide.${kind}1`], legacy);
  }
});

test('TextMate font styles use supported style tokens or an empty reset', () => {
  const supported = new Set(['italic', 'bold', 'underline', 'strikethrough']);
  for (const [index, rule] of theme.tokenColors.entries()) {
    if (!('fontStyle' in rule.settings)) continue;
    const style = rule.settings.fontStyle;
    assert.equal(typeof style, 'string', `Rule ${index + 1} fontStyle must be a string`);
    for (const token of style.split(/\s+/).filter(Boolean)) {
      assert.ok(supported.has(token), `Rule ${index + 1} has unsupported fontStyle: ${token}`);
    }
  }
});

test('selection, merge, and minimap overlays remain visible and translucent', () => {
  const overlays = [
    'editor.inactiveSelectionBackground',
    'merge.currentHeaderBackground',
    'merge.currentContentBackground',
    'merge.incomingHeaderBackground',
    'merge.incomingContentBackground',
    'merge.commonHeaderBackground',
    'merge.commonContentBackground',
    'minimap.findMatchHighlight',
    'minimap.selectionHighlight',
  ];
  for (const key of overlays) {
    const color = theme.colors[key];
    assert.match(color, /^#[\da-f]{8}$/i, `${key} needs an explicit alpha channel`);
    const alpha = Number.parseInt(color.slice(-2), 16);
    assert.ok(alpha > 0 && alpha < 255, `${key} must be visible without being opaque`);
  }
});

function rgb(hex) {
  const channels = hex.slice(1);
  const expanded = channels.length <= 4 ? channels.replace(/./g, (channel) => channel.repeat(2)) : channels;
  return expanded.match(/../g).map((channel) => Number.parseInt(channel, 16));
}

function composite([red, green, blue, opacity = 255], background) {
  const alpha = opacity / 255;
  return [red, green, blue].map((channel, index) =>
    Math.round(alpha * channel + (1 - alpha) * background[index]));
}

function luminance(color) {
  const [red, green, blue] = color.map((channel) => {
    const srgb = channel / 255;
    return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

test('comments, emerald syntax, and invalid tokens meet 4.5:1 contrast in common editor states', () => {
  const editor = rgb(theme.colors['editor.background']);
  const backgrounds = {
    editor,
    'active line': composite(rgb(theme.colors['editor.lineHighlightBackground']), editor),
    'focused selection': composite(rgb(theme.colors['editor.selectionBackground']), editor),
    'inactive selection': composite(rgb(theme.colors['editor.inactiveSelectionBackground']), editor),
  };
  const foregrounds = Object.fromEntries([
    'comment,punctuation.definition.comment',
    'comment markup.link',
    'support.class,entity.name.type.class',
    'invalid.illegal.non-null-typehinted.php',
    'token.error-token',
  ].map((scope) => [scope, theme.tokenColors.find((rule) => rule.scope === scope).settings.foreground]));
  const libraryVariable = theme.semanticTokenColors['variable.defaultLibrary'];
  foregrounds['variable.defaultLibrary'] = typeof libraryVariable === 'string' ? libraryVariable : libraryVariable.foreground;

  for (const [token, foreground] of Object.entries(foregrounds)) {
    for (const [state, background] of Object.entries(backgrounds)) {
      const colors = [luminance(composite(rgb(foreground), background)), luminance(background)];
      const ratio = (Math.max(...colors) + 0.05) / (Math.min(...colors) + 0.05);
      assert.ok(ratio >= 4.5, `${token} on ${state} has ${ratio.toFixed(2)}:1 contrast`);
    }
  }
});
