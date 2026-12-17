/**
 * Local Markdown image destinations served by the authenticated file route.
 *
 * Mirrors the host document preview's resolution: a relative destination is
 * resolved beside the source document's absolute path, then turned into an
 * `/api/file` URL. Kept local so the plugin has no runtime dependency on the
 * workspace-path utility package.
 */

function isAbsoluteWorkspacePath(path: string): boolean {
  return path.startsWith('/') || /^[a-z]:[/\\]/iu.test(path)
}

function pathPartsOf(path: string): { directory: string; name: string } {
  const trimmed = path.replace(/[/\\]+$/, '')
  if (trimmed === '') return { directory: '', name: path }
  const cut = Math.max(trimmed.lastIndexOf('/'), trimmed.lastIndexOf('\\')) + 1
  return { directory: trimmed.slice(0, cut), name: trimmed.slice(cut) }
}

function fileMediaUrl(base: string, path: string): string | undefined {
  if ((!/^https?:/u.test(base) && !base.startsWith('dsh-app://app/')) || !isAbsoluteWorkspacePath(path)
    || /^[/\\]{2}/u.test(path) || /[\u0000-\u001f\u007f]/u.test(path)) return undefined
  return new URL(`api/file?path=${encodeURIComponent(path)}`, base).href
}

/**
 * Resolve one authored image destination.
 * @param base - document base URI, including any deployment prefix.
 * @param documentPath - absolute source path reported by the Host, when available.
 * @param destination - authored image URL; query and fragment are not filename components.
 * @returns a Web or Desktop file URL, or undefined for unsupported or malformed destinations.
 */
export function markdownImageUrl(base: string, documentPath: string | undefined, destination: string): string | undefined {
  const suffix = destination.search(/[?#]/u)
  let path: string
  try {
    path = decodeURIComponent(suffix === -1 ? destination : destination.slice(0, suffix))
  } catch {
    return undefined
  }
  if (path.length === 0) return undefined
  const windowsDrive = /^[a-z]:[/\\]/iu.test(path)
  if (!windowsDrive && /^[a-z][a-z\d+.-]*:/iu.test(path)) return undefined
  if (!isAbsoluteWorkspacePath(path)) {
    if (documentPath === undefined) return undefined
    path = pathPartsOf(documentPath).directory + path
  }
  return fileMediaUrl(base, path)
}
