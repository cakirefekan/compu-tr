// Python's, the web's and data files' languages for the editor (editor.js loads this chunk when the first such file
// opens): language name (the IDE's editorLang) -> its CodeMirror support.
import { html } from "@codemirror/lang-html";
import { css } from "@codemirror/lang-css";
import { javascript } from "@codemirror/lang-javascript";
import { python, localCompletionSource, globalCompletion } from "@codemirror/lang-python";
import { json } from "@codemirror/lang-json";
import { markdown } from "@codemirror/lang-markdown";
import { xml } from "@codemirror/lang-xml";
import { yaml } from "@codemirror/lang-yaml";

export const WEB = {
  html: () => html({ autoCloseTags: true }), css: () => css(), js: () => javascript(), ts: () => javascript({ typescript: true }),
  py: () => python(), json: () => json(), md: () => markdown(), xml: () => xml(), yaml: () => yaml(),
};

// Python's completion when Python itself has none to give (it is loading, or busy): the names this file
// defines, the built-ins and the keywords, as @codemirror/lang-python has them
export function pyFallback(ctx) {
  const local = localCompletionSource(ctx), global = globalCompletion(ctx);
  if (!local) return global;
  if (!global) return local;
  const seen = new Set(local.options.map((o) => o.label));
  return { ...local, from: Math.min(local.from, global.from), options: [...local.options, ...global.options.filter((o) => !seen.has(o.label))] };
}
