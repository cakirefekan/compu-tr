// Python in the browser: CPython 3.14 (Pyodide, vendor/pyodide/) in a module worker.
// A worker loads the interpreter, answers syntax checks, and runs one program at most: the page
// (py-engine.js) ends it afterwards, so every program starts in a fresh interpreter.
//   in:  {t: "check", id, path, text}
//        {t: "run", prog, args, files, stdin, stdinBuffer, replay, seed, clockBase, maxChars}   (project.js run)
//          prog:  {mode: "file" | "code" | "module" | "repl", target, text?}
//                 file: a path (from the working folder, or absolute); code: python -c; module: python -m;
//                 repl: the interactive interpreter; text: the program itself (python3 < x.py)
//          files: {cwd, entries: [[absPath, Uint8Array]], dirs: [absPath]}: the program's folder tree
//   out: {t: "py-ready", version} | {t: "py-failed", message} | {t: "py-checked", id, list}
//        {t: "out" | "err", line, partial: true}, {t: "stdin"}, {t: "need-input"},
//        {t: "files", changed: [[absPath, Uint8Array | null | "dir"]]},
//        {t: "exit", line: status, missing?}   (missing: a library this Python does not have)
//        {t: "pkg", names} ... {t: "pkg-done"}: libraries loading before the program starts (numpy, ...)
//        {t: "pkg-failed", names, offline, message}: they could not load (offline: the browser has no
//          connection, and has not kept them from an earlier use); the program runs, and its import fails
//        {t: "image", png, ratio}: a figure plt.show() showed (PNG, drawn at ratio times its size)
// A worker can instead be a notebook's kernel (py-engine.js kernel()): IPython, kept between cells.
//   in:  {t: "kernel", files, interrupt, stdinBuffer, lang}: start it (interrupt: an Int32Array on a
//          SharedArrayBuffer; the page writes 2 there to interrupt a cell, as SIGINT would)
//        {t: "exec", id, code, cellId, files}: run a cell (files: the project's, written over the old ones)
//   out: {t: "kernel-ready", version} | {t: "kernel-failed", message}
//        {t: "nb-out", id, output}: an output of the cell, as nbformat 4 has it (stream, display_data,
//          update_display_data, execute_result, error, clear_output)
//        {t: "stdin"}, {t: "files", changed}, {t: "pkg" | "pkg-done" | "pkg-failed", id, ...} as above
//        {t: "exec-done", id, ok, count, missing}
// Either one answers completions too (a waiting worker with jedi, a kernel with IPython's completer):
// {t: "complete", ...}, {t: "complete-doc", ...} (see "completion" below). A waiting worker also finds where
// a name is defined and what it is ({t: "goto" | "describe"}), and reads a library's file ({t: "source"}).
// Libraries: Pyodide's packages (about 290: numpy, pandas, scipy, matplotlib, scikit-learn...; its
// pyodide-lock.json lists them; vendor/pyodide/packages/, which scripts/fetch-pyodide.py fills at deploy)
// load when the program, or a module of the project it imports, imports them; each is checked against
// the SHA-256 in the lock file. A file being checked loads its libraries ahead, so
// the next run finds them ready.
import { loadPyodide } from "./vendor/pyodide/pyodide.mjs";
import { stdinReader } from "./stdin-channel.js";

