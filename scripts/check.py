"""Verifica los archivos publicables desde la raíz del repositorio."""

from bisect import bisect_right
from html import unescape
import os
from pathlib import Path
import re
import sys
from urllib.parse import unquote, urlsplit


MAX_BYTES = 10_000_000
GENERATED = {'.git', 'node_modules', 'dist', '.venv', 'venv', '__pycache__',
             '.cache', '.mypy_cache', '.pytest_cache', '.ruff_cache'}
PRIVATE_DIRS = {'recordings', 'grabaciones', 'jobs', '.jobs', 'browser-profile',
                'browser-profiles', 'chrome-profile', 'playwright-profile'}
PRIVATE = (
    (re.compile(r'/(?:home|Users)/[\w.-]+|[A-Z]:[\\/]Users[\\/][\w.-]+', re.I),
     'ruta personal'),
    (re.compile(r'[\w.%+\-]+@[A-Z0-9-]+(?:\.[A-Z0-9-]+)*\.[A-Z]{2,63}\b', re.I),
     'dirección de correo'),
    (re.compile(r'\b(?:[A-Z0-9-]+\.)+ts\.net\b', re.I), 'nombre de red privada'),
)
FENCE = re.compile(r'^ {0,3}(`{3,}|~{3,})(.*)$')
CODE = re.compile(r'(?<!`)`+[^`\n]+`+(?!`)')
LINK_LABEL = r'(?<!\\)\[(?:[^\[\]\\\n]|\\.|\[[^\[\]\n]*\])*\]'
DESTINATION = r'<([^>\n]+)>|((?:[^()\s\\]|\\.|\([^()\s]*\))+)'
# Lookahead lets the outer link and its nested image each expose a target.
INLINE = re.compile(r'(?=' + LINK_LABEL + r'\(\s*(?:' + DESTINATION + r')(?=\s|\)))')
REFERENCE = re.compile(r'^ {0,3}\[(?!\^)[^\]\n]+\]:\s*(?:' + DESTINATION + r')', re.M)
TAG = re.compile(r'''</?[a-z][\w-]*(?:\s+(?:"[^"]*"|'[^']*'|[^"'>])*)?\s*/?>''', re.I)
ATTRIBUTE = re.compile(r'''(?:^|\s)(?:href|src|srcset|id|name)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))''', re.I)
ATX = re.compile(r'^ {0,3}#{1,6}[ \t]+(.+?)\s*$')
SETEXT = re.compile(r'^ {0,3}(?:=+|-+)\s*$')


def markdown_lines(lines):
    """Keep line numbers while excluding fenced examples and HTML comments."""
    source = re.sub(r'<!--.*?(?:-->|\Z)', lambda m: '\n' * m[0].count('\n'),
                    '\n'.join(lines), flags=re.S)
    fence = ''
    for number, line in enumerate(source.split('\n'), 1):
        match = FENCE.match(line)
        if fence:
            if match and match[1].startswith(fence) and not match[2].strip():
                fence = ''
            yield number, ''
        elif match:
            fence = match[1]
            yield number, ''
        else:
            yield number, line


def markdown_info(lines):
    anchors, headings, links = set(), set(), []
    document = list(markdown_lines(lines))
    previous = ''
    for _, line in document:
        match = ATX.match(line)
        heading = (re.sub(r'\s+#+$', '', match[1]) if match else
                   previous.strip() if SETEXT.fullmatch(line) else '')
        if heading:
            heading = re.sub(r'\[([^\]]+)\]\([^)]*\)', r'\1', heading)
            heading = unescape(TAG.sub('', heading)).lower().replace(' ', '-')
            slug = re.sub(r'[^\w-]', '', heading)
            if slug:
                unique, suffix = slug, 1
                while unique in headings:
                    unique = f'{slug}-{suffix}'
                    suffix += 1
                headings.add(unique)
        previous = line if not (match or SETEXT.fullmatch(line)) else ''

    def blank(match):
        return re.sub(r'[^\n]', ' ', match[0])

    text = CODE.sub(blank, '\n'.join(line for _, line in document))
    boundaries = [match.start() for match in re.finditer('\n', text)]

    def line_of(offset):
        return bisect_right(boundaries, offset) + 1

    for tag in TAG.finditer(text):
        for attr in ATTRIBUTE.finditer(tag[0]):
            key = attr[0].split('=', 1)[0].strip().lower()
            number = line_of(tag.start() + attr.start(attr.lastindex))
            value = unescape(attr[attr.lastindex])
            if key in {'id', 'name'}:
                anchors.add(value)
            elif key == 'srcset':
                links.extend((number, item.split()[0]) for item in value.split(',') if item.strip())
            else:
                links.append((number, value))
    text = TAG.sub(blank, text)
    for expression in (REFERENCE, INLINE):
        for match in expression.finditer(text):
            dest = unescape(re.sub(r'\\([()])', r'\1', match[match.lastindex]))
            links.append((line_of(match.start(match.lastindex)), dest))
    return anchors | headings, links


