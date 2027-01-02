// Test stand-in for next-intl/server, which only runs inside Next: reads the messages file directly.
import { readFileSync } from "node:fs";

export async function getTranslations({ locale, namespace }) {
  const messages = JSON.parse(readFileSync(new URL(`../../messages/${locale}.json`, import.meta.url), "utf8"));
  const scope = namespace.split(".").reduce((node, key) => node[key], messages);
  return (key) => key.split(".").reduce((node, part) => node[part], scope);
}
