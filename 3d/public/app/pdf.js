// 3d.compu.tr: PDF files (the writer is core/pdf.js), with this tool's classes of line as the file's layers and its
// name as the program that made it. Everything core/pdf.js exports is here too; sheetsPdf and docPdf are the core's
// with these two filled in (a caller's own roles still win), and their .last is the core's.
import * as P from "../core/pdf.js";
import { ROLES } from "./sheetframe.js";
export * from "../core/pdf.js";

// the classes sheets.js gives the hatches it turns into lines
// clash circles get a layer of their own, so hiding the text keeps them
export const PDF_ROLES = { ...ROLES, "ink-hatch": "hatch", "clash-mark": "clash" };
const MAKER = { creator: "3d.compu.tr", producer: "3d.compu.tr pdf.js" };
export function sheetsPdf(sheets, opts = {}) { return P.sheetsPdf(sheets, { ...MAKER, ...opts, roles: opts.roles === undefined ? PDF_ROLES : opts.roles }); }
export function docPdf(doc, opts = {}) { return P.docPdf(doc, { ...MAKER, ...opts }); }
Object.defineProperty(sheetsPdf, "last", { get: () => P.sheetsPdf.last });
Object.defineProperty(docPdf, "last", { get: () => P.docPdf.last });
