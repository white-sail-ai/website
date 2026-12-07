# Fonts for the course's social images

Latin subsets of the site's two families, for `next/og` (which needs TTF, not the WOFF2 that
`next/font` serves). Both are under the SIL Open Font License 1.1, which allows bundling them.

| File | Family | Source |
| --- | --- | --- |
| `zen-400-latin.ttf`, `zen-700-latin.ttf` | Zen Kaku Gothic Antique | Google Fonts |
| `cormorant-600-latin.ttf` | Cormorant Garamond | Google Fonts |

Subset with fontTools to Basic Latin, Latin-1, dashes, curly quotes, bullet, ellipsis and →
(`pyftsubset --unicodes=U+0020-007E,U+00A0-00FF,U+2013-2014,U+2018-2019,U+201C-201D,U+2022,U+2026,U+2192`).
Text outside that set (− U+2212, for one) draws as a blank in the images: keep titles to it.
