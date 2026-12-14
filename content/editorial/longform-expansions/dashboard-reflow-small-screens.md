## Start with a decision, not a shrunken desktop

Consider a fictional dispatch dashboard used by a coordinator at a desk and later on a phone beside a loading area. On desktop, the coordinator compares several jobs, watches exceptions and assigns an available person. On the phone, the immediate question may be narrower: which job needs attention, what changed, and what can safely be done now? The same records support both situations, but the arrangement should acknowledge different space and attention constraints.

Shrinking every column until the desktop fits does not preserve that work. It preserves the outline of a screenshot. Equally, hiding everything except a large status badge can remove the evidence needed to act. Start by writing the decisions the page must support, including the information each decision needs. This produces a stronger responsive specification than a list of device names and arbitrary pixel breakpoints.

For each major element, describe its priority and relationship. A job identifier belongs with the job title. A delayed status needs its reason and observation time. An assignment action needs the currently assigned person. These relationships should survive reflow even when their visual arrangement changes. A person should not need to remember a value from another section to understand the action beside them.

## Inventory the content before rearranging it

Review the dashboard as a collection of information groups. Separate navigation, page identity, filters, summary metrics, record collections, selected-record detail and actions. Then identify dependencies between them. A filter that changes the record collection should remain recognisably associated with that collection. A detail panel should clearly state which record it represents. A warning should not drift away from the field or result it qualifies.

Give every group a minimum useful form. A summary metric might need a name, value, unit and comparison period. A chart might need its title, time range, legend and text explanation. A record card might require identifier, status, owner and next action. If the minimum cannot fit comfortably, the design needs a different presentation rather than smaller and smaller type.

This inventory also exposes accidental content. Some desktop dashboards accumulate repeated labels, decorative panels and metrics without a decision attached. Removing those elements can improve both mobile and desktop. However, that is a product decision to review openly. Do not use the mobile breakpoint as a hidden mechanism for deleting information that users still need.

## Reflow the reading order deliberately

Write a sensible document order before arranging columns. In the dispatch example, a useful sequence might be page heading, urgent notices, current scope, filters, results and selected detail. The desktop layout can place related groups beside each other while preserving that understandable sequence. Keyboard navigation and a linear reading mode should not feel like a random tour through the visual grid.

Watch for layouts that use absolute positioning to create an attractive desktop composition. The positions may become unrelated to the content when headings wrap or a translated label grows. Prefer layouts that let groups contribute their natural height. Reserve fixed or sticky positioning for elements with a clear purpose, and account for the space they occupy instead of covering the content underneath.

Test with longer real labels, not only the shortest examples. A customer name, an exception reason or a job description can change the height of an entire row. A responsive layout should accommodate that variation without moving the primary action into another record's visual area. Text clipping can be acceptable for a deliberate preview, but the complete value needs an accessible route.

## Treat tables as a specific design problem

A data table can contain meaningful relationships across rows and columns. Turning every cell into an independent block may make those comparisons harder. First ask whether the user needs row-by-row action, cross-record comparison or both. The answer should guide the small-screen presentation. There is no universal rule that all tables must become cards or that all tables must remain unchanged.

For a dispatch list dominated by individual jobs, a compact record layout may work well. Keep the identifier and status prominent, group owner and schedule together, and make the detail action explicit. For a comparison of measured values across several devices, retaining a table with a clearly bounded horizontal scroll area may be more honest. The rest of the page should still reflow normally.

Make any scrollable region discoverable and operable. Do not let a clipped last column masquerade as the end of the data. Keep the row identifier understandable while moving across the values, and preserve table semantics where the content remains a table. Explain specialised exceptions in the design review rather than accepting whole-page horizontal scrolling as an unavoidable consequence of having data.

## Keep filters usable when space is scarce

Filters are often the first casualty of a narrow viewport. A row of desktop controls becomes a tiny icon, and users can no longer tell which restrictions are active. Keep a visible summary of the current scope, such as the selected team, date range or exception state. An expandable filter panel can reduce clutter without concealing the fact that the results are filtered.

Inside that panel, use labels that remain visible after selection. Long option names need room to wrap or a suitable selection interface. Put apply and reset actions where their consequences are clear. If each change immediately refreshes results, explain loading and failure without moving focus unexpectedly. If changes are staged, distinguish the staged controls from the currently applied results.