// What runs around the reader's program. Its frames ("<computr>") are left out of tracebacks.
const RUNNER = String.raw`
import sys, os, time, types, builtins, traceback, warnings, asyncio, js

sys.dont_write_bytecode = True
# compu.tr's own files (/.computr: never one of the program's): matplotlib's settings and our backend
os.environ["MPLCONFIGDIR"] = "/.computr/mpl"
os.environ["MPLBACKEND"] = "module://computr_mpl"
sys.path.append("/.computr/py")

# The libraries a program needs: what it imports, and what the project's modules it imports import
# (from the folder of the file and the working folder), as top-level names
def wanted(source, dirs):
    from pyodide.code import find_imports
    names, seen, todo = set(), set(), [source]
    while todo:
        try:
            found = find_imports(todo.pop())
        except Exception:
            continue
        for full in found:
            top = full.partition(".")[0]
            local = next((p for d in dirs for p in (os.path.join(d, top + ".py"), os.path.join(d, top, "__init__.py")) if os.path.isfile(p)), None)
            if local is None:
                names.add(top)
            elif local not in seen:
                seen.add(local)
                try:
                    with open(local, encoding="utf-8", errors="replace") as f:
                        todo.append(f.read())
                except OSError:
                    pass
    return sorted(names)

def check(source, path, files_map=None, syntax_only=False):
    found = []
    with warnings.catch_warnings(record=True) as seen:
        warnings.simplefilter("always")
        try:
            compile(source, path, "exec", dont_inherit=True)
        except SyntaxError as e:
            found.append([e.lineno or 1, f"{type(e).__name__}: {e.msg}", "error"])
        except (ValueError, RecursionError, MemoryError) as e:
            found.append([1, f"{type(e).__name__}: {e}", "error"])
    for w in seen:
        found.append([w.lineno or 1, f"{w.category.__name__}: {w.message}", "warning"])
    if syntax_only or any(sev == "error" for _, _, sev in found):
        return [found, False]
    import ast
    try:
        tree = ast.parse(source, filename=path)
    except Exception:
        return [found, False]
    has_types = _has_type_annotations(tree, ast)
    try:
        found.extend(_static_check(tree, path, files_map, ast))
    except Exception:
        pass
    return [found, has_types]

def _has_type_annotations(tree, ast):
    for node in ast.walk(tree):
        if isinstance(node, ast.AnnAssign):
            return True
        if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)):
            if node.returns is not None:
                return True
            args = node.args
            all_args = list(args.posonlyargs) + list(args.args) + list(args.kwonlyargs)
            if args.vararg:
                all_args.append(args.vararg)
            if args.kwarg:
                all_args.append(args.kwarg)
            if any(a.annotation is not None for a in all_args):
                return True
    return False

def _func_sig(node):
    args = node.args
    total_pos = len(args.posonlyargs) + len(args.args)
    min_pos = total_pos - len(args.defaults)
    pos_names = [a.arg for a in args.posonlyargs] + [a.arg for a in args.args]
    kw_names = [a.arg for a in args.kwonlyargs]
    kw_required = {a.arg for a, d in zip(args.kwonlyargs, args.kw_defaults) if d is None}
    return (min_pos, total_pos, pos_names, set(args.posonlyargs and [a.arg for a in args.posonlyargs]), set(kw_names), kw_required, args.vararg is not None, args.kwarg is not None)

def _check_call_sig(name, node, sig):
    min_pos, max_pos, pos_names, posonly_names, kw_names, kw_required, has_vararg, has_kwarg = sig
    if any(isinstance(a, __import__("ast").Starred) for a in node.args) or any(k.arg is None for k in node.keywords):
        return None
    npos = len(node.args)
    if not has_vararg and npos > max_pos:
        return f"TypeError: {name}() takes at most {max_pos} positional argument(s), got {npos}"
    kw_args = [k.arg for k in node.keywords]
    filled = set()
    for i in range(min(npos, max_pos)):
        filled.add(pos_names[i])
    allowed_kw = (set(pos_names) - posonly_names) | kw_names
    for kw in kw_args:
        if kw in filled:
            return f"TypeError: {name}() got multiple values for argument '{kw}'"
        if kw not in allowed_kw and not has_kwarg:
            return f"TypeError: {name}() got an unexpected keyword argument '{kw}'"
        filled.add(kw)
    missing_pos = [pos_names[i] for i in range(min_pos) if pos_names[i] not in filled]
    if missing_pos:
        return f"TypeError: {name}() missing required argument(s): {', '.join(missing_pos)}"
    missing_kw = [k for k in sorted(kw_required) if k not in filled]
    if missing_kw:
        return f"TypeError: {name}() missing required keyword-only argument(s): {', '.join(missing_kw)}"
    return None

def _static_check(tree, path, files_map, ast):
    issues = []
    seen_issues = set()
    def add(line, msg, sev):
        key = (line or 1, msg, sev)
        if key not in seen_issues:
            seen_issues.add(key)
            issues.append([line or 1, msg, sev])

    BUILTIN_NAMES = set(dir(builtins)) | {
        "__name__", "__file__", "__doc__", "__package__", "__spec__",
        "__builtins__", "__annotations__", "__loader__", "__cached__",
    }
    BUILTIN_ARITY = {
        "len": (1, 1), "abs": (1, 1), "isinstance": (2, 2), "issubclass": (2, 2),
        "enumerate": (1, 2), "range": (1, 3), "ord": (1, 1), "chr": (1, 1),
    }
    future_annotations = any(
        isinstance(n, ast.ImportFrom) and n.module == "__future__" and any(a.name == "annotations" for a in n.names)
        for n in tree.body
    )

    # Top-level function signatures in this file and sibling .py files
    local_sigs = {}
    for n in tree.body:
        if isinstance(n, (ast.FunctionDef, ast.AsyncFunctionDef)):
            local_sigs[n.name] = _func_sig(n)

    sibling_sigs = {}
    if files_map:
        for p, text in files_map.items():
            if p == path or not isinstance(text, str) or not p.endswith(".py"):
                continue
            mod = os.path.splitext(os.path.basename(p))[0]
            try:
                st = ast.parse(text, filename=p)
            except Exception:
                continue
            msigs = {}
            for n in st.body:
                if isinstance(n, (ast.FunctionDef, ast.AsyncFunctionDef)):
                    msigs[n.name] = _func_sig(n)
            sibling_sigs[mod] = msigs

    imported_sigs = {}
    for n in tree.body:
        if isinstance(n, ast.ImportFrom) and n.module and not n.level:
            top = n.module.split(".")[-1]
            msigs = sibling_sigs.get(top)
            if msigs:
                for a in n.names:
                    if a.name in msigs:
                        imported_sigs[a.asname or a.name] = msigs[a.name]

    def target_names(t):
        out = []
        if isinstance(t, ast.Name):
            out.append(t.id)
        elif isinstance(t, (ast.Tuple, ast.List)):
            for e in t.elts:
                out.extend(target_names(e))
        elif isinstance(t, ast.Starred):
            out.extend(target_names(t.value))
        return out

    def pattern_names(pat):
        out = []
        if isinstance(pat, ast.MatchAs):
            if pat.name:
                out.append(pat.name)
            if pat.pattern:
                out.extend(pattern_names(pat.pattern))
        elif isinstance(pat, ast.MatchStar):
            if pat.name:
                out.append(pat.name)
        elif isinstance(pat, ast.MatchMapping):
            if pat.rest:
                out.append(pat.rest)
            for p in pat.patterns:
                out.extend(pattern_names(p))
        elif isinstance(pat, ast.MatchSequence):
            for p in pat.patterns:
                out.extend(pattern_names(p))
        elif isinstance(pat, ast.MatchClass):
            for p in pat.patterns:
                out.extend(pattern_names(p))
            for p in pat.kwd_patterns:
                out.extend(pattern_names(p))
        elif isinstance(pat, ast.MatchOr):
            for p in pat.patterns:
                out.extend(pattern_names(p))
        return out

    def expr_type_tag(node):
        if isinstance(node, ast.Dict):
            return "dict"
        if isinstance(node, ast.Call):
            if isinstance(node.func, ast.Name) and node.func.id in ("dict", "OrderedDict", "defaultdict", "Counter"):
                return "dict"
            if isinstance(node.func, ast.Attribute) and node.func.attr in ("OrderedDict", "defaultdict", "Counter"):
                return "dict"
        return None

    def collect_scope_info(stmts, is_module=False, is_class=False):
        bound = set()
        globals_decl = set()
        nonlocals_decl = set()
        has_star = False
        has_dynamic = False

        def scan_expr_walrus(expr):
            if expr is None:
                return
            for sub in ast.walk(expr):
                if isinstance(sub, ast.NamedExpr) and isinstance(sub.target, ast.Name):
                    bound.add(sub.target.id)
                elif isinstance(sub, ast.Call) and isinstance(sub.func, ast.Name) and sub.func.id in ("exec", "eval", "globals", "locals", "vars"):
                    nonlocal has_dynamic
                    has_dynamic = True

        def walk_stmt(s):
            nonlocal has_star, has_dynamic
            if isinstance(s, ast.Global):
                globals_decl.update(s.names)
            elif isinstance(s, ast.Nonlocal):
                nonlocals_decl.update(s.names)
            elif isinstance(s, ast.Import):
                for a in s.names:
                    bound.add(a.asname or a.name.split(".")[0])
            elif isinstance(s, ast.ImportFrom):
                for a in s.names:
                    if a.name == "*":
                        has_star = True
                    else:
                        bound.add(a.asname or a.name)
            elif isinstance(s, (ast.FunctionDef, ast.AsyncFunctionDef, ast.ClassDef)):
                bound.add(s.name)
                for d in s.decorator_list:
                    scan_expr_walrus(d)
                if isinstance(s, (ast.FunctionDef, ast.AsyncFunctionDef)):
                    for d in s.args.defaults:
                        scan_expr_walrus(d)
                    for d in s.args.kw_defaults:
                        scan_expr_walrus(d)
            elif isinstance(s, ast.Assign):
                for t in s.targets:
                    bound.update(target_names(t))
                scan_expr_walrus(s.value)
            elif isinstance(s, ast.AnnAssign):
                if isinstance(s.target, ast.Name) and s.value is not None:
                    bound.add(s.target.id)
                elif isinstance(s.target, ast.Name) and (is_module or is_class):
                    pass
                scan_expr_walrus(s.value)
            elif isinstance(s, ast.AugAssign):
                bound.update(target_names(s.target))
                scan_expr_walrus(s.value)
            elif isinstance(s, (ast.For, ast.AsyncFor)):
                bound.update(target_names(s.target))
                scan_expr_walrus(s.iter)
                for c in s.body + s.orelse:
                    walk_stmt(c)
            elif isinstance(s, (ast.With, ast.AsyncWith)):
                for item in s.items:
                    scan_expr_walrus(item.context_expr)
                    if item.optional_vars is not None:
                        bound.update(target_names(item.optional_vars))
                for c in s.body:
                    walk_stmt(c)
            elif isinstance(s, ast.ExceptHandler):
                if s.name:
                    bound.add(s.name)
                for c in s.body:
                    walk_stmt(c)
            elif isinstance(s, ast.If):
                scan_expr_walrus(s.test)
                for c in s.body + s.orelse:
                    walk_stmt(c)
            elif isinstance(s, ast.While):
                scan_expr_walrus(s.test)
                for c in s.body + s.orelse:
                    walk_stmt(c)
            elif isinstance(s, (ast.Try, getattr(ast, "TryStar", ast.Try))):
                for c in s.body + s.orelse + s.finalbody:
                    walk_stmt(c)
                for h in s.handlers:
                    walk_stmt(h)
            elif isinstance(s, ast.Match):
                scan_expr_walrus(s.subject)
                for case in s.cases:
                    bound.update(pattern_names(case.pattern))
                    scan_expr_walrus(case.guard)
                    for c in case.body:
                        walk_stmt(c)
            elif isinstance(s, ast.Delete):
                for t in s.targets:
                    if isinstance(t, ast.Name):
                        bound.add(t.id)
            elif hasattr(ast, "TypeAlias") and isinstance(s, ast.TypeAlias):
                bound.add(s.name.id)
            elif isinstance(s, ast.Expr):
                scan_expr_walrus(s.value)
            elif isinstance(s, ast.Return):
                scan_expr_walrus(s.value)
            elif isinstance(s, ast.Assert):
                scan_expr_walrus(s.test)
                scan_expr_walrus(s.msg)
            elif isinstance(s, ast.Raise):
                scan_expr_walrus(s.exc)
                scan_expr_walrus(s.cause)

        for st in stmts:
            walk_stmt(st)
        if not is_module:
            bound -= globals_decl
            bound -= nonlocals_decl
        return bound, globals_decl, nonlocals_decl, has_star, has_dynamic

    def check_stmts(stmts, scope_stack, allow_undef, type_tags, is_module=False, is_class=False, local_only=None, assigned=None, in_func=False, is_body_root=False):
        for idx, s in enumerate(stmts):
            if idx > 0 and isinstance(stmts[idx - 1], (ast.Return, ast.Raise, ast.Break, ast.Continue)):
                add(s.lineno, "Unreachable code after " + type(stmts[idx - 1]).__name__.lower(), "warning")
                break
        for idx, s in enumerate(stmts):
            is_doc = (is_body_root and idx == 0 and isinstance(s, ast.Expr) and isinstance(s.value, ast.Constant) and isinstance(s.value.value, str))
            if isinstance(s, ast.Expr) and not is_doc:
                v = s.value
                if isinstance(v, ast.Compare):
                    if any(isinstance(op, ast.Eq) for op in v.ops):
                        add(s.lineno, "Comparison result is unused (did you mean '='?)", "warning")
                    else:
                        add(s.lineno, "Comparison expression has no effect", "warning")
                elif isinstance(v, (ast.BinOp, ast.UnaryOp, ast.BoolOp, ast.IfExp, ast.List, ast.Tuple, ast.Set, ast.Dict)):
                    add(s.lineno, "Expression has no effect", "warning")
            check_stmt(s, scope_stack, allow_undef, type_tags, is_module=is_module, is_class=is_class, local_only=local_only, assigned=assigned, in_func=in_func)

    def lookup_defined(name, scope_stack):
        if name in BUILTIN_NAMES:
            return True
        return any(name in sc for sc in scope_stack)

    def check_expr(node, scope_stack, allow_undef, type_tags, local_only=None, assigned=None):
        if node is None:
            return
        if isinstance(node, ast.Name):
            if isinstance(node.ctx, ast.Load):
                if allow_undef and not lookup_defined(node.id, scope_stack):
                    add(node.lineno, f"NameError: name '{node.id}' is not defined", "error")
                elif local_only is not None and assigned is not None and node.id in local_only and node.id not in assigned:
                    add(node.lineno, f"UnboundLocalError: cannot access local variable '{node.id}' before assignment", "error")
            return
        if isinstance(node, ast.Dict):
            seen_keys = []
            for k in node.keys:
                if k is not None:
                    check_expr(k, scope_stack, allow_undef, type_tags, local_only, assigned)
                    if isinstance(k, ast.Constant):
                        if any(k.value == prev and type(k.value) is type(prev) or (isinstance(k.value, (int, bool)) and isinstance(prev, (int, bool)) and k.value == prev) for prev in seen_keys):
                            add(k.lineno, f"Duplicate dictionary key {k.value!r}", "warning")
                        else:
                            seen_keys.append(k.value)
            for v in node.values:
                check_expr(v, scope_stack, allow_undef, type_tags, local_only, assigned)
            return
        if isinstance(node, ast.Lambda):
            pnames = {a.arg for a in list(node.args.posonlyargs) + list(node.args.args) + list(node.args.kwonlyargs)}
            if node.args.vararg: pnames.add(node.args.vararg.arg)
            if node.args.kwarg: pnames.add(node.args.kwarg.arg)
            for d in node.args.defaults:
                check_expr(d, scope_stack, allow_undef, type_tags, local_only, assigned)
            for d in node.args.kw_defaults:
                if d is not None:
                    check_expr(d, scope_stack, allow_undef, type_tags, local_only, assigned)
            check_expr(node.body, scope_stack + [pnames], allow_undef, type_tags, None, None)
            return
        if isinstance(node, (ast.ListComp, ast.SetComp, ast.DictComp, ast.GeneratorExp)):
            comp_stack = list(scope_stack)
            comp_bound = set()
            comp_stack.append(comp_bound)
            for gi, gen in enumerate(node.generators):
                src_stack = scope_stack if gi == 0 else comp_stack
                check_expr(gen.iter, src_stack, allow_undef, type_tags, local_only if gi == 0 else None, assigned if gi == 0 else None)
                comp_bound.update(target_names(gen.target))
                for ife in gen.ifs:
                    check_expr(ife, comp_stack, allow_undef, type_tags, None, None)
            if isinstance(node, ast.DictComp):
                check_expr(node.key, comp_stack, allow_undef, type_tags, None, None)
                check_expr(node.value, comp_stack, allow_undef, type_tags, None, None)
            else:
                check_expr(node.elt, comp_stack, allow_undef, type_tags, None, None)
            return
        if isinstance(node, ast.Call):
            check_expr(node.func, scope_stack, allow_undef, type_tags, local_only, assigned)
            for a in node.args:
                check_expr(a, scope_stack, allow_undef, type_tags, local_only, assigned)
            for kw in node.keywords:
                check_expr(kw.value, scope_stack, allow_undef, type_tags, local_only, assigned)
            if isinstance(node.func, ast.Name):
                fn = node.func.id
                is_user = any(fn in sc for sc in scope_stack)
                if fn in local_sigs or fn in imported_sigs:
                    sig = local_sigs.get(fn) or imported_sigs.get(fn)
                    # Only enforce when not shadowed inside a nested function
                    if len(scope_stack) <= 1 or fn not in scope_stack[-1]:
                        err = _check_call_sig(fn, node, sig)
                        if err:
                            add(node.lineno, err, "error")
                elif fn in BUILTIN_ARITY and not is_user and not any(isinstance(a, ast.Starred) for a in node.args) and not node.keywords:
                    lo, hi = BUILTIN_ARITY[fn]
                    if len(node.args) < lo or len(node.args) > hi:
                        expected = f"{lo}" if lo == hi else f"{lo} to {hi}"
                        add(node.lineno, f"TypeError: {fn}() takes {expected} argument(s), got {len(node.args)}", "error")
            elif isinstance(node.func, ast.Attribute) and isinstance(node.func.value, ast.Name):
                var = node.func.value.id
                attr = node.func.attr
                if type_tags.get(var) == "dict" and attr == "pop" and not node.args and not node.keywords:
                    add(node.lineno, f"TypeError: {var}.pop() on dict expected at least 1 argument, got 0", "error")
            return
        if isinstance(node, ast.NamedExpr):
            check_expr(node.value, scope_stack, allow_undef, type_tags, local_only, assigned)
            return
        for child in ast.iter_child_nodes(node):
            if isinstance(child, ast.expr):
                check_expr(child, scope_stack, allow_undef, type_tags, local_only, assigned)

    def check_target(t, scope_stack, allow_undef, type_tags, local_only, assigned):
        if isinstance(t, (ast.Subscript, ast.Attribute)):
            check_expr(t, scope_stack, allow_undef, type_tags, local_only, assigned)
        elif isinstance(t, (ast.Tuple, ast.List)):
            for e in t.elts:
                check_target(e, scope_stack, allow_undef, type_tags, local_only, assigned)
        elif isinstance(t, ast.Starred):
            check_target(t.value, scope_stack, allow_undef, type_tags, local_only, assigned)

    def mark_all_bound(stmts, target_set):
        for s in stmts:
            if isinstance(s, ast.Assign):
                for t in s.targets:
                    target_set.update(target_names(t))
            elif isinstance(s, ast.AnnAssign) and isinstance(s.target, ast.Name) and s.value is not None:
                target_set.add(s.target.id)
            elif isinstance(s, ast.AugAssign):
                target_set.update(target_names(s.target))
            elif isinstance(s, (ast.For, ast.AsyncFor)):
                target_set.update(target_names(s.target))
                mark_all_bound(s.body + s.orelse, target_set)
            elif isinstance(s, (ast.With, ast.AsyncWith)):
                for item in s.items:
                    if item.optional_vars is not None:
                        target_set.update(target_names(item.optional_vars))
                mark_all_bound(s.body, target_set)
            elif isinstance(s, ast.If):
                mark_all_bound(s.body + s.orelse, target_set)
            elif isinstance(s, ast.While):
                mark_all_bound(s.body + s.orelse, target_set)
            elif isinstance(s, (ast.Try, getattr(ast, "TryStar", ast.Try))):
                mark_all_bound(s.body + s.orelse + s.finalbody, target_set)
                for h in s.handlers:
                    if h.name:
                        target_set.add(h.name)
                    mark_all_bound(h.body, target_set)
            elif isinstance(s, ast.Match):
                for c in s.cases:
                    target_set.update(pattern_names(c.pattern))
                    mark_all_bound(c.body, target_set)

    def check_stmt(s, scope_stack, allow_undef, type_tags, is_module=False, is_class=False, local_only=None, assigned=None, in_func=False):
        if isinstance(s, ast.Assign):
            check_expr(s.value, scope_stack, allow_undef, type_tags, local_only, assigned)
            for t in s.targets:
                check_target(t, scope_stack, allow_undef, type_tags, local_only, assigned)
            if len(s.targets) == 1 and isinstance(s.targets[0], ast.Name):
                tag = expr_type_tag(s.value)
                if tag:
                    type_tags[s.targets[0].id] = tag
                else:
                    type_tags.pop(s.targets[0].id, None)
            elif len(s.targets) == 1 and isinstance(s.targets[0], (ast.Tuple, ast.List)) and isinstance(s.value, (ast.Tuple, ast.List)) and len(s.targets[0].elts) == len(s.value.elts):
                for te, ve in zip(s.targets[0].elts, s.value.elts):
                    if isinstance(te, ast.Name):
                        tag = expr_type_tag(ve)
                        if tag:
                            type_tags[te.id] = tag
                        else:
                            type_tags.pop(te.id, None)
            else:
                for t in s.targets:
                    for nm in target_names(t):
                        type_tags.pop(nm, None)
            if assigned is not None:
                for t in s.targets:
                    assigned.update(target_names(t))
        elif isinstance(s, ast.AnnAssign):
            if not future_annotations and s.annotation is not None and not is_class and not is_module:
                check_expr(s.annotation, scope_stack, allow_undef, type_tags, None, None)
            if s.value is not None:
                check_expr(s.value, scope_stack, allow_undef, type_tags, local_only, assigned)
                if isinstance(s.target, ast.Name):
                    tag = expr_type_tag(s.value)
                    if tag:
                        type_tags[s.target.id] = tag
                    else:
                        type_tags.pop(s.target.id, None)
                    if assigned is not None:
                        assigned.add(s.target.id)
            else:
                check_target(s.target, scope_stack, allow_undef, type_tags, local_only, assigned)
        elif isinstance(s, ast.AugAssign):
            check_expr(s.value, scope_stack, allow_undef, type_tags, local_only, assigned)
            if isinstance(s.target, ast.Name):
                if allow_undef and not lookup_defined(s.target.id, scope_stack):
                    add(s.lineno, f"NameError: name '{s.target.id}' is not defined", "error")
                elif local_only is not None and assigned is not None and s.target.id in local_only and s.target.id not in assigned:
                    add(s.lineno, f"UnboundLocalError: cannot access local variable '{s.target.id}' before assignment", "error")
                if assigned is not None:
                    assigned.add(s.target.id)
            else:
                check_target(s.target, scope_stack, allow_undef, type_tags, local_only, assigned)
        elif isinstance(s, (ast.FunctionDef, ast.AsyncFunctionDef)):
            for d in s.decorator_list:
                check_expr(d, scope_stack, allow_undef, type_tags, local_only, assigned)
            for d in s.args.defaults:
                check_expr(d, scope_stack, allow_undef, type_tags, local_only, assigned)
            for d in s.args.kw_defaults:
                if d is not None:
                    check_expr(d, scope_stack, allow_undef, type_tags, local_only, assigned)
            if not future_annotations:
                tparams = {tp.name for tp in getattr(s, "type_params", [])}
                ann_stack = scope_stack + ([tparams] if tparams else [])
                for a in list(s.args.posonlyargs) + list(s.args.args) + list(s.args.kwonlyargs) + ([s.args.vararg] if s.args.vararg else []) + ([s.args.kwarg] if s.args.kwarg else []):
                    if a.annotation is not None:
                        check_expr(a.annotation, ann_stack, allow_undef, type_tags, None, None)
                if s.returns is not None:
                    check_expr(s.returns, ann_stack, allow_undef, type_tags, None, None)
            if assigned is not None:
                assigned.add(s.name)
            pnames = {a.arg for a in list(s.args.posonlyargs) + list(s.args.args) + list(s.args.kwonlyargs)}
            if s.args.vararg: pnames.add(s.args.vararg.arg)
            if s.args.kwarg: pnames.add(s.args.kwarg.arg)
            fbound, fglob, fnonl, fstar, fdyn = collect_scope_info(s.body)
            fn_scope = fbound | pnames | {tp.name for tp in getattr(s, "type_params", [])}
            # Pre-seed nested defs/imports only if they aren't ordinary variables
            fn_assigned = set(pnames)
            for st in s.body:
                if isinstance(st, ast.Import):
                    for a in st.names: fn_assigned.add(a.asname or a.name.split(".")[0])
                elif isinstance(st, ast.ImportFrom):
                    for a in st.names:
                        if a.name != "*": fn_assigned.add(a.asname or a.name)
                elif isinstance(st, (ast.FunctionDef, ast.AsyncFunctionDef, ast.ClassDef)):
                    pass
            # Wait: nested functions can call each other, so treat functions declared in body as assigned for nested calls? Keep straight-line only for non-def locals.
            fn_local_only = {nm for nm in fbound if nm not in pnames and nm not in fglob and nm not in fnonl}
            fn_allow = allow_undef and not fstar and not fdyn
            fn_tags = {}
            check_stmts(s.body, scope_stack + [fn_scope], fn_allow, fn_tags, local_only=fn_local_only, assigned=fn_assigned, in_func=True, is_body_root=True)
        elif isinstance(s, ast.ClassDef):
            for d in s.decorator_list:
                check_expr(d, scope_stack, allow_undef, type_tags, local_only, assigned)
            for b in s.bases:
                check_expr(b, scope_stack, allow_undef, type_tags, local_only, assigned)
            for kw in s.keywords:
                check_expr(kw.value, scope_stack, allow_undef, type_tags, local_only, assigned)
            if assigned is not None:
                assigned.add(s.name)
            cbound, cglob, cnonl, cstar, cdyn = collect_scope_info(s.body, is_class=True)
            cbound |= {"__class__", "__qualname__", "__module__", "__doc__", "__annotations__"}
            cbound |= {tp.name for tp in getattr(s, "type_params", [])}
            # Methods inside a class do NOT close over the class body scope
            ctags = {}
            for st in s.body:
                if isinstance(st, (ast.FunctionDef, ast.AsyncFunctionDef)):
                    check_stmt(st, scope_stack, allow_undef and not cstar and not cdyn, {}, is_class=False, in_func=False)
                else:
                    check_stmt(st, scope_stack + [cbound], allow_undef and not cstar and not cdyn, ctags, is_class=True)
        elif isinstance(s, ast.If):
            check_expr(s.test, scope_stack, allow_undef, type_tags, local_only, assigned)
            b_tags = dict(type_tags); e_tags = dict(type_tags)
            b_ass = set(assigned) if assigned is not None else None
            e_ass = set(assigned) if assigned is not None else None
            check_stmts(s.body, scope_stack, allow_undef, b_tags, local_only=local_only, assigned=b_ass, in_func=in_func)
            check_stmts(s.orelse, scope_stack, allow_undef, e_tags, local_only=local_only, assigned=e_ass, in_func=in_func)
            if assigned is not None:
                mark_all_bound(s.body + s.orelse, assigned)
            for k in list(type_tags):
                if b_tags.get(k) != type_tags.get(k) or e_tags.get(k) != type_tags.get(k):
                    type_tags.pop(k, None)
        elif isinstance(s, (ast.For, ast.AsyncFor)):
            check_expr(s.iter, scope_stack, allow_undef, type_tags, local_only, assigned)
            if assigned is not None:
                assigned.update(target_names(s.target))
            l_tags = dict(type_tags)
            for nm in target_names(s.target):
                l_tags.pop(nm, None)
            mark_all_bound(s.body, l_tags)
            check_stmts(s.body, scope_stack, allow_undef, l_tags, local_only=None, assigned=None, in_func=in_func)
            check_stmts(s.orelse, scope_stack, allow_undef, l_tags, local_only=None, assigned=None, in_func=in_func)
            if assigned is not None:
                mark_all_bound(s.body + s.orelse, assigned)
            for nm in target_names(s.target):
                type_tags.pop(nm, None)
        elif isinstance(s, ast.While):
            check_expr(s.test, scope_stack, allow_undef, type_tags, local_only, assigned)
            w_tags = dict(type_tags)
            check_stmts(s.body, scope_stack, allow_undef, w_tags, local_only=None, assigned=None, in_func=in_func)
            check_stmts(s.orelse, scope_stack, allow_undef, w_tags, local_only=None, assigned=None, in_func=in_func)
            if assigned is not None:
                mark_all_bound(s.body + s.orelse, assigned)
        elif isinstance(s, (ast.With, ast.AsyncWith)):
            for item in s.items:
                check_expr(item.context_expr, scope_stack, allow_undef, type_tags, local_only, assigned)
                if item.optional_vars is not None and assigned is not None:
                    assigned.update(target_names(item.optional_vars))
            check_stmts(s.body, scope_stack, allow_undef, dict(type_tags), local_only=local_only, assigned=assigned, in_func=in_func)
        elif isinstance(s, (ast.Try, getattr(ast, "TryStar", ast.Try))):
            check_stmts(s.body, scope_stack, allow_undef, dict(type_tags), local_only=None, assigned=None, in_func=in_func)
            for h in s.handlers:
                if h.type is not None:
                    check_expr(h.type, scope_stack, allow_undef, type_tags, local_only, assigned)
                check_stmts(h.body, scope_stack, allow_undef, dict(type_tags), local_only=None, assigned=None, in_func=in_func)
            check_stmts(s.orelse, scope_stack, allow_undef, dict(type_tags), local_only=None, assigned=None, in_func=in_func)
            check_stmts(s.finalbody, scope_stack, allow_undef, dict(type_tags), local_only=None, assigned=None, in_func=in_func)
            if assigned is not None:
                mark_all_bound([s], assigned)
        elif isinstance(s, ast.Match):
            check_expr(s.subject, scope_stack, allow_undef, type_tags, local_only, assigned)
            for case in s.cases:
                check_expr(case.guard, scope_stack, allow_undef, type_tags, None, None)
                check_stmts(case.body, scope_stack, allow_undef, dict(type_tags), local_only=None, assigned=None, in_func=in_func)
            if assigned is not None:
                mark_all_bound([s], assigned)
        elif isinstance(s, ast.Expr):
            check_expr(s.value, scope_stack, allow_undef, type_tags, local_only, assigned)
        elif isinstance(s, ast.Return):
            check_expr(s.value, scope_stack, allow_undef, type_tags, local_only, assigned)
        elif isinstance(s, ast.Assert):
            check_expr(s.test, scope_stack, allow_undef, type_tags, local_only, assigned)
            check_expr(s.msg, scope_stack, allow_undef, type_tags, local_only, assigned)
        elif isinstance(s, ast.Raise):
            check_expr(s.exc, scope_stack, allow_undef, type_tags, local_only, assigned)
            check_expr(s.cause, scope_stack, allow_undef, type_tags, local_only, assigned)
        elif isinstance(s, ast.Delete):
            for t in s.targets:
                check_target(t, scope_stack, allow_undef, type_tags, local_only, assigned)
        elif isinstance(s, ast.Import) and assigned is not None:
            for a in s.names:
                assigned.add(a.asname or a.name.split(".")[0])
        elif isinstance(s, ast.ImportFrom) and assigned is not None:
            for a in s.names:
                if a.name != "*":
                    assigned.add(a.asname or a.name)

    mbound, _, _, mstar, mdyn = collect_scope_info(tree.body, is_module=True)
    # In module scope, names may be defined after a function body that references them,
    # so only pass the full module bound set (no unbound-local checks at module level).
    check_stmts(tree.body, [mbound], not mstar and not mdyn, {}, is_module=True, is_body_root=True)
    return issues

def mypy_check(abs_path, root):
    import re
    from mypy import api as mypy_api
    os.environ["MYPYPATH"] = root
    stdout, stderr, _ = mypy_api.run([
        "--no-error-summary", "--no-color-output", "--hide-error-context",
        "--ignore-missing-imports", "--follow-imports=silent",
        "--cache-dir=/.computr/mypy_cache",
        abs_path,
    ])
    norm = os.path.normpath(abs_path)
    out = []
    pat = re.compile(r"^(.*?):(\d+):(?:\d+:)?\s*(error|warning):\s*(.+)$")
    for line in (stdout or "").splitlines():
        m = pat.match(line)
        if not m:
            continue
        f, ln, sev, msg = m.groups()
        if os.path.normpath(f) != norm and os.path.basename(f) != os.path.basename(norm):
            continue
        out.append([int(ln), msg.strip(), sev])
    return out

def sleep(seconds, /):
    if hasattr(seconds, "__index__"):
        seconds = seconds.__index__()
    elif not isinstance(seconds, float):
        raise TypeError(f"'{type(seconds).__name__}' object cannot be interpreted as an integer or float")
    if seconds != seconds:
        raise ValueError("Invalid value NaN (not a number)")
    if seconds < 0:
        raise ValueError("sleep length must be non-negative")
    js.computrSleep(seconds * 1000)

# asyncio on this thread: nothing but timers and callbacks to wait for
class Selector:
    def select(self, timeout=None):
        if timeout is None:
            raise RuntimeError("asyncio: every task is waiting and nothing can wake them")
        if timeout > 0:
            sleep(float(timeout))
        return []
    def close(self):
        pass

class Loop(asyncio.BaseEventLoop):
    def __init__(self):
        super().__init__()
        self._selector = Selector()
    def _process_events(self, events):
        pass
    def _write_to_self(self):
        pass

def set_up():
    from pyodide import webloop
    time.sleep = sleep
    asyncio.run = webloop._orig_run
    asyncio._set_running_loop(None)
    with warnings.catch_warnings():
        warnings.simplefilter("ignore")
        class Policy(asyncio.DefaultEventLoopPolicy):
            _loop_factory = Loop
            def new_event_loop(self):
                return Loop()
        asyncio.set_event_loop_policy(Policy())
    # a prompt or a line shows as soon as it is printed, as in a console
    sys.stdout.reconfigure(encoding="utf-8", line_buffering=True)
    sys.stderr.reconfigure(encoding="utf-8", line_buffering=True)
    sys.stdin.reconfigure(encoding="utf-8")

def own_frames(tb):
    while tb is not None and tb.tb_frame.f_code.co_filename == "<computr>":
        tb = tb.tb_next
    return tb

missing = ""

def report(e):
    global missing
    if isinstance(e, ModuleNotFoundError) and e.name:
        top = e.name.partition(".")[0]
        if top not in sys.modules:
            missing = top
        # Pyodide's own advice (micropip, loadPackage) does not apply here
        if hasattr(e, "_PYODIDE_ADDED_NOTE"):
            e.__notes__ = []
    tb = own_frames(e.__traceback__)
    if sys.excepthook is not sys.__excepthook__:
        sys.excepthook(type(e), e, tb)
        return
    sys.stderr.write("".join(traceback.format_exception(type(e), e, tb)))

def status_of(e):
    if e.code is None:
        return 0
    if isinstance(e.code, int):
        return e.code & 0xFF
    print(e.code, file=sys.stderr)
    return 1

def guarded(action):
    try:
        action()
        return 0
    except SystemExit as e:
        return status_of(e)
    except BaseException as e:
        report(e)
        return 1

def start(mode, target, text, args, cwd, seed):
    set_up()
    os.makedirs(cwd, exist_ok=True)
    os.chdir(cwd)
    main = types.ModuleType("__main__")
    main.__dict__["__builtins__"] = builtins
    sys.modules["__main__"] = main
    if seed is not None:
        import random
        random.seed(seed)

    def file():
        if text is None:
            path = os.path.join(cwd, target)
            try:
                with open(path, "rb") as f:
                    source = f.read()
            except OSError as e:
                print(f"python3: can't open file '{path}': [Errno {e.errno}] {e.strerror}", file=sys.stderr)
                raise SystemExit(2)
            sys.argv = [target, *args]
            sys.path.insert(0, os.path.dirname(path))
            main.__file__ = path
        else:
            path, source = "<stdin>", text
            sys.argv = [target, *args]
            sys.path.insert(0, "")
        exec(compile(source, path, "exec", dont_inherit=True), main.__dict__)

    def code():
        sys.argv = ["-c", *args]
        sys.path.insert(0, "")
        exec(compile(text, "<string>", "exec", dont_inherit=True), main.__dict__)

    def module():
        import runpy
        sys.argv = [target, *args]
        sys.path.insert(0, cwd)
        runpy.run_module(target, run_name="__main__", alter_sys=True)

    def repl():
        import code as c
        sys.argv = [""]
        sys.path.insert(0, "")
        c.interact(f"Python {sys.version.split()[0]} (compu.tr)", local=main.__dict__, exitmsg="")

    status = guarded({"file": file, "code": code, "module": module, "repl": repl}[mode])
    import atexit
    ended = guarded(atexit._run_exitfuncs)
    for stream in (sys.stdout, sys.stderr):
        try:
            stream.flush()
        except Exception:
            pass
    return [status or ended, missing]

# ---------- a notebook's kernel: IPython, kept between cells ----------
kernel = None

def kernel_start(cwd, lang):
    global kernel
    set_up()
    os.makedirs(cwd, exist_ok=True)
    os.chdir(cwd)
    sys.path.insert(0, cwd)
    sys.argv = [""]
    os.environ["MPLBACKEND"] = "module://matplotlib_inline.backend_inline"
    os.environ["IPYTHONDIR"] = "/.computr/ipython"
    import json, base64
    import _pyodide._importhook
    from traitlets.config import Config
    from IPython.core.interactiveshell import InteractiveShell
    from IPython.core.displayhook import DisplayHook
    from IPython.core.displaypub import DisplayPublisher
    # Pyodide's advice for a missing module (micropip, loadPackage) does not apply here
    _pyodide._importhook.add_note_to_module_not_found_error = lambda e: None

    def plain(value):
        if isinstance(value, (bytes, bytearray)):
            return base64.b64encode(value).decode()
        return repr(value)

    def post(kind, **fields):
        for stream in (sys.stdout, sys.stderr):
            stream.flush()
        js.computrOutput(kind, json.dumps(fields, default=plain))

    class Hook(DisplayHook):
        def write_output_prompt(self):
            pass
        def write_format_data(self, format_dict, md_dict=None):
            post("execute_result", data=format_dict, metadata=md_dict or {}, execution_count=self.prompt_count)

    class Publisher(DisplayPublisher):
        def publish(self, data, metadata=None, source=None, *, transient=None, update=False, **kwargs):
            post("update_display_data" if update else "display_data", data=data, metadata=metadata or {}, transient=transient or {})
        def clear_output(self, wait=False):
            post("clear_output", wait=wait)

    no_shell = {
        "tr": "compu.tr: ! ile verilen komutlar defterde çalışmaz; Terminal sekmesini kullanın.",
        "en": "compu.tr: ! commands do not run in a notebook; use the Terminal tab.",
    }[lang]
    no_pip = {
        "tr": "compu.tr: pip gerekmez: Pyodide'in paketleri (numpy, pandas, matplotlib...) import edilince kendiliğinden yüklenir.",
        "en": "compu.tr: no pip needed: Pyodide's packages (numpy, pandas, matplotlib...) load by themselves when imported.",
    }[lang]

    class Shell(InteractiveShell):
        displayhook_class = Hook
        display_pub_class = Publisher
        def _showtraceback(self, etype, evalue, stb):
            post("error", ename=etype.__name__, evalue=str(evalue), traceback=list(stb))
        def system_piped(self, cmd):
            print(no_pip if "pip" in cmd.split()[:3] else no_shell, file=sys.stderr)
        system_raw = system = system_piped
        def getoutput(self, cmd, split=True, depth=0):
            self.system_piped(cmd)
            return []

    c = Config()
    c.InlineBackend.figure_formats = {"retina"}
    c.HistoryManager.enabled = False
    kernel = Shell.instance(config=c)
    import IPython
    return IPython.__version__

def kernel_source(code):
    """The cell as Python (its magics turned into calls), to find what it imports."""
    try:
        return kernel.transform_cell(code)
    except Exception:
        return code

# ---------- completion ----------
# A script: jedi reads its text and the project's .py files (/.computr/complete: the page writes them
# there, never a program's folder). A notebook: IPython's completer, which knows the objects the cells
# made (it asks jedi too). Positions are code points. A completion's documentation is asked for when it is
# shown: (token, index) of the last list.
completions_token, completions_last = 0, []

def _remember(items):
    global completions_token, completions_last
    completions_token += 1
    completions_last = items
    return completions_token

def complete_script(source, offset, path, root):
    import jedi
    before = source[:offset]
    line, column = before.count("\n") + 1, offset - (before.rfind("\n") + 1)
    project = jedi.Project(root, added_sys_path=[os.path.dirname(path)])
    script = jedi.Script(source, path=path, project=project, environment=jedi.InterpreterEnvironment())
    found = script.complete(line, column)[:500]
    start = offset - (len(found[0].name) - len(found[0].complete)) if found else offset
    token = _remember([("jedi", c) for c in found])
    return [token, start, [[c.name, c.type, ""] for c in found]]

# Go to definition and what a name is (hover), from jedi: the answers are JSON
def _script(source, path, root):
    import jedi
    project = jedi.Project(root, added_sys_path=[os.path.dirname(path)])
    return jedi.Script(source, path=path, project=project, environment=jedi.InterpreterEnvironment())

def _at(source, offset):
    before = source[:offset]
    return before.count("\n") + 1, offset - (before.rfind("\n") + 1)

def goto_script(source, offset, path, root):
    import json
    script, (line, column) = _script(source, path, root), _at(source, offset)
    found = script.goto(line, column, follow_imports=True, follow_builtin_imports=True)
    if not any(n.module_path for n in found):
        found = script.infer(line, column) or found
    # a function written in C (numpy.array): its stub (.pyi) is what there is to read
    if not any(n.module_path for n in found):
        found = script.goto(line, column, follow_imports=True, prefer_stubs=True) or found
    # else where it is imported from (numpy/__init__.py's line that brings array in)
    if not any(n.module_path for n in found):
        found = script.goto(line, column) or found
    found = [_assigned(script, source, n) for n in found[:5]]
    return json.dumps([{"path": str(n.module_path) if n.module_path else "", "line": n.line or 0, "name": n.name,
                        "full": n.full_name or n.name, "type": n.type} for n in found])

# jedi counts x[k] = v and x.a = v as definitions of x: the assignment of x before it is the one to show
def _assigned(script, source, n):
    import re
    if n.type != "statement" or not n.line or str(n.module_path) != str(script.path):
        return n
    lines = source.splitlines()
    item = lambda d: d.line <= len(lines) and re.match(re.escape(d.name) + r"\s*[\[.]", lines[d.line - 1][d.column:])
    if not item(n):
        return n
    try:
        scope = n.parent().full_name
        earlier = [d for d in script.get_names(all_scopes=True, definitions=True)
                   if d.name == n.name and d.line and d.line <= n.line and d.parent().full_name == scope and not item(d)]
    except Exception:
        return n
    return earlier[-1] if earlier else n

# what a loaded module's object is, read from the object (only modules already imported: nothing runs)
def _live(full_name):
    import inspect
    parts = (full_name or "").split(".")
    for i in range(len(parts) - 1, 0, -1):
        module = sys.modules.get(".".join(parts[:i]))
        if module is None:
            continue
        obj = module
        try:
            for name in parts[i:]:
                obj = inspect.getattr_static(obj, name)
        except AttributeError:
            return ""
        if inspect.ismodule(obj):
            return ""
        doc = (inspect.getdoc(obj) or "").strip()
        # a C function's documentation starts with its signature
        if doc.startswith(parts[-1] + "("):
            head = ""
        else:
            try:
                head = parts[-1] + str(inspect.signature(obj))
            except (TypeError, ValueError):
                head = full_name
        return ((head + "\n\n" if head else "") + doc).strip()[:4000]
    return ""

# a file goto() named: the standard library is in a zip (/lib/python314.zip/json/__init__.py)
def read_source(path):
    if ".zip/" in path:
        import zipfile
        archive, _, inner = path.partition(".zip/")
        with zipfile.ZipFile(archive + ".zip") as z:
            return z.read(inner).decode("utf-8", "replace")
    with open(path, encoding="utf-8", errors="replace") as f:
        return f.read()

def describe_script(source, offset, path, root):
    script, (line, column) = _script(source, path, root), _at(source, offset)
    named = script.goto(line, column)
    inferred = script.infer(line, column)
    target = inferred[0] if inferred else (named[0] if named else None)
    # a function written in C (numpy.array) shows as a module: the object itself says what it is
    if target is not None and target.type == "module":
        text = _live(target.full_name)
        if text:
            return text
    if target is None:
        return ""
    a_value = bool(named) and named[0].type in ("statement", "param")
    signatures = target.get_signatures()
    if signatures and not (a_value and target.type == "instance"):
        head = "\n".join(s.to_string() for s in signatures[:3])
    elif a_value:
        kinds = sorted({n.name for n in inferred})
        head = named[0].name + (": " + " | ".join(kinds) if kinds else "")
    elif target.type in ("module", "class"):
        head = f"{target.type} {target.full_name or target.name}"
    else:
        head = target.full_name or target.name
    # a variable: its type is enough (the whole documentation of list or int would be noise)
    doc = "" if a_value else target.docstring(raw=True).strip()
    return (head + ("\n\n" + doc if doc else ""))[:4000]

def kernel_complete(code, offset):
    import re
    from IPython.core.completer import provisionalcompleter, rectify_completions
    with provisionalcompleter():
        found = list(rectify_completions(code, kernel.Completer.completions(code, offset)))[:500]
    start = found[0].start if found else offset
    # what is written before them (np.linalg.), to look a name up for its documentation
    head = re.search(r"[\w.]*$", code[:start]).group()
    token = _remember([("ipython", head + c.text) for c in found])
    return [token, start, [[c.text, c.type or "", c.signature or ""] for c in found]]

def completion_doc(token, index):
    if token != completions_token or not 0 <= index < len(completions_last):
        return ""
    kind, c = completions_last[index]
    try:
        if kind == "jedi":
            return c.docstring()[:6000]
        info = kernel.object_inspect(c)
        if not info.get("found"):
            return ""
        head = info.get("definition") or info.get("init_definition") or ""
        doc = info.get("docstring") or info.get("init_docstring") or info.get("class_docstring") or ""
        import re
        text = re.sub(r"\x1b\[[\d;]*m", "", (head.strip() + "\n\n" + doc.strip()).strip())
        return text[:6000]
    except Exception:
        return ""

def kernel_run(code, cell_id):
    result = kernel.run_cell(code, store_history=True, cell_id=cell_id)
    error = result.error_before_exec or result.error_in_exec
    name = ""
    if isinstance(error, ModuleNotFoundError) and error.name:
        name = error.name.partition(".")[0]
    for stream in (sys.stdout, sys.stderr):
        try:
            stream.flush()
        except Exception:
            pass
    return [bool(result.success), result.execution_count or 0, name]
`;

