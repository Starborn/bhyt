# Data source and licence

`supp_table4_words.csv` lists, for each of the 51 meditation recordings, the session identifier, the meditation word, the practitioner's experience level and the published meditation cluster. The values are taken without change from Supplementary Table 4 of

> Mikhaylets, E. V. et al. EEG evidence for reproducible neural states during Buddhist Highest Yoga Tantra meditation. *Scientific Reports* 16, 23560 (2026). https://doi.org/10.1038/s41598-026-45893-4

Supplementary file: https://static-content.springer.com/esm/art%3A10.1038%2Fs41598-026-45893-4/MediaObjects/41598_2026_45893_MOESM1_ESM.pdf

The cluster number in the last column follows the grouping of rows in that table (clusters 1–6 in order). Session duration and practitioner age were not copied.

The article is published under a Creative Commons Attribution-NonCommercial-NoDerivatives 4.0 International licence (http://creativecommons.org/licenses/by-nc-nd/4.0/). Credit for these data belongs to the original authors. The file is provided for non-commercial verification of the published analysis.

The Levenshtein edit costs in `src/core.js` are the centroid distances published in Fig. 4C of the same article, and the reference values used for comparison are taken from its Fig. 6.
