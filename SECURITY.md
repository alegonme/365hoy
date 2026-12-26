# Security and privacy

## Reporting

Send reports privately to the project owner. Use GitHub private vulnerability
reporting once enabled. Include the revision, browser and minimal steps. Remove
personal information, local settings and reading history from screenshots.
Do not post sensitive details in a public issue.

## Reader privacy

By default, settings live in the open page. About → Remember my settings
on this device opts into local persistence of language, liturgical profile,
display calendar and free advance. The liturgical profile can reveal a
religious preference. Avoid persistence on shared devices.

Unchecking the box or selecting Delete saved settings removes the reader's
record. The open page retains its choices until reload. This action does not
clear unrelated site data, browser history, cached pages or server logs.
A storage failure is reported in the settings dialog. If removal fails,
clear site data in the browser. At startup the reader attempts to remove
the four legacy settings that were stored automatically.

The reader saves no reading history, prayer or user identifier. It has no
analytics, API keys or account service. The host can see network metadata and
which language bundle is requested. External links lead to other sites.
Local storage is shared across paths on the same origin. Use a dedicated origin
for production and keep untrusted projects off it.

## Browser controls

The document starts hidden. Only a top-level browsing context imports the
application. This limits interaction in frames. The HTML policy blocks child
frames, scripts from external origins, connections, forms, workers and objects.
The page requests no referrer and opens external HTTPS links with opener isolation.

For stronger anti-framing protection, deliver these HTTP response headers
through a host or edge service with header control. Check the actual final
response with browser developer tools. A meta element cannot set frame-ancestors.

```http
Content-Security-Policy: frame-ancestors 'none'
X-Frame-Options: DENY
X-Content-Type-Options: nosniff
Referrer-Policy: no-referrer
Permissions-Policy: camera=(), microphone=(), geolocation=()
```

Keep the document policy in place. If the Pages endpoint does not send
anti-framing headers, the reader relies on its top-level window check.
A host or edge service with header support can enforce the restriction
before scripts run. See [MDN on frame ancestors](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/frame-ancestors).

## Repository controls

Checks run without write permissions or saved checkout credentials. The
workflow pins direct actions by commit and installs the browser test dependency
from the lockfile with install scripts disabled. Dependabot proposes weekly
updates. Review changes to transitive actions, runner images and the
Pages workflow separately. No production dependency is installed.

Source checks look for specific unsafe APIs, credential patterns and policy
regressions. They do not prove the absence of secrets. Enable repository secret
scanning, push protection, dependency alerts and JavaScript code scanning where
available. Require review of workflow changes and integrity baselines. Do not
grant workflows from untrusted changes access to deployment credentials.

The SHA-256 inventories detect drift from a reviewed commit. They cannot
authenticate a compromised origin or a change that replaces both the files
and their baselines. Keep an independently verified release digest. See
[release procedure](docs/release.md).
