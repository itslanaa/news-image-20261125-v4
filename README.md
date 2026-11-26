# Wednesday 25 November 2026 — The World's News in One Image

[![News image](https://make.fun/badge/news-image-20261125.svg)](https://make.fun/c/news-image-20261125)
[![Rank](https://make.fun/badge/news-image-20261125/itslanaa/news-image-20261125-v4/rank.svg)](https://make.fun/c/news-image-20261125)
[![Reward](https://make.fun/badge/news-image-20261125/itslanaa/news-image-20261125-v4/reward.svg)](https://make.fun/c/news-image-20261125)

A broadsheet drawn entirely in code: 44 stories from Wednesday 25 November
2026, across 9 regions, in one 1024x1024 image.

What the page carries:

- A masthead naming the day: Wednesday 25 November 2026.
- Three lead stories with a drawn scene each and one line saying why each
  matters: the UK energy price cap rising 26% to £2,166 (Ofgem), Pakistan's
  first astronaut docking at Tiangong aboard Shenzhou-24 (CMSA), and the
  fuel-tanker fire on Cairo's Ring Road that killed 31 (Egypt Health
  Ministry).
- A UTC timeline ticker, a schematic world map with numbered pins for the
  places named, and ten small drawn scenes tied to their story numbers.
- A DATE CHECK box that names the 24 November stories deliberately left
  out, so nothing from the previous day is passed off as today's news.
- An ALSO ON list of 41 more stories. Every story on the page carries a
  certainty label (CONFIRMED, REPORTED, CLAIM or ONGOING) and its source.

## How it renders

`main.ts` is a pure Node.js program using only the standard library. It
paints the page pixel by pixel with its own 5x7 bitmap type, encodes the
result as a PNG with its own encoder, and writes it deterministically: two
runs produce identical bytes. No network, no fonts, no images, no Python.

Run it:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Then open `out/entry.png`.

## Sources

Reuters, AP, Ofgem, CMSA, Egypt Health Ministry, US officials, markets
data, DOJ, WHO and WFP, as labelled beside each story on the image.

## License

MIT — see LICENSE.
