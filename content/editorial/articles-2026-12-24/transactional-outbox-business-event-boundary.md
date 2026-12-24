A service saves a request and then tells another system about it. The database write succeeds, but the notification step fails. Reversing the order is not a general solution: the message could escape even though the record is never committed. The difficult boundary is between two systems that do not share the same atomic operation.

This guide proposes a design review for a fictional repair business called Dockline. A coordinator confirms a repair request, and a separate scheduling service needs to learn about that confirmation. The scenarios are local acceptance exercises, not accounts of a deployed client system. They examine the transactional outbox as a way to preserve publication intent without pretending that a database commit proves another system has received or acted on a message.

## Name the business transition precisely

Dockline distinguishes a draft request from a confirmed request. The event should describe that approved transition, not simply announce that some row changed. A row can change because of a corrected spelling or an internal note, neither of which necessarily requires scheduling work. Naming the transition makes the publication rule reviewable before the team chooses a queue, worker or delivery library.

For the proposed first version, confirming request D17 records the new request state and an intent to publish a request-confirmed event. The event has its own stable identity and refers to the request and relevant revision. It is not a copy of every private field. The scheduling service needs enough information to perform its approved task, while other details remain in the source system behind its existing access boundaries.

## Understand the local transaction boundary

PostgreSQL's [transaction tutorial](https://www.postgresql.org/docs/current/tutorial-transactions.html) explains grouping database operations into an all-or-nothing unit. Dockline can use that local boundary to commit the confirmed request and the corresponding outbox record together. The transaction does not automatically include an unrelated external message service merely because the application calls both from one function.

The proposed review draws a box around the database operations and leaves the later delivery attempt outside it. This simple diagram prevents a misleading success claim. A committed confirmation establishes that the business record and its publication intent exist together. Delivery has a separate outcome that must be observed. Calling both steps save and notify does not remove the failure interval between them, and wrapping ordinary application code in a familiar helper name does not expand the database's authority.

## Persist intent before attempting publication

