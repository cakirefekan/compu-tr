"""Writes tests/notebook/jupyter.ipynb: a notebook run by Jupyter itself (nbclient and ipykernel), with every
kind of output Jupyter saves. tests/notebook-format.test.mjs reads it with app/nbformat.js and writes it back.

Run with a Python that has Jupyter (nbformat, nbclient, ipykernel), for example Homebrew's JupyterLab:
  "$(head -1 "$(which jupyter)" | sed 's/^#!//')" tests/notebook/make-fixture.py"""
import os
import nbformat
from nbclient import NotebookClient
from nbformat.v4 import new_code_cell, new_markdown_cell, new_notebook, new_raw_cell

PNG = "iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAFklEQVR4nGP8z8DAwMDAxMDAwMDAAAANHQEDK+mmyAAAAABJRU5ErkJggg=="

cells = [
    new_markdown_cell("# Başlık\n\nSatır içi $x_1^2$, ayrı satırda:\n\n$$\\int_0^1 x\\,dx = \\frac{1}{2}$$\n\n| a | b |\n|---|---|\n| 1 | 2 |"),
    new_code_cell('import sys\nprint("merhaba")\nprint("uyarı", file=sys.stderr)'),
    new_code_cell("2 ** 10"),
    new_code_cell(
        "from IPython.display import display, HTML, Markdown, Math, JSON\n"
        'display(HTML("<b>kalın</b><script>window.hacked = 1</script>"))\n'
        'display(Markdown("*italik* ve $a^2$"))\n'
        'display(Math(r"\\frac{a}{b}"))\n'
        'display(JSON({"a": [1, 2]}))'
    ),
    new_code_cell(f'from base64 import b64decode\nfrom IPython.display import Image\nImage(data=b64decode("{PNG}"))'),
    new_code_cell('h = display("ilk", display_id=True)\nh.update("son")'),
    new_code_cell("1 / 0"),
    new_code_cell('for i in range(3):\n    print(f"{i}/3", end="\\r")\nprint("bitti")'),
    new_code_cell('from IPython.display import clear_output\nprint("silinecek")\nclear_output()\nprint("kalan")'),
    new_raw_cell("ham hücre: olduğu gibi kalır"),
    new_markdown_cell("Ekli resim: ![nokta](attachment:nokta.png)"),
]
cells[-1]["attachments"] = {"nokta.png": {"image/png": PNG}}
cells[1]["metadata"]["tags"] = ["etiket"]

nb = new_notebook(cells=cells, metadata={"kernelspec": {"display_name": "Python 3", "language": "python", "name": "python3"}})
NotebookClient(nb, kernel_name="python3", allow_errors=True, timeout=60).execute()
nbformat.validate(nb)
path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "jupyter.ipynb")
nbformat.write(nb, path)
print("wrote", path)
