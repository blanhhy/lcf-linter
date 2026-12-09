import iconv from 'iconv-lite'

/**
 * Code pages a 2000/2003 game can be written in. A translated project sometimes
 * keeps the asset names in the bytes of the source language (see
 * `E:\rm200x-material-manager\src\core\gbkConvert.ts:12`: the translation pass
 * never touches asset names, so their bytes stay Shift_JIS while the rest of the
 * file becomes GBK). Re-encoding a known asset name with one code page and
 * decoding the bytes with the code page the project was read with reproduces
 * exactly the garbage the game would ask the file system for.
 */
const CODE_PAGES = ['cp932', 'cp936', 'cp950', 'cp949'] as const

/** Code page of the reading, or undefined when the reader cannot be modelled. */
export function codePageOf(encoding: string): string | undefined {
  const name = encoding.toLowerCase()
  if (name === 'utf8' || name === 'utf-8') return 'utf8'
  return CODE_PAGES.find((codePage) => codePage === name)
}

export interface MojibakeVariant {
  /** The name as it appears when the bytes are read with the project code page. */
  text: string
  /** The code page the bytes really are in. */
  codePage: string
}

/**
 * Every way `name` turns into garbage when its bytes are written in another code
 * page and read with `reading`. Names the other code page cannot represent are
 * skipped, and so are variants that are not valid text under `reading`.
 */
export function mojibakeVariants(name: string, reading: string): MojibakeVariant[] {
  const target = codePageOf(reading)
  if (target === undefined) return []
  const variants: MojibakeVariant[] = []
  for (const codePage of CODE_PAGES) {
    if (codePage === target) continue
    if (!iconv.encodingExists(codePage)) continue
    const bytes = iconv.encode(name, codePage)
    if (iconv.decode(bytes, codePage) !== name) continue
    const text = iconv.decode(bytes, target)
    if (text === name || text.includes('\uFFFD')) continue
    variants.push({ text, codePage })
  }
  return variants
}