The [AWS transactional outbox guidance](https://docs.aws.amazon.com/prescriptive-guidance/latest/cloud-design-patterns/transactional-outbox.html) describes the dual-write problem and the use of committed outbox records for later publication. Dockline's proposed design adopts that separation: the request transaction creates durable intent, and a worker later attempts delivery. The outbox is not a promise that delivery has already happened.

A local fixture deliberately interrupts execution immediately after the database commit. The expected result is a confirmed request with pending publication intent, not an invisible missing notification. A second fixture fails before commit and should leave neither the confirmation nor its outbox record committed. Comparing these two states demonstrates the specific benefit of the pattern. It does not claim that the entire business process is atomic across every system that will eventually consume the event.

## Give the outbox a small explicit record model

Dockline's candidate outbox record contains event identity, request identity, event kind, creation order information, payload version and delivery state. The team chooses the minimum fields needed for recovery and interpretation. It avoids storing a large private request snapshot merely because serializing the whole object is convenient. Once copied into an outbox, data acquires another storage, access and retention surface.

The proposed review asks a maintainer to explain an individual pending record without opening private repair notes. They should be able to identify what transition it represents and which delivery process owns it. If a payload lookup is required, that lookup needs its own current access policy. The record model should make recovery practical while keeping clear which facts describe the original transition and which facts are intended to be read fresh from the authoritative request.

## Separate an attempt from a delivered outcome

A worker can read an outbox record, begin sending it and then disappear before recording the result. Dockline must account for that uncertain interval. Marking a record delivered before sending risks losing it. Marking it delivered only after acknowledgment allows a repeat if the acknowledgment was lost. This is why the proposed design treats duplicate delivery as a normal case to handle, rather than an exceptional violation of an imagined exactly-once transport.

The worker records bounded attempt metadata and a delivery outcome according to its actual observation. It does not mark a timeout as either definite rejection or definite success. An uncertain attempt remains recoverable under the chosen policy. The acceptance exercise checks the recipient's behavior when the same event identity appears twice, since the sender's careful state machine alone cannot prevent every repeated external observation at the failure boundary.

## Make the consumer's effect repeat-safe

For Dockline, receiving a request-confirmed event should not create two scheduling entries when the message repeats. The scheduling service needs an event-processing rule tied to stable identity and its own durable state. A temporary in-memory set is insufficient evidence if the process can restart and forget what it handled. The design review should name the durable boundary that protects the consumer's business effect.

The proposed fixture delivers one event, restarts the test consumer and delivers it again. The final scheduling state should represent one intended request transition, with an understandable record of the repeat. This is a local test of the chosen application rule, not a claim that every integration can be made harmless automatically. If a downstream service cannot support repeat-safe behavior, the team must describe that limitation and choose an operational reconciliation process before relying on unattended retries.

## Decide what ordering the business needs

A repair request can be confirmed and later cancelled. Dockline should decide whether consumers require those transitions in request order and what happens when they arrive differently. A global total order across every request may be unnecessary. A per-request revision rule could be enough for a scheduling view that reflects current approved state. The required ordering comes from the business effect, not from a desire to assign a sequence number to everything.

The local exercise delivers cancellation before confirmation. The consumer should follow a documented rule rather than whichever handler runs last. It might defer an event until a missing predecessor is reconciled or compare the request revision before replacing state. The team should test the chosen behavior explicitly. A delivery system with some ordering features does not relieve the application of explaining what an older transition means when it is observed after a newer business decision.

## Coordinate workers without hiding ownership

More than one worker may be available to process pending outbox records. Dockline needs a claim or lease design that prevents routine concurrent work from creating unnecessary duplication while still recovering abandoned work. The exact database mechanism depends on the chosen stack. The important product question is whether an interrupted owner leaves a record permanently stuck or allows uncontrolled simultaneous attempts.

For a controlled fixture, two test workers compete for the same small set of records. The result should match the documented claim policy, and an expired claim should become recoverable. Avoid measuring success solely through the number of worker invocations. What matters is the final publication state and the consumer's protected effect. The test should also show that one worker cannot silently change another worker's record outcome without the expected claim identity or revision check.

## Keep retries bounded and visible

A malformed event will not become valid merely because it is sent repeatedly. Dockline's retry policy distinguishes transient delivery failures from records that require review. It defines an attempt budget, a delay policy and a visible state for work that can no longer proceed automatically. The outbox should not become a silent collection of forever-pending items that everybody assumes another component will eventually handle.

The proposed maintenance view shows pending age, reason category and the responsible event identity without exposing private payloads. A reviewer can identify a blocked request and decide whether to correct a producer bug, restore a dependency or use an approved reconciliation procedure. Retrying a business transition after its meaning has changed may require more than clicking send again. The interface should preserve enough history to explain the decision instead of resetting the attempt record to make the queue appear clean.

## Plan payload evolution before an old record returns

An outbox can retain an event longer than the application version that produced it remains deployed. Dockline should decide how a later worker interprets an older payload. A version field alone is not a compatibility policy. The team needs an agreed handling path for supported historical records and a clear refusal for records it cannot safely interpret.

The review fixture creates an event under one local schema, then runs the next worker version against it. The event must either be processed according to a tested compatibility rule or enter a visible review state. It should not be guessed into the new shape through permissive defaults that change its meaning. This exercise is especially useful for fields that control the business action, such as whether a scheduling request is provisional or approved, because a missing value can carry a larger consequence than a formatting mismatch.

## Avoid turning publication into a private-data mirror

The scheduling service may need an equipment reference and an approved time window. It may not need the full enquiry text, personal contact details or internal discussion. Dockline's payload review starts from the consumer's authorized task and removes fields that do not serve it. The same discipline applies to delivery logs and administrative screens, which can otherwise become another broad route to the copied data.

A local privacy fixture contains distinctive invented markers in fields that should not leave the source record. The test verifies that those markers do not appear in outbox payloads, delivery diagnostics or review exports. This is a safer way to inspect propagation than using real private records. The pattern's reliability benefit should not be purchased by copying every available field into every system that might someday find it convenient.

## Reconcile business state with publication state

A coordinator asks whether request D17 is confirmed. The business record can answer that question even while publication is pending. A separate question asks whether scheduling has acknowledged the transition. Dockline's interface should not collapse these into one ambiguous completed label. A useful operational view can show confirmed with scheduling update pending, if that is genuinely what the systems know.

The proposed exercise creates three records: an unconfirmed draft, a confirmed request with pending publication and a confirmed request whose event was acknowledged by the consumer. A reviewer should distinguish their next actions without inspecting raw tables. This is where the pattern becomes useful to the business owner. The outbox is not only a technical queue; it supplies evidence for explaining why an approved change may not yet be reflected in another system and who owns that remaining step.

## Choose retention with recovery in mind

Delivered outbox records can be useful for reconciliation, but keeping complete payloads forever may be unnecessary. Dockline defines a retention policy that distinguishes delivery metadata from copied business data. It also documents what evidence remains after cleanup, so a future incident review does not assume the outbox is an indefinite audit archive when it was designed as a bounded publication mechanism.

The proposed cleanup fixture includes pending, delivered and review-required records. Cleanup should follow the explicit policy for each state and must not delete unresolved work merely because it is old. The review also checks that archived delivery evidence does not retain fields the privacy policy intended to remove elsewhere. Reliability and retention need to be designed together; otherwise one team may promise replay from information another team is correctly scheduled to delete.

## Review manual replay after the business changes

An operator may ask to replay a blocked confirmation event after the repair request has already been cancelled. Dockline should distinguish resending an historical transition from issuing a new business instruction. The review action needs to show the event's original identity and revision alongside the current request state. A button labeled Retry must not silently create a fresh confirmation that reverses the cancellation.

The proposed fixture blocks a confirmation event, cancels the request through the approved local workflow and then opens the publication review screen. The operator follows the documented reconciliation policy. The consumer's final state should respect that policy, and the evidence should explain whether an old event was replayed, superseded or left for review. This case demonstrates why an outbox administration tool needs business context as well as delivery controls. Restoring transport availability is not permission to reinterpret an outdated event as a newly approved action.

## Rehearse the uncertain boundary directly

The final local sequence confirms a request, interrupts the worker after a send attempt, restarts it and repeats delivery. The consumer receives the same event identity twice and produces one intended scheduling effect. A separate sequence rolls back the original request transaction and produces no publication intent. These two exercises demonstrate the actual boundaries the design claims to protect.

A transactional outbox is useful when the team can explain its local commit, later delivery and downstream effect separately. It should make incomplete work visible and recoverable rather than wrap uncertainty in a stronger success label. Explore [our work](/work) and [software services](/services) for product contexts, read related decisions in the [journal](/insights), or use [contact](/contact) to discuss a workflow whose database changes and external events need a more dependable handoff.
