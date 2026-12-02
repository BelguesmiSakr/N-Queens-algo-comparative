"""
graphiques.py - Trace les graphiques à partir de results/mesures.csv.

Lancement (depuis la racine du dépôt) :

    python scripts/graphiques.py

Produit dans results/ :
    temps_un_placement.png   temps pour trouver un placement (N = 8 à 32)
    temps_tout.png           temps pour compter tous les placements (N = 4 à 14)
    memoire.png              pic de mémoire (un placement)
Les échelles de temps sont logarithmiques : le temps est exponentiel en N.
"""

import os

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import pandas as pd

RACINE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
CSV = os.path.join(RACINE, "results", "mesures.csv")
SORTIE = os.path.join(RACINE, "results")

STYLES = {
    ("C", "naif"): ("#d95f02", "-", "o"),
    ("C", "occupation"): ("#1b9e77", "-", "s"),
    ("JavaScript", "naif"): ("#d95f02", "--", "^"),
    ("JavaScript", "occupation"): ("#1b9e77", "--", "v"),
}


def charger():
    d = pd.read_csv(CSV)
    d = d[d["statut"] == "OK"].copy()
    morceaux = d["cas"].str.split()
    d["algo"] = morceaux.str[0]
    d["n"] = morceaux.str[1].astype(int)
    d["tout"] = morceaux.str[2].eq("tout")
    return d


def courbes(d, colonne, titre, ylabel, fichier, log=True):
    fig, ax = plt.subplots(figsize=(7, 4.5))
    for (langage, algo), (couleur, trait, marque) in STYLES.items():
        s = d[(d["langage"] == langage) & (d["algo"] == algo)].sort_values("n")
        if s.empty:
            continue
        ax.plot(s["n"], s[colonne], color=couleur, linestyle=trait, marker=marque,
                label=f"{langage} - {algo}")
    if log:
        ax.set_yscale("log")
    ax.set_xlabel("N (taille du parking)")
    ax.set_ylabel(ylabel)
    ax.set_title(titre)
    ax.grid(True, which="both", alpha=0.3)
    ax.legend()
    fig.tight_layout()
    fig.savefig(os.path.join(SORTIE, fichier), dpi=150)
    plt.close(fig)
    print("écrit", fichier)


def main():
    d = charger()
    # Une ligne par (cas, mesure) : on garde le temps de l'algorithme seul.
    temps = d[d["mesure"] == "TEMPS_MS"]
    courbes(temps[~temps["tout"]], "mediane_ms", "Trouver un placement",
            "temps médian (ms, échelle log)", "temps_un_placement.png")
    courbes(temps[temps["tout"]], "mediane_ms", "Compter tous les placements",
            "temps médian (ms, échelle log)", "temps_tout.png")
    m = d[(d["mesure"] == "TEMPS_MS") & (~d["tout"]) & d["memoire_pic_ko"].notna()]
    courbes(m, "memoire_pic_ko", "Pic de mémoire (un placement)",
            "mémoire (Ko)", "memoire.png", log=False)


if __name__ == "__main__":
    main()
