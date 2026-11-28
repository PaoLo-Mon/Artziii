# Artziii Sanity Studio

The Studio manages the complete portfolio settings document and project documents for the Artziii site.

From the repository root, run `npm run studio` for local editing. The hosted Studio is `https://artziii.sanity.studio`; set `VITE_SANITY_STUDIO_URL` to that URL in the frontend environment to expose the Admin link in production.

## SQLite migration

Run the import script in dry-run mode first:

```powershell
npm run cms:migrate -- --sqlite "C:\path\to\artziii.sqlite"
```

For a write, set `SANITY_API_TOKEN` only in the current shell and pass `--apply --confirm-production` for production. Review the dry-run output and mapping first. The script does not delete documents missing from the source snapshot.

Build the Studio with `npm run studio:build`. The production schema and Studio are deployed.
