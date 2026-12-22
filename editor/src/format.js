// Code formatting with clang-format (WebAssembly), for C and Java. Loaded only when needed.
import init, { format } from "@wasm-fmt/clang-format/web";
let ready = null;
const STYLE = {
  c: "{BasedOnStyle: LLVM, IndentWidth: 4, ColumnLimit: 100, AllowShortFunctionsOnASingleLine: None, AllowShortIfStatementsOnASingleLine: Never, AllowShortLoopsOnASingleLine: false}",
  java: "{BasedOnStyle: Google, IndentWidth: 4, ContinuationIndentWidth: 8, ColumnLimit: 100, AllowShortFunctionsOnASingleLine: None, AllowShortIfStatementsOnASingleLine: Never, AllowShortLoopsOnASingleLine: false}",
};
export async function formatCode(text, language, fileName) {
  ready ||= init(new URL("./clang-format.wasm", import.meta.url));
  await ready;
  const l = language === "c" ? "c" : "java";
  return format(text, fileName || (l === "c" ? "main.c" : "Main.java"), STYLE[l]);
}
