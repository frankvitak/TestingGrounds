# Git Branching Strategy

A simple, safe branching strategy designed for teams with mixed technical experience.

---

## Branch Structure

```
main (production)
  │
  └── develop (staging/testing)
        │
        ├── feature/your-feature-name
        ├── fix/bug-description
        └── chore/maintenance-task
```

| Branch | Purpose | Merges To | Protected |
|--------|---------|-----------|-----------|
| `main` | Production-ready code | — | Yes |
| `develop` | Integration and testing | `main` | Yes |
| `feature/*` | New features | `develop` | No |
| `fix/*` | Bug fixes | `develop` | No |
| `chore/*` | Maintenance, docs, refactoring | `develop` | No |

---

## Rules

### 1. Never Commit Directly to Protected Branches
- **NEVER** push directly to `main` or `develop`
- All changes must go through a Pull Request (PR)
- This applies to everyone, including project owners

### 2. Always Branch from `develop`
```bash
git checkout develop
git pull origin develop
git checkout -b feature/your-feature-name
```

### 3. Use Consistent Branch Naming
Format: `type/short-description`

| Type | Use For | Example |
|------|---------|---------|
| `feature/` | New functionality | `feature/text-search` |
| `fix/` | Bug fixes | `fix/price-filter-reset` |
| `chore/` | Maintenance, docs, cleanup | `chore/update-readme` |
| `hotfix/` | Urgent production fixes | `hotfix/typesense-connection` |

Rules:
- Use lowercase
- Use hyphens (kebab-case), not spaces or underscores
- Keep it short but descriptive

### 4. Write Clear Commit Messages
Format: `Verb + what changed`

**Good:**
- `Add text search with autocomplete`
- `Fix exterior color filter not clearing on reset`
- `Update Typesense field mappings for new schema`
- `Remove deprecated sort option`

**Bad:**
- `Update` (too vague)
- `Fixed stuff` (not descriptive)
- `WIP` (don't commit work-in-progress without description)
- `asdfasdf` (never)

### 5. Pull Request Flow
```
feature/your-branch → develop → main
```

1. Create PR from your branch to `develop`
2. Get at least 1 approval
3. Merge to `develop`
4. Test in staging/develop environment
5. When ready for production: PR from `develop` to `main`
6. Get approval and merge to `main`

### 6. Keep Branches Short-Lived
- Merge feature branches within days, not weeks
- Long-running branches cause merge conflicts
- If a feature is large, break it into smaller PRs

### 7. Delete Branches After Merging
- Delete your feature/fix branch after the PR is merged
- Keeps the repository clean
- GitHub can do this automatically

---

## Daily Workflow

### Starting Your Day
```bash
git checkout develop
git pull origin develop
```

### Starting New Work
```bash
# Make sure you're on develop and it's up to date
git checkout develop
git pull origin develop

# Create your branch
git checkout -b feature/what-youre-building
```

### Saving Progress
```bash
# See what you've changed
git status

# Stage your changes
git add .

# Commit with a clear message
git commit -m "Add feature description here"

# Push to remote
git push origin feature/what-youre-building
```

### Updating Your Branch with Latest Changes
```bash
# Get latest from develop
git checkout develop
git pull origin develop

# Go back to your branch
git checkout feature/your-branch

# Merge develop into your branch
git merge develop

# Resolve any conflicts if needed, then push
git push origin feature/your-branch
```

### Creating a Pull Request
1. Push your branch to the remote repository
2. Go to GitHub
3. Click "Create Pull Request"
4. Set the target branch to `develop` (not `main`)
5. Add a description of what you changed and why
6. Request reviewers
7. Wait for approval before merging

---

## Hotfix Process (Urgent Production Fixes)

For critical bugs in production that can't wait for the normal flow:

```bash
# Branch from main (not develop)
git checkout main
git pull origin main
git checkout -b hotfix/critical-bug-description

# Make your fix, commit, push
git add .
git commit -m "Fix critical bug description"
git push origin hotfix/critical-bug-description

# Create PR to main AND develop
```

After the hotfix:
1. Create PR from `hotfix/` to `main` — merge after approval
2. Create PR from `hotfix/` to `develop` — keeps develop in sync

---

## Branch Protection Settings

Configure these in GitHub repository settings (Settings → Branches → Branch protection rules):

### For `main`:
- Require pull request before merging
- Require at least 1 approval
- Dismiss stale approvals when new commits are pushed
- Require branches to be up to date before merging
- Do not allow bypassing the above settings

### For `develop`:
- Require pull request before merging
- Require at least 1 approval

---

## Quick Reference

```
START NEW WORK
  $ git checkout develop
  $ git pull origin develop
  $ git checkout -b feature/my-feature

SAVE YOUR WORK
  $ git add .
  $ git commit -m "Add clear description"
  $ git push origin feature/my-feature

UPDATE YOUR BRANCH
  $ git checkout develop && git pull origin develop
  $ git checkout feature/my-feature
  $ git merge develop

BRANCH NAMING
  feature/description    New features
  fix/description        Bug fixes
  chore/description      Maintenance
  hotfix/description     Urgent production fixes

COMMIT MESSAGE FORMAT
  Add [feature]          Fix [bug]
  Update [thing]         Remove [thing]

RULES
  Never push directly to main or develop
  Always create a Pull Request
  Always get approval before merging
  Delete branches after merging
```

---

## Common Mistakes and How to Fix Them

### "I accidentally committed to main/develop"
```bash
# Undo the last commit but keep your changes
git reset --soft HEAD~1

# Create a proper branch
git checkout -b feature/my-feature

# Now commit properly
git add .
git commit -m "Your message"
git push origin feature/my-feature
```

### "I need to undo my last commit"
```bash
# Undo commit but keep changes staged
git reset --soft HEAD~1

# Undo commit and unstage changes
git reset HEAD~1

# Undo commit and discard changes (DANGEROUS)
git reset --hard HEAD~1
```

### "My branch is behind develop and has conflicts"
```bash
git checkout develop
git pull origin develop
git checkout feature/my-branch
git merge develop
# Fix conflicts in your editor
git add .
git commit -m "Merge develop and resolve conflicts"
git push origin feature/my-branch
```
