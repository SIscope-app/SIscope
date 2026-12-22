# Maintenance

The site updates itself. A person does not need to run a deploy, edit data, or watch a dashboard. Everything below uses the free GitHub and Cloudflare Workers plans.

## How it runs

Once a day, around 6:00 AM America/Chicago, GitHub Actions runs `.github/workflows/data-refresh.yml` (workflow `410961748`). It fetches Arena, Epoch AI, OpenRouter prices, and the Open Agent Leaderboard, builds the worker, and deploys it only after the live pages return HTTP 200. The public "updated" time moves only after those checks pass. A second run at 18:00 UTC does the same job only if that day's refresh has not succeeded.

Each source is fetched on its own, with three attempts and a pause between them. If one source fails or comes back empty, that source keeps its previous file and the other sources still ship. If every source fails, the refresh stops and the live site stays on the last good deploy.

HTML pages are served with `Cache-Control: public, max-age=0, s-maxage=300, stale-while-revalidate=60`, so a new deploy reaches browsers and Cloudflare edges within minutes. Hashed `/_next/static/*` files stay immutable for a year. After `wrangler deploy` returns, the live checks wait up to 90 seconds for `/api/v1/models.json` on `https://siscope.app`, `https://www.siscope.app`, and `https://siscope.siscope.workers.dev` to carry that deploy's success time. They then request the public pages without a cache-busting query string, reject a year-long HTML cache, and confirm hashed assets stay immutable. A normal Cloudflare propagation delay is retried instead of rolling the deploy back.

A monthly job, `.github/workflows/keepalive.yml`, turns the refresh workflow back on through the GitHub API. GitHub disables schedules after 60 days with no commit. The daily data commit is the normal activity. The monthly job also pushes an empty commit if the repository has been idle for 40 days.

Dependabot opens one grouped pull request a month for npm and one for GitHub Actions.

## What an issue means

An open issue labelled `siscope-refresh` means the latest refresh did not finish. The comment names the failing step and includes the last lines of the log. The next successful refresh closes it. One open issue is enough. Later failures add a comment instead of a new issue.

| Failing step | What to do |
| --- | --- |
| Cloudflare secrets | In the repository secrets, set `CLOUDFLARE_API_TOKEN` (Workers edit on the `siscope` worker) and `CLOUDFLARE_ACCOUNT_ID` to the account in `wrangler.jsonc`. |
| Cloudflare token | The token was rejected by `wrangler whoami`. Create a new Workers edit token in Cloudflare and replace `CLOUDFLARE_API_TOKEN`. |
| fetch | Every source failed, or the build could not read the kept files. Open the log. A single source name in "kept their last good snapshot" is not this failure. |
| snapshot sanity | The merged data has a non-number, a price that is not above zero, or too few models. Look at the listed problem. The previous deployment is still live. |
| worker size | The worker gzip is over 2.8 MiB. Remove something from the worker script before the next refresh. The free plan hard limit is 3 MiB. |
| OpenNext build, lint, or typecheck | The log names the file. Fix that and push to `main`. |
| deploy | Cloudflare rejected the upload. The previous worker is still serving. Read the wrangler error in the log. |
| live checks | The new success time never appeared within 90 seconds, some public URL was not HTTP 200, HTML still advertised a year-long cache, a hashed asset was not immutable, or `/api/v1/models.json` did not carry this deploy's success time. The script rolls back to the last full-traffic version. If the log says rollback did not complete, run `npx wrangler rollback` from a checkout with the same Cloudflare secrets. |
| deploy artifacts | `wrangler.jsonc` is not pointing at `custom-worker.ts`, or the OpenNext build did not copy `public/_headers` to `.open-next/assets/_headers`. The previous deployment is still live. |
| snapshot commit | The new worker is live and checked, but git push of `data/` failed. The next successful refresh commits the snapshot. |

## If schedules stop

GitHub disables scheduled workflows after 60 days without a commit. The fix is one push, which the monthly job does when it can still run. If that job is disabled too:

```bash
gh api -X PUT repos/SIscope-app/SIscope/actions/workflows/data-refresh.yml/enable
gh api -X PUT repos/SIscope-app/SIscope/actions/workflows/keepalive.yml/enable
```

Then run the **Daily data refresh** workflow from the Actions tab (workflow dispatch). That does not need a new account. The workflow uses `GITHUB_TOKEN`.
