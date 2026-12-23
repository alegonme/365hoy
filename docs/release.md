# Publishing 365hoy on GitHub Pages

## First deployment

1. Create an empty repository with `main` as its default branch. Put the
   contents of the project directory at its root. Include hidden files such
   as `.github/workflows/`. Exclude archives, local dependencies and `dist/`.
   Publishing the source makes the bundled reading data available immediately.
2. Run `npm run check` locally. Review the files to be committed, including
   the source credits and [distribution terms](../public/rights/NOTICES-AND-TERMS.txt).
   Push the reviewed revision. The npm flag `private: true` prevents accidental
   publication to the npm registry. It has no effect on GitHub visibility.
3. In **Settings → Pages → Build and deployment**, choose **GitHub Actions**
   as the source. The workflow is already included. Keep Actions enabled and
   allow the pinned GitHub actions used by the two workflows.
   Complete the [custom domain setup](#custom-domain) before directing traffic.
4. Set branch protections for `main`, require passing checks and review changes
   to workflows and integrity inventories. Restrict the `github-pages`
   environment to `main`. Enable deployment review where available.
5. Open **Actions → Publish Pages → Run workflow**, select `main` and run it.
   The build runs `npm audit --audit-level=high` against the lockfile. A high
   or critical advisory or a failure to complete the audit blocks deployment.
   Resolve the finding or retry after registry service is restored.
   Approve the deployment if the environment requires review. Follow the
   environment URL shown in the successful deployment.

## Custom domain

Use [https://365hoy.com/](https://365hoy.com/) as the canonical address.
The repository uses a custom Actions workflow. Pages ignores a CNAME file in
this mode. Configure the domain in GitHub and the DNS provider separately.

1. In the Pages settings for the owning GitHub account or organization, verify
   `365hoy.com`. Add the exact TXT record GitHub supplies and retain it after
   verification.
2. In the repository, open **Settings → Pages → Custom domain** and save
   `365hoy.com` before pointing web traffic to GitHub.
3. At the DNS provider, check existing web records before replacing any that
   conflict. Preserve email and verification records. Use the records below
   for GitHub Pages hosting. Create one record per address. Check the current
   [GitHub DNS instructions](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site)
   before making changes.
4. Once the DNS check passes and the certificate is ready, select
   **Enforce HTTPS**. Confirm that both HTTP and the optional www address
   redirect to the canonical HTTPS URL after deployment.

| Host | Record | Target |
| --- | --- | --- |
| `@` | A | `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153` |
| `@` | AAAA for IPv6 | `2606:50c0:8000::153`, `2606:50c0:8001::153`, `2606:50c0:8002::153`, `2606:50c0:8003::153` |
| `www` | CNAME (recommended) | `<owner>.github.io` with the actual account or organization name and no repository path |

Avoid wildcard records. Keep [domain verification](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/verifying-your-custom-domain-for-github-pages)
in place. If retiring the site, remove DNS records pointing to GitHub Pages
before detaching the domain or disabling hosting.

## What runs

[Check](../.github/workflows/check.yml) runs on pushes, pull requests and
calls from [Publish Pages](../.github/workflows/pages.yml). It includes
the Node suite and a Chrome session under a project subpath. Publishing
requires a manual run on main. A normal push never deploys the site.

The build job reconstructs the tested revision. After verifying the portable
site inventory, `tools/pages.js` adds the validated GitHub owner and repository
name to a metadata tag in the generated HTML. This supplies the About link
even on a custom domain. The local build omits the link. The deploy job
receives only Pages and identity-token write permissions.

## Verify the release

- Confirm HTTPS, the actual response headers and framing controls described
  in [SECURITY.md](../SECURITY.md). Enable private vulnerability reporting,
  secret scanning and dependency alerts where available.
- Follow the [browser checklist](qa.md). Hard-refresh the project URL.
  Check the website and repository links separately, all eight languages,
  both sessions and the attribution download. Test saved preferences on the
  canonical origin. Settings from a github.io origin stay on that origin.
- Record the deployed commit and deployment URL. Tag the reviewed revision.
  Review dependency updates and workflow pins before each release.

## Roll back

Revert the change on main through a reviewed pull request. Run Publish Pages
on the corrected revision. To withdraw the site, remove the Pages DNS records before unpublishing it.
Changing the site does not remove copies of content from a public repository.

[GitHub Pages workflow documentation](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)
