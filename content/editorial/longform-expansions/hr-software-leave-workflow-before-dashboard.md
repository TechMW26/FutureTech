## Start with one request moving through the organisation

Consider a fictional employee, Meera, who needs two days away from work. She wants to know which dates she can request, who will review them and how she will learn the outcome. Her manager needs enough context to make a decision without seeing unrelated personal information. HR needs a reliable record for later administration. A dashboard full of attractive totals does not establish any of those steps.

Map the request before designing the summary. Write down the states from draft to submitted, under review, approved, rejected, withdrawn or otherwise resolved according to the organisation's actual policy. Describe which roles can cause each transition and what must be recorded. This state model is a better foundation for the interface than a collection of cards labelled leave balance and pending requests.

Keep the example separate from legal or employment-policy advice. Leave entitlements, approval rules and retention requirements vary by organisation and jurisdiction. The product needs an agreed policy owner and a way to represent the applicable rules. The design exercise here is about making an established workflow understandable and dependable, not deciding what an employee is entitled to receive.

## Give dates and units a precise meaning

A request needs more than a start date and end date. Decide whether the range is inclusive, how partial days work and which calendar determines working days. A holiday, a weekend or a nonstandard schedule can affect the requested amount. Show the calculated duration with enough explanation that Meera can spot a mismatch before submitting, rather than discovering it after approval.

Store the requested units in a form that matches the policy. Days, half days and hours should not be casually mixed. If the system converts between units, document the conversion and the relevant schedule. A change to an employee's schedule should not silently alter the historical meaning of an approved request without an explicit adjustment process.

Review timezone behaviour for distributed teams. A calendar date representing leave is not necessarily the same kind of value as a timestamp recording submission. The interface should preserve the employee's intended dates when a manager opens the request elsewhere. Test month boundaries and regional date formats so a visually familiar date does not become an ambiguous instruction.

## Make the employee's review step useful

Before submission, show the dates, leave category, calculated duration and any information the reviewer will receive. Explain which optional notes are visible to which role. An employee should not have to infer whether a personal explanation will appear on a team calendar. Collect only the detail required by the approved workflow, and avoid making private medical or family information a casual free-text requirement.

Show the relevant balance carefully. Distinguish an available balance from a projected balance and explain whether pending requests are included. If the balance is temporarily unavailable, do not replace it with zero. A request can either wait for the required calculation or proceed under an explicitly supported policy, but the interface should not invent certainty to keep the screen visually tidy.

Let Meera correct the request without losing her work. A validation error should point to the relevant date or field and retain valid entries. If the request overlaps an existing one, identify the conflict in a privacy-conscious way. The repair path should be understandable without requiring the employee to contact a developer or repeatedly submit slightly different dates.

## Define who can review which request

Approval authority is a server-side rule. A visible approve button is only a convenience for someone who already has permission. Check the authenticated person's scope, the request's current state and any delegation rules when the action is executed. A manager should not gain access to another team's requests by changing an identifier in a URL or API call.

Account for ordinary organisational change. A manager may be away, an employee may move teams or a reviewer may leave the company. Define reassignment and delegation with an audit trail and a clear limit. Do not solve these cases by granting broad permanent access to everyone in an administrative group. Exceptional access should remain explainable and reviewable.

