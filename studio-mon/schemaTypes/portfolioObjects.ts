import {defineArrayMember, defineField, defineType} from 'sanity'

export const portfolioTextItem = defineType({
  name: 'portfolioTextItem',
  title: 'Text item',
  type: 'object',
  fields: [defineField({name: 'text', type: 'string'})],
  preview: {select: {title: 'text'}},
})

export const portfolioPlaylist = defineType({
  name: 'portfolioPlaylist',
  title: 'Playlist',
  type: 'object',
  fields: [
    defineField({name: 'title', type: 'string'}),
    defineField({name: 'url', type: 'url'}),
  ],
  preview: {select: {title: 'title'}},
})

export const portfolioInfoItem = defineType({
  name: 'portfolioInfoItem',
  title: 'Personal info row',
  type: 'object',
  fields: [
    defineField({name: 'label', type: 'string'}),
    defineField({name: 'value', type: 'string'}),
    defineField({name: 'show', title: 'Show to visitors', type: 'boolean', initialValue: true}),
  ],
  preview: {select: {title: 'label', subtitle: 'value'}},
})

export const portfolioSocial = defineType({
  name: 'portfolioSocial',
  title: 'Social account',
  type: 'object',
  fields: [
    defineField({
      name: 'platform',
      type: 'string',
      options: {
        list: [
          'instagram', 'facebook', 'x', 'tiktok', 'youtube', 'behance', 'dribbble', 'artstation',
          'pinterest', 'linkedin', 'github', 'discord', 'telegram', 'twitch', 'spotify', 'kofi',
          'email', 'website',
        ],
      },
    }),
    defineField({name: 'value', type: 'string'}),
    defineField({name: 'show', title: 'Show to visitors', type: 'boolean', initialValue: true}),
  ],
  preview: {select: {title: 'platform', subtitle: 'value'}},
})

export const portfolioContactLink = defineType({
  name: 'portfolioContactLink',
  title: 'Contact link',
  type: 'object',
  fields: [
    defineField({name: 'label', type: 'string'}),
    defineField({name: 'url', type: 'url'}),
  ],
  preview: {select: {title: 'label', subtitle: 'url'}},
})

export const portfolioEducation = defineType({
  name: 'portfolioEducation',
  title: 'Education',
  type: 'object',
  fields: [
    defineField({name: 'degree', type: 'string'}),
    defineField({name: 'school', type: 'string'}),
    defineField({name: 'years', type: 'string'}),
    defineField({name: 'detail', type: 'text', rows: 3}),
  ],
  preview: {select: {title: 'degree', subtitle: 'school'}},
})

export const portfolioAchievement = defineType({
  name: 'portfolioAchievement',
  title: 'Achievement',
  type: 'object',
  fields: [
    defineField({name: 'title', type: 'string'}),
    defineField({name: 'issuer', type: 'string'}),
    defineField({name: 'year', type: 'string'}),
    defineField({name: 'detail', type: 'text', rows: 3}),
  ],
  preview: {select: {title: 'title', subtitle: 'issuer'}},
})

export const portfolioSkill = defineType({
  name: 'portfolioSkill',
  title: 'Skill',
  type: 'object',
  fields: [
    defineField({name: 'name', type: 'string'}),
    defineField({name: 'category', type: 'string'}),
    defineField({name: 'symbol', type: 'string'}),
    defineField({
      name: 'style',
      type: 'string',
      options: {list: ['photoshop', 'illustrator', 'corel', 'canva', 'figma', 'custom']},
    }),
  ],
  preview: {select: {title: 'name', subtitle: 'category'}},
})

export const portfolioFont = defineType({
  name: 'portfolioFont',
  title: 'Font',
  type: 'object',
  fields: [
    defineField({name: 'name', type: 'string'}),
    defineField({
      name: 'kind',
      type: 'string',
      options: {list: [{title: 'Google Font', value: 'google'}, {title: 'Uploaded font', value: 'file'}]},
    }),
    defineField({
      name: 'fontFile',
      title: 'Font file',
      type: 'file',
      options: {accept: '.ttf,.otf,.woff,.woff2'},
      hidden: ({parent}) => parent?.kind !== 'file',
    }),
  ],
  preview: {select: {title: 'name', subtitle: 'kind'}},
})

