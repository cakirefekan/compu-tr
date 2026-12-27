// Python's, the web's and data files' languages for the editor (editor.js loads this chunk when the first such file
// opens): language name (the IDE's editorLang) -> its CodeMirror support.
import { html } from "@codemirror/lang-html";
import { css } from "@codemirror/lang-css";
import { javascript } from "@codemirror/lang-javascript";
import { python } from "@codemirror/lang-python";
import { json } from "@codemirror/lang-json";
import { markdown } from "@codemirror/lang-markdown";
import { xml } from "@codemirror/lang-xml";
import { yaml } from "@codemirror/lang-yaml";

export const WEB = {
  html: () => html({ autoCloseTags: true }), css: () => css(), js: () => javascript(), ts: () => javascript({ typescript: true }),
  py: () => python(), json: () => json(), md: () => markdown(), xml: () => xml(), yaml: () => yaml(),
};
