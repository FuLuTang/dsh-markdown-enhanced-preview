/**
 * PlantUML source preparation shared with the application's PlantUML plugin.
 *
 * The render proxy has no CJK font configured, so Chinese labels disappear
 * unless the source names one. The application's own client applies the same
 * rule; an author's explicit `skinparam defaultFontName` wins.
 */
const DEFAULT_FONT = '\nskinparam defaultFontName "Microsoft YaHei,SimHei,Arial Unicode MS"\n'

export function withDefaultPlantUmlFont(code: string): string {
  if (/skinparam\s+defaultFontName/iu.test(code)) return code
  return code.replace(/(@startuml[^\n]*)/iu, `$1${DEFAULT_FONT}`)
}