// matplotlib's backend: plt.show() draws each open figure and shows it in the console
const BACKEND = String.raw`
"""compu.tr: plt.show() shows each open figure in the console as a picture."""
import io
import js
from pyodide.ffi import to_js
from matplotlib._pylab_helpers import Gcf
from matplotlib.backends.backend_agg import FigureCanvasAgg as FigureCanvas

RATIO = 1.5   # drawn larger, shown at the figure's size: sharp on high-density screens

def show(*args, block=None, **kwargs):
    for manager in Gcf.get_all_fig_managers():
        figure = manager.canvas.figure
        buffer = io.BytesIO()
        figure.savefig(buffer, format="png", dpi=figure.dpi * RATIO)
        js.computrImage(to_js(buffer.getvalue()), RATIO)
    Gcf.destroy_all()
`;

let py = null, api = null, sys0 = null;

// ---------- output ----------
// Each write is shown at once; a program that prints without pause is sent on in larger pieces, and
// past maxChars its output is cut (an endless loop must not fill the page).
const QUIET_WRITES = 2000, EVERY_MS = 50;
const decoders = { out: new TextDecoder(), err: new TextDecoder() };
let pend = [], pendLen = 0, writes = 0, lastPost = 0, chars = 0, maxChars = 200000, cut = false;
let execId = null;           // the kernel's running cell: its outputs go out as nbformat outputs
function flush() {
  for (const [t, line] of pend) {
    if (execId !== null) postMessage({ t: "nb-out", id: execId, output: { output_type: "stream", name: t === "err" ? "stderr" : "stdout", text: line } });
    else postMessage({ t, line, partial: true });
  }
  pend = []; pendLen = 0; lastPost = performance.now();
}
function emit(t, text) {
  if (!text || cut) return;
  chars += text.length;
  if (chars > maxChars) {
    cut = true; flush();
    const text = "\n[output truncated]\n";
    postMessage(execId !== null ? { t: "nb-out", id: execId, output: { output_type: "stream", name: "stdout", text } } : { t: "out", line: text, partial: true });
    return;
  }
  const last = pend[pend.length - 1];
  if (last && last[0] === t) last[1] += text; else pend.push([t, text]);
  pendLen += text.length;
  if (++writes <= QUIET_WRITES || pendLen > 1 << 18 || performance.now() - lastPost > EVERY_MS) flush();
}
const writer = (t) => ({ write(bytes) { emit(t, decoders[t].decode(bytes, { stream: true })); return bytes.length; }, isatty: false });

