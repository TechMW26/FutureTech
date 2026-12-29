An API failure can be technically well formed and still leave a person with no useful next step. A response may contain a status number, a descriptive sentence and a correlation reference, yet the interface might still erase the draft or offer a retry that repeats an uncertain action. Error formatting is part of the solution. The recovery behavior around that format is the larger design problem.

This guide uses a fictional supplier portal called Rowan Supply. Buyers prepare a request containing a delivery location and several item quantities. The examples are proposed design and acceptance exercises, not reports of a real customer's system or tests performed against MW Futuretech production. The objective is to define what a client can safely do when a request cannot complete as expected.

## Start with the recovery decision

Rowan's team identifies three different situations before designing an error object. A buyer may have submitted an invalid quantity, lost permission to use a delivery location, or encountered a temporary service problem. Those situations need different explanations and actions. Treating them all as Something went wrong hides information the buyer needs to recover responsibly.

The proposed worksheet asks what is known about the attempted action, what remains uncertain, which input should be preserved, and who can repair the problem. It also asks whether repeating the request could create another business action. Answering those questions first prevents the API team from designing a rich error schema that the interface can only turn into one generic red banner. The result should be a small set of meaningful client behaviors, not an elaborate taxonomy with no operational purpose.

## Use a common envelope without outsourcing semantics

