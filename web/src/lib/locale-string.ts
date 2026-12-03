import admin from "../locales/ru-admin.json";
import errors from "../locales/ru-errors.json";
import legacy from "../locales/ru-legacy";
import common from "../locales/ru-common.json";
import games from "../locales/ru-games.json";
import home from "../locales/ru-home-chat.json";
import space from "../locales/ru-space.json";

type Locale = "en" | "ru";
type Params = Record<string, string | number>;
const dictionary: Record<string, string> = { ...errors, ...legacy, ...common, ...games, ...home, ...space, ...admin };
let activeLocale: Locale = "en";
export function setActiveLocale(locale: Locale) { activeLocale = locale; }
export function getActiveLocale(): Locale { return activeLocale; }
const patterns = Object.entries(dictionary).flatMap(([source, target]) => {
  const keys = [...source.matchAll(/\{(\w+)\}/g)].map((match) => match[1]);
  if (!keys.length || source.replace(/\{\w+\}/g, "").replace(/[^a-z]/gi, "").length < 6) return [];
  const escaped = source.split(/\{\w+\}/g).map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  return [{ regex: new RegExp("^" + escaped.join("(.+?)") + "$"), keys, target }];
});
function interpolate(text: string, params?: Params) {
  return params ? text.replace(/\{(\w+)\}/g, (match, key: string) => params[key] === undefined ? match : String(params[key])) : text;
}
export function translateForLocale(source: string, locale: Locale, params?: Params): string {
  if (locale !== "ru") return interpolate(source, params);
  let target = dictionary[source] ?? dictionary[source.trim()];
  if (target === undefined) {
    for (const pattern of patterns) {
      const match = pattern.regex.exec(source);
      if (!match) continue;
      const values = Object.fromEntries(pattern.keys.map((key, index) => [key, dictionary[match[index + 1]] ?? match[index + 1]]));
      target = interpolate(pattern.target, values);
      break;
    }
  }
  return interpolate(target ?? source, params);
}
/** For event handlers and presentation helpers. Components subscribe with useLocale. */
export function translate(source: string, params?: Params) { return translateForLocale(source, activeLocale, params); }
