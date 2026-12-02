"""
graphiques.py - Trace les graphiques à partir des CSV de results/.

Lancement (depuis la racine du dépôt) :

    python scripts/graphiques.py

Produit dans results/ :
    temps_un_placement.png   temps pour trouver un placement (N = 8 à 32)
    temps_tout.png           temps pour compter tous les placements (N = 4 à 14)
    memoire.png              pic de mémoire (un placement)
    temps_minconflits.png    min-conflits comparé à occupation
    deplacements_minconflits.png   déplacements selon N (C et JS identiques)
    temps_bits_un_placement.png   bits comparé à occupation (un placement)
    temps_bits_tout.png      bits comparé à occupation (tous les placements)
Les graphiques de l'étape 5 sont créés si leurs CSV sont présents.
Les échelles de temps sont logarithmiques pour comparer les ordres de grandeur.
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
    ("C", "minconflits"): ("#7570b3", "-", "o"),
    ("JavaScript", "minconflits"): ("#7570b3", "--", "^"),
    ("C", "bits"): ("#e7298a", "-", "o"),
    ("JavaScript", "bits"): ("#e7298a", "--", "^"),
}


def charger(chemin=CSV):
    d = pd.read_csv(chemin)
    d = d[d["statut"] == "OK"].copy()
    morceaux = d["cas"].str.split()
    d["algo"] = morceaux.str[0]
    d["n"] = morceaux.str[1].astype(int)
    d["tout"] = morceaux.str[2].eq("tout")
    return d


def courbes(d, colonne, titre, ylabel, fichier, log=True, log_n=False):
    fig, ax = plt.subplots(figsize=(7, 4.5))
    for (langage, algo), (couleur, trait, marque) in STYLES.items():
        s = d[(d["langage"] == langage) & (d["algo"] == algo)].sort_values("n")
        if log:
            # Un temps arrondi à zéro n'est pas représentable sur cette échelle.
            s = s[s[colonne] > 0]
        if s.empty:
            continue
        ax.plot(s["n"], s[colonne], color=couleur, linestyle=trait, marker=marque,
                label=f"{langage} - {algo}")
    if log:
        ax.set_yscale("log")
    if log_n:
        ax.set_xscale("log")
    ax.set_xlabel("N (taille du parking" + (", échelle log)" if log_n else ")"))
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

    # Pour comparer sur la même machine, on privilégie les nouvelles mesures.
    chemin_occupation = os.path.join(SORTIE, "mesures_occupation_etape5.csv")
    if os.path.exists(chemin_occupation):
        occupation = charger(chemin_occupation)
        origine = "mesures de l'étape 5"
    else:
        occupation = d[d["algo"] == "occupation"]
        origine = "occupation : mesures historiques du socle"
    occupation = occupation[occupation["mesure"] == "TEMPS_MS"]

    chemin_minconflits = os.path.join(SORTIE, "mesures_minconflits.csv")
    if os.path.exists(chemin_minconflits):
        minconflits = charger(chemin_minconflits)
        minconflits = minconflits[minconflits["mesure"] == "TEMPS_MS"]
        comparaison = pd.concat([occupation[~occupation["tout"]], minconflits])
        courbes(comparaison, "mediane_ms", "Min-conflits et occupation\n" + origine,
                "temps médian (ms, échelle log)", "temps_minconflits.png", log_n=True)

    chemin_noeuds = os.path.join(SORTIE, "noeuds_minconflits.csv")
    if os.path.exists(chemin_noeuds):
        noeuds = pd.read_csv(chemin_noeuds).sort_values("N")
        fig, ax = plt.subplots(figsize=(7, 4.5))
        ax.plot(noeuds["N"], noeuds["noeuds"], color="#7570b3", marker="o",
                label="C et JavaScript (graine 42)")
        ax.set_xscale("log")
        ax.set_yscale("log")
        ax.set_xlabel("N (taille du parking, échelle log)")
        ax.set_ylabel("déplacements (échelle log)")
        ax.set_title("Min-conflits : déplacements pour trouver un placement")
        ax.grid(True, which="both", alpha=0.3)
        ax.legend()
        fig.tight_layout()
        fig.savefig(os.path.join(SORTIE, "deplacements_minconflits.png"), dpi=150)
        plt.close(fig)
        print("écrit deplacements_minconflits.png")

    chemin_bits = os.path.join(SORTIE, "mesures_bits.csv")
    if os.path.exists(chemin_bits):
        bits = charger(chemin_bits)
        bits = bits[bits["mesure"] == "TEMPS_MS"]
        comparaison = pd.concat([occupation, bits])
        courbes(comparaison[~comparaison["tout"]], "mediane_ms",
                "Bits et occupation : un placement\n" + origine,
                "temps médian (ms, échelle log)", "temps_bits_un_placement.png")
        courbes(comparaison[comparaison["tout"]], "mediane_ms",
                "Bits et occupation : tous les placements\n" + origine,
                "temps médian (ms, échelle log)", "temps_bits_tout.png")


if __name__ == "__main__":
    main()
