#!/usr/bin/env python3
"""Report source-level function references in the JavaScript and C unit tests.

This is a lightweight inventory, not runtime coverage: it does not measure
execution paths or branches. JavaScript references include names extracted by
the Node VM tests; C references are direct calls found in unit-test sources.
"""

from __future__ import annotations

import argparse
import re
from collections import defaultdict
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
JS_SOURCE_DIR = ROOT / "htdocs" / "js"
JS_TEST_DIR = ROOT / "htdocs" / "test" / "unit"
CMAKE_TEST_FILE = ROOT / "test" / "CMakeLists.txt"
C_TEST_DIR = ROOT / "test" / "tests"

JS_FUNCTION_PATTERNS = (
    re.compile(r"(?m)^\s*(?:async\s+)?function\s+([A-Za-z_$][\w$]*)\s*\("),
    re.compile(r"(?m)^\s*(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s+)?function\s*\("),
    re.compile(
        r"(?m)^\s*(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*"
        r"(?:async\s+)?(?:\([^;\n]*?\)|[A-Za-z_$][\w$]*)\s*=>"
    ),
)

C_FUNCTION_PATTERN = re.compile(
    r"""(?mx)
    ^[ \t]*
    (?:(?:static|inline|extern|_Noreturn|MYMPD_EXPORT|MYMPD_PUBLIC)\s+)*
    (?:const\s+)?
    (?:
        (?:struct|union|enum)\s+[A-Za-z_]\w*
        |
        [A-Za-z_]\w*(?:\s+[A-Za-z_]\w*)*
    )
    (?:\s*\*+)?\s+
    (?P<name>[A-Za-z_]\w*)\s*
    \(
        [^;{}]*?
    \)
    \s*
    (?:__attribute__\s*\(\(.*?\)\)\s*)?
    \{
    """
)

C_COMMENT_AND_LITERAL_PATTERN = re.compile(
    r"/\*.*?\*/|//[^\n]*|\"(?:\\.|[^\"\\])*\"|'(?:\\.|[^'\\])*'",
    re.DOTALL,
)


def read_text(path: Path) -> str:
    return path.read_text(encoding="utf-8", errors="replace")


def find_js_functions() -> dict[str, set[str]]:
    functions: dict[str, set[str]] = defaultdict(set)
    for path in sorted(JS_SOURCE_DIR.rglob("*.js")):
        if path.name == "bootstrap.js":
            continue
        source = read_text(path)
        relative_path = path.relative_to(ROOT).as_posix()
        for pattern in JS_FUNCTION_PATTERNS:
            for name in pattern.findall(source):
                functions[relative_path].add(name)
    return dict(functions)


def find_c_source_paths() -> list[Path]:
    cmake = read_text(CMAKE_TEST_FILE)
    entries = re.findall(r"(?m)^\s*(\.\./src/[^\s#)]+\.c)\s*$", cmake)
    paths = {(CMAKE_TEST_FILE.parent / entry).resolve() for entry in entries}
    return sorted(path for path in paths if path.is_file())


def strip_c_comments_and_literals(source: str) -> str:
    return C_COMMENT_AND_LITERAL_PATTERN.sub(
        lambda match: "\n" * match.group(0).count("\n"),
        source,
    )


def find_c_functions() -> dict[str, set[str]]:
    functions: dict[str, set[str]] = defaultdict(set)
    for path in find_c_source_paths():
        source = strip_c_comments_and_literals(read_text(path))
        relative_path = path.relative_to(ROOT).as_posix()
        for match in C_FUNCTION_PATTERN.finditer(source):
            functions[relative_path].add(match.group("name"))
    return dict(functions)


def function_references(
    functions: dict[str, set[str]],
    test_paths: list[Path],
    *,
    direct_calls: bool,
) -> dict[tuple[str, str], list[str]]:
    test_sources = {
        path.relative_to(ROOT).as_posix(): read_text(path)
        for path in test_paths
    }
    if direct_calls:
        test_sources = {
            path: strip_c_comments_and_literals(source)
            for path, source in test_sources.items()
        }

    references: dict[tuple[str, str], list[str]] = {}
    for source_path, names in functions.items():
        for name in names:
            pattern = (
                re.compile(r"\b" + re.escape(name) + r"\s*\(")
                if direct_calls
                else re.compile(r"\b" + re.escape(name) + r"\b")
            )
            matching_tests = [
                test_path
                for test_path, source in test_sources.items()
                if pattern.search(source)
            ]
            references[(source_path, name)] = matching_tests
    return references


def print_summary(
    language: str,
    functions: dict[str, set[str]],
    references: dict[tuple[str, str], list[str]],
    test_count: int,
) -> None:
    total = sum(len(names) for names in functions.values())
    referenced = sum(bool(paths) for paths in references.values())
    percentage = 100 * referenced / total if total else 0
    print(
        f"{language}: {referenced}/{total} function names referenced "
        f"({percentage:.1f}%); {len(functions)} source files, {test_count} test files"
    )


def print_details(
    language: str,
    functions: dict[str, set[str]],
    references: dict[tuple[str, str], list[str]],
) -> None:
    print(f"\n{language} functions not referenced by unit-test source:")
    missing_count = 0
    for source_path, names in sorted(functions.items()):
        missing = sorted(
            name for name in names if not references[(source_path, name)]
        )
        if missing:
            missing_count += len(missing)
            print(f"  {source_path}: {', '.join(missing)}")
    if missing_count == 0:
        print("  none")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--details",
        action="store_true",
        help="list function names with no matching unit-test reference",
    )
    args = parser.parse_args()

    js_functions = find_js_functions()
    js_tests = sorted(JS_TEST_DIR.glob("*.test.js"))
    js_references = function_references(js_functions, js_tests, direct_calls=False)

    c_functions = find_c_functions()
    c_tests = sorted(C_TEST_DIR.glob("*.c"))
    c_references = function_references(c_functions, c_tests, direct_calls=True)

    print("Static function-reference report (not runtime or branch coverage)")
    print_summary("JavaScript", js_functions, js_references, len(js_tests))
    print_summary("C", c_functions, c_references, len(c_tests))
    print("C source scope: production files listed in test/CMakeLists.txt")

    if args.details:
        print_details("JavaScript", js_functions, js_references)
        print_details("C", c_functions, c_references)


if __name__ == "__main__":
    main()
