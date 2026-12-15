import type { Lesson } from '@/lib/contracts'
import { source } from './release-format'

function plainField(value: string) {
  const text = value.replace(/[\t\r\n]+/g, ' ')
  return text.includes('"') ? '"' + text.replaceAll('"', '""') + '"' : text
}

export function deckTsv(lessons: Lesson[]) {
  const rows = lessons.flatMap(({ version, cards }) => cards.map(card => {
    const credits: string[] = [source.tsl12]
    if (card.sourceIds.includes('scenewords')) credits.push(source.scenewords)
    const attribution = [...credits, source.changes, source.license].join(' • ')
    return [card.id, card.word, card.partOfSpeech, card.meaningVi, card.collocation, card.exampleEn,
      card.exampleVi, attribution, String(version)].map(plainField).join('\t')
  }))
  return rows.join('\n') + '\n'
}