const pauseCell = typeof SharedArrayBuffer === "function" ? new Int32Array(new SharedArrayBuffer(4)) : null;
self.computrImage = (png, ratio) => {
  flush();
  const copy = png.slice();
  postMessage({ t: "image", png: copy, ratio }, [copy.buffer]);
};
self.computrOutput = (kind, json) => {
  flush();
  postMessage({ t: "nb-out", id: execId, output: { output_type: kind, ...JSON.parse(json) } });
};
let interrupt = null;        // a kernel's interrupt buffer: a sleeping cell wakes when the page writes there
self.computrSleep = (ms) => {
  flush();
  if (interrupt) { Atomics.wait(interrupt, 0, 0, ms); return; }
  if (pauseCell) { Atomics.wait(pauseCell, 0, 0, ms); return; }
  for (const end = performance.now() + ms; performance.now() < end;);
};

// ---------- files ----------
let before = new Map(), beforeDirs = new Set(), tops = new Set();
const join = (dir, name) => (dir === "/" ? "/" + name : dir + "/" + name);
const topOf = (p) => p.split("/")[1] || "";
// every path under dir: visit(path, isDir)
function walk(dir, visit) {
  let names;
  try { names = py.FS.readdir(dir); } catch { return; }
  for (const name of names) {
    if (name === "." || name === "..") continue;
    const p = join(dir, name);
    let mode;
    try { mode = py.FS.lstat(p).mode; } catch { continue; }
    if (py.FS.isDir(mode)) { visit(p, true); walk(p, visit); }
    else if (py.FS.isFile(mode)) visit(p, false);
  }
}
function putFiles(files) {
  for (const d of [files.cwd, ...(files.dirs || [])]) if (d && d !== "/") { py.FS.mkdirTree(d); beforeDirs.add(d); tops.add(topOf(d)); }
  for (const [p, data] of files.entries || []) {
    py.FS.mkdirTree(p.slice(0, p.lastIndexOf("/")) || "/");
    py.FS.writeFile(p, data);
    before.set(p, data); tops.add(topOf(p));
  }
}
const same = (a, b) => { if (a.length !== b.length) return false; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false; return true; };
// what the program changed since the last time: sent when it waits for input and when it ends
function sendFiles() {
  const changed = [], seen = new Set();
  let names = [];
  try { names = py.FS.readdir("/").filter(n => n !== "." && n !== ".."); } catch { }
  const visit = (p, dir) => {
    if (sys0.has(p) || /\/__pycache__(\/|$)/.test(p)) return;
    seen.add(p);
    if (dir) { if (!beforeDirs.has(p)) { beforeDirs.add(p); changed.push([p, "dir"]); } return; }
    let data;
    try { data = py.FS.readFile(p); } catch { return; }
    const old = before.get(p);
    if (old && same(old, data)) return;
    before.set(p, data); changed.push([p, data]);
  };
  for (const n of names) {
    const p = "/" + n;
    if (sys0.has(p) && !tops.has(n)) continue;          // Python's own folders (/lib, /dev, /tmp, ...)
    let mode;
    try { mode = py.FS.lstat(p).mode; } catch { continue; }
    if (py.FS.isDir(mode)) { visit(p, true); walk(p, visit); } else if (py.FS.isFile(mode)) visit(p, false);
  }
  for (const p of [...before.keys()]) if (!seen.has(p)) { before.delete(p); changed.push([p, null]); }
  for (const p of [...beforeDirs].sort().reverse()) if (!seen.has(p) && !sys0.has(p)) { beforeDirs.delete(p); changed.push([p, null]); }
  if (changed.length) postMessage({ t: "files", changed });
}

