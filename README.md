# RAPP1003 Statistics Tutor

A practice tutor for **RAPP1003 Fundamentals of Statistical Analysis** (Independent Study delivery).
For each course module, the tutor generates fresh practice questions with randomized data. Students submit their answers and get immediate feedback on each part, then a full worked solution.

It is a static web app (HTML, CSS and plain JavaScript). It needs no server, no accounts and no build step, and it runs in any modern browser on a computer or phone.

## What students do

1. Choose a module (1–13).
2. Work the question by hand, in Excel or in SPSS. A **Hint** button gives the formula or Excel function.
3. **Check each answer as they go.** Every part has its own **Check** button (pressing Enter also works), so students get feedback before moving on. **Check all answers** checks every part at once.
   - The feedback names common mistakes, such as dividing by *n* instead of *n − 1*, using a one-tailed critical value for a two-tailed test, an area above instead of below, assuming replacement, or forgetting C(*n*, *k*).
   - A wrong answer is **not** given away: the student gets one more try at that part. After the second wrong try the correct answer is shown. Two-option choices, such as Reject / Fail to reject, get one try.
   - **Show solution** reveals all answers and the step-by-step worked solution at any time. It opens automatically once every part is finished.
4. Choose **New question** to practise again with new numbers.

Progress (first-try accuracy per part, per module) is saved only in the student's own browser (`localStorage`). Nothing is sent anywhere.

## Modules and question types

| # | Module | Questions |
|---|---|---|
| 1 | Frequency Distributions | Frequency, relative and cumulative frequency; levels of measurement; choosing a chart |
| 2 | Measures of Central Tendency | Mean, median, mode; adding or removing a value from a mean |
| 3 | Measures of Data Dispersion | Range, population and sample variance and SD, with a worked deviation table |
| 4 | Standardized Scores | z-scores, raw scores from z, T-scores, comparing scores across tests |
| 5 | The Standard Normal Curve | Percentile ranks, area between two scores, score at a percentile |
| 6 | Correlation and Simple Regression | Pearson *r*, interpretation, slope, intercept, prediction |
| 7 | Probability Theory | Two-outcome (binary) events only: drawing without replacement, independent trials, the binomial distribution (exact, cumulative, mean and SD), sensitivity/specificity from a 2×2 table |
| 8 | Introduction to SPSS | Concept questions on Variable/Data View, value labels, Compute, Frequencies, missing values |
| 9 | Hypothesis Testing and Chi-Square | One-way and two-way χ², and the logic of hypothesis testing (Type I/II errors, α, falsification) |
| 10 | Hypothesis Testing with Sample Means | CLT, standard error, one- and two-tailed z-tests |
| 11 | t-test: Single Mean and Paired Means | One-sample and dependent-means t-tests |
| 12 | t-test: Two Independent Samples | Pooled-variance independent t-test; choosing the right test |
| 13 | Review | Random mix from Modules 1–12 |

The z, t and χ² critical values and areas are computed in the browser. They match the printed course tables, and the test suite checks this.

## Publishing it for students (GitHub Pages)

1. On GitHub, open the repository's **Settings → Pages**.
2. Under **Build and deployment**, choose **Deploy from a branch**, set the branch to `main` and the folder to `/ (root)`, then click **Save**.
3. After a minute, the tutor is live at `https://richardactonrinaldo.github.io/RAPP1003_Statistics_Tutor/`. Post that link on Blackboard.

You can link straight to a module, for example `…/RAPP1003_Statistics_Tutor/#module-9`.

To run it locally, open `index.html` in a browser.

## Project layout

```
index.html        page structure
css/style.css     styles (responsive, accessible focus states)
js/stats.js       statistics functions: descriptive stats, normal / t / chi-square distributions
js/modules.js     module list, question generators, marking and feedback
js/app.js         user interface and progress tracking
test/run-tests.js checks distribution values against the printed tables and runs every generator many times
```

## Adding or changing questions

Each module in `js/modules.js` has a list of generator functions. A generator returns:

```js
{
  title: 'Short heading',
  context: '<p>Scenario and data (HTML)</p>',
  parts: [
    { label: 'Sample mean', type: 'num', answer: 12.345, tol: 0.01,
      mistakes: [{ value: 11.2, msg: 'Feedback shown if the student enters this common wrong value.' }] },
    { label: 'Decision', type: 'mc', options: ['Reject H₀', 'Fail to reject H₀'], answer: 0 },
  ],
  hint: 'Formula or approach',
  solution: ['Step 1 (HTML)', 'Step 2', '…'],
}
```

Numeric answers are accepted within `tol`. The default is the larger of 0.01 and 1% of the answer, which allows for reasonable rounding. Add a new function to a module's `gens` array, then run the tests.

## Tests

```bash
npm test    # or: node test/run-tests.js
```

The tests check the distribution functions against printed table values. They also generate several thousand questions to confirm that each one is well formed and that its own answers, rounded the way a student would round them, are marked correct. The tests run automatically on every push (GitHub Actions).
