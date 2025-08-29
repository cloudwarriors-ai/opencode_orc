#!/bin/bash
set -e

VERSION=$(node -p "JSON.parse(require('fs').readFileSync('package.json', 'utf8')).version")
GIT_HASH=$(git rev-parse --short HEAD)
FULL_VERSION="$VERSION-$GIT_HASH"

echo "Building OpenCode ORC v$FULL_VERSION"

mkdir -p dist
bun build --compile --minify --define "OPENCODE_VERSION=\"$FULL_VERSION\"" --outfile=./dist/opencode-orc ./src/index.ts

echo "Built successfully: ./dist/opencode-orc"