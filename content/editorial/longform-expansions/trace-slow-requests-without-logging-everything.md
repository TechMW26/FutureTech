## Worked investigation: a slow enquiry confirmation

Imagine a fictional enquiry service where some visitors wait much longer than others for confirmation. The visible symptom is a button that remains in a sending state. The request may pass through an application handler, a database write and an optional notification step. Collecting every enquiry message in logs would create unnecessary exposure without necessarily explaining which part of that path consumed the time.

Begin with a precise question: where does the confirmation path spend time, and which delays affect the response the visitor receives? Separate successful requests from failures and distinguish the time until persistence from the time until an optional notification completes. If the product promises confirmation after storage, the notification may not need to remain on the critical response path. That is a design decision to review, not a conclusion that a trace can make by itself.

Choose a small set of representative requests for investigation. Include an ordinary fast request, a slow successful request and a failure. Compare the sequence of operations and their timing rather than reading the message body for clues. The useful context is often the route, operation category, result and release version. The visitor's private project description usually does not help establish whether a database connection or a downstream service was slow.

Treat this as an operational hypothesis exercise. A span that occupies a large part of a trace identifies time spent within an observed boundary. It does not automatically prove the root cause. That boundary may include waiting, retries or work performed by another component. Use the trace to choose the next focused measurement and verify the explanation before changing the system.

## Draw the critical path before adding instrumentation

Sketch the work required to answer the visitor. Mark operations that must complete before the response and those that can happen independently afterward. Include external calls, queue publication and storage boundaries. This diagram gives the instrumentation a purpose. Without it, a team can create many spans that are technically valid but do not explain the business journey anyone is trying to diagnose.

Give each observed operation a stable, meaningful name. A name based on a route template or action category is easier to compare than one containing a customer name or unique enquiry identifier. Keep high-cardinality and sensitive details out of labels that will be aggregated broadly. A measurement system becomes harder to operate when every request invents a different category for what is essentially the same operation.

Choose boundaries that correspond to decisions an engineer can act on. A single span covering the whole application may confirm that a request was slow without helping locate the delay. Thousands of spans around tiny implementation details can obscure the important path and add cost. Start with a small set of useful boundaries and add detail only when a concrete investigation requires it.

Record the distinction between application work and dependency work. If the handler waits for storage, identify that operation separately from response formatting. If it calls a notification provider, record the outcome without including credentials or message contents. This lets the team compare the path across releases and providers while keeping the collected data proportional to the diagnostic need.

## Preserve context across asynchronous boundaries

A request can start work that continues through promises, queues or separate services. The investigation needs a supported way to connect those operations without relying on private message text as a correlation mechanism. Use the tracing framework's context propagation model where appropriate and verify that the relevant boundaries preserve it. A collection of disconnected spans may look detailed while failing to explain the end-to-end path.

Review queues explicitly. The time a job spends waiting can differ from the time a worker spends processing it. Both may matter to a customer waiting for an export, but only one may belong to the immediate HTTP response. Record what the timestamps mean and avoid subtracting unrelated clocks or assuming that every system uses the same timing semantics. A timeline is useful only when its events have clear definitions.

Do not put sensitive data into propagation fields merely because they travel conveniently between services. Context used for tracing can cross system and provider boundaries. Keep it limited to appropriate diagnostic identifiers and documented metadata. If business data is required by the job itself, transmit it through the authorized application contract rather than disguising it as observability context.

Test context propagation in a safe environment with a deliberately slow downstream step. Confirm that the request and the related operation can be connected in the tracing view. Then test a failed dependency and a retried job. The result should make it possible to distinguish one customer action from its internal attempts without treating every retry as another independent business submission.

## Decide what to collect and what to omit

Create an instrumentation allowlist for useful attributes. It might include the route category, release identifier, dependency name, outcome and a bounded operation type. The exact fields depend on the service. Review each proposed attribute by asking what diagnostic question it answers and whether a less sensitive representation would answer the same question. If nobody can name a use, do not collect it by default.

