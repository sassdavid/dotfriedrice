# shellcheck shell=bash

# Load colors so we can access $fg and more.
autoload -U colors && colors

# Disable CTRL-s from freezing your terminal's output.
stty stop undef

# Enable comments when working in an interactive shell.
setopt interactive_comments

# Prompt, until oh-my-posh takes over at the end of this file. It stays when
# oh-my-posh isn't installed.
#
# Using single quotes around the PROMPT is very important, otherwise
# the git branch will always be empty. Using single quotes delays the
# evaluation of the prompt. Also PROMPT is an alias to PS1.
git_prompt() {
  local branch
  branch="$(git symbolic-ref HEAD 2>/dev/null | cut -d'/' -f3-)"
  local branch_truncated="${branch:0:30}"
  if ((${#branch} > ${#branch_truncated})); then
    branch="${branch_truncated}..."
  fi

  [ -n "${branch}" ] && echo " (${branch})"
}
setopt PROMPT_SUBST
# shellcheck disable=SC2016
PROMPT='%B%{$fg[green]%}%n@%{$fg[green]%}%M %{$fg[blue]%}%~%{$fg[yellow]%}$(git_prompt)%{$reset_color%} %(?.$.%{$fg[red]%}$)%b '
export PROMPT

# History settings.
export HISTFILE="${DOTFRIEDRICE_PATH}/.config/zsh/.zsh_history"
export HISTSIZE=50000          # History lines stored in memory.
export SAVEHIST=50000          # History lines stored on disk.
setopt EXTENDED_HISTORY        # Save history with timestamps.
setopt INC_APPEND_HISTORY_TIME # Immediately append commands and track duration.
setopt HIST_IGNORE_ALL_DUPS    # Never add duplicate entries.
setopt HIST_IGNORE_SPACE       # Ignore commands that start with a space.
setopt HIST_REDUCE_BLANKS      # Remove unnecessary blank lines.

# Use modern completion system. Other than enabling globdots for showing
# hidden files, these ares values in the default generated zsh config.
#
# compinit has to run before `mise activate`: when compdef isn't defined yet,
# mise's activation runs a `compinit -i` of its own, and two compinit runs with
# different fpaths rebuild .zcompdump on every shell start.
# https://mise.jdx.dev/dev-tools/packslip-resources.html

# `brew shellenv` exports FPATH, so nested shells (tmux, editors) inherit
# duplicate entries. compinit counts the files of a duplicated directory twice,
# the dump records them once, and that mismatch also rebuilds .zcompdump on
# every shell start.
typeset -U fpath

# When two files complete the same command, the one earlier in fpath wins:
#   - Completions cached by _dfr_comp (further down) come first so they can
#     take over a wrong one, e.g. zsh's own _du also claims gdu.
#   - zsh-completions comes last so it only fills in commands that nothing
#     else completes, it's installed by dfr-update-zsh-plugins.
ZSH_COMPLETIONS_CACHE="${XDG_CACHE_HOME}/zsh/completions"
[[ -d "${ZSH_COMPLETIONS_CACHE}" ]] || mkdir -p "${ZSH_COMPLETIONS_CACHE}"
fpath=(
  "${ZSH_COMPLETIONS_CACHE}"
  "${fpath[@]}"
  "${XDG_DATA_HOME}/zsh/completions"
  "${XDG_DATA_HOME}/zsh-completions/src"
)

autoload -Uz compinit && compinit -d "${XDG_CACHE_HOME}/zsh/zcompdump-${ZSH_VERSION}"
_comp_options+=(globdots)

autoload -U +X bashcompinit && bashcompinit

# fzf-tab draws the completion menu, so zsh's own menu stays off and group
# descriptions avoid escape sequences, both as the fzf-tab README configures.
zstyle ":completion:*" menu no
zstyle ":completion:*" auto-description "specify: %d"
zstyle ":completion:*" completer _expand _complete _correct _approximate
zstyle ":completion:*:descriptions" format "[%d]"
zstyle ":completion:*" group-name ""

# dircolors is a GNU utility that's not on macOS by default. With this not
# being used on macOS it means zsh's complete menu won't have colors.
command -v dircolors >/dev/null 2>&1 && eval "$(dircolors -b)"

# Color file names in completion lists from LS_COLORS like the fzf-tab README
# does, or fall back to zsh's default colors. LS_COLORS isn't faked on macOS
# on purpose: eza lets LS_COLORS override the theme.yml of the current theme.
if [[ -n "${LS_COLORS:-}" ]]; then
  # zsh syntax: split on ":" into one style value per entry, quoting it would
  # join them back into one.
  # shellcheck disable=SC2086,SC2296
  zstyle ":completion:*" list-colors ${(s.:.)LS_COLORS}
else
  zstyle ":completion:*" list-colors ""
fi
zstyle ":completion:*" list-prompt %SAt %p: Hit TAB for more, or the character to insert%s
zstyle ":completion:*" matcher-list "" "m:{a-z}={A-Z}" "m:{a-zA-Z}={A-Za-z}" "r:|[._-]=* r:|=* l:|=*"
zstyle ':completion:*' select-prompt %SScrolling active: current selection at %p%s
zstyle ":completion:*" use-compctl false
zstyle ":completion:*" verbose true

# Enable mise to manage various programming runtime versions. Activation puts
# the tools on PATH right away, so nothing below needs a separate hook-env.
SHELL_NAME=${ZSH_VERSION:+zsh}${BASH_VERSION:+bash}

if type "${HOME}/.local/bin/mise" &>/dev/null; then
  if [[ -t 0 ]]; then
    eval "$("${HOME}/.local/bin/mise" activate "$SHELL_NAME")"
  else
    eval "$("${HOME}/.local/bin/mise" activate "$SHELL_NAME" --shims)"
  fi
fi

# Use Vim key binds.
bindkey -v
export KEYTIMEOUT=10 # Wait 0.1s after ESC instead of 0.4s.
bindkey "^p" history-search-backward
bindkey "^n" history-search-forward
bindkey "^[OA" history-search-backward
bindkey "^[OB" history-search-forward
bindkey "^[[A" history-search-backward
bindkey "^[[B" history-search-forward

# Ensure home / end keys continue to work.
bindkey "\e[1~" beginning-of-line
bindkey "\e[H" beginning-of-line
bindkey "\e[7~" beginning-of-line
bindkey "\e[4~" end-of-line
bindkey "\e[F" end-of-line
bindkey "\e[8~" end-of-line
bindkey "\e[3~" delete-char

# Allows your gpg passphrase prompt to spawn (useful for signing commits).
GPG_TTY="$(tty)"
export GPG_TTY

# zsh-vi-mode-plugin sets a few key binds such as CTRL+r/p/n which may conflict
# with other binds. This ensures fzf and our binds always win. If you choose
# to remove this zsh plugin then each array item can exist normally in zshrc.
#zvm_after_init_commands+=(
#  ". <(fzf --zsh)"
#  "bindkey '^p' history-search-backward"
#  "bindkey '^n' history-search-forward"
#  "bindkey '^[OA' history-search-backward"
#  "bindkey '^[OB' history-search-forward"
#  "bindkey '^[[A' history-search-backward"
#  "bindkey '^[[B' history-search-forward"
#)
# Cache the script a tool prints to set itself up, so starting a shell doesn't
# run the tool. It's regenerated when the tool, its arguments or zoxide's
# settings change.
#
#   _dfr_init <command> <args that print the script>
zmodload -F zsh/stat b:zstat
_dfr_init() {
  local bin="${commands[${1}]:-}" file="${XDG_CACHE_HOME}/zsh/init/${1}.zsh"
  local stamp="" first="" script=""
  local -A info=()

  [[ -n "${bin}" ]] || return 0

  # Shells without a terminal find mise's shims, which all are the mise binary.
  if [[ "${bin:A:t}" == "mise" ]]; then
    eval "$("${bin}" "${@:2}")"
    return
  fi

  zstat -H info -- "${bin}" 2>/dev/null
  stamp="# ${bin:A}:${info[mtime]}:${info[size]}:${*}:${_ZO_ECHO:-}:${_ZO_RESOLVE_SYMLINKS:-}"
  [[ -r "${file}" ]] && IFS= read -r first <"${file}"
  if [[ "${first}" == "${stamp}" ]]; then
    # shellcheck disable=SC1090
    . "${file}"
    return
  fi

  script="$("${bin}" "${@:2}")" && [[ -n "${script}" ]] || return 0
  {
    command mkdir -p -- "${file:h}" &&
      print -r -- "${stamp}"$'\n'"${script}" >|"${file}.$$" &&
      command mv -f -- "${file}.$$" "${file}"
  } 2>/dev/null
  eval "${script}"
}

# Set up fzf.
_dfr_init fzf --zsh

# Configure fzf.
# shellcheck disable=SC1091
. "${XDG_CONFIG_HOME}/fzf/config.sh"

# zsh-autosuggestions settings.
export ZSH_AUTOSUGGEST_BUFFER_MAX_SIZE=20
export ZSH_AUTOSUGGEST_MANUAL_REBIND=1 # Bind widgets once, not on every prompt.

# Load / source zsh plugins. fzf-tab has to load after compinit but before
# plugins that wrap widgets such as fast-syntax-highlighting and
# zsh-autosuggestions (fzf-tab README).
# shellcheck disable=SC1091
. "${XDG_DATA_HOME}/fzf-tab/fzf-tab.plugin.zsh"
# shellcheck disable=SC1091
. "${XDG_DATA_HOME}/fast-syntax-highlighting/fast-syntax-highlighting.plugin.zsh"
# shellcheck disable=SC1091
. "${XDG_DATA_HOME}/zsh-autosuggestions/zsh-autosuggestions.zsh"
# shellcheck disable=SC1091
#. "${XDG_DATA_HOME}/zsh-vi-mode/zsh-vi-mode.plugin.zsh"

# Ensure colors match by using FZF_DEFAULT_OPTS.
zstyle ":fzf-tab:*" use-fzf-default-opts yes

# Preview directory contents when tab completing cd, eza is installed on every
# platform and follows the current theme.
zstyle ":fzf-tab:complete:cd:*" fzf-preview "eza -1 --color=always \${realpath}"

# Load aliases if they exist.
# shellcheck disable=SC1091
[ -f "${XDG_CONFIG_HOME}/zsh/.aliases" ] && . "${XDG_CONFIG_HOME}/zsh/.aliases"

# Load local settings if they exist.
# shellcheck disable=SC1091
[ -f "${XDG_CONFIG_HOME}/zsh/.zshrc.local" ] && . "${XDG_CONFIG_HOME}/zsh/.zshrc.local"
# shellcheck disable=SC1091
if [ -f "${XDG_CONFIG_HOME}/zsh/.aliases.local" ]; then . "${XDG_CONFIG_HOME}/zsh/.aliases.local"; fi

# Tool completions.
#
# mise registers a completion stub for the tools of its packslip backend (aube,
# fnox, hk, usage) and, with experimental on, for registry tools that declare a
# completion command. A stub replaces the script cached here and asks mise for
# the script on every <Tab>, so each tool below that mise would complete is
# turned off in mise with `<command> = false` under [completions] in
# _mise/config.toml (Debian-only tools in _mise/config.debian.toml). The
# packslip tools stay with mise, except arbitre, which mise doesn't complete.
# After a mise upgrade, list what it registers:
#   mise hook-env -s zsh --force | grep '^#compdef'
#
# The rest print a completion script. Sourcing each one on every start cost
# ~430ms for 13 tools, so _dfr_comp caches the scripts in ZSH_COMPLETIONS_CACHE
# (first in fpath) where compinit only autoloads them on the first <Tab>. A
# script is regenerated when its tool's binary changes (path and mtime), e.g.
# after a mise or brew upgrade. Delete the directory to rebuild all of them.
#
#   _dfr_comp [--gap] [--bash] [--file <path>] <command> [<args that print the script>]
#
#   --gap   only cache it while nothing else completes <command>, for tools
#           whose brew and pacman packages ship a completion but whose mise
#           installs (Debian) don't
#   --bash  the script is a bash style completer that runs compinit itself
#   --file  copy <path>, relative to the binary's real directory, instead of
#           running the tool, for releases that ship a completion file
_dfr_comp() {
  local gap=0 bash=0 rel=""
  while [[ "${1}" == --* ]]; do
    case "${1}" in
    --gap) gap=1 ;;
    --bash) bash=1 ;;
    --file)
      rel="${2}"
      shift
      ;;
    esac
    shift
  done

  local cmd="${1}"
  shift
  local bin="${commands[${cmd}]:-}"
  local file="${ZSH_COMPLETIONS_CACHE}/_${cmd}"
  local stamp_file="${ZSH_COMPLETIONS_CACHE}/${cmd}.stamp"
  local tmp="${ZSH_COMPLETIONS_CACHE}/${cmd}.$$.tmp"
  local stamp="" old="" first=""
  local -a mtime=()

  [[ -n "${bin}" ]] || return 0
  [[ "${gap}" == 1 && ! -e "${file}" && -n "${_comps[${cmd}]:-}" ]] && return 0

  zstat -A mtime +mtime -- "${bin}" 2>/dev/null || return 0
  stamp="${bin}:${mtime[1]}"
  [[ -r "${stamp_file}" ]] && IFS= read -r old <"${stamp_file}"
  [[ -s "${file}" && "${old}" == "${stamp}" ]] && return 0

  if [[ "${bash}" == 1 ]]; then
    local script=""
    script="$("${bin}" "$@" 2>/dev/null | command sed "/compinit$/d")"
    [[ "${script}" == *"complete -F _${cmd} ${cmd}"* ]] &&
      print -r -- "#compdef ${cmd}"$'\n'"${script}"$'\n'"_bash_complete -F _${cmd}" >|"${tmp}"
  elif [[ -n "${rel}" ]]; then
    cp -f -- "${bin:A:h}/${rel}" "${tmp}" 2>/dev/null
  else
    "${bin}" "$@" >|"${tmp}" 2>/dev/null
  fi

  # Only keep real completion scripts, never an error message or empty output.
  [[ -s "${tmp}" ]] && IFS= read -r first <"${tmp}"
  if [[ "${first}" == "#compdef"* ]]; then
    mv -f -- "${tmp}" "${file}"
    print -r -- "${stamp}" >|"${stamp_file}"
    unfunction "_${cmd}" 2>/dev/null
    autoload -Uz "_${cmd}"
    compdef "_${cmd}" "${cmd}"
  else
    rm -f -- "${tmp}"
  fi
}

