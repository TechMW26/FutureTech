A batch correction has two different questions to answer. Which individual changes were acceptable, and which changes actually became part of the recorded business state? A screen can answer the first question confidently while still having no evidence for the second. That gap becomes particularly easy to miss when an application uses savepoints inside one larger transaction.

Consider a fictional maintenance company called Alder Works. An operator selects several equipment records and proposes a service-category correction. Some records might be eligible, while others need review. The following design exercise uses invented records and proposed acceptance tests. It does not describe a deployed MW Futuretech installation, a production incident or a benchmark. Its purpose is to make partial acceptance understandable before a team chooses the database mechanics.

## Define what the operator is authorizing

Alder's operator selects records A, B and C. The preview shows the old category and the proposed replacement for each one. Before discussing SQL, the product team must decide whether the operator is approving one indivisible correction or three independently acceptable corrections. These are different business promises, even when their interface initially looks identical.

Suppose the records belong to one coordinated maintenance plan. Updating only two could create an inconsistent plan. In that case, accepting partial results merely because savepoints make them technically convenient would violate the intended workflow. Alternatively, the records may be unrelated corrections where saving two and explaining the third is useful. The decision belongs in the operation contract and confirmation copy, with the rejected case clearly visible before work begins.

## Separate preparation from final persistence

The proposed application tracks a small set of operation states: prepared, being checked, awaiting final commit, committed, and failed. Per-record eligibility is recorded separately. A record that passed its checks is a candidate for the transaction's eventual result. It should not immediately acquire a green permanent Saved badge simply because its statements ran without an error.

This distinction also helps support staff interpret a delayed request. If the operator loses a connection after the final action, the browser may not know whether the server completed it. The screen needs a way to recover the operation's recorded result rather than translating a missing response into either total success or total failure. A local spinner cannot establish the state of a database transaction it can no longer observe.

## Place the savepoint around a meaningful unit