Avoid raw request and response bodies in routine traces. A form submission, assistant prompt or uploaded document can contain information the team did not anticipate. Redacting a few known keys may not cover arbitrary text. Prefer recording that a validation category failed or that a dependency rejected a request, while keeping the underlying content in the authorized business system with its existing access policy.

Errors need the same care. An exception message can contain a URL with credentials, a query value or a provider response. Review the error reporting path rather than assuming that collecting exceptions is automatically safe. Capture a useful category and a controlled message where possible, with deeper inspection available through an authorized operational procedure when genuinely needed.

Define access and retention for the tracing system. Observability data can reveal internal architecture, usage patterns and account relationships even without message bodies. Decide who can inspect it, how long it remains and how it is removed. The operational tool is another data system, so its permissions and retention deserve explicit treatment rather than being inherited casually from a developer's personal account.

## Use sampling as a deliberate tradeoff

Tracing every operation at full detail can be expensive and unnecessary for a busy service. Sampling can reduce collection volume, but it changes what conclusions the data supports. Record the sampling strategy and avoid treating a sampled trace set as a complete count of all customer actions. Use the appropriate metrics or business records when a complete denominator is required.

Choose the strategy around the questions the team needs to answer. A representative sample may help explain common latency, while rare failures may require a different collection policy. The tracing framework and backend may offer several approaches, each with resource and privacy implications. Review the actual implementation rather than assuming a generic sampling percentage will preserve every important incident.

Keep a way to compare collected data with service-level measurements. If a latency metric shows a problem but the trace sample contains only ordinary requests, investigate the sampling and instrumentation coverage before concluding that the metric is wrong. Missing evidence can reflect the collection design. A healthy-looking sample is not proof that every visitor received a fast response.

Bound temporary diagnostic increases. During an incident, a team may need more detail for a limited period. Record the reason, scope and expiry of that change. An emergency setting should not quietly become permanent full-volume collection after the incident ends. Review the data volume and remove unnecessary attributes once the original question has been answered.

## Turn a trace into a testable improvement

Suppose the fictional enquiry trace shows that optional notification work delays the confirmation response. First verify the product contract: is persistence enough to confirm receipt, and how will notification failures be retried or surfaced operationally? Moving the work off the response path may improve latency, but it also creates a background responsibility. The trace identifies a candidate change; the workflow review determines whether that change is correct.

Implement the smallest change that addresses the verified cause and measure the same path again. Compare relevant conditions, including release, request type and dependency state. A faster test immediately after a cache warm-up is not necessarily evidence that the code change helped. Keep the measurements and the explanation together so another engineer can assess the practical limit of the result.

Check correctness alongside timing. The enquiry must still be stored once, associated with the right visitor input and visible to the authorized team. A faster response that loses a submission or hides a notification failure is not an improvement. Include final-state assertions in a safe test environment rather than optimizing only the duration of the HTTP request.

## A privacy-aware investigation checklist

Write the diagnostic question, map the critical path and choose the smallest useful instrumentation. Reproduce the delay in a safe environment where possible. Inspect a representative trace, form a hypothesis and add a focused measurement if the boundary is still too broad. Keep raw business content out of routine collection and document any exceptional access separately.

After the fix, verify the user-visible behaviour and the relevant final state, then review collection volume and retention. Remove temporary diagnostic detail that no longer serves a purpose. The useful outcome is not a tracing dashboard filled with more information. It is a defensible explanation of the slow path and a tested improvement that does not create an unnecessary repository of everybody's messages.

## Keep the investigation understandable after the incident

Write a short final account that connects the original symptom, the observed boundary and the tested change. Include the measurement conditions and the uncertainty that remains. If a dependency occasionally waited longer but the sample cannot establish why, preserve that limit rather than turning a plausible theory into a definitive root-cause statement. Link the account to the relevant release and regression test. This makes the investigation reusable when a similar symptom returns, while preventing a future team from applying an old fix to a different slow path simply because the interface looks familiar.

Repeat the measurement after deployment using the same workload. A quieter log stream is useful only if the team can still explain a failed request and verify that the user received the intended result.
