#!/usr/bin/env node
/**
 * 一键同步版本号脚本：
 *   npm run bump -- 0.6.36 "本次更新说明" [YYYY-MM-DD]
 *
 * 同步更新 4 个必改文件：
 *   1. package.json
 *   2. package-lock.json（顶层及 packages[""]）
 *   3. public/versions.json（头部插入新记录）
 *   4. src/logic/webAppManifest.test.ts（更新版本检测用例）
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const SEMVER_RE = /^\d+\.\d+\.\d+$/
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

export function formatLocalDate(now = new Date()) {
  const yyyy = now.getFullYear()
  const mm = String(now.getMonth() + 1).padStart(2, '0')
  const dd = String(now.getDate()).padStart(2, '0')
  return `${yyyy}-${mm}-${dd}`
}

export function bumpVersionInDir(rootDir, nextVersion, summary, date = formatLocalDate()) {
  if (typeof nextVersion !== 'string' || !SEMVER_RE.test(nextVersion)) {
    throw new Error(`版本号格式无效（需为 x.y.z）：${String(nextVersion)}`)
  }
  const cleanSummary = typeof summary === 'string' ? summary.trim() : ''
  if (!cleanSummary) {
    throw new Error('请提供非空的更新说明（summary）')
  }
  if (!DATE_RE.test(date)) {
    throw new Error(`日期格式无效（需为 YYYY-MM-DD）：${String(date)}`)
  }

  const pkgPath = join(rootDir, 'package.json')
  const lockPath = join(rootDir, 'package-lock.json')
  const versionsPath = join(rootDir, 'public/versions.json')
  const manifestTestPath = join(rootDir, 'src/logic/webAppManifest.test.ts')

  const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'))
  const prevVersion = pkg.version
  if (typeof prevVersion !== 'string' || !SEMVER_RE.test(prevVersion)) {
    throw new Error(`package.json 中旧版本号异常：${String(prevVersion)}`)
  }
  if (prevVersion === nextVersion) {
    throw new Error(`目标版本号与当前版本号相同：${nextVersion}`)
  }

  // 1. package.json
  pkg.version = nextVersion
  writeFileSync(pkgPath, `${JSON.stringify(pkg, null, 2)}\n`)

  // 2. package-lock.json
  const lock = JSON.parse(readFileSync(lockPath, 'utf8'))
  lock.version = nextVersion
  if (lock.packages && lock.packages['']) {
    lock.packages[''].version = nextVersion
  }
  writeFileSync(lockPath, `${JSON.stringify(lock, null, 2)}\n`)

  // 3. public/versions.json
  const versions = JSON.parse(readFileSync(versionsPath, 'utf8'))
  if (!Array.isArray(versions)) {
    throw new Error('public/versions.json 必须是数组')
  }
  if (versions.some((item) => item && item.version === nextVersion)) {
    throw new Error(`public/versions.json 已存在版本 ${nextVersion}`)
  }
  versions.unshift({
    id: `v${nextVersion}`,
    version: nextVersion,
    date,
    summary: cleanSummary,
  })
  writeFileSync(versionsPath, `${JSON.stringify(versions, null, 2)}\n`)

  // 4. src/logic/webAppManifest.test.ts
  const prevPrevVersion = versions[2]?.version ?? prevVersion
  const testSrc = readFileSync(manifestTestPath, 'utf8')
  const updatedTest = testSrc
    .replace(
      new RegExp(`describe\\('${escapeRegExp(prevVersion)} 版本检测'`),
      `describe('${nextVersion} 版本检测'`,
    )
    .replace(
      new RegExp(
        `it\\('旧构建 ${escapeRegExp(prevPrevVersion)} 遇到远端 ${escapeRegExp(prevVersion)} 会提示；已是 ${escapeRegExp(prevVersion)} 不提示'`,
      ),
      `it('旧构建 ${prevVersion} 遇到远端 ${nextVersion} 会提示；已是 ${nextVersion} 不提示'`,
    )
    .replace(
      new RegExp(`expect\\(entries\\[0\\]\\?\\.version\\)\\.toBe\\('${escapeRegExp(prevVersion)}'\\)`),
      `expect(entries[0]?.version).toBe('${nextVersion}')`,
    )
    .replace(
      new RegExp(
        `expect\\(pendingGroups\\(groups, '${escapeRegExp(prevPrevVersion)}'\\)\\.map\\(\\(item\\) => item\\.version\\)\\[0\\]\\)\\.toBe\\('${escapeRegExp(prevVersion)}'\\)`,
      ),
      `expect(pendingGroups(groups, '${prevVersion}').map((item) => item.version)[0]).toBe('${nextVersion}')`,
    )
    .replace(
      new RegExp(
        `expect\\(pendingGroups\\(groups, '${escapeRegExp(prevVersion)}'\\)\\)\\.toEqual\\(\\[\\]\\)`,
      ),
      `expect(pendingGroups(groups, '${nextVersion}')).toEqual([])`,
    )

  if (updatedTest === testSrc) {
    throw new Error('未能更新 src/logic/webAppManifest.test.ts 中的版本检测用例')
  }
  writeFileSync(manifestTestPath, updatedTest)

  return { prevVersion, nextVersion, date, updatedFiles: [pkgPath, lockPath, versionsPath, manifestTestPath] }
}

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

const isDirectRun = process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))

if (isDirectRun) {
  const [, , nextVersion, summary, date] = process.argv
  if (!nextVersion || !summary) {
    console.error('用法: npm run bump -- <version> "<更新说明>" [YYYY-MM-DD]')
    process.exit(1)
  }
  const rootDir = resolve(fileURLToPath(new URL('..', import.meta.url)))
  const result = bumpVersionInDir(rootDir, nextVersion, summary, date || formatLocalDate())
  console.log(`已同步版本 ${result.prevVersion} -> ${result.nextVersion} (${result.date})`)
  const [major, minor] = nextVersion.split('.').map(Number)
  if (major > 0 || minor >= 7) {
    console.warn('提示：版本 >= 0.7.0，请同步调高 src/app.test.ts 中的 newerRemote 版本号。')
  }
}
