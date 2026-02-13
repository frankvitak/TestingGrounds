#!/bin/bash
set -e

# Car Search 2.0 - Production Release Script
# Usage: ./scripts/release.sh [version]
# If no version is given, auto-increments patch from latest tag.

# Ensure we're on main
CURRENT_BRANCH=$(git branch --show-current)
if [ "$CURRENT_BRANCH" != "main" ]; then
  echo "Error: Must be on 'main' branch to release. Currently on '$CURRENT_BRANCH'."
  exit 1
fi

# Ensure clean working tree
if [ -n "$(git status --porcelain)" ]; then
  echo "Error: Working tree is not clean. Commit or stash changes first."
  exit 1
fi

# Pull latest
git pull origin main

# Determine version
if [ -n "$1" ]; then
  VERSION="$1"
else
  # Get latest tag and auto-increment patch
  LATEST_TAG=$(git describe --tags --abbrev=0 2>/dev/null || echo "v0.0.0")
  MAJOR=$(echo "$LATEST_TAG" | sed 's/v//' | cut -d. -f1)
  MINOR=$(echo "$LATEST_TAG" | sed 's/v//' | cut -d. -f2)
  PATCH=$(echo "$LATEST_TAG" | sed 's/v//' | cut -d. -f3)
  PATCH=$((PATCH + 1))
  VERSION="v${MAJOR}.${MINOR}.${PATCH}"
fi

echo "Releasing version: $VERSION"

# Create release branch
RELEASE_BRANCH="releases/${VERSION}"
git checkout -b "$RELEASE_BRANCH"
git push origin "$RELEASE_BRANCH"

# Create and push tag
git tag "$VERSION"
git push origin "$VERSION"

# Create GitHub release (triggers deploy-production.yml)
if command -v gh &> /dev/null; then
  gh release create "$VERSION" \
    --title "$VERSION" \
    --notes "Release $VERSION" \
    --target "$RELEASE_BRANCH"
  echo "GitHub release created: $VERSION"
else
  echo "gh CLI not found. Create the release manually on GitHub for tag: $VERSION"
fi

# Switch back to main
git checkout main

echo "Done! Release $VERSION has been created."
echo "The deploy-production.yml workflow will trigger automatically."
