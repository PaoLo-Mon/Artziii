import {defineCliConfig} from 'sanity/cli'

export default defineCliConfig({
  api: {
    projectId: '1modjogp',
    dataset: 'production'
  },
  studioHost: 'artziii',
  deployment: {
    appId: 'u7oefuxv3ep88eyb61k1fzub',
    /**
     * Enable auto-updates for studios.
     * Learn more at https://www.sanity.io/docs/studio/latest-version-of-sanity#k47faf43faf56
     */
    autoUpdates: true,
  },
})
