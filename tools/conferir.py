"""Confere a API JavaScript com duas listas de pesos em Python."""
import json
import random
import string
import subprocess
from pathlib import Path

WEIGHTS = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]


def digit(base):
    weights = WEIGHTS[-len(base) :]
    total = sum((ord(c) - 48) * w for c, w in zip(base, weights, strict=True))
    rest = total % 11
    return str(0 if rest < 2 else 11 - rest)


def main():
    rng = random.Random(147)
    cases = []
    for _ in range(10_000):
        base = "".join(rng.choices(string.ascii_uppercase + string.digits, k=12))
        first = base + digit(base)
        cases.append(first + digit(first))
    script = """
    import {canonical, checkDigits, formatCnpj} from './src/index.js'
    import {readFileSync} from 'node:fs'
    const inputs = JSON.parse(readFileSync(0, 'utf8'))
    for (const [i, value] of inputs.entries()) {
      const wrong = value.slice(0, -1) + String((Number(value.at(-1)) + 1) % 10)
      if (value.slice(-2) !== checkDigits(value.slice(0, -2))) throw Error('DV no caso ' + i)
      if (canonical(formatCnpj(value)) !== value) throw Error('Máscara no caso ' + i)
      if (canonical(wrong) !== null) throw Error('DV incorreto passou no caso ' + i)
    }
    console.log('10.000 casos conferidos com Python e JavaScript.')
    """
    subprocess.run(
        ["node", "--input-type=module", "-e", script],
        cwd=Path(__file__).resolve().parents[1],
        input=json.dumps(cases),
        text=True,
        check=True,
    )


if __name__ == "__main__":
    main()
