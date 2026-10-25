#!/usr/bin/env bash
# Runs a headless Claude Code task billed to the Anthropic API key in the repo's .env file:
#   scripts/headless.sh "your prompt" [more claude -p options]
# The key is read from .env (ANTHROPIC_API_KEY=...) and passed to this one `claude -p` run only: it is never printed,
# logged or exported to your shell.
set -euo pipefail

root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
env_file="$root/.env"
if [[ ! -f "$env_file" ]]; then
  echo "No .env file at $env_file. Add a line ANTHROPIC_API_KEY=... to it." >&2
  exit 1
fi

# the last ANTHROPIC_API_KEY line, without "export", surrounding quotes or a trailing CR
key="$(sed -n 's/^[[:space:]]*\(export[[:space:]]\{1,\}\)\{0,1\}ANTHROPIC_API_KEY[[:space:]]*=[[:space:]]*//p' "$env_file" | tail -n 1 | tr -d '\r')"
key="${key%\"}"; key="${key#\"}"; key="${key%\'}"; key="${key#\'}"
if [[ -z "$key" ]]; then
  echo "ANTHROPIC_API_KEY is missing or empty in $env_file." >&2
  exit 1
fi

# set for the claude process only (not exported to this shell or its other children)
ANTHROPIC_API_KEY="$key" exec claude -p "$@"
