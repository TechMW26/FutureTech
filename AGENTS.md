# Futuretech release requirements

Before every push to any GitHub branch or production deployment for TechMW26/FutureTech:

1. Check the working tree and preserve unrelated local work. Fetch all branches from the canonical `techmw` remote, pruning stale remote-tracking refs. Do not use the old origin mirror as the production source.
2. Inventory every remote branch and compare it with the latest main and intended release head. Inspect commits and diffs for branches with changes not yet integrated; do not assume main contains colleagues' latest work.
3. Merge outstanding branch changes into the release before publishing. Preserve branch ancestry and resolve routine conflicts. Retain the user's existing functionality, SEO, security and privacy requirements when integrating branches.
4. Inspect apparently unmerged branches for changes already integrated by squash/rebase, explicit reversions, or superseded work, so an old branch does not silently restore removed features. If conflicting branches require a product decision or would undo an explicit user instruction, explain the exact conflict and obtain direction rather than silently skipping it or publishing a regression.
5. Test the complete combined tree with focused tests, lint and production build. Fix integration failures before release.
6. Fetch again immediately before the push/ref update or deploy. If another branch or main moved, incorporate its relevant changes and repeat affected checks. Use an expected-head lease on main. A rejected lease requires reinspection; never force over concurrent work.
7. Verify the remote commit and production deployment independently. Report merged branches and any concrete unresolved blocker. Never describe a branch check or attempted merge as a completed integration.

This applies to manual changes, editorial releases, performance optimisations, scheduled maintenance and documentation pushes that trigger deployment. Keep this policy in the daily automation as well.