# Only with a terminal: with --shims, commands resolve to mise's shims and the
# stamps would flip between both kinds of shells.
if [[ -t 0 ]]; then
  _dfr_comp arbitre --completion zsh
  _dfr_comp argocd completion zsh
  _dfr_comp atlas completion zsh
  _dfr_comp betterleaks completion zsh
  _dfr_comp cosign completion zsh
  _dfr_comp dua completions zsh
  _dfr_comp gdu completion zsh
  _dfr_comp gh completion -s zsh
  _dfr_comp golangci-lint completion zsh
  _dfr_comp helm completion zsh
  _dfr_comp k9s completion zsh
  _dfr_comp kafkactl completion zsh
  _dfr_comp kubectl completion zsh
  _dfr_comp op completion zsh
  _dfr_comp --bash pkl shell-completion zsh
  _dfr_comp relgap completion zsh
  _dfr_comp ruff generate-shell-completion zsh
  _dfr_comp ryl --generate-completions zsh
  _dfr_comp terraform-docs completion zsh
  _dfr_comp terraform-mcp-server completion zsh
  _dfr_comp tfcensus completion zsh
  _dfr_comp ty generate-shell-completion zsh
  _dfr_comp uv generate-shell-completion zsh
  _dfr_comp uvx --generate-shell-completion zsh
  # Not --gap: zsh's own _sccs claims delta (the SCCS command), so where the
  # package ships no _delta (mise on Debian) the gap is never seen as empty.
  _dfr_comp delta --generate-completion zsh

  _dfr_comp --gap bat --completion zsh
  _dfr_comp --gap fd --gen-completions zsh
  _dfr_comp --gap rg --generate complete-zsh
  _dfr_comp --gap yq shell-completion zsh
  _dfr_comp --gap --file autocomplete/_hyperfine hyperfine
  _dfr_comp --gap --file completions/_zoxide zoxide