After closing filters, return the user to a useful place. Restoring focus to the filter trigger is often clearer than jumping to the top of the document. Preserve selections across the expected navigation path, but clear them when the user deliberately resets the scope. A responsive redesign should not introduce a second, inconsistent filter model on mobile.

## Make actions fit both fingers and keyboards

The smallest visual button is not always the smallest usable control. Leave enough space for reliable activation and separate adjacent actions that have different consequences. A record's main action should not be squeezed between several nearly identical icons. Give unfamiliar icons a visible label or an equally clear explanation, especially for operations that change shared information.

Check what sticky headers and bottom action bars cover. The final form field, the last result and the page's own feedback must remain reachable. Include the on-screen keyboard in this review: a button that is visible before typing may disappear behind the keyboard when the user needs it. Scrolling the page should reveal it without losing the field's context or requiring an awkward precision gesture.

Keep focus indicators visible on the chosen surfaces. A pale outline against a pale card can technically exist while being difficult to notice. The keyboard path should follow the workflow, and opening a menu should not trap the user in an off-screen area. Review these interactions at enlarged text settings as well as at the default size.

## Give charts an understandable narrow form

A chart should not become an unreadable thumbnail. Decide which labels and comparisons are necessary, then choose a presentation that preserves them. That may mean fewer visible time points, a different chart orientation, a dedicated detail view or a text summary with access to the underlying values. The change should be explicit about what the reader is seeing.

Avoid relying on colour alone to distinguish series. Use labels, markers or other cues appropriate to the chart. A tooltip available only on precise hovering is a weak route to essential values on a touch device. If an interaction reveals detail, make the target and selected state understandable with touch and keyboard input. Keep the chart's time range and units visible outside transient feedback.

In the fictional dispatch dashboard, a trend could be accompanied by a sentence identifying the period and the operational question it answers. That sentence is not a replacement for all chart data, but it provides a stable starting point. Readers can then choose whether they need the detailed values. This approach also helps when the chart is loading or cannot be rendered.

## Test changing space rather than only named devices

Use a range of widths, zoom levels and text sizes. A split-screen tablet, a desktop browser zoomed in and a phone in landscape can expose similar layout pressure. Test the width where the design begins to become uncomfortable, not just the width selected in the design file. Breakpoints should respond to content needs rather than assumptions about a particular model of phone.

Include loading, empty, partial and error states. Skeletons should reserve plausible space without forcing the loaded content into an artificial height. An empty result should retain the active filter context and a clear way to broaden it. An error should not replace the entire dashboard with a small message while leaving sticky controls floating without any meaningful target.

Use the W3C guidance on [reflow](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html) as a reference when evaluating content at constrained widths. Treat any specialised two-dimensional content carefully, and check that its exception does not become an excuse for an otherwise broken page. The useful test is whether people can read and operate the experience without unnecessary movement between distant fragments.

## A practical review for the dispatch example

Give a reviewer three tasks: identify the most urgent delayed job, change the team filter, and inspect the evidence before reassigning it. Run those tasks on a narrow screen with long labels and enlarged text. Observe where the reviewer must hunt, remember hidden information or repeatedly open and close panels. Those moments often reveal stronger improvement opportunities than a static screenshot comparison.

Then repeat with the keyboard and with the network slowed. Verify that the selected record remains identifiable, that loading does not erase the current scope, and that an unsuccessful reassignment leaves a clear outcome. Rotate the device during an open detail view and confirm that the page retains its place. Responsive behaviour includes continuity while the available space changes.

Record specific acceptance conditions. The page should not have accidental horizontal overflow. Essential text should remain readable. Actions should remain reachable when the keyboard is open. Record relationships should remain clear, and changes should receive visible feedback. These conditions are concrete enough to revisit after a future component update, when the original visual review may no longer protect the layout.

Finally, compare the mobile and desktop versions as two presentations of one workflow. The same status should mean the same thing, the same permissions should apply, and the same completed action should produce the same shared state. Good reflow changes how information fits; it should not leave the mobile user working in a reduced and unreliable version of the product.
