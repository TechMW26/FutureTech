## Worked example: two coordinators revise one enquiry

Imagine a fictional enquiry record containing a contact preference, a follow-up note and an assigned team. Coordinator A opens the record in the morning. Coordinator B opens it later and changes the contact preference after speaking with the customer. A then saves the older form after adding a note. If the application replaces the whole record with A's copy, B's confirmed preference can disappear even though both people received a successful save message.

Describe the intended conflict policy before choosing an implementation. The service might reject A's stale save and offer a comparison, or it might support a narrowly defined merge for independent fields. Either policy requires evidence about the version A edited. A timestamp displayed in the interface is not enough unless the update operation actually uses a supported comparison to protect the write.

This example also shows why a generic last save wins rule can be misleading. A's save happened later, but the contact preference in A's form was older. Completion time does not establish that every field in the submitted object represents the latest intentional decision. The product needs to distinguish a new edit from an old value carried along by a form that was left open.

Use a safe environment to reproduce the sequence deliberately. Open two sessions, make B's change, then submit A's note. Check the final stored preference, note and version. A test that only checks each response status can miss the lost update. The acceptance result should establish that the intended information survived or that the conflict was presented clearly enough for a person to resolve it.

## Choose the unit of concurrency

Decide whether the protected unit is the entire record, a section of the record or an independently editable field group. Whole-record versioning is often easier to reason about, but it can produce conflicts when people edit unrelated sections. Finer-grained protection may reduce those conflicts while increasing the number of relationships the application must preserve. Choose according to the workflow rather than assuming that maximum granularity is always better.

Some fields are related even when they appear in different parts of the form. An assigned team and an assignee may need to change together. A publication status may depend on required content fields being complete. Merging those values independently can create a state that neither editor intended. Document the invariants that a combined update must preserve before implementing any automatic merge.

Keep server-generated fields distinct from editor input. A version counter, creation time or system status should not be copied from an arbitrary browser object without validation. The update contract should identify which values represent the editor's intended changes and which values support concurrency checks. Mixing these responsibilities makes it easier to accidentally overwrite metadata while trying to preserve business content.

Review bulk edits and imports separately. A list action that changes the status of many records can race with individual edits. Decide whether it checks each record's expected version, applies a narrow operation or reports partial conflicts. The policy should be visible to the operator. A bulk tool should not become an undocumented bypass around the protections used by the ordinary editing form.

## Make the comparison part of the write

A robust optimistic-concurrency operation compares the expected version and performs the update within the storage system's appropriate atomic boundary. Reading a version, comparing it in application code and then issuing an unconditional write can leave a gap where another update occurs. The exact mechanism depends on the database or API, so test the real operation rather than treating the idea of a version field as sufficient protection.

For an HTTP resource, the cited conditional-request reference describes one supported way to express an expected representation. The application still needs to define how its resource version is produced, when it changes and what a failed comparison means to the client. Do not add a header without ensuring that the server actually enforces the condition before modifying the underlying state.

Return a useful conflict result when the comparison fails. The client should be able to distinguish a stale edit from an unavailable service or invalid field. Avoid silently retrying the same full update with the newest version, because that can convert a detected conflict into the very overwrite the protection was intended to prevent. A retry must reflect a deliberate reconciliation of the intended change.

Keep the comparison token opaque to users where appropriate. A person needs to understand that the record changed, not necessarily the internal syntax of its version. The interface can explain the business conflict while the request contract carries the precise token. This separation helps the user make a decision without requiring them to interpret database metadata.

## Preserve the editor's work when a conflict appears

A conflict should not erase the draft that triggered it. Keep the editor's intended note or field changes available while retrieving the current server representation. Otherwise, the system protects one colleague's update by discarding another colleague's effort. The recovery design should preserve both the confirmed record and enough local context for a person to decide what still needs to be applied.

