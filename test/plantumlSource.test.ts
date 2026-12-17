import test from 'node:test'
import assert from 'node:assert/strict'
import { withDefaultPlantUmlFont } from '../src/client/plantumlSource'

const FONT = 'skinparam defaultFontName "Microsoft YaHei,SimHei,Arial Unicode MS"'

test('adds the CJK font after the @startuml line', () => {
  assert.equal(
    withDefaultPlantUmlFont('@startuml\nAlice -> Bob: 你好\n@enduml'),
    `@startuml\n${FONT}\n\nAlice -> Bob: 你好\n@enduml`,
  )
  assert.equal(
    withDefaultPlantUmlFont('@startuml demo\nAlice -> Bob\n@enduml'),
    `@startuml demo\n${FONT}\n\nAlice -> Bob\n@enduml`,
  )
})

test('respects an authored font setting', () => {
  for (const source of [
    `@startuml\n${FONT}\n@enduml`,
    '@startuml\nskinparam   DefaultFontName "Arial"\n@enduml',
  ]) {
    assert.equal(withDefaultPlantUmlFont(source), source)
  }
})

test('leaves source without @startuml unchanged', () => {
  assert.equal(withDefaultPlantUmlFont('Alice -> Bob'), 'Alice -> Bob')
})