export const featuredItem = defineType({
  name: 'featuredItem',
  title: 'Featured artwork',
  type: 'object',
  fields: [
    defineField({name: 'title', type: 'string'}),
    defineField({name: 'caption', type: 'string'}),
    defineField({
      name: 'mediaType',
      type: 'string',
      options: {list: ['image', 'video', 'model', 'file']},
    }),
    defineField({
      name: 'image',
      type: 'image',
      options: {hotspot: true},
      hidden: ({parent}) => parent?.mediaType !== 'image',
    }),
    defineField({
      name: 'videoUrl',
      title: 'Video URL',
      type: 'url',
      hidden: ({parent}) => parent?.mediaType !== 'video',
    }),
    defineField({
      name: 'file',
      title: '3D model or downloadable file',
      type: 'file',
      hidden: ({parent}) => !['model', 'file'].includes(parent?.mediaType),
    }),
    defineField({name: 'fileName', type: 'string', hidden: true}),
  ],
  preview: {select: {title: 'title', subtitle: 'mediaType', media: 'image'}},
})

export const featuredGallery = defineType({
  name: 'featuredGallery',
  title: 'Featured carousel',
  type: 'object',
  fields: [
    defineField({name: 'title', type: 'string'}),
    defineField({name: 'width', type: 'number'}),
    defineField({name: 'height', type: 'number'}),
    defineField({name: 'x', type: 'number'}),
    defineField({name: 'y', type: 'number'}),
    defineField({
      name: 'items',
      type: 'array',
      of: [defineArrayMember({type: 'featuredItem'})],
    }),
  ],
  preview: {select: {title: 'title'}},
})

export const portfolioBoardItem = defineType({
  name: 'portfolioBoardItem',
  title: 'Works board item',
  type: 'object',
  fields: [
    defineField({
      name: 'type',
      type: 'string',
      options: {list: ['image', 'video', 'text']},
    }),
    defineField({name: 'image', type: 'image', options: {hotspot: true}, hidden: ({parent}) => parent?.type !== 'image'}),
    defineField({name: 'videoUrl', title: 'Video URL', type: 'url', hidden: ({parent}) => parent?.type !== 'video'}),
    defineField({name: 'text', type: 'text', rows: 3, hidden: ({parent}) => parent?.type !== 'text'}),
    defineField({name: 'font', type: 'string', hidden: ({parent}) => parent?.type !== 'text'}),
    defineField({name: 'size', type: 'number', hidden: ({parent}) => parent?.type !== 'text'}),
    defineField({name: 'weight', type: 'number', hidden: ({parent}) => parent?.type !== 'text'}),
    defineField({name: 'italic', type: 'boolean', hidden: ({parent}) => parent?.type !== 'text'}),
    defineField({name: 'color', type: 'string', hidden: ({parent}) => parent?.type !== 'text'}),
    defineField({name: 'align', type: 'string', options: {list: ['left', 'center', 'right']}, hidden: ({parent}) => parent?.type !== 'text'}),
    defineField({name: 'x', type: 'number'}),
    defineField({name: 'y', type: 'number'}),
    defineField({name: 'w', type: 'number'}),
    defineField({name: 'op', type: 'number'}),
    defineField({name: 'rot', type: 'number'}),
    defineField({name: 'z', type: 'number'}),
  ],
  preview: {select: {title: 'text', subtitle: 'type', media: 'image'}},
})

export const projectMedia = defineType({
  name: 'projectMedia',
  title: 'Project image',
  type: 'object',
  fields: [
    defineField({name: 'title', type: 'string'}),
    defineField({name: 'caption', type: 'string'}),
    defineField({name: 'image', type: 'image', options: {hotspot: true}}),
  ],
  preview: {select: {title: 'title', subtitle: 'caption', media: 'image'}},
})