// ---------- input ----------
function inputFrom({ stdin, stdinBuffer, replay }) {
  let chunk = stdinBuffer ? new Uint8Array(0) : new TextEncoder().encode(stdin || ""), eof = false;
  const reader = stdinBuffer ? stdinReader(stdinBuffer, () => { flush(); sendFiles(); }) : null;
  return {
    read(buffer) {
      if (!chunk.length && !eof) {
        if (reader) chunk = reader.readChunk() || new Uint8Array(0);
        else if (replay) { flush(); postMessage({ t: "need-input" }); }
        if (!chunk.length) eof = true;
      }
      const n = Math.min(buffer.length, chunk.length);
      buffer.set(chunk.subarray(0, n));
      chunk = chunk.subarray(n);
      // end of input holds for this read only: a console can go on after Ctrl+D
      if (!n && reader) eof = false;
      return n;
    },
    isatty: false,
  };
}

// ---------- the interpreter ----------
const ready = (async () => {
  py = await loadPyodide({ indexURL: new URL("./vendor/pyodide/", import.meta.url).href, packageBaseUrl: new URL("./vendor/pyodide/packages/", import.meta.url).href });
  py.FS.mkdirTree("/.computr/py"); py.FS.mkdirTree("/.computr/mpl");
  py.FS.writeFile("/.computr/py/computr_mpl.py", BACKEND);
  api = py.globals.get("dict")();
  py.runPython(RUNNER, { globals: api, filename: "<computr>" });
  sys0 = new Set();
  for (const n of py.FS.readdir("/")) if (n !== "." && n !== "..") sys0.add("/" + n);
  for (const d of ["/lib", "/home", "/tmp"]) walk(d, (p) => sys0.add(p));
  postMessage({ t: "py-ready", version: py.runPython("import sys; sys.version.split()[0]") });
})();
ready.catch((e) => postMessage({ t: "py-failed", message: String(e?.message || e) }));