def skill_errors(lines):
    end = next((i for i, line in enumerate(lines[1:], 1) if line.rstrip() == '---'), 0)
    if not end or lines[0].rstrip() != '---':
        yield 1, 'falta frontmatter delimitado por ---'
        return
    data = {}
    for i, line in enumerate(lines[1:end], 2):
        match = re.fullmatch(r'(name|description):[ \t]*(.*)', line)
        if not match:
            continue
        key, value = match.groups()
        if value.startswith(('"', "'")):
            value = value.strip().strip('"\'').strip()
        else:
            value = re.split(r'\s+#', ' ' + value, maxsplit=1)[0].strip()
            if re.fullmatch(r'[>|][1-9+-]{0,2}', value):
                value = next((item.strip() for item in lines[i:end] if item.strip()), '')
                if i >= end or not lines[i].startswith((' ', '\t')) or value.startswith('#'):
                    value = ''
        data[key] = i, bool(value) and value.lower() not in {'null', '~', '[]', '{}'}
    for key in ('name', 'description'):
        number, present = data.get(key, (1, False))
        if not present:
            yield number, f'frontmatter sin {key}'


def valid_link(source, dest, files, directories, markdown):
    try:
        parts = urlsplit(dest)
    except ValueError:
        return False
    if parts.scheme or parts.netloc or parts.path.startswith('/'):
        return True
    path = unquote(parts.path)
    target = Path(os.path.normpath(source.parent / path)) if path else source
    if target in directories:
        target = target / 'README.md' if parts.fragment else target
    if target not in files and target not in directories:
        return False
    return not parts.fragment or target not in markdown or unquote(parts.fragment) in markdown[target][0]


def check():
    errors, files, directories, markdown = [], set(), {Path('.')}, {}

    def report(path, line, message):
        errors.append((path.as_posix(), line, message))

    def failed_walk(error):
        report(Path(error.filename), 1, 'no se pudo recorrer el directorio')

    for base, dirs, names in os.walk('.', onerror=failed_walk):
        for name in dirs + names:
            path = Path(base, name)
            if name in GENERATED:
                if name in dirs:
                    dirs.remove(name)
                continue
            if name in PRIVATE_DIRS or name == '.env' or name.startswith('.env.'):
                if name in dirs:
                    dirs.remove(name)
                report(path, 1, 'archivo o directorio local no publicable')
                continue
            if path.is_symlink():
                if name in dirs:
                    dirs.remove(name)
                report(path, 1, 'enlace simbólico no permitido')
                continue
            if name in dirs:
                directories.add(path)
                continue
            if not path.is_file():
                report(path, 1, 'archivo no regular')
                continue
            files.add(path)
            try:
                size = path.stat().st_size
                if size > MAX_BYTES:
                    report(path, 1, f'supera 10 MB ({size} bytes)')
                    continue
                raw = path.read_bytes()
                if b'\0' in raw and path.suffix.lower() != '.md':
                    continue
                lines = raw.decode('utf-8-sig').splitlines()
            except UnicodeDecodeError:
                if path.suffix.lower() == '.md':
                    report(path, 1, 'Markdown no codificado en UTF-8')
                continue
            except OSError:
                report(path, 1, 'no se pudo leer el archivo')
                continue
            for number, line in enumerate(lines, 1):
                for pattern, message in PRIVATE:
                    if pattern.search(line) or pattern.search(unquote(line)):
                        report(path, number, message)
            if path.suffix.lower() == '.md':
                markdown[path] = markdown_info(lines)
            if path.name == 'SKILL.md':
                for number, message in skill_errors(lines):
                    report(path, number, message)

    for source, (_, links) in markdown.items():
        for number, dest in links:
            if not valid_link(source, dest, files, directories, markdown):
                message = 'enlace local inválido'
                if not any(pattern.search(unquote(dest)) for pattern, _ in PRIVATE):
                    message += f': {dest}'
                report(source, number, message)
    for path, number, message in sorted(errors, key=lambda issue: issue[:2]):
        print(f'{path}:{number}: {message}', file=sys.stderr)
    return int(bool(errors))


if __name__ == '__main__':
    sys.exit(check())
