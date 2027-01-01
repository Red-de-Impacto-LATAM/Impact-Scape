import fs from 'node:fs';
import assert from 'node:assert/strict';
import {IntlMessageFormat} from 'intl-messageformat';
const locales = ['es', 'en', 'pt'];
const flatten = (obj, prefix = '') => Object.fromEntries(Object.entries(obj).flatMap(([key, value]) => typeof value === 'string' ? [[prefix + key, value]] : Object.entries(flatten(value, `${prefix}${key}.`))));
const catalogs = Object.fromEntries(locales.map(locale => [locale, flatten(JSON.parse(fs.readFileSync(new URL(`../messages/${locale}.json`, import.meta.url), 'utf8')))]));
for (const locale of locales) {
  assert.deepEqual(Object.keys(catalogs[locale]).sort(), Object.keys(catalogs.es).sort(), `Missing keys: ${locale}`);
  for (const [key, message] of Object.entries(catalogs[locale])) {
    assert.ok(message.trim(), `Empty: ${locale}.${key}`);
    const formatter = new IntlMessageFormat(message, locale);
    const argumentsForMessage = Object.fromEntries([...message.matchAll(/\{(\w+)/g)].map(match => [match[1], 'Test value']));
    for (const count of [0, 1, 2]) formatter.format({...argumentsForMessage, count, id: 'test-id', organization: 'Test Organization'});
    const variables = message.match(/\{\w+/g)?.sort() ?? [];
    assert.deepEqual(variables, catalogs.es[key].match(/\{\w+/g)?.sort() ?? [], `Interpolation mismatch: ${locale}.${key}`);
  }
}
console.log(`Validated ${Object.keys(catalogs.es).length} keys in each of 3 languages, including ICU syntax and interpolation.`);
