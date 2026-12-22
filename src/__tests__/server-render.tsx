// Helpers for tests that render the site's server components to HTML.

import { isValidElement, type ReactElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { LOCALES } from "~/lib/i18n";
import { parseInline } from "~/lib/legal/base/legal-inline.js";
import { BASE } from "~/lib/legal/part";

/**
 * Server components are called here, and the async ones awaited, so the tree that reaches
 * renderToStaticMarkup holds no async component. A client component (one that uses hooks) throws
 * when called outside React; it is left as it is for renderToStaticMarkup to render.
 */
export async function resolve(node: ReactNode): Promise<ReactNode> {
  if (Array.isArray(node)) return Promise.all(node.map(resolve));
  if (!isValidElement(node)) return node;
  const element = node as ReactElement<{ children?: ReactNode }>;
  if (typeof element.type === "function" && !(element.type.prototype && "render" in element.type.prototype)) {
    const component = element.type as (props: unknown) => ReactNode | Promise<ReactNode>;
    let rendered: ReactNode | Promise<ReactNode>;
    try {
      rendered = component(element.props);
    } catch {
      return element;
    }
    return resolve(await rendered);
  }
  if (element.props.children === undefined) return element;
  return { ...element, props: { ...element.props, children: await resolve(element.props.children) } } as ReactElement;
}

/** The HTML of a tree that may hold async server components. */
export async function render(tree: ReactNode): Promise<string> {
  return renderToStaticMarkup(<>{await resolve(tree)}</>);
}

/** Every string leaf of a value. */
export function strings(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.flatMap(strings);
  if (value && typeof value === "object") return Object.values(value).flatMap(strings);
  return [];
}

const squash = (text: string) => text.replace(/\s+/g, "").toLowerCase();

/** The base legal text, both languages, as a page shows it (link labels, not their markup), without spaces. */
const BASE_TEXT = squash(
  LOCALES.flatMap((lang) => strings(BASE[lang]))
    .map((s) => parseInline(s, "en").map((p: { text: string }) => p.text).join(""))
    .join("\n"),
);

/**
 * Each match of `pattern` in a text that is not part of the base legal text, with the words
 * around it. The base in src/lib/legal/base is a copy this site may not edit; a word counts as
 * the base's only where the 16 characters on each side of it are base text too, so the same word
 * in the Toolips part still counts.
 */
export function outsideBase(text: string, pattern: RegExp): string[] {
  return [...text.matchAll(new RegExp(pattern.source, "gi"))]
    .filter((m) => {
      const at = m.index ?? 0;
      return !BASE_TEXT.includes(squash(text.slice(Math.max(0, at - 16), at + m[0].length + 16)));
    })
    .map((m) => text.slice(Math.max(0, (m.index ?? 0) - 40), (m.index ?? 0) + m[0].length + 20));
}
