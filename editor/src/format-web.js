// Formatting of the web's and data files' languages with Prettier (standalone, MIT), for the IDE's Format:
// HTML (with its <style> and <script>), CSS, JavaScript, JSON, Markdown, YAML. Loaded only when
// such a file is formatted (format.js, clang-format, does Java and C).
import { format } from "prettier/standalone";
import * as html from "prettier/plugins/html";
import * as postcss from "prettier/plugins/postcss";
import * as babel from "prettier/plugins/babel";
import * as estree from "prettier/plugins/estree";
import * as markdown from "prettier/plugins/markdown";
import * as yaml from "prettier/plugins/yaml";

const PARSER = { html: "html", css: "css", js: "babel", json: "json", md: "markdown", yaml: "yaml" };
export const canFormat = (language) => language in PARSER;
// text in, formatted text out (4 spaces a level: the IDE re-indents to its own choice)
export function formatWeb(text, language) {
  const parser = PARSER[language];
  if (!parser) return Promise.resolve(text);
  return format(text, { parser, plugins: [html, postcss, babel, estree, markdown, yaml], tabWidth: 4, useTabs: false, printWidth: 100 });
}
