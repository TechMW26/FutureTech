## Worked example: an enquiry shared between two delivery teams

Consider a fictional company with two delivery teams, North and South. Each receives enquiries, assigns follow-up work and maintains internal notes. A coordinator can read enquiries assigned to their team. A supervisor can reassign a record within that team. A publisher can edit public company articles but has no reason to read private enquiry notes. These distinctions should be written as operations on resources before anybody designs a menu called Admin.

Start with four questions for each action. Who is the caller? What resource are they requesting? Which operation do they want to perform? Which current relationship makes that operation legitimate? A valid session answers only the first question. The remaining questions depend on the record, the business model and the permission policy. An account that successfully signs in is not automatically authorized to retrieve every object whose identifier it can discover.

For this example, a coordinator from North requests an enquiry belonging to South. The server should evaluate the team relationship before returning the details. It should not rely on the list page having hidden South's enquiries. People can follow an old link, copy a URL from a colleague or send a request outside the interface. The protected resource remains protected regardless of how the request arrived.

Now change the example: the same coordinator has explicit temporary access to one South enquiry for a handover. That exception needs a clear representation, an owner and an expiry policy. Avoid adding a broad supervisor flag simply because the interface needs one exception. The implementation should express the narrow relationship the business intended, so a temporary collaboration does not become permanent access to every unrelated record.

## Turn the policy into a readable matrix

Create a matrix whose rows are operations and whose columns describe caller scope. Include reading a summary, reading full details, adding a note, changing assignment, exporting records and archiving an enquiry. These operations have different consequences. Someone who may see a short queue entry may not need every attachment or internal comment. Treat summary access as an explicit representation rather than an excuse to return the full record and hide fields in the browser.

For every permitted cell, add a denied counterpart. A policy that lists only positive examples leaves the default unclear. The denied example should identify both the operation and the reason the relationship fails: wrong team, expired delegation, archived resource, missing assignment or insufficient role. These distinctions help engineers implement the rule without inventing additional privileges when a new screen is added.

Keep the matrix small enough to review with the people who own the workflow. If it becomes difficult to explain, the underlying permission model may be too broad or too entangled. Separate a public publishing workflow from a private enquiry workflow when their audiences differ. A single all-powerful administration role can be convenient during a prototype, but it should not silently become the production model for every employee.

Version the policy alongside the feature. When a new export or preview is introduced, review the existing matrix instead of assuming that the new route inherits the correct decision. Link each important operation to an automated acceptance test. This makes a later change reviewable: a colleague can see which business rule changed, which requests it affects and which examples prove that unrelated boundaries remain intact.

## Enforce access before shaping the response

A practical request handler should establish the caller's current authority before exposing protected data. Do not fetch a complete sensitive record, serialize it into a log and only then decide that the caller should not see it. Even when the final HTTP response is a denial, intermediate processing can create unnecessary copies. Keep the authorization boundary close to the resource access and review what diagnostic output occurs around it.

Bulk operations need the same care as individual requests. Suppose an export accepts a list of enquiry identifiers. Checking access to the first identifier does not establish access to the rest. Decide whether a mixed-authority request should fail as a whole or return only explicitly permitted records, then make the behaviour visible and test it. An export must not become a shortcut around the restrictions applied to the ordinary detail view.

Apply field-level decisions deliberately where the workflow requires them. A coordinator may be allowed to update a follow-up note but not change the assigned organization or publication status. Accepting an arbitrary object from the browser and copying every field into the database can expand the action beyond the button the person clicked. Define the permitted input fields for each operation and reject or ignore unrelated fields according to a documented contract.

Response shaping also matters after authorization succeeds. Give the interface the data required for its task, rather than every available attribute. This reduces accidental disclosure and makes the request contract easier to maintain. A queue row that needs a contact name and a status should not automatically receive unrelated account configuration. The smallest useful representation is often easier to secure, cache correctly and explain to future maintainers.

## Review time-dependent permission changes