fi

# These tools only ship bash style completers, which is also how their vendors
# document zsh (through bashcompinit). bashcompinit evals the -C command when
# completing, so a plain command name resolves through PATH: no fork here and
# it keeps working after a mise upgrade. terragrunt completes its own commands
# and terraform completes the ones terragrunt passes through.
[[ -n "${commands[aws_completer]:-}" ]] && complete -C aws_completer aws
[[ -n "${commands[terraform]:-}" ]] && complete -C terraform terraform
[[ -n "${commands[terragrunt]:-}" && -n "${commands[terraform]:-}" ]] &&
  complete -C terragrunt -C terraform terragrunt

# Complete scripts whose shebang is `usage`, such as adq and vpn-connect.
_dfr_init usage generate completion-init "$SHELL_NAME"

# eval additional
_dfr_init zoxide init --cmd cd "$SHELL_NAME"

# Export <variable> with the value of <key> in the closest <file>.hcl at or above
# the current directory, the one find_in_parent_folders would take.
#
#   _dfr_hcl_value <file> <key> <variable>
_dfr_hcl_value() {
  local dir="${PWD}"
  while [[ "${dir}" == "${HOME}"/* ]]; do
    if [[ -r "${dir}/${1}.hcl" ]]; then
      # zsh puts the groups of =~ in match.
      # shellcheck disable=SC2154
      [[ $'\n'"$(<"${dir}/${1}.hcl")" =~ $'\n[ \t]*'"${2}"$'[ \t]*=[ \t]*"([^"$]+)"' ]] &&
        export "${3}=${match[1]}"
      return 0
    fi
    [[ -e "${dir}/.git" ]] && return 0
    dir="${dir:h}"
  done
}

# Tell the prompt, `awsp .` and `eks_context_manager .` which Terragrunt
# environment the current directory belongs to. It runs on every cd, starts no
# process and takes ~0.3ms there, next to nothing anywhere else.
_dfr_terragrunt_context() {
  unset DFR_TG_DIR DFR_TG_PROFILE DFR_TG_ACCOUNT DFR_TG_REGION DFR_TG_PROJECT DFR_TG_STACK

  # A region or a stack without an account isn't a Terragrunt environment.
  _dfr_hcl_value account aws_profile DFR_TG_PROFILE
  [[ -n "${DFR_TG_PROFILE:-}" ]] || return 0

  export DFR_TG_DIR="${PWD}"
  _dfr_hcl_value account aws_account_id DFR_TG_ACCOUNT
  _dfr_hcl_value region aws_region DFR_TG_REGION
  _dfr_hcl_value project project DFR_TG_PROJECT
  _dfr_hcl_value stack stack DFR_TG_STACK
}
autoload -Uz add-zsh-hook
add-zsh-hook chpwd _dfr_terragrunt_context
_dfr_terragrunt_context

# Prompt. Not through _dfr_init: the script holds an ID of this shell. --strict
# makes it look oh-my-posh up in PATH, the default is mise's versioned path,
# which is gone after an upgrade while older shells still run.
if [[ -t 0 && -n "${commands[oh-my-posh]:-}" && -r "${XDG_CONFIG_HOME}/oh-my-posh/theme.toml" ]]; then
  eval "$(oh-my-posh init zsh --strict --config "${XDG_CONFIG_HOME}/oh-my-posh/theme.toml")"

  # Take the tooltip away once its command is gone. oh-my-posh only does that in
  # backward-delete-char (33.7.1), not for Ctrl-W, Ctrl-U and the Vim key binds.
  _dfr_clear_tooltip() {
    [[ -n "${RPROMPT:-}" && -n "${_omp_tooltip_command:-}" ]] || return 0
    local text="${BUFFER#"${BUFFER%%[![:space:]]*}"}"
    [[ "${text%%[[:space:]]*}" != "${_omp_tooltip_command}" ]] || return 0
    RPROMPT="" _omp_tooltip_command=""
    zle .reset-prompt
  }
  autoload -Uz add-zle-hook-widget
  add-zle-hook-widget line-pre-redraw _dfr_clear_tooltip
fi
