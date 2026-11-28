import type {StructureResolver} from 'sanity/structure'

export const structure: StructureResolver = (S) =>
  S.list()
    .title('Portfolio')
    .items([
      S.listItem()
        .title('Portfolio settings')
        .id('portfolio-settings')
        .child(S.document().schemaType('portfolio').documentId('portfolio')),
      S.divider(),
      S.documentTypeListItem('project').title('Projects'),
    ])