Permissions are not frozen when a page opens. In the example, a coordinator loads an enquiry at noon, and a supervisor transfers it to another team at five past noon. The coordinator submits an edit at ten past noon. The server must decide using the current policy and record state, not merely the permissions that existed when the form was initially rendered. Otherwise, an old tab becomes a durable bypass around an intended access change.

Plan the user experience for that rejection. Preserve non-sensitive local input where appropriate and explain that the record's access or assignment changed. Do not report a generic network failure if the request was deliberately denied. If the person should request a new handover, offer that documented route rather than repeatedly retrying the same unauthorized operation. Recovery must follow the policy rather than undermine it.

Temporary access should have an explicit lifecycle. Record when it begins, when it expires, who granted it and which operation it covers. Review background jobs and downloadable links that may outlive the original session. A report generated while a person was authorized may require its own access checks when it is later downloaded. The job's successful creation does not establish that every future retrieval should remain unrestricted.

Test permission removal while requests are active. A slow response started before a team switch may arrive after the interface has moved to a different scope. The client should not attach that response to the new workspace. Server-side authorization and client-side context ownership solve different parts of the problem. Review them together so that a correct server decision is not followed by a misleading display of stale private data.

## Make denied requests observable without exposing records

An authorization denial can help diagnose a stale link, an incorrectly configured role or an attempted boundary crossing. Record an operational event with a suitable request identifier, the operation and a safe reason category. Avoid storing the entire private enquiry merely to explain that its access was denied. Logging should support investigation while respecting the same data boundaries the application is trying to enforce.

Choose what the public error message reveals. A response that confirms a private record's existence may itself disclose information in some workflows. A more generic unavailable response can be appropriate, while internal operational evidence records the precise reason. The correct choice depends on the product's information model. Write it down and apply it consistently rather than changing the response whenever a particular screen needs an easier message.

Investigate repeated denials before treating them as an attack by default. A broken navigation link or a deployment with mismatched client and server expectations can produce many legitimate failures. Compare the event timing, operation and affected release. The goal is an actionable explanation, not a dashboard that labels every denied request as suspicious without enough context to distinguish configuration mistakes from deliberate misuse.

Give support staff a safe troubleshooting procedure. They should be able to establish the account scope and intended workflow without asking a customer to share session cookies or private tokens. A carefully scoped diagnostic identifier can help connect the visible error to an internal event. Do not create a universal bypass account or expose raw authorization internals as the quickest way to resolve routine support questions.

## Build a regression exercise around final state

In a safe test environment, create two teams, two enquiries and accounts with distinct permissions. Attempt each operation with the correct relationship, the wrong relationship, an expired delegation and no session. Assert the returned response and the final database state. A denial is incomplete if the server returned an error after already changing the record. Check that exports and attachments follow the same resource policy as their parent enquiry.

Include an update request containing extra fields that the role must not control. Verify that the permitted note can be changed without allowing a team identifier, owner or publication state to be reassigned. Repeat with an existing record and a newly created record, because create and update paths often use different validation logic. Review all alternate routes that reach the same underlying data rather than testing only the route linked from the menu.

Finally, perform the exercise after a role change and after a new endpoint is introduced. Keep the policy matrix, implementation and tests aligned. The outcome should be understandable to a reviewer who did not design the first version. In the fictional enquiry workspace, that means demonstrating that North's coordinator can do their work, South's records remain protected and an editor's public publishing access does not silently grant private inbox access. That is a meaningful authorization result, not merely an administration screen with fewer visible buttons.

Before approving a release, review the permission tests with somebody outside the implementation team. Ask them to choose one allowed action and one forbidden action for each role, then explain the business reason. If the answer depends on remembering a hidden exception in the code, make the policy clearer. The permission model should remain understandable when employees change teams, when temporary access expires and when a new export or attachment endpoint is introduced. That clarity is an operational safeguard as well as a development aid.

Keep the reviewed matrix available to future maintainers, including the reasons for temporary exceptions and the tests that prove their eventual expiry.
