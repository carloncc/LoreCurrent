import { START, mainPath, type Project } from './types'

export function importLegacyProjects(projects: Project[]) {
  return projects.map((project) => {
    const path = mainPath(project.graph)
    const main = new Set(path.map((event) => event.id))
    const nodes = [...path, ...project.graph.nodes.filter((event) => !main.has(event.id))]
    const phaseLabels = [...new Set(nodes.map((event) => event.phase.trim() || '未分阶段'))]
    if (!phaseLabels.length) phaseLabels.push('开端', '中段', '终局')
    const phases = phaseLabels.map((title, index) => ({ title, id: 'legacy-phase-' + (index + 1) }))
    const chronological = phases.flatMap((phase) => nodes.filter((event) => (event.phase.trim() || '未分阶段') === phase.title))
    const events = chronological.map((event, index) => ({
      id: event.id,
      title: event.title,
      summary: [event.storyTime ? `故事内时间 · ${event.storyTime}` : '', event.summary].filter(Boolean).join('\n'),
      day: index + 1,
      phase: phases[phaseLabels.indexOf(event.phase.trim() || '未分阶段')].id,
      type: '铺垫',
      track: main.has(event.id) ? '主线' : '候选',
      cause: '',
    }))
    const chapterNumbers = [...new Set([
      ...project.chapters.map((chapter) => chapter.number),
      ...path.map((event) => event.chapter).filter((number) => number > 0),
    ])].sort((a, b) => a - b)
    const versions = chapterNumbers.flatMap((number) => {
      const written = project.chapters.find((chapter) => chapter.number === number)
      return (written?.versions ?? []).map((version) => ({
        id: version.id,
        chapterId: 'legacy-chapter-' + number,
        chapterTitle: version.title,
        body: version.paragraphs.join('\n\n'),
        label: '折页版本',
        date: new Date(version.at || 0).toISOString(),
      }))
    })
    const chapters = chapterNumbers.map((number) => {
      const written = project.chapters.find((chapter) => chapter.number === number)
      const latest = written?.versions.at(-1)
      return {
        id: 'legacy-chapter-' + number,
        title: latest?.title || `第 ${number} 章`,
        eventIds: path.filter((event) => event.chapter === number).map((event) => event.id),
        body: latest?.paragraphs.join('\n\n') ?? '',
        reviewed: false,
        stale: written?.stale ?? false,
      }
    })
    return {
      id: project.id,
      title: project.title,
      genre: project.genre,
      premise: project.premise,
      brief: project.world.conflict || project.premise,
      setting: project.world.setting,
      rules: project.world.rules,
      roles: project.world.characters,
      graph: {
        version: 1,
        positions: Object.fromEntries(nodes.flatMap((event) => event.position ? [[event.id, event.position]] : [])),
        edges: project.graph.edges.map((edge, index) => ({
          id: `legacy-edge-${index}`, from: edge.from === START ? '@story' : edge.from,
          to: edge.to, selected: edge.selected, kind: 'route',
        })),
      },
      legacyHistory: project.history,
      demo: project.demo,
      phases,
      events,
      chapters,
      versions,
      queue: [],
      updated: new Date(project.updatedAt || 0).toISOString(),
    }
  })
}
