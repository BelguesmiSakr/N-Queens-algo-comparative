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
    noeuds_socle.png         nœuds du socle selon N (naif = occupation, C = JS)
    temps_par_noeud.png      temps moyen par nœud (même arbre : l'écart vient du test d'une case)
    memoire_base.png         programme vide comparé à nreines (même machine)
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


def memoire_par_langage(m):
    """Pic de mémoire : un graphique par langage, car Node prend 8 fois plus que C.
    naif et occupation donnent la même mémoire : naif est dessiné en marques creuses
    plus grandes, pour qu'on voie les deux courbes superposées."""
    fig, axes = plt.subplots(1, 2, figsize=(10, 4.5))
    for ax, langage in zip(axes, ["C", "JavaScript"]):
        for algo, couleur, marque, taille in [("naif", "#d95f02", "o", 10),
                                               ("occupation", "#1b9e77", "s", 5)]:
            s = m[(m["langage"] == langage) & (m["algo"] == algo)].sort_values("n")
            ax.plot(s["n"], s["memoire_pic_ko"] / 1024, color=couleur, marker=marque,
                    markersize=taille, markerfacecolor="none" if algo == "naif" else couleur,
                    label=algo)
        ax.set_ylim(bottom=0)
        ax.set_title(langage)
        ax.set_xlabel("N (taille du parking)")
        ax.set_ylabel("pic de mémoire (Mo)")
        ax.grid(True, alpha=0.3)
        ax.legend(loc="lower right")
    fig.suptitle("Pic de mémoire (un placement)")
    fig.tight_layout()
    fig.savefig(os.path.join(SORTIE, "memoire.png"), dpi=150)
    plt.close(fig)
    print("écrit memoire.png")


def noeuds_socle(temps):
    """Nœuds selon N, et temps moyen par nœud (results/noeuds_socle.csv)."""
    chemin = os.path.join(SORTIE, "noeuds_socle.csv")
    if not os.path.exists(chemin):
        return
    noeuds = pd.read_csv(chemin)
    # Les nœuds sont identiques pour naif/occupation et C/JS : une ligne par (N, mode).
    noeuds["tout"] = noeuds["mode"] == "tout"
    uniques = noeuds.drop_duplicates(["N", "mode"]).sort_values("N")

    fig, ax = plt.subplots(figsize=(7, 4.5))
    for tout, titre, couleur in [(False, "un placement", "#1b9e77"),
                                 (True, "tous les placements", "#7570b3")]:
        s = uniques[uniques["tout"] == tout]
        ax.plot(s["N"], s["noeuds"], color=couleur, marker="o", label=titre)
    ax.set_yscale("log")
    ax.set_xlabel("N (taille du parking)")
    ax.set_ylabel("nœuds (échelle log)")
    ax.set_title("Nœuds du socle (identiques pour naif et occupation, en C et en JS)")
    ax.grid(True, which="both", alpha=0.3)
    ax.legend()
    fig.tight_layout()
    fig.savefig(os.path.join(SORTIE, "noeuds_socle.png"), dpi=150)
    plt.close(fig)
    print("écrit noeuds_socle.png")

    # Temps par nœud, en nanosecondes, mode "tout" (assez de nœuds pour être précis).
    t = temps[temps["tout"] & (temps["n"] >= 8)].merge(
        uniques[uniques["tout"]][["N", "noeuds"]], left_on="n", right_on="N")
    t["ns_par_noeud"] = t["mediane_ms"] * 1e6 / t["noeuds"]
    courbes(t, "ns_par_noeud", "Temps moyen par nœud (tous les placements)",
            "temps par nœud (ns)", "temps_par_noeud.png", log=False)


def memoire_base():
    """Programme vide comparé à nreines, mesurés sur la même machine."""
    chemin = os.path.join(SORTIE, "memoire_base.csv")
    if not os.path.exists(chemin):
        return
    d = pd.read_csv(chemin)
    d = d[(d["statut"] == "OK") & (d["mesure"] == "TEMPS_MS")]
    d["nom"] = d["cas"].replace({"rien": "programme vide"})
    fig, axes = plt.subplots(1, 2, figsize=(10, 4.5))
    for ax, langage, couleur in zip(axes, ["C", "JavaScript"], ["#1b9e77", "#d95f02"]):
        s = d[d["langage"] == langage]
        ax.barh(s["nom"], s["memoire_pic_ko"] / 1024, color=couleur)
        ax.invert_yaxis()
        ax.set_title(langage)
        ax.set_xlabel("pic de mémoire (Mo)")
        ax.grid(True, axis="x", alpha=0.3)
    fig.suptitle("Mémoire de base : programme vide et nreines (même machine)")
    fig.tight_layout()
    fig.savefig(os.path.join(SORTIE, "memoire_base.png"), dpi=150)
    plt.close(fig)
    print("écrit memoire_base.png")


def main():
    d = charger()
    # Une ligne par (cas, mesure) : on garde le temps de l'algorithme seul.
    temps = d[d["mesure"] == "TEMPS_MS"]
    courbes(temps[~temps["tout"]], "mediane_ms", "Trouver un placement",
            "temps médian (ms, échelle log)", "temps_un_placement.png")
    courbes(temps[temps["tout"]], "mediane_ms", "Compter tous les placements",
            "temps médian (ms, échelle log)", "temps_tout.png")
    m = d[(d["mesure"] == "TEMPS_MS") & (~d["tout"]) & d["memoire_pic_ko"].notna()]
    memoire_par_langage(m)
    noeuds_socle(temps)
    memoire_base()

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
        # Repère : une droite "déplacements = N" pour lire l'ordre de grandeur.
        ax.plot(noeuds["N"], noeuds["N"], color="gray", linestyle=":", label="déplacements = N")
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
