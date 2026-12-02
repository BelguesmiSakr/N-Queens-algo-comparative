"""
noeuds.py - Relève le nombre de nœuds du socle pour chaque cas de mesure.

Lancement (depuis la racine du dépôt, après compilation de c/nreines) :

    python scripts/noeuds.py

Pour chaque cas de bench/cas_mesures.txt (naif et occupation), le script lance
la version C et la version JavaScript, lit la ligne NOEUDS et l'écrit dans
results/noeuds_socle.csv. Le nombre de nœuds ne dépend pas de la machine :
une seule exécution par cas suffit.

Il vérifie aussi que naif et occupation, en C et en JavaScript, donnent le
même nombre de nœuds pour chaque cas (même arbre de recherche).
"""

import csv
import os
import subprocess

RACINE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
SUFFIXE = ".exe" if os.name == "nt" else ""
PROGRAMMES = {
    "C": [os.path.join(RACINE, "c", "nreines" + SUFFIXE)],
    "JavaScript": ["node", os.path.join(RACINE, "javascript", "nreines.js")],
}
CAS = os.path.join(RACINE, "bench", "cas_mesures.txt")
SORTIE = os.path.join(RACINE, "results", "noeuds_socle.csv")


def lire_cas():
    cas = []
    with open(CAS, encoding="utf-8") as fichier:
        for ligne in fichier:
            ligne = ligne.strip()
            if ligne and not ligne.startswith("#"):
                cas.append(ligne.split())
    return cas


def lancer(commande, arguments):
    """Renvoie (première ligne de résultat, nombre de nœuds)."""
    resultat = subprocess.run(commande + arguments, capture_output=True, text=True,
                              check=True)
    lignes = resultat.stdout.splitlines()
    return lignes[0], int(lignes[1].split()[1])


def main():
    lignes_csv = []
    noeuds_par_cas = {}
    for arguments in lire_cas():
        algo, n = arguments[0], int(arguments[1])
        mode = "tout" if len(arguments) == 3 else "un"
        for langage, commande in PROGRAMMES.items():
            premiere, noeuds = lancer(commande, arguments)
            print(langage, " ".join(arguments), "->", noeuds)
            lignes_csv.append([langage, algo, n, mode, noeuds, premiere.split()[0],
                               premiere.split()[1] if mode == "tout" else ""])
            noeuds_par_cas.setdefault((n, mode), set()).add(noeuds)

    # Même arbre de recherche : un seul nombre de nœuds par (N, mode).
    for (n, mode), valeurs in noeuds_par_cas.items():
        if len(valeurs) != 1:
            raise SystemExit(f"Nœuds différents pour N={n} ({mode}) : {valeurs}")
    print("Nœuds identiques pour naif et occupation, en C et en JavaScript.")

    with open(SORTIE, "w", newline="", encoding="utf-8") as fichier:
        ecrivain = csv.writer(fichier)
        ecrivain.writerow(["langage", "algo", "N", "mode", "noeuds", "resultat", "solutions"])
        ecrivain.writerows(lignes_csv)
    print("écrit", SORTIE)


if __name__ == "__main__":
    main()
