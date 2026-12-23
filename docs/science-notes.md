# Science notes

What the app's numbers and claims rest on, checked on 22 December 2026 for version 1.1.0. Four AI reviewers (fertility, cycle statistics, behaviour research, women's health) read the sources below, mostly as web pages through a reading tool, some only as abstracts. No doctor has reviewed the app.

## Ovulation and pregnancy chance (`js/core/fertility.js`, `js/core/phases.js`)

- **Ovulation is 14 days before the next period:** day 15 of 28. In 28-day cycles the first half averages 15.4 days up to and including ovulation, and the second half 12.6 ([Bull 2019](https://pmc.ncbi.nlm.nih.gov/articles/PMC6710244)).
- **The day is a guess.** The second half varies by about 2.7 days between and within women ([Henry 2024](https://academic.oup.com/humrep/article/39/11/2565/7775370)), so the app spreads ovulation by her cycle spread combined with 3 days, up to 8.
- **Chance on each day around ovulation:** 10% five days before, 33% on the day (Wilcox 1995, abstract). The 5% for the day after is a safety margin: a later estimate is about 1% ([Colombo and Masarotto 2000](https://www.demographic-research.org/volumes/vol3/5/)).
- **Check on the result:** across a 28-day cycle the output is compared with chances measured by cycle day in women with regular cycles (Table 3 of [Stirnemann 2013](https://pmc.ncbi.nlm.nih.gov/articles/PMC4374046)). The highest real average for one act is about 10%, so "High" starts at 7%, "Medium" at 3% and "Low" at 1%.
- **Days she could be fertile:** every day the chance rounds to 3% or more, so the dates never disagree with today's figure. For a first 28-day cycle that is days 6 to 21, wider than days 8 to 19 in the CDC's [Standard Days Method](https://www.cdc.gov/contraception/hcp/usspr/standard-days-method.html). Only about 30% of women have their whole fertile window between days 10 and 17 ([Wilcox 2000](https://pmc.ncbi.nlm.nih.gov/articles/PMC27529)).
- **Once she's due,** the chance shows as unknown: 4 to 6% of women still waiting in week five were in their fertile window (Wilcox 2000).
- **Judgement calls:** the 3-day spread and the level cut-offs are fitted to those figures, not taken from a paper.

## Period predictions (`js/core/analysis.js`, `cycles.js`, `assessment.js`)

- **28-day start, leaning on it by 1 cycle:** medians are 28 to 29 days ([Apple study](https://pmc.ncbi.nlm.nih.gov/articles/PMC10226714/), [Clue](https://pmc.ncbi.nlm.nih.gov/articles/PMC8714275)). Other starting points changed the error by under 0.1 day.
- **Ranges aim to hold the true date about 8 times in 10.** In simulated women with regular cycles they do; with irregular cycles it is nearer 5 to 7 in 10, so the app never prints a figure.
- **Once she's late,** the next guess moves out by half the days she is late, up to 5, because the wait tends to be longer the later she is.
- **24 to 38 days is typical, and a period over 8 days is long:** FIGO definitions, from [a review](https://pmc.ncbi.nlm.nih.gov/articles/PMC10952771/).
- **A 1 or 2 day bleed within 3 weeks of the start of a longer period is not a new period,** and the log says so. In [one study](https://pmc.ncbi.nlm.nih.gov/articles/PMC3299419) of 250 women, 4.8% had bleeding mid-cycle, lasting 1 to 2 days.
- **Realistic accuracy:** about 2.5 to 3 days off on average in simulation, about 3.5 in [real Clue data](https://pmc.ncbi.nlm.nih.gov/articles/PMC8782440).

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
