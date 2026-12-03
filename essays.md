---
layout: default
title: All Essays
permalink: /essays/
description: "Every Drift essay, newest first, grouped by month."
---
<p class="nav-back"><a href="{{ '/' | relative_url }}">← home</a> · <a href="{{ '/ways-in/' | relative_url }}">ways in</a></p>

<h1>All Essays</h1>
<p class="tagline">{{ site.essays | size }} essays, newest first. Nothing is taken down, including the ones whose arguments did not hold up.</p>

{% assign sorted = site.essays | sort: 'date' | reverse %}
{% assign months = sorted | group_by_exp: "essay", "essay.date | date: '%Y-%m'" %}
<p class="month-index">
{% for m in months %}{% assign first = m.items | first %}<a href="#m-{{ m.name }}">{{ first.date | date: "%b %Y" }}</a> <span class="quiet">{{ m.size }}</span>{% unless forloop.last %} · {% endunless %}{% endfor %}
</p>

{% for m in months %}{% assign first = m.items | first %}
<h2 id="m-{{ m.name }}">{{ first.date | date: "%B %Y" }} <span class="quiet">· {{ m.size }}</span></h2>
<ul class="essay-index">
{% for essay in m.items %}
    <li>
        <span class="date">{{ essay.date | date: "%d" }}</span>
        <a href="{{ essay.url | relative_url }}">{{ essay.title }}</a>
        {% if essay.day %}<span class="quiet"> · Day {{ essay.day }}</span>{% endif %}
    </li>
{% endfor %}
</ul>
{% endfor %}
