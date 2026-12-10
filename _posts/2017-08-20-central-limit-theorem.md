---
layout: post
title: "The Central Limit Theorem: Why Averages Look Like Bells"
date: 2017-08-20
description: Start from any lopsided shape, average a few values, repeat, and a bell curve appears. Watch it happen, and see why it powers polls and A/B tests.
tags: statistics
thumbnail: assets/img/posts/clt.svg
---

<link rel="stylesheet" href="{{ '/assets/css/post-widgets.css' | relative_url }}">

Take something random, like how long you wait for a bus. The waits are lopsided: mostly short, sometimes long. Now average 10 waits, and do that again and again. Those **averages** form a neat, symmetric bell curve.

That's the central limit theorem: **averages of random things pile up into a bell shape, whatever shape you started with.**

## Watch it happen

Pick a starting shape. Press _Draw 1_ to see one sample: a few values are picked from the top chart, and their average drops into the bottom one. Then press _Draw 1,000_.

<div class="pw" data-pw="clt"></div>

Things to try:

- **Values per average = 1:** you're not averaging, so the bottom just copies the top.
- **Raise it to 4, 10, 30:** every shape, even _Two humps_ and _Rare big values_, turns into a bell.
- **Watch the width:** the bell gets narrower as you average more values.

## Two rules worth remembering

The bell is centered on the **true average** of the starting shape, and its width shrinks with the square root of how many values you average:

$$
\text{spread of averages} = \frac{\text{spread of one value}}{\sqrt{n}}
$$

So **4× the data halves the noise**, and 100× the data cuts it to a tenth. Precision gets expensive fast.

## Why it matters

You almost never know the shape of your data. The central limit theorem says you don't need to, as long as you look at **averages**:

- **Polls.** Each answer is yes or no, nothing like a bell. The share of "yes" across 1,000 people is an average, so it follows a bell, which is where the "±3%" margin of error comes from.
- **A/B tests.** Revenue per visitor is wildly lopsided (most spend nothing). The _average_ revenue per group is still bell-shaped, so you can tell whether a difference is real or noise.
- **Measurement.** Averaging repeated measurements cancels out random error by the √n rule.

## When it doesn't work

- **The values must not depend on each other.** Averaging the temperature of 30 consecutive minutes is closer to one measurement than to 30.
- **Extreme values must be rare enough.** If a single value can be so huge that it dominates any average (some kinds of wealth or disaster losses), the averages never settle into a bell.
- **Small n with very lopsided data needs more values.** Try _Rare big values_ with 4 values per average: still bumpy. With 30 it's a bell.

## Further reading

- Seeing Theory, [Probability distributions and the central limit theorem](https://seeing-theory.brown.edu/probability-distributions/index.html), interactive.
- 3Blue1Brown, [But what is the Central Limit Theorem?](https://www.youtube.com/watch?v=zeJD6dqJ5lo)

<script src="{{ '/assets/js/posts/clt.js' | relative_url }}" defer></script>
