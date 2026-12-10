---
layout: post
title: Command Line Tips and Tricks
date: 2016-06-23
description: Shortcuts, wildcards, pipelines and cron, with a wildcard playground, a pipeline you can step through and a cron translator.
tags: terminal
thumbnail: assets/img/posts/command-line.svg
toc:
  sidebar: left
---

<link rel="stylesheet" href="{{ '/assets/css/post-widgets.css' | relative_url }}">

The shell tricks I use every day. They work in bash and zsh on Linux and macOS; GNU-only ones are marked.

<div class="pw pw-term" data-pw="terminal"></div>

## Keyboard shortcuts

| Keys                         | Does                                           |
| ---------------------------- | ---------------------------------------------- |
| <kbd>Ctrl</kbd>+<kbd>r</kbd> | Search history (press again for older matches) |
| <kbd>Ctrl</kbd>+<kbd>g</kbd> | Cancel the search                              |
| <kbd>Ctrl</kbd>+<kbd>u</kbd> | Delete everything before the cursor            |
| <kbd>Ctrl</kbd>+<kbd>w</kbd> | Delete the word before the cursor              |
| <kbd>Ctrl</kbd>+<kbd>l</kbd> | Clear the screen                               |
| <kbd>Tab</kbd>               | Complete a command or path                     |

Prefer vi keys? Add `set -o vi` to your `.bashrc`.

```shell
cd -        # back to the previous directory
sudo !!     # re-run the last command as root
history | grep mysql
```

## Wildcards

<div class="pw" data-pw="glob"></div>

## Brace expansion

The shell expands braces **before** the command runs:

```shell
mkdir -p work/{d1,d2}/{src,bin,bak}   # 6 directories in one go
mv notes.{txt,md}                     # = mv notes.txt notes.md
echo mv notes.{txt,md}                # preview any expansion with echo
```

## Finding files

```shell
find . -name workspace                       # by name
find . -type f -mtime 0 -iname "*.mp3"       # files changed in the last 24 h, any-case name
find . -mmin -10                             # changed in the last 10 minutes
find . -name "*.txt" -print0 | xargs -0 grep -l linux   # .txt files containing "linux"
find . -type f | wc -l                       # count files
```

Quote patterns (`"*.mp3"`) so `find` sees them, not the shell.

## Pipelines

Small commands snap together with `|`. Here's a classic for killing processes by name:

<div class="pw" data-pw="pipe"></div>

The one-word version is `pkill -f mypattern`. To free a port: `lsof -t -i :4000 | xargs kill`.

Chain commands by exit status:

| Operator                      | Runs `b`           |
| ----------------------------- | ------------------ |
| `a ; b`                       | always             |
| `a && b`                      | only if `a` works  |
| <code>a &#124;&#124; b</code> | only if `a` failed |

```shell
mkdir -p out && tar -xvf ~/archive.tar -C out
```

## Scheduling with cron

`crontab -e` edits your schedule, `crontab -l` lists it, and `crontab -r` **deletes all of it**.

<div class="pw" data-pw="cron"></div>

## Archives, disk and permissions

```shell
tar -czvf backup.tar.gz dir1 dir2    # create (z = gzip)
tar -xvf backup.tar.gz               # extract
df -h                                # free space per disk
du -sh * | sort -h | tail            # biggest things here
chmod +x script.sh                   # make executable
alias la="ls -al"                    # shortcuts for long commands
```

## Remote machines

```shell
ssh -p 2222 user@host                       # non-default port
scp file user@host:~/                       # local → remote
scp user@host:~/file .                      # remote → local
scp user1@host1:~/f user2@host2:~/          # remote → remote
```

Newer OpenSSH routes remote → remote copies through your machine; add `-R` to copy directly.

## Odds and ends

```shell
seq 20 | shuf       # random order, e.g. for presentations (GNU)
whatis chmod        # one-line description
whereis ls          # binary and man page locations
```

<script src="{{ '/assets/js/posts/terminal-demo.js' | relative_url }}" defer></script>
<script src="{{ '/assets/js/posts/cli-widgets.js' | relative_url }}" defer></script>
