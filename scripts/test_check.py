"""Pruebas del verificador desde la raíz de un árbol descartable."""

from pathlib import Path
import subprocess
import sys
import tempfile
import unittest
from urllib.parse import quote


CHECKER = Path(__file__).with_name('check.py').resolve()
MB = 1_000_000


class CheckTest(unittest.TestCase):
    def setUp(self):
        scratch = tempfile.TemporaryDirectory(prefix='creative-stack-check-')
        self.addCleanup(scratch.cleanup)
        self.root = Path(scratch.name)

    def write(self, file, content):
        path = self.root / file
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(content.encode('utf-8') if isinstance(content, str) else content)
        return path

    def check(self, *errors):
        before = {p: (p.stat().st_size, p.stat().st_mtime_ns) for p in self.root.rglob('*')}
        result = subprocess.run([sys.executable, str(CHECKER)], cwd=self.root,
                                text=True, capture_output=True, timeout=10)
        expected = (1 if errors else 0, '', ''.join(f'{error}\n' for error in errors))
        self.assertEqual((result.returncode, result.stdout, result.stderr), expected)
        self.assertEqual({p: (p.stat().st_size, p.stat().st_mtime_ns)
                          for p in self.root.rglob('*')}, before)

    def test_valid_tree(self):
        self.write('docs/Otra guía.md', '# Cómo usarlo\n\n## Repetido\n\n## Repetido\n')
        self.write('assets/logo.png', b'\x89PNG\0')
        self.write('skills/sample/SKILL.md', '---\nname: sample\ndescription: >-\n  Un ejemplo.\n---\n')
        self.write('README.md', '# Licencia\n\n[L](#licencia) [D](docs/)\n'
                   '[G](<docs/Otra guía.md#cómo-usarlo> "Guía") [R][réf]\n'
                   '![Logo](assets/logo.png) <img src="assets/logo.png">\n'
                   '[Externo](https://example.org/no-existe) [Ejemplo](//example.org/otro)\n'
                   '[réf]: docs/Otra%20gu%C3%ADa.md#repetido-1\n'
                   '```md\n[X](no.md)\n```\n`[X](no.md)`\n')
        self.check()

    def test_broken_local_links_and_fragments(self):
        self.write('docs/existe.md', '# Otro título\n')
        self.write('docs/guia.md', '# Guía\n\n[Manual](falta.md)\n'
                   '![Imagen](../ausente.png)\n[Índice](#no-existe)\n'
                   '[Ref][destino]\n[destino]: existe.md#antes\n'
                   '<a href="../../fuera.md">Fuera</a>\n')
        self.check('docs/guia.md:3: enlace local inválido: falta.md',
                   'docs/guia.md:4: enlace local inválido: ../ausente.png',
                   'docs/guia.md:5: enlace local inválido: #no-existe',
                   'docs/guia.md:7: enlace local inválido: existe.md#antes',
                   'docs/guia.md:8: enlace local inválido: ../../fuera.md')

    def test_nested_and_multiline_links(self):
        self.write('LICENSE', 'MIT License\n')
        self.write('README.md', '# Guía\n\n[![Logo](falta.png)](LICENSE)\n'
                   '[Manual](\n  falta.md)\n<img\n  src="otra.png" alt="Imagen">\n'
                   '[^nota]: Texto de una nota al pie.\n')
        self.check('README.md:3: enlace local inválido: falta.png',
                   'README.md:5: enlace local inválido: falta.md',
                   'README.md:7: enlace local inválido: otra.png')

    def test_skill_requires_nonempty_name_and_description_in_frontmatter(self):
        self.write('skills/a/SKILL.md', '---\nname: a\ndescription: ""\n---\n')
        self.write('skills/b/SKILL.md', '---\nmetadata:\n  name: b\n---\n\nname: b\n')
        self.write('skills/c/SKILL.md', '# Fuera\nname: c\ndescription: texto\n')
        self.write('skills/d/SKILL.md', '---\nname: d\ndescription: >\n---\n')
        self.check('skills/a/SKILL.md:3: frontmatter sin description',
                   'skills/b/SKILL.md:1: frontmatter sin name',
                   'skills/b/SKILL.md:1: frontmatter sin description',
                   'skills/c/SKILL.md:1: falta frontmatter delimitado por ---',
                   'skills/d/SKILL.md:3: frontmatter sin description')

    def test_private_values_in_text_and_code(self):
        linux = '/' + 'home' + '/ejemplo/archivo'
        macos = '/' + 'Users' + '/ejemplo/archivo'
        windows = 'C:' + r'\Users\ejemplo\archivo'
        email = 'persona' + '@' + 'example.org'
        host = 'equipo.red' + '.ts' + '.net'
        self.write('datos.txt', f'normal\n{linux}\n{macos}\n{windows}\n{email}\n')
        self.write('script.py', f'# {host.upper()}\n')
        self.check('datos.txt:2: ruta personal', 'datos.txt:3: ruta personal',
                   'datos.txt:4: ruta personal', 'datos.txt:5: dirección de correo',
                   'script.py:1: nombre de red privada')

    def test_portable_examples_are_not_private(self):
        self.write('README.md', '# Guía\n\n`$HOME/guia` `~/guia` `usuario@host` `@handle`\n')
        self.write('archivo.txt', quote('https://example.org'))
        self.check()

    def test_size_limit_in_bytes_includes_binary_files(self):
        for name, size in (('limite.bin', 10 * MB), ('mayor.bin', 10 * MB + 1)):
            with self.write(name, b'\0').open('r+b') as file:
                file.truncate(size)
        self.check('mayor.bin:1: supera 10 MB (10000001 bytes)')

    def test_generated_dependencies_and_caches_are_not_public(self):
        for folder in ('.git', 'node_modules', '.venv', 'dist', '__pycache__', '.pytest_cache'):
            self.write(f'{folder}/README.md', '[X](falta.md)\n')
        self.write('demos/ejemplo/output/README.md', '[X](falta.md)\n')
        self.check('demos/ejemplo/output/README.md:1: enlace local inválido: falta.md')

    def test_symlinks_do_not_read_external_files(self):
        (self.root / 'fuera').symlink_to(self.root.parent, target_is_directory=True)
        self.write('README.md', '[X](fuera/)\n')
        self.check('README.md:1: enlace local inválido: fuera/',
                   'fuera:1: enlace simbólico no permitido')


if __name__ == '__main__':
    unittest.main()