function check({ id, path, text, files, syntaxOnly }) {
  const r = api.get("check")(text, path, files ? py.toPy(files) : undefined, Boolean(syntaxOnly));
  const [rawList, hasTypes] = r.toJs(); r.destroy();
  postMessage({ t: "py-checked", id, list: rawList.map(([line, message, severity]) => ({ line, message, severity })), hasTypes: Boolean(hasTypes) });
  // its libraries, ahead of a run (quietly: a failure shows when the program runs)
  load(namesIn(text, []), false).catch(() => { });
}

// ---------- optional mypy type checking (persistent typeWorker) ----------
const MYPY_ROOT = "/.computr/mypy_src";
let mypyPkg = null;
const loadMypy = () => (mypyPkg ??= loadPackages(["mypy"], false).catch((e) => { mypyPkg = null; throw e; }));
const mypyWritten = new Map();
function writeMypyFiles(files) {
  for (const [p, text] of Object.entries(files || {})) {
    if (mypyWritten.get(p) === text) continue;
    const abs = MYPY_ROOT + "/" + p;
    py.FS.mkdirTree(abs.slice(0, abs.lastIndexOf("/")));
    py.FS.writeFile(abs, text);
    mypyWritten.set(p, text);
  }
  for (const p of [...mypyWritten.keys()]) if (!(p in (files || {}))) { try { py.FS.unlink(MYPY_ROOT + "/" + p); } catch { } mypyWritten.delete(p); }
}
async function runMypy({ id, path, files }) {
  try {
    await loadMypy();
    writeMypyFiles(files);
    py.FS.mkdirTree(MYPY_ROOT);
    const r = api.get("mypy_check")(MYPY_ROOT + "/" + (path || "main.py"), MYPY_ROOT);
    const list = r.toJs(); r.destroy();
    postMessage({ t: "py-mypy", id, list: list.map(([line, message, severity]) => ({ line, message, severity })) });
  } catch {
    postMessage({ t: "py-mypy", id, list: [] });
  }
}

