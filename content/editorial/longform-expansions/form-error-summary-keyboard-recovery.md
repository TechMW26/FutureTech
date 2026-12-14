## Worked example: correcting a project enquiry with three problems

Imagine a fictional project enquiry form containing a name, an email address, a preferred contact method and a message. The visitor enters a long explanation of their project, leaves the email incomplete and selects a contact method that requires another field. They submit using a keyboard. The form should help them understand every remaining requirement without making them reconstruct the work they have already entered.

Begin by writing the expected recovery journey in ordinary language. After submission, the person learns that the form was not accepted, can identify the affected fields and can move directly to a repair. Their valid message remains available. After correcting one field, they can submit again and receive an accurate explanation of anything still unresolved. Success appears only when the service confirms that the enquiry has been received according to the product's actual contract.

This scenario is intentionally more demanding than checking whether an email input shows a red border. It includes conditional requirements, several simultaneous errors and substantial existing effort. A form that handles it well is easier to use when someone makes an ordinary mistake under time pressure. A form that handles only a single empty field may still be confusing when real visitors provide more complicated information.

Use realistic labels and messages during design review. Short placeholders such as Error A conceal wrapping, focus and translation problems. Write the guidance a visitor will actually receive, including an example of the expected format where useful. The content designer and engineer should agree on what each message means before the interface begins deriving descriptions from internal validation codes.

## Build an error vocabulary around repair

Each error should identify the problem and the useful next action. Missing information, an unsupported format, a value outside an allowed range and a service outage are different categories. Avoid presenting all of them as invalid input. A visitor cannot repair a backend outage by changing a correct email address, and an unavailable service should not make them doubt information that was already valid.

Keep terminology aligned with the visible field labels. If the control says Company email, the error summary should not refer to Contact identifier. This consistency is particularly helpful when someone follows a summary link to a field outside the current viewport. They should recognize the same requirement at both locations without translating between the interface and the application's internal data model.

Conditional requirements need an explanation of the condition. If choosing a callback makes a phone field necessary, tell the person why the field is now required. Keep the visible instruction, validation rule and server contract aligned. A hidden field should not unexpectedly block submission, and a previously required value should not remain mandatory after the selection that required it has changed.

Decide which details belong in guidance and which would expose unnecessary internals. A database constraint name, stack trace or provider response is not a helpful repair instruction. The interface can give a concise explanation while an operational log records a safe diagnostic identifier. Clear language and useful diagnostics serve different audiences; combining them into one raw error message usually serves neither well.

## Connect the summary to the controls

For a multi-field failure, a summary can provide an overview before the visitor repairs individual values. Give it a meaningful heading and links whose labels explain the affected requirements. Choose the post-submission focus destination deliberately. The summary should be easy to discover through keyboard navigation and assistive technology, rather than appearing visually above the form while focus remains somewhere unrelated below it.

Each summary link should lead to the correct control or the appropriate grouped-field context. Radio buttons and related inputs may need a shared question or legend so the destination makes sense. A link that moves focus to an unlabeled container does not complete the journey. Test the destination as the visitor experiences it, including what is announced and whether the relevant control is immediately usable.

Keep inline guidance associated with the control it describes. A message placed nearby in the visual layout may not be programmatically connected. Review the rendered markup and accessibility tree, then test with the target assistive technologies where available. The aim is to make the requirement understandable when visual proximity is not available, not merely to decorate the field with a particular error class.

When an error is corrected, update both the field-level state and the summary consistently. A summary that continues to list a resolved problem creates doubt about whether the correction worked. Conversely, removing every summary item as soon as typing starts can conceal a requirement before it has actually been satisfied. Choose a clear rule for revalidation and apply it predictably across the form.

## Choose validation timing with the task in mind

Validation during typing can be useful for a requirement that is understandable immediately, but it can also interrupt the process of entering a value. An incomplete email is expected halfway through typing. Treating every partial value as a fresh failure can create visual noise and repeated announcements. Distinguish initial entry from a deliberate submission or a later correction of a known problem.

Field-exit validation and submission validation have different roles. A field-exit check can provide earlier guidance, while submission establishes whether the complete form currently meets the contract. Neither replaces server-side validation. Explain these roles in the component's behaviour specification so a later optimization does not remove a necessary check merely because another layer appears to perform a similar one.

Avoid moving focus automatically whenever a validation result changes. A person editing the message should not be pulled back to the email field because a delayed response arrived. Focus movement is an interaction decision with a noticeable cost. Use announcements and persistent guidance where appropriate, reserving deliberate focus changes for moments such as a failed submit when they help the person recover.

If validation depends on a remote service, handle delayed and obsolete responses. A response for an earlier value should not mark a corrected current value as invalid. Keep the result tied to the input version that produced it, and distinguish an unavailable validation service from a confirmed invalid value. The interface should not convert uncertainty into a confident accusation that the visitor's information is wrong.

## Preserve input without creating a new privacy problem

Retaining valid input after an error protects effort, especially for a long message. Start by preserving it within the current form state. If the product also stores drafts between visits, define which fields are retained, where they are stored, how long they remain and how they are cleared. A shared device changes the privacy implications of a convenient draft-restoration feature.

Do not assume every value should persist in the same way. A public project description may have different handling requirements from a sensitive identifier or a file attachment. The correct policy depends on the form's purpose and the organization's data practices. Make those distinctions explicit and avoid expanding retention simply because the browser offers an easy storage API.

A multi-step form needs a stable relationship between each step and the final submitted object. Going backwards to repair an email should not erase a message entered later. Changing a choice that affects required fields should update the relevant state intentionally. Test that the summary refers to the final visible requirements, not to values or errors left over from a previous branch of the form journey.

When a session expires, explain what can be recovered. If the visitor must sign in again, preserve appropriate work through the supported path rather than silently resetting everything. Do not expose a private draft through an unauthenticated recovery link. The recovery design should protect both the person's effort and the access boundaries that made the original form trustworthy.

## Handle service failure without inventing success

A local validation pass means the browser considers the input ready to send. It does not mean the server persisted the enquiry. Keep the submission state separate: ready, sending, confirmed, rejected or uncertain. The exact implementation can differ, but the interface must not display a success message merely because a request was initiated or a button animation completed.

A timeout after sending deserves careful language. The server may have accepted the request even though the browser did not receive the confirmation. If the backend supports a safe idempotent submission or status check, use that design to avoid duplicate enquiries. If it does not, give an honest recovery path instead of encouraging repeated clicks with no explanation of the uncertainty.

After a confirmed success, give the person a clear next expectation that the company can actually meet. Avoid inventing a response-time promise or a notification delivery guarantee. A confirmation can identify that the form was received and provide an official contact route if the visitor needs to follow up. That is more useful than a generic celebratory message that says nothing about what happened.

## Run a repeatable recovery review

Test two simultaneous field errors, a conditional requirement, a server-side validation rejection and a temporary service failure. Complete each journey using only a keyboard, then review it at enlarged text on a narrow viewport. Follow every summary link and confirm the resulting focus destination. Repair one problem at a time and verify that valid input and remaining guidance stay coherent.

Ask a reviewer to describe what they believe happened after each submit attempt. Did the enquiry reach the company, remain unsent or enter an uncertain state? Their answer should match the actual record state in the safe test environment. A form is recoverable when people can locate a problem, understand the next step and retain their work without being misled about the outcome.

Keep the recovery script with the form's release checklist and rerun it when fields, conditional questions or backend validation rules change. A small wording change can alter which control a summary link should target. A new required field can introduce a failure that the old review never exercised. Treat the script as a practical description of the current form, not as a certificate that every future version will remain accessible automatically.
