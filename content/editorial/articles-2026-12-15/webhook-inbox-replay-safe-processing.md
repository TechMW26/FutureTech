A webhook is an invitation to reconcile a change, not proof that a business action has already happened. That distinction becomes useful the first time a provider retries a delivery, a worker stops halfway through processing, or a person presses a redeliver button after an uncertain result. A reliable integration needs to explain what it received, what it accepted and which effect it actually produced.

This guide develops a fictional enquiry integration for a small service team. A partner sends events when an enquiry changes, and the receiving application updates an internal queue. The example is a design exercise, not a description of a deployed MW Futuretech integration. Its purpose is to make the decisions around duplicate delivery, recovery and evidence concrete enough for a team to review before shipping.

## Start with a delivery and an effect

Write two separate records on the design board. One represents the provider's attempt to deliver an event. The other represents the business operation the application intends to perform. A single business change may arrive through several delivery attempts. Conversely, one event may require several internal operations. Confusing these units makes both deduplication and support harder than they need to be.

In the enquiry example, the delivery has a provider, event identifier, event type and receipt time. The intended operation is to reconcile one enquiry with its current permitted source state. A notification to a staff member is a further effect, with its own status. The interface should not label all three things processed simply because the initial HTTP request returned a successful code.

Agree on the application's completion contract. Does acceptance mean the event was durably recorded for later work, or that all work completed synchronously? A durable inbox often makes that boundary easier to maintain. If the application acknowledges before it can recover the event after a restart, it risks telling the sender that a change was accepted when no durable record exists.

## Verify the sender before trusting the payload

Use the provider's documented verification mechanism and protect the associated secret. Do not put credentials in the receiving URL or copy them into routine logs. Verification often depends on the exact received bytes, so review the provider's requirements before a framework transforms the request body. A syntactically valid JSON object is not evidence that it came from the expected sender.

