import {defineArrayMember, defineField, defineType} from 'sanity'

export const project = defineType({
  name: 'project',
  type: 'document',
  title: 'Project',
  fields: [
    defineField({
      name: 'title',
      type: 'string',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'slug',
      type: 'slug',
      options: {source: 'title', maxLength: 96},
      validation: (rule) => rule.required(),
    }),
    defineField({name: 'overview', type: 'text', rows: 3}),
    defineField({name: 'description', type: 'text', rows: 5}),
    defineField({name: 'process', type: 'text', rows: 5, title: 'Creative process'}),
    defineField({name: 'finalOutput', type: 'text', rows: 5}),
    defineField({
      name: 'mockups',
      type: 'array',
      of: [defineArrayMember({type: 'projectMedia'})],
    }),
    defineField({
      name: 'photos',
      type: 'array',
      of: [defineArrayMember({type: 'projectMedia'})],
    }),
    defineField({
      name: 'legacyId',
      title: 'Source record ID',
      type: 'string',
      readOnly: true,
      hidden: true,
    }),
  ],
  preview: {
    select: {title: 'title', media: 'photos.0.image'},
  },
})
