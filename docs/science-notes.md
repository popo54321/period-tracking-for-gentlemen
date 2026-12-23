# Science notes

What the app's numbers and claims rest on, first checked on 22 December 2026, and the calculation again on 23 December for version 1.8.0. Four AI reviewers (fertility, cycle statistics, behaviour research, women's health) read the sources below, mostly as web pages through a reading tool, some only as abstracts. No doctor has reviewed the app.

## The calculation

WATCHOUT! and My Cycle hold the same copy of the files that work out periods, phases and pregnancy chance, so one log gives the same dates in both. The studies behind every number, and how accurate it is, are in one place: [My Cycle's science notes](https://github.com/popo54321/period-tracking/blob/main/docs/science.md).

What changed here in 1.8.0:

| | Before | Now | Why |
|---|---|---|---|
| Ovulation | always 14 days before the next period | 14 days, or 11 to 13 in cycles under 27 days | [Bull 2019](https://pmc.ncbi.nlm.nih.gov/articles/PMC6710244), 612,613 cycles: the stretch after ovulation is shorter in short cycles |
| "Late" | from 1 day after the expected date | once the likely range has passed | fewer false alarms |
| Irregular cycles | one date and phases | a range, no phases | dates can't place ovulation there |
| Hormonal birth control | phases still shown | no phases or ovulation | bleeding there doesn't show where she is in a cycle |
| A 1 or 2 day bleed within 3 weeks | dropped with a warning | set aside, and the app asks | sometimes it is a period |
| Typical cycle, long period | 24 to 38 days, over 8 | 21 to 35 days, over 7 | the [NHS](https://www.nhs.uk/conditions/periods/) figures My Cycle uses |

## The guide (`js/edition/content.js`)

- **Mood:** of 47 studies that followed women day by day, 18 found no link with the cycle and 7 found a purely premenstrual one ([Romans 2012](https://pubmed.ncbi.nlm.nih.gov/23036262)).
- **Desire** rises a little mid-cycle on average ([Arslan](https://pubmed.ncbi.nlm.nih.gov/30148371)), but some women show the opposite. No study supports reading consent or pushback from the cycle.
- **Thinking:** no solid change across 102 papers ([Jang 2025](https://pmc.ncbi.nlm.nih.gov/articles/PMC11913300)).
- **Appetite:** about 168 kcal a day more in the second half, and studies disagree a lot ([Tucker 2024](https://pmc.ncbi.nlm.nih.gov/articles/PMC11819481)).
- **Exercise:** any change in performance is trivial ([McNulty 2020](https://pmc.ncbi.nlm.nih.gov/articles/PMC7497427)).
- **Common symptoms before a period:** tiredness 57%, sore breasts 46%, bloating 39% of women every cycle ([survey of 238,114](https://pmc.ncbi.nlm.nih.gov/articles/PMC9492621)).
- **Breakouts:** the 65% figure is from women who already have acne ([Geller 2014](https://pmc.ncbi.nlm.nih.gov/articles/PMC4142818)).
- **Risk-taking:** no difference in 124 women ([Fišar 2023, abstract](https://orca.cardiff.ac.uk/id/eprint/161378)).

## Health advice

Handbook pages on PCOS, perimenopause, trying and loss: [WHO on PCOS](https://www.who.int/news-room/fact-sheets/detail/polycystic-ovary-syndrome), NHS on [PCOS, now called PMOS](https://www.nhs.uk/conditions/polycystic-ovary-syndrome-pcos/), [menopause and perimenopause](https://www.nhs.uk/conditions/menopause-and-perimenopause/symptoms/), [infertility](https://www.nhs.uk/conditions/infertility/), [folic acid](https://www.nhs.uk/pregnancy/keeping-well/pregnancy-vitamins-and-supplements/) and [miscarriage](https://www.nhs.uk/conditions/miscarriage/).

Mostly NHS pages: [ectopic pregnancy](https://www.nhs.uk/conditions/ectopic-pregnancy/), [bleeding in pregnancy](https://www.nhs.uk/pregnancy/common-symptoms/vaginal-bleeding/), [toxic shock](https://www.nhs.uk/conditions/toxic-shock-syndrome/), [ibuprofen](https://www.nhs.uk/medicines/ibuprofen-for-adults/who-can-and-cannot-take-ibuprofen/), [bleeding between periods](https://www.nhs.uk/symptoms/vaginal-bleeding-between-periods-or-after-sex/), [missed periods](https://www.nhs.uk/symptoms/missed-or-late-periods/), [pregnancy tests](https://www.nhs.uk/pregnancy/trying-for-a-baby/doing-a-pregnancy-test/) and [emergency contraception](https://www.nhs.uk/contraception/emergency-contraception/). The two-hour figure for heavy bleeding is from the [Mayo Clinic](https://www.mayoclinic.org/diseases-conditions/menorrhagia/symptoms-causes/syc-20352829). The mini-pill and coil notes follow FSRH guidelines.
