"""
afficher.py - Lance nreines et dessine le parking avec les caméras.

Lancement (depuis la racine du dépôt) :

    python scripts/afficher.py <algorithme> <N> [c|js]

Exemples :
    python scripts/afficher.py occupation 8
    python scripts/afficher.py minconflits 20 js

Par défaut, la version C est utilisée (c\\nreines.exe sous Windows, c/nreines sinon).
Au-delà de N = 40, le dessin devient trop large : seule la solution est affichée.
"""

import os
import subprocess
import sys

RACINE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")


def commande(langage):
    if langage == "js":
        return ["node", os.path.join(RACINE, "javascript", "nreines.js")]
    nom = "nreines.exe" if os.name == "nt" else "nreines"
    return [os.path.join(RACINE, "c", nom)]


def main():
    if len(sys.argv) not in (3, 4):
        print(__doc__)
        sys.exit(1)
    algorithme, texte_n = sys.argv[1], sys.argv[2]
    langage = sys.argv[3] if len(sys.argv) == 4 else "c"

    resultat = subprocess.run(commande(langage) + [algorithme, texte_n],
                              capture_output=True, text=True, encoding="utf-8")
    if resultat.returncode != 0:
        print(resultat.stderr.strip())
        sys.exit(1)

    lignes = resultat.stdout.splitlines()
    print(lignes[0] if len(lignes[0]) <= 120 else lignes[0][:117] + "...")
    for ligne in lignes[1:]:
        print(ligne)
    for ligne in resultat.stderr.splitlines():
        print(ligne)

    mots = lignes[0].split()
    if mots[0] != "SOLUTION":
        return
    colonnes = [int(c) for c in mots[1:]]
    n = len(colonnes)
    if n > 40:
        return
    print()
    for ligne in range(n):
        print(" ".join("C" if colonnes[ligne] == col else "." for col in range(n)))


if __name__ == "__main__":
    main()