The [GitHub webhook best practices](https://docs.github.com/en/webhooks/using-webhooks/best-practices-for-using-webhooks) are a useful provider-specific example: they discuss secrets, HTTPS, event selection and delivery identifiers. Their exact timing and header conventions belong to GitHub. An integration with another service must follow that service's current contract rather than transplanting familiar header names and assuming they have the same meaning.

Treat successful verification as one check, not universal permission. Confirm that the event type and action are supported, that the installation or account is expected and that the referenced object belongs within the integration's scope. An authentic event can still be irrelevant to this application. Rejecting unsupported work early keeps the worker path smaller and easier to reason about.

## Keep the receiving path short and durable

The receiver should validate the bounded envelope, record the accepted event and acknowledge according to the provider's contract. Avoid performing a slow sequence of unrelated calls before responding. That sequence increases the chance of a timeout and another delivery attempt, while leaving the application uncertain about which effects occurred before the connection ended.

Store only what recovery needs. The full payload may contain personal or commercially sensitive information. Decide whether a restricted payload store, a reduced envelope or a later source lookup is appropriate. Include an event schema version where useful, and record a digest if it helps identify inconsistent payloads without spreading their contents. Storage convenience is not a reason for indefinite retention.

Make the durable insert and duplicate decision atomic. Two identical deliveries can arrive at almost the same time. A read-then-insert check without a uniqueness constraint can accept both. Choose a key that reflects the provider's documented event identity and account scope. The database should enforce the relevant uniqueness property rather than leaving it to the timing of two application instances.

## Define duplicate behaviour explicitly

A duplicate is not necessarily an error. If an accepted event is already queued, the receiver can acknowledge the repeated delivery without creating another unit of work. If the previous attempt failed, the application needs a controlled recovery route. Distinguish these states instead of returning a vague failure that encourages the sender to repeat work indefinitely.

Check whether the same identity arrives with different content. That may reflect a misunderstanding of the provider's identifier, an unexpected contract change or an integrity problem. Do not silently replace the first accepted payload. Record a restricted diagnostic and route the discrepancy for review. A stable identifier is useful only when the application understands what it identifies.

Keep the deduplication horizon aligned with recovery. Deleting every inbox key after a short interval can allow a late redelivery to produce a second effect. Retaining all raw payloads forever creates another problem. Separate the minimal identity and processing evidence from bulky or sensitive payload retention, then document the trade according to the business operation's consequences.

## Reconcile state instead of assuming order

Events may arrive later than the user expects, and delivery order should not be assumed unless the provider explicitly guarantees the order the workflow needs. In the fictional enquiry queue, a closed event might be processed before an earlier updated event. Applying each event as an unconditional replacement could reopen the enquiry using stale information.

Decide whether the event is a complete authoritative snapshot, a change to apply under a version rule or a signal to fetch current source state. A source lookup can simplify some cases, but it introduces permission, availability and rate-limit dependencies. The choice should follow the source's actual contract and the consistency the business task requires, rather than a universal preference for one pattern.

Where source versions or sequence values exist, preserve their meaning carefully. Do not compare unrelated timestamps as if they were a reliable global ordering system. A device clock, a provider update time and local receipt time are different observations. If the application cannot confidently order two changes, it should reconcile or flag uncertainty instead of inventing a precise history.

## Make each worker effect safe to repeat

A worker can stop after saving an enquiry but before marking the inbox item complete. On restart, it may process the item again. The business write therefore needs its own repeat-safety rule, not just the receiver's duplicate protection. Use an operation identity, a version-aware update or another appropriate mechanism that makes the repeated intention recognisable.

External notifications need separate care. A transaction that updates a local record cannot necessarily include an email provider or partner service. A durable outbox can record the notification intention alongside the business write, then a sender can deliver it with a controlled identity. The exact design depends on the available infrastructure, but the uncertain-outcome case should be written down before implementation.

Avoid claiming universal exactly-once processing. The useful promise is narrower: the application can identify accepted work, prevent duplicate effects under stated conditions and recover uncertain operations using evidence. That promise can be tested. A slogan about exactly once can conceal the boundaries where a downstream service or manual action still needs reconciliation.

## Give failures a limited and useful recovery path

Classify failures by the next sensible action. A temporary source outage may justify a delayed retry. A permanently unsupported event requires a different resolution. An access failure may need an owner to repair configuration. Retrying all failures with the same schedule can waste resources and bury the one case that actually needs human attention.

Set an attempt limit, a time budget and a place for unresolved work. A review queue should identify the event, the failed stage and the permitted recovery choices without exposing the whole payload to every operator. Do not let an old failed event remain invisible merely because the original sender stopped retrying. The application accepted responsibility when it acknowledged durable receipt.

Preserve the last useful error category and the history needed to investigate repeated failure. Avoid logging credentials or unrestricted message content. A maintainer should be able to distinguish invalid verification, unsupported type, failed source lookup and failed local write. These categories support action; a wall of repeated stack traces often does not.

## Design replay as a controlled operation

A replay tool should state which accepted event or reconciliation scope will run and what effects are allowed. Replaying a transformation against a test output is different from sending real notifications again. Give those operations distinct controls. An operator should not discover after pressing retry that it means repeat every external side effect without checking prior outcomes.

Require current permission for replay and inspect the present record state. The original event may be old, the account may have been disconnected or the enquiry may now be archived. A historical accepted event is not a permanent authorisation to change current records. Where replay would conflict with a newer state, explain the conflict and provide a reviewed reconciliation path.

Record the replay actor, reason, scope and outcome. Keep the original event identity and the recovery attempt identity distinct. This lets the team explain that one provider event was handled through several operational attempts, rather than making the history look like several unrelated customer changes. It also makes repeat-safety failures easier to spot.

## Build a small fault timeline before release

Use synthetic records to create a controlled sequence: receive one valid event, receive it again, stop the worker after its local write, restart it and request a replay. Write the expected final enquiry and notification state before running the exercise. The key assertion is the final business result, not merely the number of successful HTTP responses.

Add a late event, an unsupported action and an authentic event for an unexpected account. Check that each takes the intended path. Verify that restricted information does not appear in public error responses or general logs. Include a temporarily unavailable inbox store: if durable acceptance is impossible, the receiver should not pretend it safely accepted the work.

Then test two workers claiming the same item. The application needs a safe ownership or concurrency mechanism that fits its infrastructure. A lease may expire while a slow worker is still active, so the effect-level repeat protection remains important. These tests reveal whether queue ownership, local writes and external delivery share a coherent model.

## Make support questions answerable

An operator should be able to ask whether a particular provider event arrived, whether it was accepted, which account it belonged to and what the application did. The answer should not require searching raw production payloads by personal email address. Use controlled identifiers and scoped administrative views that make the operational history understandable.

Track a small set of useful measures: accepted events, duplicate deliveries, age of pending work, unresolved failures and recovery outcomes. A high duplicate count is not automatically a defect; it may reflect ordinary provider behaviour. The measure becomes useful when connected to a question, such as whether retries are increasing because acknowledgement is slow.

Assign ownership for contract changes. When the provider adds an action or changes a payload field, the integration needs a review rather than an optimistic assumption that the old parser will remain correct. Keep representative synthetic fixtures and a documented way to disable unsupported processing while preserving accepted evidence. A dependable integration is maintained, not merely connected once.

## Review the integration as a business handover

Walk the fictional service coordinator through a delayed enquiry update. They should see whether the source has changed, whether reconciliation is pending and whether someone needs to intervene. Avoid exposing engineering jargon as the only explanation. A clear pending state can be more useful than a green integration-connected badge that says nothing about the particular enquiry.

Review the source system and destination independently. A webhook delivery marked successful by the sender proves only part of the journey. The destination's accepted record and final permitted state provide the other evidence. If those disagree, the team needs a reconciliation route that is safe to run and specific enough to inspect, rather than a general instruction to try again.

For broader context, explore MW Futuretech's [web application planning guide](/services/web-application-development) and [published project portfolio](/work). The same design discipline applies across integrations: name the intended effect, preserve evidence at the handover and make recovery a supported workflow. A webhook becomes dependable when repeated delivery is an expected condition the system can explain, not a surprise it hopes will never occur.

Before closing the review, give the support team a deliberately awkward case: the provider shows a successful delivery, the local queue shows a completed worker, but the expected notification is absent. Ask them to identify the separate records and locate the failed boundary. If the only available response is to replay everything, the recovery design is still too broad. A better answer identifies the missing notification intention or delivery attempt and repeats only the permitted unfinished work. That exercise tests the usefulness of the evidence model under uncertainty, when ordinary success counters are least helpful. Keep its synthetic fixture and expected outcome with the integration tests so later refactoring does not quietly remove the distinction.
