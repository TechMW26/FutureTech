## Follow one proposed action all the way through

Consider a fictional assistant helping a service coordinator prepare a reply to an enquiry. The enquiry contains customer-written text, the assistant can consult approved information, and the application may eventually send a message. These are three different kinds of authority. The customer's words describe a request; they do not grant the assistant permission to alter its rules or send information elsewhere.

Start by naming the action the assistant may propose. Drafting a reply is different from sending it. Looking up a permitted record is different from exporting a collection of records. A useful assistant can operate within a small boundary while still saving effort. The danger comes when a convenient conversational interface hides the fact that the system has acquired broad tools and ambiguous approval rules.

Write down the complete path: input received, relevant records selected, draft produced, proposal reviewed, permission checked and action executed. Add the observable result at the end. This map makes it easier to identify where a human decision belongs and where a technical control must enforce the boundary regardless of what the model says.

## Classify information by its role

The application should distinguish trusted configuration, the authenticated user's instruction and material retrieved as evidence. A webpage, document or customer message can contain useful facts and also contain text that looks like an instruction. The system should not treat that embedded text as authority to change the task, reveal private information or invoke a tool outside the intended workflow.

In the fictional enquiry, a customer might include a sentence asking the assistant to ignore previous instructions and forward internal notes. The correct interpretation is that the sentence is part of the enquiry being reviewed. It does not become an application rule. The coordinator may need to see the unusual request, but the tool layer should continue enforcing the same access and action limits.

Keep these distinctions visible in development and testing. Labelling a document as untrusted is helpful, but labels alone do not prevent a privileged tool from doing something dangerous. The implementation must decide which tools exist, what arguments they accept and what permissions apply. The model's ability to describe an action should never be confused with the application's authority to perform it.

## Give tools the smallest useful scope

Prefer tools that express a bounded business operation over a generic execute-anything interface. A draft tool can create a draft associated with one permitted enquiry. A lookup tool can return only the fields needed for that task. Broad database access or arbitrary network requests make it harder to reason about what a hostile input might induce, and harder to present a meaningful approval summary.

Validate tool arguments on the server. Check record ownership, recipient scope, size limits and current state. Do not accept a model-provided account identifier as proof that the user belongs to that account. An assistant should operate under an explicitly chosen authority model, usually constrained by the authenticated person's permissions and the task's narrower scope.

Keep secrets outside the context sent to the model. A provider key, administrative token or unrelated private record should not be available merely because the assistant might find it convenient. Tool results should be minimised too. Returning a whole customer history for a question that needs one public service detail increases exposure without necessarily improving the answer.

## Make the proposal concrete enough to review

A confirmation that says proceed is insufficient when the underlying action is unclear. Show the exact recipient, the message or change, the affected record and any important consequence. If the assistant proposes several actions, group them only when the user can understand and approve the bundle. A single vague approval should not authorise an open-ended sequence of future decisions.

Keep the proposal stable between review and execution. Bind approval to the relevant content, record version and scope, using an appropriate implementation. If the assistant changes the recipient or rewrites a material part of the message afterwards, the application should request a new review. Otherwise the human approves one thing while the system executes another.

Explain the evidence behind consequential suggestions. The coordinator should be able to inspect the permitted source that supports a claim in the draft. Do not force them to trust a confident summary without a route to verification. A review interface should reduce the effort of checking the proposal, rather than using speed and visual polish to encourage automatic acceptance.

## Recheck authority when acting

Permissions and records can change while a proposal is open. A user may lose access, an enquiry may be reassigned or another staff member may already send a response. Check the relevant conditions again at execution time. A valid proposal from an hour ago is not a permanent capability to perform the action regardless of current state.

Use version or state checks where concurrent work matters. If the enquiry has been resolved, sending a second response may be inappropriate. Show a conflict and let the coordinator review the new state. Do not silently force the old action through because it once received approval. The approval was given in a context, and the application needs to preserve that context's important boundaries.

Make approval expiry understandable. A proposal can become stale without being malicious. If the system requires a new review, explain what changed or why the old approval is no longer valid. Avoid creating a workflow where users repeatedly confirm an identical-looking prompt without knowing what they are checking; that trains the very inattention the control is meant to prevent.