PostgreSQL describes a [savepoint](https://www.postgresql.org/docs/19/sql-savepoint.html) as a position within an existing transaction that can be used to undo later commands. For Alder's proposed partial workflow, one candidate boundary encloses the correction of a single equipment record together with its associated database audit entry. That grouping follows the business action rather than the arbitrary location of an exception handler.

The local fixture gives record B a deliberately invalid category relationship. The expected result of its rollback is that neither B's new category nor its associated success audit entry survives. A design that rolls back the category update but retains a successful correction entry would tell two incompatible stories. The team writes down the intended survivors and removals before implementing the statement sequence, making the expected behavior independently reviewable.

## Give the transaction one clear owner

Alder's request handler should know which component begins the transaction, which component creates each savepoint, and which component decides whether the outer operation can commit. A helper that silently starts or finishes its own transaction can break that ownership model. A helper that assumes it owns the connection may also interfere with another helper's savepoint naming or cleanup.

The proposed review follows the actual connection through the implementation. Every database action intended to participate must use the appropriate transaction context. A convenient repository function that obtains a fresh connection could put an audit row outside the intended boundary. This is an integration question to verify with the chosen driver and framework, not something established by seeing transaction-related method names in a source file. The acceptance exercise inspects both the resulting records and the operation trace.

## Recover the failed unit deliberately

The PostgreSQL [rollback-to documentation](https://www.postgresql.org/docs/19/sql-rollback-to.html) explains the behavior of returning to a savepoint, including the effect on later savepoints. Alder's design should use that behavior deliberately when a recoverable item-level failure occurs. Catching an exception is not by itself evidence that the database context is ready to process the next equipment record.

The proposed fixture makes B fail after one of its related writes has begun. The handler must restore the intended boundary before attempting C. The test then checks C's actual outcome instead of assuming the loop continuing means recovery worked. If the driver reports a broader failure or the connection becomes unusable, the operation must stop and record the uncertainty appropriately. Not every error can safely be reclassified as one rejected item.

## Do not mistake release for commit

The name release can sound like a completion event. PostgreSQL's [RELEASE SAVEPOINT guidance](https://www.postgresql.org/docs/19/sql-release-savepoint.html) describes how releasing a savepoint merges its remaining changes into its enclosing transaction context. Alder's interface should therefore avoid treating the end of one savepoint as evidence of an independently durable equipment correction.

The proposed sequence lets A pass, releases its local savepoint, and then triggers a whole-operation failure before the final commit. The expected business outcome is no committed correction from that outer transaction. This exercise is especially useful for reviewing notifications and progress counters. A message saying A was permanently changed would be misleading even if the internal savepoint work had completed exactly as intended. A better intermediate message describes A as checked or prepared, depending on what actually happened.

## Decide which failures stop the entire operation

Alder needs an explicit classification of errors. An invalid replacement category for one unrelated record may fit the partial-acceptance policy. A failed authorization check for the operator, an unusable database connection or an operation-wide rule violation should not automatically be treated the same way. Continuing after those failures could produce results the operator never had permission to request.

The proposed review gives each expected failure a decision: reject the item, reject the entire operation, or stop because the outcome cannot yet be established. That classification should be based on the application contract and actual failure information. It should not rely on searching an exception's human-readable text for a convenient word. Unexpected failures take the conservative documented path and remain diagnosable without exposing internal database details to the operator.

## Read the final database result

PostgreSQL's [COMMIT reference](https://www.postgresql.org/docs/19/sql-commit.html) describes final transaction completion and the different outcome when the transaction is already aborted. Alder should make the final success decision from the driver's actual transaction result, not merely from reaching the line where a commit was attempted. An invoked method and a completed operation are different evidence.

The proposed local exercise tests a failure immediately before completion and another at the application's response boundary. For a known rollback, the UI can explain that the proposed corrections were not saved. For an uncertain response after a potentially successful commit, it should offer a safe status check. The team must decide where a durable operation identifier and final summary belong so that an operator can recover without resubmitting blindly.

## Keep external effects outside the illusion of rollback

Alder might want to send an email or request a technician notification after changing a category. A database rollback should not be assumed to retract an email that a separate service already accepted. The proposed design therefore distinguishes database state from external delivery. A savepoint only governs work actually inside its supported transaction context.

For this exercise, the database can record an intent for later processing as part of the accepted operation. A separate delivery workflow then handles that intent under its own rules. This guide does not claim that the intent proves a person received a notification. The team can connect that distinction to the journal's discussion of [transactional outbox intent](/news-events/transactional-outbox-business-event-boundary). The important design choice is not to label an external effect reversible without evidence.

## Present a result that accounts for every selection

If partial acceptance is allowed, Alder's final summary should reconcile the selected set with the committed outcome. For example, A and C may be committed while B is rejected with a repair explanation. The operator should be able to identify each record using a stable business label and understand whether retrying only B is appropriate.

The summary should distinguish a rejected correction from a record that was already in the desired state, and both from an item whose outcome remains unknown. Collapsing all three into Skipped may be convenient for a counter but poor guidance for the next action. The proposed test starts from three selected identifiers and requires the report to account for all three exactly once. This is an accounting check on the operation's meaning, not a fabricated performance measurement.

## Recheck assumptions that can change during processing

The preview may be old by the time Alder processes the request. Another authorized operator could have changed B's category or removed its eligibility. The server needs a documented rule for evaluating that conflict at execution time. A savepoint can help contain a chosen failure boundary, but it does not choose the correct conflict policy for the business.

The proposed fixture changes one record between preview and execution. The team considers whether that should reject the individual correction or invalidate the entire batch under the selected workflow. The final summary must explain the observed result without pretending the preview was a reservation. This test should use the actual concurrency mechanism selected by the application and avoid claiming a universal isolation guarantee from a single sequential demonstration.

## Bound the size and lifetime of the operation

Partial handling does not justify letting an operator submit an unlimited batch. Alder should choose an operation size, response expectation and cancellation policy that fit the real service. A transaction held open while the server waits for slow unrelated network calls can make the workflow harder to reason about. Savepoints are a control tool, not an excuse to ignore transaction lifetime.

The proposed review uses small bounded fixtures and records statement count, transaction duration and failure behavior in the local environment. It does not extrapolate those observations into a production traffic-capacity promise. If the workflow becomes a background job, the UI must say that a job was accepted rather than presenting a committed batch result prematurely. That design change deserves its own state and recovery contract.

## Make the audit trail tell the same story

Alder's support view needs to distinguish attempted corrections from committed changes. It may be useful to retain a separate operation-level account of rejected items, but that record must be deliberately designed rather than accidentally surviving a partial rollback. Success audit entries should refer to the changes that truly became part of the recorded result.

The proposed test reviews the equipment records, operation summary and audit view together. If the database says A kept its original category while the audit claims an approved replacement, the operation has failed its meaning contract even if no exception reached the browser. The audit also needs a privacy boundary: an operator-facing rejection can explain an invalid selection without including a raw statement, connection string or another customer's record values.

## Rehearse recovery without repeating completed work

Alder's operator may refresh the page, return through history or press the submit control twice. The team should define how the same logical operation is identified and how a client obtains its final recorded summary. That policy is separate from the savepoint sequence, but it matters when the initial response does not arrive cleanly.

The proposed exercise completes the batch, discards the browser's response and then reopens the operation by its authorized identifier. The summary should reflect the committed result and permission checks should still apply. A missing browser acknowledgement should not cause an automatic second business correction. Conversely, an identifier alone should not allow an unrelated user to read the result. Recovery combines stable operation identity with current access, rather than depending on a button remaining disabled in one tab.

## Review the full acceptance sequence

Alder should also choose a readable result ordering. If records are processed in a different order from the operator's selection, the final report can preserve the original selection order while storing stable identities behind it. A support export should include those identities and explicit outcomes rather than relying on a transient row number. The proposed fixture sorts the equipment list between selection and review. The operator must still be able to connect each outcome to the original equipment record. This catches a presentation defect that transaction assertions alone would miss: correct database changes can still produce a misleading human summary when labels are assigned by the wrong position.

A useful review starts with the whole-operation policy and then runs the partial policy, if both are supported. It tests all eligible records, one rejected record, a failure after an intermediate write, an outer rollback after local releases, and a response lost after final completion. Each scenario checks the actual stored records, summary and relevant audit entries. None is considered passed merely because the HTTP request returned a convenient status.

A savepoint becomes useful when it expresses an intentional business boundary. It helps the application keep one rejected unit from contaminating unrelated work only when the surrounding transaction, error classification and user explanation agree. Explore [our work](/work) for product contexts or [contact MW Futuretech](/contact) to discuss an operation whose partial outcomes need to be understandable before another layer of recovery is added.