The [OWASP Application Security Verification Standard](https://owasp.org/www-project-application-security-verification-standard/) is a reference for security requirements and verification. Applying selected requirements can inform the implementation review; it does not by itself certify an HR product. The fictional leave workflow still needs specific tests proving that its own record and action boundaries work.

## Make the review decision explicit

A review screen should identify the employee, requested dates, duration and relevant operational context. Separate the employee's note from internal reviewer comments. If a rejection requires a reason, explain that requirement and show how the reason will be communicated. Avoid vague action labels such as done when the action actually approves a request and changes a shared record.

Check the current version before applying a decision. Another reviewer may already have acted, or the employee may have withdrawn the request. A stale screen should produce a clear conflict and a fresh view, rather than overwrite the newer state. This is particularly important when notifications bring several reviewers to the same request around the same time.

Keep approval and notification separate. Once the decision is saved, an email delay should not undo it or cause a second approval when the reviewer retries. The employee-facing history should show the authoritative outcome. Notification status can be tracked independently so an administrator can investigate delivery without guessing whether the underlying decision exists.

## Design changes after approval

People need to amend or cancel approved leave. Decide whether a change creates a new review, adjusts the original record or follows another policy-defined process. Preserve the history of what was approved and what changed. Silently editing the original dates can make payroll reconciliation and manager handover difficult because the record no longer explains earlier decisions.

Make partial changes understandable. If Meera changes one of two approved days, the interface should explain which part remains approved and which part needs review. A blunt cancellation of the whole request may be inappropriate. The data model should support the actual policy rather than forcing every exception into a general notes field that later reports cannot interpret.

Communicate the effect on balances and calendars. A cancelled day should not remain counted as both used and available. If downstream systems update asynchronously, show the current synchronisation state where it matters. Avoid presenting a final-looking total before all required adjustments have completed, especially where an authorised administrator needs to resolve a failed update.

## Keep the history useful and proportionate

Record the request's important transitions: who submitted it, who decided it, what changed and when. Retain the relevant policy context where needed to understand a historical calculation. The audit trail should answer a business question without exposing every private note to every person who can view the request's status. Different audiences can legitimately need different views of the same history.

Avoid placing personal request contents in general application logs or analytics. Operational monitoring can use request identifiers, transition types and failure categories without copying sensitive messages. Restrict access to exports and review retention. An HR record does not become harmless because it is included in a debugging attachment or a downloaded spreadsheet.

Give users a route to report an incorrect record. Correction should be traceable rather than accomplished through an unrecorded database edit. If an administrator can make an adjustment, the interface should show its scope and reason. This makes the system more understandable for both employees and maintainers when a discrepancy is raised months after the original request.

## Build the dashboard from settled definitions

Once the workflow is clear, define the summary metrics. Pending requests should count a specific set of states. Upcoming leave should use agreed date boundaries and account for withdrawals. Available balance should have the same meaning on the employee's page and the manager's authorised view. A shared label should not hide several inconsistent queries.

Choose summaries that lead to useful work. A manager may need requests awaiting their decision and upcoming team availability. An employee may need their next approved dates and unresolved requests. HR may need exceptions requiring reconciliation. These are related but different dashboards. Showing everyone the same large grid can expose unnecessary information while failing to prioritise their actual task.

Keep the underlying records reachable. A total without a way to inspect its contributing records is difficult to trust when a discrepancy appears. Preserve the applied scope and filters when moving from summary to list. If a metric is delayed, label its update time instead of letting users assume it reflects a decision made seconds earlier.

## Rehearse the workflow with several roles

Test Meera's request from beginning to end using separate employee, manager and HR accounts. Include an overlap, a partial day, an unavailable balance and an attempted review by the wrong manager. Confirm the final database state as well as the visible messages. A successful animation or email does not prove that the correct units were deducted exactly once.

Then introduce concurrency and recovery. Let two reviewers open the same request, have the employee withdraw it before one acts, and interrupt the network after a saved decision. Verify that retries do not duplicate transitions and that stale screens cannot restore an old state. These cases test the model that will later support every dashboard card.

Finally, run the employee path on a phone with enlarged text. The dates, duration, privacy explanation and action should remain readable. An error should not force the user back to the beginning. The strongest HR dashboard rests on this kind of ordinary, recoverable workflow: one request has a clear meaning, a permitted next action and a history that people can rely on.

Write the resulting acceptance cases in language the policy owner can review. That shared understanding makes later interface changes safer and helps distinguish a software defect from a deliberate policy change. The dashboard can then summarise a dependable process instead of concealing an unfinished one behind polished numbers.

Assign someone to rerun those cases after changes to calendars, approval roles or balance calculations, because each can alter the meaning of an otherwise familiar screen.
