export const ALLOWED_TAGS = new Set([
  "B",
  "STRONG",
  "I",
  "EM",
  "U",
  "S",
  "STRIKE",
  "DEL",
  "MARK",
  "BR",
  "DIV",
  "P",
  "UL",
  "OL",
  "LI",
  "H3",
]);

const DROPPED_TAGS = new Set([
  "SCRIPT",
  "STYLE",
  "IFRAME",
  "OBJECT",
  "EMBED",
  "NOSCRIPT",
  "TEMPLATE",
  "SVG",
  "MATH",
]);

const RICH_MARKUP_RE =
  /<\/?(b|strong|i|em|u|s|strike|del|mark|br|div|p|ul|ol|li|h3)\b/i;

export function hasRichMarkup(value: string): boolean {
  return RICH_MARKUP_RE.test(value);
}

export function plainTextToHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\r\n|\r|\n/g, "<br>");
}

function appendSanitizedChildren(
  source: Node,
  target: Node,
  doc: Document,
): void {
  for (const child of Array.from(source.childNodes)) {
    if (child.nodeType === Node.TEXT_NODE) {
      target.appendChild(doc.createTextNode(child.textContent ?? ""));
      continue;
    }

    if (child.nodeType !== Node.ELEMENT_NODE) {
      continue;
    }

    const element = child as Element;
    const tag = element.tagName.toUpperCase();

    if (DROPPED_TAGS.has(tag)) {
      continue;
    }

    if (ALLOWED_TAGS.has(tag)) {
      const cleanEl = doc.createElement(tag.toLowerCase());
      appendSanitizedChildren(element, cleanEl, doc);
      target.appendChild(cleanEl);
    } else {
      appendSanitizedChildren(element, target, doc);
    }
  }
}

export function sanitizeRichHtml(input: string): string {
  if (!input.trim()) return "";
  if (!hasRichMarkup(input)) return plainTextToHtml(input);
  if (typeof DOMParser === "undefined") return input;

  const doc = new DOMParser().parseFromString(input, "text/html");
  const container = doc.createElement("div");
  appendSanitizedChildren(doc.body, container, doc);

  if ((container.textContent ?? "").trim() === "") {
    return "";
  }

  return container.innerHTML;
}

export function stripRichText(input: string): string {
  if (!input) return "";

  const withoutDangerous = input
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "");

  const withLineBreaks = withoutDangerous.replace(
    /<br\s*\/?>|<\/(?:p|div|li|h3)>/gi,
    "\n",
  );

  const withoutTags = withLineBreaks.replace(/<[^>]+>/g, "");

  return withoutTags
    .replace(/&nbsp;/gi, " ")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&#x27;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&amp;/gi, "&")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