Present a comparison at the level the task requires. For a short follow-up note, showing the submitted note and the current note may be enough. For a complex form, identify changed sections and explain which server values are newer. Avoid a raw JSON diff as the default interface for non-technical users. The goal is a clear decision about business information, not exposure of the implementation format.

Offer actions with explicit consequences. Reload current data, copy my draft or apply a reviewed change can be understandable choices when implemented safely. A button labelled Try again may conceal whether it will merge, overwrite or simply repeat the rejected request. Write the action labels after deciding the actual conflict policy, and test that the stored outcome matches what the label promises.

Consider whether the editor's permission has changed alongside the record. A conflict can involve reassignment, archival or access removal, not just newer text. The recovery path must respect the current authorization decision. Preserving a local draft does not grant authority to write it back after the account loses access. Explain the available next step through the product's supported handover or contact process.

## Use automatic merging only where semantics are clear

Two changes to independent fields may be mergeable, but independence is a business property rather than a visual one. A phone number and a preferred contact method can be related. A due date and a reminder schedule can be related. Before automatically combining changes, identify the invariants and confirm that the merged record represents a valid, understandable state.

Append-only operations can sometimes express intention more clearly than full-record replacement. Adding a separate follow-up event differs from replacing the entire history field. That design may reduce certain conflicts, but it introduces its own requirements for ordering, duplicate prevention and editing or deletion of events. Choose the operation model because it matches the workflow, not merely because it avoids a difficult merge interface.

Do not merge free text mechanically without considering meaning. Combining two paragraphs can duplicate instructions, retain contradictory decisions or change the apparent authorship of a statement. A textual merge that has no syntax conflict can still be wrong. For important prose or operational notes, a human comparison may be more appropriate than an automatic concatenation that produces a plausible-looking result.

Record the result of a deliberate merge. The audit trail should distinguish an ordinary save from a conflict resolution where the editor reviewed newer information. Keep the record proportional and avoid storing unnecessary sensitive copies in broad logs. The purpose is to explain how the current state was reached, with access governed by the same business policy as the underlying record.

## Account for retries and uncertain completion

A request can succeed on the server while its confirmation is lost. If the client retries with the original expected version, the server may report a conflict because the first attempt already changed the version. The recovery path should consider that possibility before telling the person that a colleague changed the record. A safe operation identity or a supported status check can help distinguish duplicate delivery from a genuinely competing edit.

Do not disable conflict protection to make retries feel smoother. An unconditional second save can overwrite a later legitimate change that happened after the first attempt. Reconcile the operation's result and the current record state according to the application contract. The important outcome is preserving the intended edit exactly once where required, not making every repeat request return an identical success message regardless of intervening work.

Review autosave separately from explicit save. A rapid sequence of local edits may create overlapping requests from the same person. Their completion order can cause the editor to display an older confirmation or store an earlier draft if the implementation lacks clear ownership. The client should know which draft version each request represents, while the server protects the record against incompatible updates.

Keep save status language tied to confirmed state. Saving, saved, conflict and uncertain are different states. A generic checkmark after any completed request can mislead a person into closing the page before resolving a rejected update. Test the status indicator alongside the final stored record, especially when delayed responses arrive out of order.

## A concurrency review that tests the business outcome

Create two authorized sessions and edit the same record with different intentions. Test an independent note change, a related-field change, an archive transition and a permission change. Submit in both orders and verify the final data. Where conflicts are expected, confirm that the local draft remains available and that the recovery actions describe their consequences accurately.

Repeat with a duplicated request, a lost confirmation and overlapping autosave attempts. Inspect version changes and audit events to establish whether one intended operation produced one appropriate result. The service should not treat every timing variation as another business decision. Keep the test focused on what the editors intended and what the record ultimately says.

Finally, ask a non-technical reviewer to resolve a representative conflict without an engineer explaining the storage model. They should understand what changed, what remains unsaved and what their next action will do. Protecting records is only half the task; helping people recover their intended work is what turns concurrency control into usable business software.
