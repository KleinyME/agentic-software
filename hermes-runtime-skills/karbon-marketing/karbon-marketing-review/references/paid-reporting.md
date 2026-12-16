# Native paid-reporting baseline

Use for read-only reviews of paused or poorly performing Karbon ads. Do not change delivery switches, budgets or publication state to obtain a report.

## Extraction sequence

1. Open Ads Manager and verify the displayed account. Record the selected date window before interpreting results; an overview ending before the test cannot establish test-event absence.
2. Read campaign name, delivery status, attribution setting, spend, impressions and reach in **Columns: Performance**. Keep campaign rows separate from the account totals row.
3. Select **Columns → Performance and clicks**. Read link clicks, link CTR, CPC, landing-page views and cost per landing-page view for the same campaign/window. Keep link clicks distinct from Clicks (all), which includes non-destination interactions.
4. Reconcile the rendered screenshot with extracted page text. Meta virtualizes rows and columns: visible headers with absent cells are not zero-valued results. If the horizontal grid does not expose values, temporarily widen the viewport with `Emulation.setDeviceMetricsOverride` (a width of 3600 was sufficient for the tested preset), then activate **Refresh table data**, wait for the row values, and extract again. Restore the viewport with `Emulation.clearDeviceMetricsOverride` afterward. This changes the view, not campaign delivery.
5. Retain raw report text and a structured evidence file containing source URL, observation timestamp, report window, account/campaign identity, exact metric names, attribution setting and explicit missing fields. Use the same window when extracting ad-level image comparisons; do not declare an image winner from campaign aggregates.
6. Report the campaign's spend, not the account total. Preserve a dash as MISSING, not zero. Identify landing-page views as Meta-reported arrivals, not unique visitors or complete independent website traffic.

## Interpretation

- Diagnose delivery, click acquisition, measured arrivals and confirmed inquiries separately. A completed business request and an attributed Meta Lead are different facts.
- When clicks exist but landing-page views are missing, inspect measurement on the exact landing route and its consent rules before concluding visitors bounced or nobody arrived.
- Read the site's measurement contract and inspect its actual implementation. A pixel deliberately restricted to selected service routes does not measure every homepage arrival. Check any independent analytics separately rather than declaring the site wholly untracked.
- Compare other campaigns descriptively only when their objective, audience or destination differs. A cheaper earlier campaign is a useful lead to investigate, not a controlled creative winner.
- Keep low-click samples inconclusive for offer conversion. Use them to identify the next measurement or message test, not to invent a proven failure or automatic kill threshold.
