#!/usr/bin/env node
// Deletes local branches whose pull request is merged, and the worktrees that hold them.
// T3 Code runs it through the "Prune merged" action in t3.json each time a thread settles.
// Pass --dry-run to print what would be removed.
import { execFileSync } from 'node:child_process'
import { resolve } from 'node:path'

const dryRun = process.argv.includes('--dry-run')

function run(command, args, cwd) {
  return execFileSync(command, args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim()
}

function tryRun(command, args, cwd) {
  try {
    return run(command, args, cwd)
  } catch {
    return undefined
  }
}

function log(message) {
  console.log(`prune-merged: ${message}`)
}

function readWorktrees() {
  const worktrees = []
  for (const block of run('git', ['worktree', 'list', '--porcelain']).split(/\r?\n\r?\n/)) {
    const worktree = {}
    for (const line of block.split(/\r?\n/)) {
      if (line.startsWith('worktree ')) worktree.path = resolve(line.slice('worktree '.length))
      if (line.startsWith('branch refs/heads/')) worktree.branch = line.slice('branch refs/heads/'.length)
    }
    if (worktree.path) worktrees.push(worktree)
  }
  return worktrees
}

function defaultBranch() {
  const ref = tryRun('git', ['symbolic-ref', '--short', 'refs/remotes/origin/HEAD'])
  return ref ? ref.replace(/^origin\//, '') : 'main'
}

// A branch is merged when GitHub reports a merged pull request whose head is exactly the branch tip.
// This covers merge, squash and rebase merges, and never matches a new branch that has no pull request yet.
function isMerged(branch, tip) {
  const merged = tryRun('gh', [
    'pr',
    'list',
    '--head',
    branch,
    '--state',
    'merged',
    '--json',
    'headRefOid',
    '--limit',
    '10',
  ])
  if (!merged) return false
  return JSON.parse(merged).some((pr) => pr.headRefOid === tip)
}

tryRun('git', ['fetch', '--prune', 'origin'])

const base = defaultBranch()
const worktrees = readWorktrees()
const primary = worktrees[0]
const current = resolve(run('git', ['rev-parse', '--show-toplevel']))
const protectedBranches = new Set([base])
for (const worktree of worktrees) {
  if (worktree.path === primary.path || worktree.path === current) {
    if (worktree.branch) protectedBranches.add(worktree.branch)
  }
}

const branches = run('git', ['for-each-ref', 'refs/heads', '--format=%(refname:short) %(objectname)'])
  .split(/\r?\n/)
  .filter(Boolean)
  .map((line) => line.split(' '))

let removed = 0
for (const [branch, tip] of branches) {
  if (protectedBranches.has(branch) || !isMerged(branch, tip)) continue

  const worktree = worktrees.find((item) => item.branch === branch)
  if (worktree && run('git', ['status', '--porcelain'], worktree.path)) {
    log(`keep ${branch}: its worktree has local changes`)
    continue
  }

  if (dryRun) {
    log(`would remove ${branch}${worktree ? ` and its worktree ${worktree.path}` : ''}`)
    continue
  }

  try {
    if (worktree) run('wt', ['remove', '--foreground', '--no-delete-branch', branch])
    run('git', ['branch', '-D', branch])
    removed += 1
    log(`removed ${branch}${worktree ? ` and its worktree ${worktree.path}` : ''}`)
  } catch (error) {
    log(`keep ${branch}: ${String(error.stderr || error.message).trim()}`)
  }
}

log(dryRun ? 'dry run finished' : `removed ${removed} merged branch${removed === 1 ? '' : 'es'}`)
