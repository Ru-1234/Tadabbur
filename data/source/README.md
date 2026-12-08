# Source data

## quran-morphology.txt

Word-by-word morphology for all 77,429 words of the Quran: segments, part of speech,
root, lemma, verb form and grammatical features.

- **Origin:** [Quranic Arabic Corpus](https://corpus.quran.com) morphology v0.4 by Kais Dukes et al.,
  University of Leeds. Licensed under the GNU General Public License. The QAC asks that the data
  is used for non-commercial purposes and cited.
- **This copy:** the community-corrected fork at
  [mustafa0x/quran-morphology](https://github.com/mustafa0x/quran-morphology), which converts
  Buckwalter transliteration to Arabic script and fixes a number of roots and lemmas.
  See that repository's README for the list of changes.
- **Accuracy:** the QAC FAQ describes the morphology as human-reviewed, estimated 99% accurate,
  and still undergoing correction. Tadabbur shows this caveat next to every morphology fact.

Format: one line per segment, tab-separated:
`surah:verse:word:segment`, Arabic form, tag (`N`, `V` or `P`), `|`-separated features
(`ROOT:`, `LEM:`, `VF:`, `PREF`, `SUFF`, case, person/gender/number, ...).

`npm run data` (also run before `dev` and `build`) turns this file into the JSON indexes in
`generated/`, which are git-ignored.

Quran text, translations and word glosses are **not** stored in this repository: the Quran
Foundation's developer terms do not allow redistributing their content, so the app fetches it
at runtime.
