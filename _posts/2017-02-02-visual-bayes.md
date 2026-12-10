---
layout: post
title: Visual Explanation of Bayes Rule
date: 2017-02-02
description: A positive test, a 1% base rate, and why the answer is 7.8% and not 80%. See Bayes rule as counting, as area, and as odds you can update.
tags: statistics ml
thumbnail: assets/img/posts/bayes.svg
toc:
  sidebar: left
---

<link rel="stylesheet" href="{{ '/assets/css/post-widgets.css' | relative_url }}">

Bayes rule answers one question: **how much should evidence change what I believe?** Intuition gets it badly wrong. Three pictures fix that.

## The puzzle

- **1%** of women screened have breast cancer.
- With cancer, the mammogram is positive **80%** of the time.
- Without it, it's _still_ positive **9.6%** of the time.

A test comes back positive. How likely is cancer?

<div class="pw" data-pw="bayes-quiz"></div>

## 1. Count people

Take **1,000 women**: 10 have cancer and the test catches 8. But 9.6% of the 990 healthy women, about 95, get a false alarm. So only **8 of the 103 positives** have cancer: **7.8%**.

<div class="pw" data-pw="bayes-explorer"></div>

Healthy women outnumber sick ones 99 to 1, so even a small false-alarm rate swamps the true cases. Raise _women who have cancer_ to 10% and the same test becomes far more trustworthy: the **prior** matters as much as the test.

## 2. Probability is area

Everyone is a square of area 1, split into a 1% cancer column and a 99% healthy column, then by test result. Each area is a probability. Press the button:

<div class="pw" data-pw="bayes-square"></div>

A positive result rules out every negative region. What's left becomes the new "everyone", and the answer is pink's share of it:

$$
\begin{aligned}
P(C \mid +) &= \frac{\color{#c42bbd}{\textrm{pink}}}{\color{#c42bbd}{\textrm{pink}} + \color{#e8890c}{\textrm{orange}}} \\
&= \frac{0.008}{0.008 + 0.095} \approx 7.8\%
\end{aligned}
$$

**Conditioning = throw away what the evidence rules out, then re-measure.**

## 3. The formula

Write pink as width × height and the new square as all positive tests, and you have Bayes rule:

$$
P(C \mid +) = \frac{P(+ \mid C)\, P(C)}{P(+)}
$$

| Term       | In the square            | Here  |
| ---------- | ------------------------ | ----- |
| Prior      | width of the pink column | 1%    |
| Likelihood | height of pink           | 80%   |
| Evidence   | size of the new square   | 10.3% |
| Posterior  | pink's share of it       | 7.8%  |

The 80% guess reads the likelihood $$P(+ \mid C)$$ as the posterior $$P(C \mid +)$$. Those are different questions, and confusing them has names: **base rate neglect**, and in court, the **prosecutor's fallacy**.

## 4. The fast way: odds

In odds, Bayes rule is one multiplication by the **likelihood ratio**, how much more likely the evidence is if she has cancer:

$$
\begin{aligned}
\textrm{posterior odds} &= \textrm{prior odds} \times \frac{P(+ \mid C)}{P(+ \mid \lnot C)} \\
&= 1 : 99 \times \frac{0.8}{0.096} \\
&\approx 1 : 11.9 \;\Rightarrow\; 7.8\%
\end{aligned}
$$

And a second positive test? Today’s posterior is tomorrow’s prior: multiply by 0.8 / 0.096 ≈ 8.33 again.

<div class="pw" data-pw="bayes-update"></div>

Two positives give 41%, three give 85%. Each result moves the odds by a fixed factor. _(Assumes the tests' errors are independent, which a repeat of the same test often isn't.)_

## Takeaways

- $$P(+ \mid C) \ne P(C \mid +)$$. Always ask for the base rate.
- Rare condition + good test = mostly false alarms.
- Think in counts: "8 of 103" is hard to get wrong.
- With odds, every piece of evidence is a multiplication.

## Further reading

- 3Blue1Brown, [Bayes theorem, the geometry of changing beliefs](https://www.3blue1brown.com/lessons/bayes-theorem).
- Seeing Theory, [Bayesian inference](https://seeing-theory.brown.edu/bayesian-inference/index.html).
- Eliezer Yudkowsky, [An Intuitive Explanation of Bayes' Theorem](https://www.yudkowsky.net/rational/bayes), the source of these numbers.
- G. Gigerenzer and U. Hoffrage, [How to improve Bayesian reasoning without instruction: frequency formats](https://doi.org/10.1037/0033-295X.102.4.684), 1995.

<script src="{{ '/assets/js/posts/bayes-explorer.js' | relative_url }}" defer></script>
<script src="{{ '/assets/js/posts/bayes-geometry.js' | relative_url }}" defer></script>