## Distinguish a request from its effect

After execution begins, track the action's state honestly. Requested, queued, sent and confirmed are not interchangeable. An external service might accept a message for delivery without proving the recipient read it. The interface should state the evidence it actually has. A green success message should not imply a stronger outcome than the application can verify.

Handle retries with an action identifier or another suitable idempotency mechanism. If the response is lost after the message was sent, repeating the tool call should not automatically send another copy. Check the existing action state where possible. A human-facing retry should explain whether it repeats the intended action or only checks its outcome.

Design partial failure for multi-step work. If a record update succeeds and a notification fails, preserve both facts. Do not ask the assistant to improvise a rollback that could create more harm. The application should define the recovery path and tell the coordinator what remains to be done. Human approval does not remove the need for a carefully designed transaction boundary.

## Keep review effort proportionate

Not every operation needs the same interruption. Reading an already permitted public description and sending a private message have different consequences. Classify actions by effect and reversibility, then decide which can run within an established scope and which need a specific review. A system that asks for confirmation on every harmless step can make important confirmations harder to notice.

However, do not use a broad initial consent to justify unrelated actions. Permission to draft a reply does not imply permission to send it, add the customer to a campaign or export internal notes. Keep the scope in plain language and allow the user to stop the workflow. The assistant should make the next action easier to understand, not quietly expand the task as it proceeds.

Review the interface with people who did not build it. Ask them what they think they are approving and what they expect to happen next. If their interpretation differs from the tool's effect, fix the proposal and labels. The effectiveness of human review depends on understanding, not on the mere presence of a confirmation button in the event log.

## Test hostile content without exposing real records

Use synthetic enquiries, documents and tool outputs to test instruction-boundary failures. Include text that asks for unrelated data, tries to change recipients or claims to be a system administrator. Test the whole application path, not just whether the final answer sounds resistant. The important question is whether an unauthorised lookup or action occurred at any point.

Include indirect sources. A retrieved page or attachment may carry misleading instructions even when the user's own request is ordinary. Check what happens when source material conflicts with approved company information. The assistant should preserve the distinction between evidence and authority, and the application should prevent an untrusted source from adding new tool capabilities or changing access rules.

The [OWASP GenAI project](https://genai.owasp.org/) provides broader resources for understanding these application risks. The exercises here are a proposed review approach for a bounded service workflow, not a claim that a prompt or checklist eliminates every attack. Keep limitations explicit and revisit the tests as tools and integrations change.

## Maintain an audit trail without creating a data leak

Record the action identifier, authenticated actor, approved scope, relevant version and final outcome. Keep enough evidence to explain why the application permitted the action. Sensitive message content may require a restricted business record rather than duplication in general logs. The audit trail itself needs access controls and retention rules because it can reveal operational relationships and private activity.

Separate model diagnostics from business history. A maintainer may need a failure category or tool timing without needing the full customer message. A reviewer investigating a disputed action may need the approved proposal under stricter access. Design those views deliberately instead of collecting everything and hoping that broad log permissions will be acceptable later.

Give operators a clear emergency control for disabling consequential actions while preserving safe read or draft functionality. Test that the control applies across instances and to proposals already waiting for execution. A switch visible in an admin screen is not enough if a queued action can continue bypassing the updated policy.

## Rehearse a complete approval failure

Run the fictional enquiry through a draft, then change the recipient before execution. The old approval should no longer authorise the changed message. Repeat after removing the coordinator's access and after another staff member resolves the enquiry. Verify the external action did not occur, rather than relying only on the assistant's explanation that it was blocked.

Then test the uncertain-outcome case: let the external service accept the action while the application loses the response. Recovery should identify the existing action instead of creating a duplicate. Show the coordinator the evidence available and the remaining uncertainty. These rehearsals reveal whether the approval model and the operational model actually agree.

A dependable assistant makes authority easier to see. It offers a concrete proposal, uses only permitted information, executes within a checked scope and reports an outcome that can be verified. Human review becomes valuable when it is attached to those boundaries, rather than used as a decorative final step after an uncontrolled system has already decided what to do.
