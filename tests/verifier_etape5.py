"""Vérifie les références, les erreurs, les placements et le bonus bits.

Depuis la racine du dépôt, après compilation : python tests/verifier_etape5.py
"""

from pathlib import Path
import subprocess


RACINE = Path(__file__).resolve().parents[1]
SUFFIXE = ".exe" if (RACINE / "c/nreines.exe").exists() else ""
PROGRAMMES = {
    "C": [str(RACINE / ("c/nreines" + SUFFIXE))],
    "JavaScript": ["node", "javascript/nreines.js"],
}
VERIFICATEURS = {
    "C": [str(RACINE / ("c/verificateur" + SUFFIXE))],
    "JavaScript": ["node", "javascript/verificateur.js"],
}
nombre_executions = 0


def executer(commande, arguments, entree=None):
    global nombre_executions
    nombre_executions += 1
    return subprocess.run(
        commande + [str(argument) for argument in arguments],
        input=entree, capture_output=True, text=True, encoding="utf-8",
        cwd=RACINE, timeout=180,
    )


def exiger(condition, message):
    if not condition:
        raise AssertionError(message)


def verifier_solution(entree, n, valide):
    for langage, commande in VERIFICATEURS.items():
        resultat = executer(commande, [n], entree)
        contexte = f"Vérificateur {langage}, N={n}, entrée {entree[:70]!r}"
        if valide:
            exiger(resultat.returncode == 0 and resultat.stdout == "VALIDE\n", contexte)
        else:
            exiger(resultat.returncode == 1 and resultat.stdout.startswith("INVALIDE "), contexte)


def verifier_references():
    # Les solutions et déplacements proviennent du tableau 5.4 du README.
    references = {
        1: ("SOLUTION 0", 0),
        2: ("AUCUNE_SOLUTION", 2000),
        3: ("AUCUNE_SOLUTION", 3000),
        4: ("SOLUTION 2 0 3 1", 3),
        8: ("SOLUTION 5 1 6 0 2 4 7 3", 94),
        12: ("SOLUTION 4 8 3 11 9 2 0 5 7 1 10 6", 19),
        16: (None, 426),
        1000: (None, 711),
        10000: (None, 6232),
    }
    sorties = {}
    for n, (solution, noeuds) in references.items():
        for langage, commande in PROGRAMMES.items():
            resultat = executer(commande, ["minconflits", n])
            contexte = f"Référence {langage}, minconflits {n}"
            exiger(resultat.returncode == 0, contexte)
            lignes = resultat.stdout.splitlines()
            exiger(len(lignes) == 2 and lignes[1] == f"NOEUDS {noeuds}", contexte)
            if solution is not None:
                exiger(lignes[0] == solution, contexte)
            exiger(resultat.stderr.startswith("TEMPS_MS "), contexte + " : temps absent")
            sorties[langage, n] = resultat.stdout
        exiger(sorties["C", n] == sorties["JavaScript", n], f"Concordance minconflits {n}")
    print("Références 5.4 : conformes en C et JavaScript.")
    return sorties


def verifier_erreurs():
    cas = [
        ["minconflits", "8", "tout"], ["minconflits", "0"],
        ["minconflits", "10001"], ["naif", "1001"],
        ["occupation", "1001"], ["bits", "0"], ["bits", "33"],
        ["bits", "8", "toutes"],
    ]
    for langage, commande in PROGRAMMES.items():
        for arguments in cas:
            resultat = executer(commande, arguments)
            exiger(resultat.returncode == 1 and resultat.stdout == "",
                   f"Erreur attendue en {langage} : {arguments}")
    for langage, commande in VERIFICATEURS.items():
        for arguments in [[], ["0"], ["10001"], ["abc"], ["8", "en_trop"]]:
            resultat = executer(commande, arguments, "")
            exiger(resultat.returncode == 1, f"Argument vérificateur {langage} : {arguments}")
    print("Arguments invalides : code de sortie 1.")


def verifier_placements(sorties):
    for n in [8, 100, 1000, 10000]:
        for langage, commande in PROGRAMMES.items():
            if (langage, n) in sorties:
                entree = sorties[langage, n]
            else:
                resultat = executer(commande, ["minconflits", n])
                exiger(resultat.returncode == 0, f"Placement minconflits {langage} {n}")
                entree = resultat.stdout
            verifier_solution(entree, n, True)
    for algorithme in ["occupation", "naif"]:
        for langage, commande in PROGRAMMES.items():
            resultat = executer(commande, [algorithme, 8])
            exiger(resultat.returncode == 0, f"Placement {algorithme} {langage} 8")
            verifier_solution(resultat.stdout, 8, True)

    invalides = [
        "", "\nSOLUTION 1 3 0 2\n", "SOLUTION 1 3 0\n",
        "SOLUTION 1 3 0 2 1\n", "SOLUTION -1 3 0 2\n",
        "SOLUTION 4 3 0 2\n", "SOLUTION 1.5 3 0 2\n",
        "SOLUTION 1 3 0 1\n",  # colonne répétée
        "SOLUTION 0 2 1 3\n",  # diagonale ligne + colonne
        "SOLUTION 0 1 3 2\n",  # diagonale ligne - colonne
        "AUCUNE_SOLUTION\n", "SOLUTIONS 2\n", "SOLUTION 1 3 0 2\0\n",
        "SOLUTION " + "0 " * 64000,
    ]
    for entree in invalides:
        verifier_solution(entree, 4, False)
    for n in [2, 3]:
        verifier_solution("AUCUNE_SOLUTION\nNOEUDS 0\n", n, True)
        verifier_solution("AUCUNE_SOLUTION en_trop\n", n, False)
    verifier_solution("SOLUTION 1 3 0 2\nligne suivante ignorée\n", 4, True)
    verifier_solution("SOLUTION 0\n", 1, True)
    print("Vérificateurs : sorties valides acceptées, sorties fausses refusées.")


def verifier_bits():
    for langage, commande in PROGRAMMES.items():
        for n in range(1, 15):
            for option in [[], ["tout"]]:
                occupation = executer(commande, ["occupation", n] + option)
                bits = executer(commande, ["bits", n] + option)
                contexte = f"Concordance bits/occupation {langage} {n} {option}"
                exiger(occupation.returncode == 0 and bits.returncode == 0, contexte)
                exiger(bits.stdout == occupation.stdout, contexte)
        occupation = executer(commande, ["occupation", 32])
        bits = executer(commande, ["bits", 32])
        exiger(occupation.returncode == 0 and bits.returncode == 0,
               f"Limite bits {langage} 32")
        exiger(bits.stdout == occupation.stdout, f"Concordance bits/occupation {langage} 32")
        verifier_solution(bits.stdout, 32, True)
    print("Bits : mêmes sorties et nœuds que occupation, N=1 à 14 et N=32.")


def main():
    sorties = verifier_references()
    verifier_erreurs()
    verifier_placements(sorties)
    verifier_bits()
    print(f"Bilan : {nombre_executions} exécutions, toutes les vérifications réussies.")


if __name__ == "__main__":
    main()