[RFC 9457](https://www.rfc-editor.org/rfc/rfc9457.html) defines a standard problem-details format for HTTP APIs, including the application/problem+json media type. Rowan can use that common envelope while keeping responsibility for its own problem meanings. A standard representation does not decide whether a buyer should edit a quantity, contact an administrator or check the outcome of an earlier request.

The team should document those decisions alongside the public API contract. A supplier-specific problem needs a stable meaning that clients can implement and reviewers can explain. The proposed acceptance exercise asks a developer unfamiliar with the original implementation to choose the correct recovery action from that documentation. If the answer depends on private server code or a particular English sentence, the public contract is not yet sufficient.

## Separate identity from wording

RFC 9457 identifies a problem through its type URI reference; human-readable wording has another purpose. Rowan's client should therefore avoid using the title or detail sentence as the machine switch that determines its workflow. Editing a sentence for clarity or localization should not silently turn a repairable input problem into an unknown fatal error.

For the proposed fixture, the server returns the same documented problem type with two different human descriptions. The client should preserve the same recovery behavior while displaying the relevant text appropriately. Another fixture uses a previously unseen type. The interface should fall back safely rather than inventing a specific remedy. This approach lets the team improve copy without treating every punctuation change as a protocol migration, while still requiring review when the actual problem meaning changes.

## Keep HTTP behavior consistent with the body

Rowan's client should inspect the actual HTTP response and the expected representation before assuming it has a usable problem object. An intermediary might return a different body, an empty response or a page intended for a browser. A convenient JSON parsing helper should not turn those cases into an unexplained application crash that destroys the buyer's current draft.

The proposed test set contains a documented problem response, an empty error body, an HTML error page and malformed JSON. The client handles each without pretending they all carry the same detailed diagnosis. Where it lacks an interpretable problem, it can explain the limited known failure and preserve the user's work. The fallback is deliberately narrower than a confident assertion about why the supplier service failed. Actual status handling remains part of the client's documented response policy.

## Attach field repair to stable input identities

A quantity problem needs to point the buyer toward the relevant item. Rowan should define an extension contract for field issues that refers to stable input identities or documented paths. A server-provided field label alone may be ambiguous when several rows share the same item description. The client must map the issue to the form the buyer actually submitted.

The proposed fixture contains two similar line items and deliberately rejects only the second one. After the error arrives, the interface shows a clear summary and connects the relevant explanation to the correct quantity field. It preserves both values so the buyer can inspect the difference. Reordering rows during the pending request should not attach the message to whichever item later happens to occupy the second visible position. This is a relationship test between a submitted version and its displayed repair target.

## Preserve the work needed for recovery

An error response should not automatically reset Rowan's form to its initial values. The buyer may have spent time preparing locations, notes and quantities that remain valid. The product team should decide which submitted fields can be retained, which must be refreshed from an authoritative source and which require explicit revalidation before another attempt.

The proposed exercise rejects one field while leaving the rest of the request intact. It checks the actual rendered values, keyboard navigation and subsequent submission. A draft being visible is not enough if the next request secretly uses the original rejected payload. The team also considers a return after the session expires: preserving a draft locally and retaining authority to submit it are separate questions. Recovery should not bypass current permission checks merely because the user previously filled in the form.

## Describe permission failures without exposing another account

Suppose the buyer no longer has access to a delivery location. Rowan needs to explain the next authorized step without including private details about the location's new owner or membership history. Public error text should be useful to the current caller, not a convenient dump of the server's investigation.

The proposed review compares responses received by a permitted buyer, a buyer whose access was removed and an unrelated account. It asks what each response reveals and whether that disclosure is intended. The interface might ask an authorized administrator to review access or offer the buyer a permitted alternative. It should not encourage repeated retries against a location the buyer cannot use. This review belongs beside authorization tests because a correctly rejected action can still leak inappropriate information through its explanation.

## Treat unknown extensions as ordinary evolution

RFC 9457 requires consumers to ignore extensions they do not recognize. Rowan should exercise that behavior rather than assuming a strict object decoder is automatically compatible with future server additions. The client still validates fields it needs for its own documented behavior, but an unrelated diagnostic classification added by the server should not break every existing buyer session.

The proposed fixture adds an unknown extension to a familiar problem and another extension with a nested value. The client should retain its established recovery path. A separate case removes an optional field the interface would normally display. The fallback should remain understandable without manufacturing replacement data. These tests help distinguish a genuinely incompatible change to a required contract from a harmless additive field that an older client can safely leave alone.

## Keep private diagnostics behind the support boundary

RFC 9457's security considerations warn that problem details are not intended to expose implementation debugging information. Rowan can provide an opaque support reference while keeping stack traces, database statements, credentials and internal service addresses out of public responses. A useful buyer explanation rarely requires the exact exception object that a developer sees locally.

The proposed acceptance test injects a fictional private marker into an internal exception and verifies that it never appears in the public response or rendered error. It then checks that authorized support staff can still investigate through the intended diagnostic system. The exercise uses local fixtures rather than real customer messages. Privacy review should cover extension fields as well as the main detail sentence, because a carefully written title does little good if another property includes the raw underlying exception.

## Give support references a documented lifetime

An occurrence reference can help connect a buyer's report with the corresponding server event. Rowan should decide whether the reference is merely an identifier or an actual resource the caller can open. If it is a resource, it needs its own access and retention rules. A buyer should not gain visibility into another account by changing a reference value.

The proposed support exercise copies the reference from a failed request into an authorized investigation workflow. It confirms that the reference can be used without asking the buyer to send the entire request body. Another test attempts to open the same occurrence from an unrelated account. The expected behavior comes from the documented privacy contract. A reference that looks harmless on a screenshot can become a data access path if its backing endpoint is not reviewed.

## Make retry advice match what is known

Rowan should not attach a Try again control to every failure. A rejected quantity needs an edit. Removed permission needs an access decision. A temporary failure may justify another attempt, but an uncertain response after a request reached the server first needs an outcome check. These are different recovery operations even if the buttons occupy the same place.

The proposed fixture lets the server record the business action and then interrupts the client's receipt of the success response. The client should not infer that nothing happened merely because it cannot parse a successful result. The API's separate operation identity or duplicate-prevention contract must govern safe recovery. Problem details can describe a known problem; they do not by themselves prove that an earlier action never completed. The review should include that uncertainty instead of treating every missing response as a clean rejection.

## Avoid stale problems replacing current progress

A buyer can repair a field while an earlier response is still in flight. Rowan needs to associate each result with the request version that produced it. Otherwise, the late arrival of an old quantity error could overwrite a newer successful state or direct the buyer back to a value they already changed.

The proposed exercise submits version one with an invalid quantity, changes the value and submits version two. The fixture delivers the first response last. The visible result should follow the current operation and retain access to any genuinely relevant prior history without confusing it with the active state. The team records which request owns the error summary, field messages and submit-button status. This is a client coordination problem that a well-designed server payload cannot solve on its own.

## Explain errors where people can act on them

A server can return precise information while the interface hides it in a temporary toast that disappears before the buyer finishes reading. Rowan should decide which problems need a persistent summary, which belong beside a field and which require a whole-page state. A repairable form problem should remain available while the buyer makes the correction.

The proposed review uses keyboard navigation and a narrow viewport. It checks that the summary is discoverable, the relevant control remains visible and the error does not cover the action needed to fix it. When assistive technology testing is available, the team verifies actual announcements and focus behavior. Static markup checks alone cannot establish what every supported reader hears. Any untested combination remains an explicit limit in the acceptance report instead of being hidden behind a generic accessibility claim.

## Observe recovery rather than collecting messages indiscriminately

Rowan's team needs evidence that people can complete the task after an error. That does not require storing every submitted note, field value or raw response body in analytics. The proposed measurement plan uses bounded categories such as the documented problem type, whether a repair action was attempted and whether the operation later reached its known completion state.

The team reviews which categories could still reveal sensitive behavior and applies the appropriate retention and access rules. A support event and a marketing page view need not share a collection policy. The exercise uses synthetic local records and verifies the emitted fields directly. It does not claim a reduction in support costs or a measured conversion improvement. Useful observability starts with an explicit question and the minimum evidence needed to answer it responsibly.

## Own the public problem catalog

Rowan should assign responsibility for each documented problem type. That owner reviews meaning changes, supported recovery actions, privacy limits and older client behavior. Without ownership, a type initially created for one validation rule can gradually become a miscellaneous bucket whose callers no longer know what they may safely assume.

The proposed release exercise changes the explanation for one problem, adds an optional extension and introduces one genuinely new condition. It asks reviewers to classify each change and update the client fixtures appropriately. A type should not be reused for an incompatible meaning simply to avoid adding another entry. Documentation, implementation and consumer tests should tell the same story. Retirement also needs a plan so that stale clients have a sensible fallback instead of failing because an old explanatory page disappeared.

## Finish with an end-to-end repair exercise

The final proposed review begins with a buyer's invalid quantity and ends with a corrected, authorized request whose result is known. It includes the unfamiliar error body, unknown extension, removed location access and lost-response cases. Reviewers inspect preserved input, correct field association, actual permission decisions and the operation's recorded outcome. Every step is evaluated from the buyer's task rather than only from the validity of a JSON object.

A useful API problem is an agreement about meaning and recovery. Its format helps clients receive information consistently, while its product contract tells them what to preserve, explain and attempt next. Explore the [MW Futuretech journal](/insights) for related engineering decisions, see [our work](/work) for published product contexts, or [contact the team](/contact) about a workflow where a technically correct error response still leaves people unsure what happened.
