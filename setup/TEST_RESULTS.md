# V9.3 test results

- `node --check` passed for app.js, packages-v8.js, production-v9.js.
- `test_browser_v93.py` passed 38 route checks with mocked API in Chromium, 1440px and 390px. Checks include public reference/confirmed labels, market price, source link, services, news, archive isolation, gallery count, facility overview, generic ceremony planning, staff catalog totals and no horizontal overflow.
- SQL migration was reviewed against existing V9 schema but was not executed on live Supabase or a local PostgreSQL server. Database grants/policies and live publication must be verified after installation.
- Earlier test results below apply to prior versions only.

# V9 verification
- JS syntax: `node --check` for all public JS.
- Chromium Playwright using inline HTML/CSS/JS and mock Supabase API: 96 route checks passed (1440px and 390px; un-migrated, migrated anonymous, migrated staff). No uncaught JS errors or horizontal document overflow in tested routes; confirmed packages shown only in migrated fixture; sample records hidden from public; archived booking, funeral, ceremony excluded from daily admin and retained in internal archive; correct tel links; mobile admin navigation opens. Fixtures only, not real rates or site data.
- Inline fixture was used because browser sandbox blocks HTTP navigation to the local test server. Static SVG resources in screenshots were inlined from the actual files. This is not a live Cloudflare deployment test.
- SQL migration reviewed against included V8 schema and prior migrations. No live PostgreSQL/Supabase server available here, therefore migration execution, RLS, upload, CRUD and concurrent exclusion enforcement must be tested on the real database or a staging copy before public launch. Back up first.

# V9.1 illustration restoration
- Focused Chromium fixture checks: 10/10 routes (home, services, halls, gallery, about; desktop before migration, mobile after migration). All 24 bundled WebP files decoded in the gallery, photo dialog opened/closed, hero illustration and package samples present; no horizontal overflow or uncaught JS errors in these checks. Actual image bytes were inlined because browser sandbox blocks local HTTP navigation.
- Full V9.1 route suite did not complete within the execution time limit; the previous 96 checks above refer to V9, not V9.1. Live Cloudflare/Supabase not tested.
- SQL 09/10 unchanged. No additional SQL needed for V9.1 after V9 installation.

## V9.2 signage checks (Chromium, mock API)

PASS 1920x1080 count=1 production_ready=True
PASS 1440x900 count=3 production_ready=True
PASS 1280x720 count=3 production_ready=True
PASS 1728x744 count=1 production_ready=True
PASS 390x844 count=1 production_ready=True
PASS 390x844 count=3 production_ready=True
PASS 1440x900 count=0 production_ready=True
PASS 1440x900 count=1 production_ready=False
PASS 1440x900 count=4 production_ready=True
PASS 1440x900 count=2 production_ready=True

Includes visible page rotation, unpublished record exclusion, empty and not-ready states, refresh and back-home navigation. Desktop viewports fit height and width for tested records; mobile supports vertical scrolling. No live database or Cloudflare deployment tested.
