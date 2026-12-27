import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { bumpVersionInDir, formatLocalDate } from '../../scripts/bumpVersion.mjs'
import {
  activeStickerIds,
  completeViewOf,
  emptyStickers,
  EXTRA_PLAY_KINDS,
  extraCompleteKindOf,
  isExtraPlayKind,
  isGameView,
  isPlayKind,
  MODE_BY_KIND,
  MODE_REGISTRY,
  PLAY_KINDS,
  playKindOf,
  stickerKeyOf,
} from './modeRegistry'

describe('modeRegistry 统一玩法注册表', () => {
  it('12 种玩法注册完整，自动推导所有视图名、完成页与磁盘贴纸键', () => {
    expect(PLAY_KINDS).toHaveLength(12)
    expect(EXTRA_PLAY_KINDS).toHaveLength(11)
    expect(MODE_REGISTRY).toHaveLength(12)

    expect(completeViewOf('practice')).toBe('complete')
    expect(isGameView('practice')).toBe(true)
    expect(isGameView('complete')).toBe(true)
    expect(isGameView('settings')).toBe(false)
    expect(isGameView('bus')).toBe(false)
    expect(isGameView(123)).toBe(false)

    expect(playKindOf('practice')).toBe('practice')
    expect(playKindOf('complete')).toBe('practice')
    expect(playKindOf('settings')).toBeNull()
    expect(extraCompleteKindOf('complete')).toBeNull()
    expect(extraCompleteKindOf('practice')).toBeNull()

    for (const kind of EXTRA_PLAY_KINDS) {
      expect(isPlayKind(kind)).toBe(true)
      expect(isExtraPlayKind(kind)).toBe(true)
      const cv = completeViewOf(kind)
      expect(cv).toBe(`${kind}Complete`)
      expect(isGameView(kind)).toBe(true)
      expect(isGameView(cv)).toBe(true)
      expect(playKindOf(kind)).toBe(kind)
      expect(playKindOf(cv)).toBe(kind)
      expect(extraCompleteKindOf(cv)).toBe(kind)
      expect(extraCompleteKindOf(kind)).toBeNull()
      expect(stickerKeyOf(kind)).toBe(`${kind}Sticker`)
      expect(MODE_BY_KIND[kind].id).toBe(kind)
    }

    const stickers = emptyStickers()
    expect(Object.keys(stickers)).toHaveLength(12)
    expect(activeStickerIds(stickers)).toEqual([])
    stickers.tenbox = 'star'
    stickers.clock = 'rocket'
    expect(activeStickerIds(stickers, 'bear')).toEqual(['bear', 'star', 'rocket'])
  })
})

describe('scripts/bumpVersion.mjs 版本同步脚本', () => {
  it('一条命令同步更新 package.json、package-lock.json、versions.json 与 webAppManifest.test.ts', () => {
    const dir = mkdtempSync(join(tmpdir(), 'idea10-bump-'))
    try {
      mkdirSync(join(dir, 'public'), { recursive: true })
      mkdirSync(join(dir, 'src/logic'), { recursive: true })
      writeFileSync(join(dir, 'package.json'), JSON.stringify({ name: 'test', version: '0.6.35' }, null, 2))
      writeFileSync(
        join(dir, 'package-lock.json'),
        JSON.stringify({ name: 'test', version: '0.6.35', packages: { '': { version: '0.6.35' } } }, null, 2),
      )
      writeFileSync(
        join(dir, 'public/versions.json'),
        JSON.stringify([
          { id: 'v0.6.35', version: '0.6.35', date: '2026-12-26', summary: 'old' },
          { id: 'v0.6.34', version: '0.6.34', date: '2026-12-26', summary: 'older' },
        ]),
      )
      writeFileSync(
        join(dir, 'src/logic/webAppManifest.test.ts'),
        `describe('0.6.35 版本检测', () => {
  it('旧构建 0.6.34 遇到远端 0.6.35 会提示；已是 0.6.35 不提示', () => {
    expect(entries[0]?.version).toBe('0.6.35')
    expect(pendingGroups(groups, '0.6.34').map((item) => item.version)[0]).toBe('0.6.35')
    expect(pendingGroups(groups, '0.6.35')).toEqual([])
  })
})`,
      )

      const res = bumpVersionInDir(dir, '0.6.36', '测试同步发布', '2026-12-27')
      expect(res.prevVersion).toBe('0.6.35')
      expect(res.nextVersion).toBe('0.6.36')
      expect(JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')).version).toBe('0.6.36')
      const lock = JSON.parse(readFileSync(join(dir, 'package-lock.json'), 'utf8'))
      expect(lock.version).toBe('0.6.36')
      expect(lock.packages[''].version).toBe('0.6.36')
      const versions = JSON.parse(readFileSync(join(dir, 'public/versions.json'), 'utf8'))
      expect(versions[0]).toEqual({
        id: 'v0.6.36',
        version: '0.6.36',
        date: '2026-12-27',
        summary: '测试同步发布',
      })
      const testOut = readFileSync(join(dir, 'src/logic/webAppManifest.test.ts'), 'utf8')
      expect(testOut).toContain("describe('0.6.36 版本检测'")
      expect(testOut).toContain("pendingGroups(groups, '0.6.35')")
      expect(testOut).toContain("pendingGroups(groups, '0.6.36')")

      // 非法参数与重复版本报错拦截
      expect(() => bumpVersionInDir(dir, 'bad', 'x')).toThrow(/版本号格式无效/)
      expect(() => bumpVersionInDir(dir, '0.6.37', '   ')).toThrow(/更新说明/)
      expect(() => bumpVersionInDir(dir, '0.6.36', 'dup')).toThrow(/相同/)
      expect(formatLocalDate(new Date(2026, 11, 27))).toBe('2026-12-27')
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })
})