// ---------- libraries ----------
// import name -> package (the lock file's), and the packages a name needs that are not loaded yet
let byImport = null;
const lock = () => (byImport ??= fetch(new URL("./vendor/pyodide/pyodide-lock.json", import.meta.url)).then(r => r.json()).then((l) => {
  const m = new Map();
  for (const [name, p] of Object.entries(l.packages)) for (const i of p.imports || []) if (!m.has(i)) m.set(i, name);
  return m;
}));
function namesIn(text, dirs) {
  const r = api.get("wanted")(text, py.toPy(dirs));
  const names = r.toJs(); r.destroy();
  return names;
}
let loading = Promise.resolve();
async function load(names, tell) {
  const map = await lock();
  return loadPackages(names.map(n => map.get(n)).filter(Boolean), tell);
}
async function loadPackages(packages, tell) {
  const want = [...new Set(packages)].filter(p => !(p in py.loadedPackages));
  if (!want.length) return;
  if (tell) postMessage({ t: "pkg", names: want, id: execId });
  const errors = [];
  // one load at a time: a check's preload and a run's load of the same package share it
  // (after a failed one too)
  loading = loading.catch(() => { }).then(() => py.loadPackage(want, { messageCallback: () => { }, errorCallback: (e) => errors.push(e), checkIntegrity: true }));
  try { await loading; } catch (e) { errors.push(String(e?.message || e), String(e?.cause?.message || e?.cause || "")); } finally { if (tell) postMessage({ t: "pkg-done", id: execId }); }
  const missing = want.filter(p => !(p in py.loadedPackages));
  // Pyodide's message is a heading ("The following error occurred while loading x:"); its reason follows
  const why = errors.map(x => x.replace(/The following error occurred while loading [^:]*:/g, "").replace(/\s+/g, " ").trim()).filter(Boolean);
  if (missing.length) throw Object.assign(new Error([...new Set(why)].join(" ").slice(0, 300) || "its file could not be fetched"), { packages: missing });
}
// the program's libraries: from its own text (python3 -c, python3 < x.py) or file, and the modules it uses
function programNames(prog, cwd) {
  if (prog.mode === "repl") return [];
  if (prog.text !== undefined && prog.mode !== "module") return namesIn(prog.text, [cwd]);
  if (prog.mode === "module") return namesIn(`import ${prog.target}`, [cwd]);
  const path = prog.target.startsWith("/") ? prog.target : cwd + "/" + prog.target;
  let text = "";
  try { text = py.FS.readFile(path, { encoding: "utf8" }); } catch { return []; }
  return namesIn(text, [path.slice(0, path.lastIndexOf("/")) || "/", cwd]);
}
async function run(m) {
  const { prog, args = [], files } = m;
  if (m.maxChars) maxChars = m.maxChars;
  if (m.clockBase) { const t0 = performance.now(); Date.now = () => m.clockBase + (performance.now() - t0); }
  const tree = files || { cwd: "/project", entries: [], dirs: [] };
  putFiles(tree);
  py.setStdout(writer("out")); py.setStderr(writer("err")); py.setStdin(inputFrom(m));
  let failed = [];
  try { await load(programNames(prog, tree.cwd), true); }
  catch (e) {
    failed = e.packages || [];
    postMessage({ t: "pkg-failed", names: failed, offline: self.navigator?.onLine === false, message: String(e?.message || e) });
  }
  try {
    const r = api.get("start")(prog.mode, prog.target || "", prog.text ?? undefined, py.toPy(args), tree.cwd, m.seed ?? undefined);
    let [status, missing] = r.toJs();
    // a library that could not load is not one compu.tr lacks: pkg-failed said why
    if (missing && failed.includes((await lock()).get(missing))) missing = "";
    flush(); sendFiles();
    postMessage({ t: "exit", line: String(status), missing });
  } catch (e) {
    // the interpreter itself stopped (out of memory, too deep a recursion in C)
    flush();
    try { sendFiles(); } catch { }
    postMessage({ t: "exc", line: String(e?.message || e).split("\n")[0] });
  }
}
// ---------- a notebook's kernel ----------
let kernelCwd = "/project";
async function kernelStart(m) {
  const tree = m.files || { cwd: "/project", entries: [], dirs: [] };
  kernelCwd = tree.cwd;
  putFiles(tree);
  interrupt = m.interrupt || null;
  if (interrupt) py.setInterruptBuffer(interrupt);
  py.setStdout(writer("out")); py.setStderr(writer("err")); py.setStdin(inputFrom({ stdinBuffer: m.stdinBuffer }));
  maxChars = 2_000_000;
  try {
    // jedi before IPython: its completer uses jedi only if it finds it when it is imported
    await loadPackages(["ipython", "matplotlib-inline", "jedi"], false);
    const version = api.get("kernel_start")(kernelCwd, m.lang === "en" ? "en" : "tr");
    postMessage({ t: "kernel-ready", version: `Python ${py.runPython("import sys; sys.version.split()[0]")}, IPython ${version}` });
  } catch (e) {
    postMessage({ t: "kernel-failed", message: String(e?.message || e).split("\n").filter(Boolean).slice(-1)[0] || "?" });
  }
}
// the project's files as they are now: new and changed ones are written (the program's own stay)
function updateFiles(tree) {
  for (const d of tree.dirs || []) if (!beforeDirs.has(d)) { py.FS.mkdirTree(d); beforeDirs.add(d); }
  for (const [p, data] of tree.entries || []) {
    const old = before.get(p);
    if (old && same(old, data)) continue;
    py.FS.mkdirTree(p.slice(0, p.lastIndexOf("/")) || "/");
    py.FS.writeFile(p, data);
    before.set(p, data);
  }
}
async function kernelExec(m) {
  execId = m.id; chars = 0; cut = false; writes = 0;
  if (m.files) updateFiles(m.files);
  let failed = [];
  try {
    const source = api.get("kernel_source")(m.code);
    await load(namesIn(source, [kernelCwd]), true);
  } catch (e) {
    failed = e.packages || [];
    if (failed.length) postMessage({ t: "pkg-failed", id: m.id, names: failed, offline: self.navigator?.onLine === false, message: String(e?.message || e) });
  }
  try {
    const r = api.get("kernel_run")(m.code, m.cellId || undefined);
    let [ok, count, missing] = r.toJs(); r.destroy();
    if (missing && failed.includes((await lock()).get(missing))) missing = "";
    flush(); sendFiles();
    postMessage({ t: "exec-done", id: m.id, ok, count, missing });
  } catch (e) {
    // the interpreter itself stopped (out of memory, too deep a recursion in C): the kernel is gone
    flush();
    try { sendFiles(); } catch { }
    postMessage({ t: "exc", id: m.id, line: String(e?.message || e).split("\n")[0] });
  } finally {
    execId = null;
    if (interrupt) Atomics.store(interrupt, 0, 0);
  }
}

