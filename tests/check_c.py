"""Compila i sei programmi C e confronta l'output con sorted() su array casuali.

Uso (serve gcc nel PATH):  python tests/check_c.py
"""
import random
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FILES = sorted((ROOT / "c_sources").glob("*.c"))


def main():
    failures = 0
    with tempfile.TemporaryDirectory() as tmp:
        for src in FILES:
            exe = Path(tmp) / (src.stem + (".exe" if sys.platform == "win32" else ""))
            subprocess.run(["gcc", "-std=c99", "-Wall", "-Wextra", "-pedantic", "-Werror", "-O2",
                            "-o", str(exe), str(src)], check=True)
            for trial in range(200):
                n = random.randint(1, 40)
                data = [random.randint(-50, 50 if trial % 3 else 5) for _ in range(n)]
                out = subprocess.run([str(exe), *map(str, data)], capture_output=True, text=True, check=True).stdout
                got = out.strip().splitlines()[-1].split(":", 1)[1].split()
                if list(map(int, got)) != sorted(data):
                    failures += 1
                    print(f"FAIL {src.name}: {data} -> {got}")
            print(f"{src.name:20} ok")
    print("tutto ok" if not failures else f"{failures} errori")
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main())
