# Consignes pour les agents (Codex, Claude...)

Projet universitaire : problème des N reines (Sujet D, `docs/enonce/Sujet_D_N_reines.pdf`),
chaque algorithme codé en **C** et en **JavaScript (Node)**.

## À lire avant de coder

1. `README.md`, section **Point de reprise** : état actuel, décisions déjà prises.
2. `README.md`, section **Spécification de l'étape 5** : c'est le travail à faire.
   La suivre à la lettre (ordre des appels au hasard, valeurs de référence du 5.4).

## Règles du groupe

- **Le code le plus simple possible** : l'enseignant peut supprimer du code à l'oral et
  demander de le réécrire. Pas d'astuce, pas de bibliothèque externe.
- Commentaires, messages et rapport **en français**.
- C et JavaScript gardent **la même structure** et les mêmes noms (`verifier_arguments` /
  `verifierArguments`, `afficher_resultat` / `afficherResultat`, `main` en 4 étapes).
- Les fichiers du kit ne se modifient pas : `scripts/comparer.py`, `scripts/mesurer.py`,
  `c/commun.c`, `c/commun.h`, `c/lanceur_memoire.c`.
- Ne pas modifier les approches `naif` et `occupation` (elles sont testées et mesurées).

## Vérifications obligatoires avant chaque commit

```
cd c && make && cd ..
python scripts/comparer.py --cmd1 "c/nreines" --cmd2 "node javascript/nreines.js" --cas tests/cas_tests.txt
```

Sous Windows : `--cmd1 "c\nreines.exe"`. Tous les cas doivent être identiques.

## Après le travail

Mettre à jour dans `README.md` la section **Point de reprise** (date, état, prochaines
étapes) et la liste **Avancement**.
