## Worked journey: reviewing an attachment before removing it

Imagine a fictional project workspace where a coordinator reviews an attachment and can remove it from a draft enquiry. The attachment is visible in a list. Its row contains a preview action and a separate remove action. These controls look like a small detail, but they establish two different dialog journeys: one supports reading, while the other asks somebody to confirm a change. Designing them as the same generic popup would hide that difference.

Write the preview journey first. A person activates Preview, reads the attachment summary, follows any available download link and closes the preview. The record has not changed, so the return destination can remain the Preview control in the original row. Preserve the list position and current filtering. If the visitor opened the preview from the middle of a long result list, returning them to the top discards the context that made the preview useful.

Now write the removal journey. The confirmation identifies the specific attachment and explains whether it is removed from the enquiry, deleted from storage or simply hidden from this view. Those are different outcomes. After a successful removal, the originating row may disappear. Focus cannot return to a control that no longer exists, so choose the next logical attachment or a clearly labelled list heading. Make the empty-list state meaningful when the final attachment is removed.

Use this hypothetical example to separate presentation from state. A dialog can fade out beautifully while the removal request fails. Conversely, the server may accept the change while the browser loses the response. Define how the interface establishes the result before announcing success. The modal's visibility is an interaction state; the attachment's existence is a record state. Neither should be used as an unreliable substitute for the other.

## Make a focus map before polishing the animation

Sketch a focus map with the opening control, the initial dialog destination, the meaningful controls inside and the return destination for each exit. Include success, cancellation and failure. This map makes the review concrete: a colleague should be able to describe the next keyboard destination without guessing how the browser happens to behave. It also exposes cases where the design removes the only sensible return target.

For a long explanatory preview, the first meaningful destination may be the heading or an introductory region rather than a button below the fold. For a short editable form, the first field may be appropriate. For an irreversible confirmation, consider how the explanation is encountered before the final action. These are content decisions, so review them using realistic text instead of a two-word placeholder that will eventually become a paragraph.

Keep the tab order consistent with the reading order. Avoid using positive tabindex values to patch a visual layout whose source order does not make sense. Such patches often become fragile when conditional controls appear or translations change the arrangement. Start with a logical document structure and let the layout adapt around it. Test the final visible controls, including secondary links that the design team may have considered decorative.

A focus map should also address a changing trigger. Suppose a list refreshes while the dialog is open and the attachment row is replaced with a new element representing the same record. Store a durable reference to the record context, not only an assumption about a particular DOM node surviving. On close, check whether the original target still exists and is usable, then choose the documented fallback when it is not.

## Decide what keyboard dismissal means for unsaved work

A preview and an editor need different dismissal policies. Closing a read-only preview should usually be straightforward. Closing a form with unsaved changes requires a deliberate decision about preserving or discarding a draft. Do not attach a generic close handler to every route and assume that the same outcome will be appropriate for each task. Explain the data consequence in terms a visitor can understand.

Consider three editor states: unchanged, changed locally and currently submitting. For the unchanged state, closing can simply return to the list. For local changes, the product may preserve a draft or ask for a discard decision. During submission, determine whether the operation can safely continue if the editor closes and where its eventual result will be communicated. Avoid a state in which the window vanishes and the person has no way to learn whether their change happened.

If a secondary confirmation is needed, review the resulting interaction carefully. Stacking another modal over an existing modal increases the number of focus and return paths to manage. A clear inline discard choice inside the original editor may be easier to understand than several layered overlays. Whatever pattern is chosen, verify which content is active and which keyboard controls operate the current layer.

Do not make backdrop clicks the only way to cancel. A visitor using a keyboard or assistive technology needs an explicit, named action. At the same time, avoid letting a casual click outside a lengthy form erase work without warning. The visual treatment of a darkened background should not secretly define the persistence policy for an important business record. Document the policy beside the form's other acceptance requirements.

## Separate interaction errors from service errors

A field validation problem belongs near the field and in any appropriate error summary. A network failure belongs to the submission state. A permission failure may mean that the editor should stop offering an action that the account can no longer perform. Giving all three the same red banner makes recovery harder because they require different next steps. Write a distinct response for each before implementing the happy path.

When a submission fails, keep the dialog's content stable enough to recover. Preserve input where the product permits it, identify the unsaved state and avoid moving focus to an unrelated control. A retry should act on the intended record and current form values. If the record changed elsewhere, present the conflict rather than allowing a second attempt to overwrite a newer version silently. The modal's limited space is not a reason to omit conflict handling.

When the result is uncertain, say so. A connection interrupted after a request was sent does not prove that the operation was rejected. If the application supports a safe status check, use it before encouraging a repeat. For a removal, check whether the attachment remains associated with the enquiry. For a saved note, check the record version or confirmed content. These checks need an appropriate backend design; the dialog cannot manufacture certainty from a spinner.

Test failures after the person has scrolled within the dialog. Error guidance inserted at its top may be invisible if the reading area remains near the bottom. Choose an announcement and focus strategy that brings the problem into the interaction without resetting every field unnecessarily. Verify that the close and recovery actions still work with enlarged text, a software keyboard and the realistic length of a server message.

## Keep a modal usable on a short screen

A narrow phone in portrait orientation is only one constraint. A landscape phone can have much less vertical space, and a software keyboard can reduce it further while somebody is typing. Review a long form in those conditions. The action area should remain reachable, but a fixed button bar must not cover the final lines of content or the field currently being edited.

Choose which region scrolls and make that choice predictable. If both the page behind the modal and the modal body scroll independently, a touch gesture can move the wrong surface. If scrolling is locked everywhere, a long explanation becomes unreadable. Test at the edges of the scrollable area, where a swipe may transfer between surfaces, and verify that opening the dialog preserves the background page position for the eventual return.

Long titles and translated labels should wrap without forcing the close action outside the viewport. Give icons accessible names and enough interaction space rather than shrinking them to preserve a particular composition. The visual boundary of an icon is not necessarily the boundary of its clickable area. Use the actual rendered geometry and keyboard focus indicator when judging whether the action is usable.

For a dense preview containing images or a table, decide whether a dedicated page offers a better experience. A modal should not become a miniature browser window with its own nested navigation, hidden menus and multiple scroll traps. If the task has grown beyond a focused interruption, make the route stable and let visitors use the browser's familiar history and document scrolling. Simpler navigation can be the most effective accessibility improvement.

## A review script a colleague can repeat

Begin at the list without using a pointer. Reach the Preview action, open it and identify where focus lands. Read the title and explanation, visit every available control, then close it. Confirm the list position, filter and return target. Repeat from a different row so the test does not accidentally pass because the first control on the page is always the default destination.

Next, remove an attachment that has another row after it. Confirm the displayed record name, cancel once, then repeat and complete the operation in a safe environment. Check the next focus destination and the updated list. Repeat for the last row and the final attachment. These variations establish that the fallback behaviour reflects the record state rather than depending on an adjacent element always being present.

Finally, simulate a failed response, an expired session and a record removed by another person. Record the message shown, the retained input, the active keyboard region and the available recovery actions. Have a reviewer repeat the script at enlarged text and on a short mobile viewport. The purpose is not to collect a perfect screenshot of one state. It is to establish that each interruption returns the visitor to a useful, understandable next step.

The [W3C modal dialog pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/) is an additional reference for the interaction model. The detailed attachment workflow here is a proposed design exercise, not a claim about a deployed Futuretech feature. Use the reference to check the pattern and the exercise to check the product-specific consequences. Both are needed before calling the dialog complete.

Record the tested return destinations in the component's acceptance notes, so later changes to the surrounding list cannot silently invalidate them.
