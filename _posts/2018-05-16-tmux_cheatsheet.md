---
layout: post
title: tmux Cheatsheet
date: 2018-05-16
description: Sessions, windows and panes in one page, plus a pretend tmux you can drive with the real keys.
tags: terminal
thumbnail: assets/img/posts/tmux.svg
---

<link rel="stylesheet" href="{{ '/assets/css/post-widgets.css' | relative_url }}">

tmux keeps terminals alive. A **session** holds **windows** (tabs), each split into **panes**. Detach, close the laptop, attach later: everything is still running.

Every shortcut starts with the **prefix** <kbd>Ctrl</kbd>+<kbd>b</kbd> (`C-b`): press it, release, then press the key. Try it:

<div class="pw" data-pw="tmux"></div>

## Sessions

```shell
tmux new -s work          # new named session
tmux ls                   # list sessions
tmux attach -t work       # attach again
tmux rename-session -t work api
```

<kbd>C-b</kbd> <kbd>d</kbd> detaches. <kbd>C-b</kbd> <kbd>s</kbd> lists sessions to switch between.

## Panes

| Keys                                                            | Action                         |
| --------------------------------------------------------------- | ------------------------------ |
| <kbd>C-b</kbd> <kbd>%</kbd>                                     | Split left / right             |
| <kbd>C-b</kbd> <kbd>"</kbd>                                     | Split top / bottom             |
| <kbd>C-b</kbd> <kbd>←</kbd><kbd>↑</kbd><kbd>→</kbd><kbd>↓</kbd> | Move between panes             |
| <kbd>C-b</kbd> <kbd>z</kbd>                                     | Zoom pane (toggle)             |
| <kbd>C-b</kbd> <kbd>x</kbd>                                     | Close pane (asks first)        |
| <kbd>C-b</kbd> <kbd>[</kbd>                                     | Scroll / copy mode (`q` quits) |

## Windows

| Keys                                       | Action          |
| ------------------------------------------ | --------------- |
| <kbd>C-b</kbd> <kbd>c</kbd>                | New window      |
| <kbd>C-b</kbd> <kbd>n</kbd> / <kbd>p</kbd> | Next / previous |
| <kbd>C-b</kbd> <kbd>0</kbd>…<kbd>9</kbd>   | Jump by number  |
| <kbd>C-b</kbd> <kbd>,</kbd>                | Rename window   |

Lost? <kbd>C-b</kbd> <kbd>?</kbd> lists every binding.

<script src="{{ '/assets/js/posts/tmux-playground.js' | relative_url }}" defer></script>
