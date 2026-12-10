---
layout: post
title: "Simpson's Paradox: Better in Every Group, Worse Overall"
date: 2017-07-15
description: A treatment that wins for small kidney stones and for large ones, yet loses overall. See why with a seesaw you can tip.
tags: statistics
thumbnail: assets/img/posts/simpson.svg
---

<link rel="stylesheet" href="{{ '/assets/css/post-widgets.css' | relative_url }}">

Can a treatment be better for every kind of patient and still look worse overall? Yes. It happened in a real study.

## The puzzle

Doctors compared two kidney stone treatments, 350 patients each ([Charig et al., 1986](https://doi.org/10.1136/bmj.292.6524.879)):

| Success rate     | Treatment A          | Treatment B          |
| ---------------- | -------------------- | -------------------- |
| Small stones     | **93%** (81 of 87)   | 87% (234 of 270)     |
| Large stones     | **73%** (192 of 263) | 69% (55 of 80)       |
| **All patients** | 78% (273 of 350)     | **83%** (289 of 350) |

A wins for small stones. A wins for large stones. **B wins overall.** No mistake in the numbers.

## Why it happens

Look at who got what. Large stones are harder to treat, and **A got most of the large stones** (263 of 350); B got mostly easy, small ones.

An overall rate is just an average of the group rates, weighted by how many patients are in each group. Picture each treatment as a seesaw: the overall rate sits at the balance point between its two groups.

<div class="pw" data-pw="simpson"></div>

A's balance point is dragged toward its large-stone rate, because that's where most of its patients are. B's sits near its small-stone rate. So B's overall number looks better, even though B is worse in both groups.

Press _Give both the same mix_. With the same share of hard cases, A wins overall too. The paradox was never about the treatments; **it was about who got them**.

## It shows up in trends too

The same thing can reverse a trend. Here, more exercise seems to go with higher cholesterol, until you split people by age:

<div class="pw" data-pw="simpson-trend"></div>

Older people exercise more _and_ have higher cholesterol. Within each age group, more exercise goes with lower cholesterol. Age was hiding behind both.

## How not to be fooled

- **Ask how the groups were formed.** If one side got the harder cases, overall numbers mislead.
- **Compare like with like.** Split by the thing that affects both (stone size, age), then compare within each group.
- **But don't split blindly.** Split by things that existed _before_ the choice, like stone size or age. If the treatment itself causes the split (say, a side effect), splitting by it can mislead in the other direction.

A famous case: in 1973, UC Berkeley's graduate school admitted men at a higher overall rate than women, but most departments admitted women at similar or higher rates. Women had mostly applied to the departments that were hardest to get into.

<script src="{{ '/assets/js/posts/simpson.js' | relative_url }}" defer></script>
