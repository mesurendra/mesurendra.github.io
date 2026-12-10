---
layout: about
title: About
permalink: /

profile:
  align: right
  image: prof_pic.jpg
  image_circular: false # crops the image to make it circular

selected_papers: false # includes a list of papers marked as "selected={true}"
social: true # includes social icons at the bottom of the page

announcements:
  enabled: false # includes a list of news items

latest_posts:
  enabled: false
---

I am Surendra Sedhai, senior machine learning engineer/data scientist at Rokt. I received my Ph.D. in Computer Science at Nanyang Technological University (NTU), Singapore and supervised by [Aixin Sun](https://www.ntu.edu.sg/home/axsun/).

I am passionate about large-scale machine learning algorithms, recommender systems and neural architectures for deep learning.

<script>
  // al_folio_core hides the navbar name on the home page; add it back so every tab shows it.
  (function () {
    var bar = document.querySelector("#navbar .container");
    if (!bar || bar.querySelector(".navbar-brand")) return;
    var a = document.createElement("a");
    a.className = "navbar-brand title font-weight-lighter";
    a.href = "{{ '/' | relative_url }}";
    a.innerHTML = '<span class="font-weight-bold">{{ site.first_name }}</span> {{ site.last_name }}';
    bar.insertBefore(a, bar.firstChild);
  })();
</script>