// ---------- completion ----------
// {t: "complete", id, text, pos, path, files, kernel}: pos and the answer's start are code points
//   files: {path: text} of the project's .py files (a script's; not a kernel's: it has the project)
//   -> {t: "completed", id, token, start, items: [[text, type, detail]]} | {t: "completed", id, error}
// {t: "complete-doc", id, token, index} -> {t: "completed-doc", id, text}
// {t: "warm"}: jedi loads ahead (the editor has asked this tab's Python for completions before)
const COMPLETE_ROOT = "/.computr/complete";
let jedi = null, busy = false, kernelUp = false;
const loadJedi = () => (jedi ??= loadPackages(["jedi"], false).catch((e) => { jedi = null; throw e; }));
const written = new Map();
function writeCompleteFiles(files) {
  for (const [p, text] of Object.entries(files || {})) {
    if (written.get(p) === text) continue;
    const abs = COMPLETE_ROOT + "/" + p;
    py.FS.mkdirTree(abs.slice(0, abs.lastIndexOf("/")));
    py.FS.writeFile(abs, text);
    written.set(p, text);
  }
  for (const p of [...written.keys()]) if (!(p in (files || {}))) { try { py.FS.unlink(COMPLETE_ROOT + "/" + p); } catch { } written.delete(p); }
}
async function complete(m) {
  try {
    let r;
    if (m.kernel) {
      if (!kernelUp) throw new Error("no kernel");
      r = api.get("kernel_complete")(m.text, m.pos);
    } else {
      await loadJedi();
      // what the code imports, so that jedi reads it (quietly: a failure shows when the program runs)
      await load(namesIn(m.text, []), false).catch(() => { });
      // a program took this worker meanwhile: its files and its time are its own
      if (busy) throw new Error("busy");
      writeCompleteFiles(m.files);
      py.FS.mkdirTree(COMPLETE_ROOT);
      r = api.get("complete_script")(m.text, m.pos, COMPLETE_ROOT + "/" + (m.path || "main.py"), COMPLETE_ROOT);
    }
    const [token, start, items] = r.toJs(); r.destroy();
    postMessage({ t: "completed", id: m.id, token, start, items });
  } catch (e) {
    postMessage({ t: "completed", id: m.id, error: String(e?.message || e).split("\n").filter(Boolean).slice(-1)[0] || "?" });
  }
}
// {t: "goto" | "describe", id, text, pos, path, files} -> {t: "answered", id, value} (goto: JSON of
//   [{path, line, name, full, type}]; describe: text) | {t: "answered", id, error}
// {t: "source", id, path}: a library's file (its package loads first if it is not here) -> {t: "answered", id, value}
async function jediAsk(m) {
  try {
    await loadJedi();
    await load(namesIn(m.text, []), false).catch(() => { });
    if (busy) throw new Error("busy");
    writeCompleteFiles(m.files);
    py.FS.mkdirTree(COMPLETE_ROOT);
    const value = api.get(m.t === "goto" ? "goto_script" : "describe_script")(m.text, m.pos, COMPLETE_ROOT + "/" + (m.path || "main.py"), COMPLETE_ROOT);
    postMessage({ t: "answered", id: m.id, value });
  } catch (e) {
    postMessage({ t: "answered", id: m.id, error: String(e?.message || e).split("\n").filter(Boolean).slice(-1)[0] || "?" });
  }
}
async function source(m) {
  const read = () => api.get("read_source")(m.path);
  try { postMessage({ t: "answered", id: m.id, value: read() }); return; } catch { }
  try {
    // jedi's own stubs (typeshed), or a package not loaded in this worker yet
    if (/\/site-packages\/jedi\//.test(m.path)) await loadJedi();
    const top = /\/site-packages\/([^/]+)/.exec(m.path)?.[1]?.replace(/\.py$/, "");
    if (top) await load([top], false);
    postMessage({ t: "answered", id: m.id, value: read() });
  } catch (e) {
    postMessage({ t: "answered", id: m.id, error: String(e?.message || e) });
  }
}
function completeDoc(m) {
  let text = "";
  try { text = api.get("completion_doc")(m.token, m.index); } catch { }
  postMessage({ t: "completed-doc", id: m.id, text });
}

onmessage = async (ev) => {
  const m = ev.data;
  if (m.t === "run" || m.t === "kernel") busy = true;
  try { await ready; } catch (e) {
    if (m.t === "run") postMessage({ t: "exc", line: "Python: " + (e?.message || e) });
    if (m.t === "kernel") postMessage({ t: "kernel-failed", message: String(e?.message || e) });
    if (m.t === "complete") postMessage({ t: "completed", id: m.id, error: String(e?.message || e) });
    if (m.t === "goto" || m.t === "describe" || m.t === "source") postMessage({ t: "answered", id: m.id, error: String(e?.message || e) });
    if (m.t === "mypy") postMessage({ t: "py-mypy", id: m.id, list: [] });
    return;
  }
  if (m.t === "check") check(m);
  else if (m.t === "mypy") await runMypy(m);
  else if (m.t === "complete") await complete(m);
  else if (m.t === "complete-doc") completeDoc(m);
  else if (m.t === "goto" || m.t === "describe") await jediAsk(m);
  else if (m.t === "source") await source(m);
  else if (m.t === "warm") loadJedi().catch(() => { });
  else if (m.t === "run") await run(m);
  else if (m.t === "kernel") { await kernelStart(m); kernelUp = true; }
  else if (m.t === "exec") await kernelExec(m);
};
