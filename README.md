# BHYT replication lab

Computational reproduction and robustness analysis of the symbolic-sequence stage of

> Mikhaylets, E. V., Razorenova, A. M., Chernyshev, V. L., Norbu, N., Sangpo, L., Zhironkina, Y. S. & Kaplan, A. Y. EEG evidence for reproducible neural states during Buddhist Highest Yoga Tantra meditation. *Scientific Reports* 16, 23560 (2026). https://doi.org/10.1038/s41598-026-45893-4

Epistemic Systems Lab, Ronin Institute for Independent Scholarship.

## What it does

The original study turns each of 51 EEG meditation recordings into a "word" over an eight-letter alphabet of EEG state types (A–H), measures distances between words with a weighted Levenshtein distance, embeds the distance matrix, and clusters the meditations with two rounds of k-means. This repository reruns that second half of the pipeline from the published words (Supplementary Table 4) and the published edit costs (Fig. 4C), compares every output with the published values, and tests how far the results survive changes to the words, the weights and the analytic choices.

The first half of the original pipeline (EEG preprocessing, 341 spectral and synchrony features, the state-detecting algorithm and the clustering of 519 stages into letters) needs the raw EEG recordings, which the authors provide on request.

## Contents

| Path | Purpose |
|---|---|
| `index.html` | Interactive lab, one self-contained page. Open it in a browser; no server or install needed. |
| `src/core.js` | Pipeline: weighted Levenshtein distance, classical MDS, k-means++, silhouette, adjusted Rand index, permutation tests, perturbations. The same code is inlined in `index.html`. |
| `analysis/analysis.js` | Full scripted analysis used for the manuscript. |
| `analysis/results.json` | Output of the scripted analysis. |
| `tests/test.js` | Checks the data against Fig. 4C and Fig. 6A and the main replication against the published result. |
| `data/supp_table4_words.csv` | The 51 meditation words with experience level and published cluster. See `data/README.md` for source and licence. |

## Running

Requires Node.js 18 or later. No dependencies.

```
node tests/test.js
node analysis/analysis.js > analysis/results.json
```

All random steps are seeded, so results are repeatable.

## Main results

- Cluster-level word statistics recomputed from Supplementary Table 4 equal every value in the published Fig. 6A.
- The edit costs recomputed from the Fig. 4C centroid distances equal the published "Avg" row.
- The first k-means split reproduces the published major clusters exactly (16 and 35 meditations; adjusted Rand index 1.0; silhouette 0.270 against the published 0.27).
- The six final clusters agree with the published assignment at an adjusted Rand index of 0.83; four of 51 meditations move, all among published clusters 3, 4 and 6.
- Expert meditations have longer words (9.3 against 7.4) and more major letters (6.0 against 3.6), as published. The word-length difference gives p = 0.015 two-sided and p = 0.009 one-sided by permutation; the paper reports p < 0.01 without stating the sidedness.
- The six-cluster solution is sensitive to small errors in the letter sequences: at 10% random letter substitution, agreement with the unperturbed solution falls to an adjusted Rand index of about 0.46. It is also sensitive to the order of letters within each word and to the choice of edit costs.

## Departures from the original method

The original used scikit-learn's metric MDS (SMACOF) followed by PCA. This code uses classical (Torgerson) MDS, whose leading axes are principal components of the embedding. The first 10 axes keep 80% of the positive variance here against 86% reported. The paper does not state whether the second k-means round reused the embedding or re-embedded each major cluster; both are implemented (`reembed` option).

## Citation

See `CITATION.cff`.

## Licence

Code: MIT (see `LICENSE`). Data: see `data/README.md`.
