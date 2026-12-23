A record list feels slow, and someone suggests adding an index to every column used by its filters. That response is understandable: indexes are associated with faster searches. Yet a database supports an entire workload, including writes, imports and maintenance. A useful optimization starts by identifying which query is expensive, why it is expensive and which other operations would pay for the proposed change.

This guide follows a fictional service-enquiry application with a staff inbox and an occasional reporting export. It is a design exercise, not a description of MW Futuretech's production database or an endorsement of a particular hosting product. The worked review uses PostgreSQL terminology where the linked primary documentation applies. Teams using another engine should inspect that engine's plans and operational guidance rather than assuming the same syntax or behaviour.

## Define the slow action precisely

“Opening the dashboard is slow” leaves too many possible causes. The browser may be waiting for a large response, an authorization check, a query or an unrelated resource. Identify the user action and the request that owns its data. Record a concrete example: a staff member opening the newest unresolved enquiries for an assigned office. This provides a query and an expected result to investigate.

In the fictional application, the inbox and reporting export initially share a broad endpoint. The inbox needs a small page of recent records; the export needs many more fields. Before adding an index, the team separates those purposes in its investigation. A faster database cannot make an unnecessarily large browser response a good interface contract. The first review must distinguish database work from avoidable work elsewhere in the journey.

## Write the query contract before measuring

List the filters, ordering, returned columns and maximum result size. Specify whether office scope is part of the authorization boundary or merely a visual preference. Include how the query behaves when a filter is absent. A plan measured for an administrator's unrestricted account may say little about the query used by ordinary staff members.

For the exercise, an inbox request requires office scope, optionally filters status and sorts by creation time with a stable identifier as a tie-breaker. It returns a bounded page. The export has a separate permission and execution path. These are hypothetical requirements chosen to make the review concrete. The team can now compare candidate changes against the same behaviour instead of accidentally calling an altered query an optimization of the original one.

## Read an estimated plan as a hypothesis

The [PostgreSQL EXPLAIN guide](https://www.postgresql.org/docs/current/using-explain.html) describes how to inspect the query plan. Its explanation of estimated and actual information is an important starting point. An estimated plan expresses the database planner's expectations; it is not a stopwatch result for the complete browser interaction. Keep those categories separate in the review notes.

Read the plan in relation to the question being asked. Which steps locate candidate rows, apply filters, order the result and return the requested subset? Record the estimated rows at important stages and the assumptions those estimates suggest. Avoid treating an unfamiliar node name as a defect by itself. The useful question is whether the work represented by the plan is appropriate for the current data and query contract.

## Execute measurements in a safe environment

The same PostgreSQL documentation states that EXPLAIN ANALYZE actually executes the statement. That matters when a copied example changes data or invokes behaviour with consequences. Begin with representative read queries in an approved test environment. Follow the database team's procedures for anything that modifies records, acquires substantial locks or exercises external side effects.

The fictional review uses a controlled dataset with invented enquiries and a documented distribution. Nobody pastes a production mutation into an analysis session to see what happens. The team records the environment, query parameters and conditions for each run. This makes later comparisons interpretable and protects real data. Measurement is part of engineering work, so it needs the same attention to access and consequences as the feature being investigated.

## Use a realistic distribution of records

A thousand uniformly distributed test records can hide the behaviour of an office that owns most of the real workload. Build representative cases for common and uncommon filters, recent and old records, and empty results. These examples do not need private production content. They need distributions that exercise the decisions the query and planner will make.

For the exercise, one synthetic office has many unresolved items, another has very few, and a third has none. The team measures each case with the same query contract. It also includes a long-lived inbox whose older records remain queryable. A candidate index that helps the tiny office while leaving the busy one slow may still be useful, but the review must state that limitation rather than reporting only the most flattering test.

## Propose an index for a named access pattern

The [PostgreSQL index documentation](https://www.postgresql.org/docs/current/indexes.html) explains that indexes can speed retrieval while adding overhead to the system. This is the reason to attach each proposal to a specific access pattern. A list of frequently mentioned columns is not the same as a justified index design.

In the fictional inbox, office scope, status and ordering all matter. The team sketches candidate designs and checks the engine's documentation for the relevant index type and column rules. It does not assume that a single-column index on each field is equivalent to a suitable combined design. Each candidate has a stated purpose, a measured plan and a known cost to compare with the existing implementation.

## Do not confuse an index scan with success

A plan using an index can still process more data than the interface needs. Conversely, scanning a small table may be a reasonable choice. Treat the name of the access method as evidence about execution, not as a pass or fail badge. Review actual work and response behaviour under the agreed scenarios.

The example team finds a candidate that changes the plan but barely affects the measured inbox journey. The dominant remaining cost lies in requesting fields that the list does not display. They narrow the response contract and repeat the same cases. This avoids a common reporting error: celebrating that an index appears in a plan while failing to demonstrate that the person opening the inbox receives a more useful experience.

## Include write and import costs

The application does more than read enquiries. It accepts new records, changes status and occasionally imports approved historical data. Measure the operations that maintain the proposed index as well as the query it is meant to help. The cost may be acceptable, but it should be visible in the decision instead of appearing as an unexpected production symptom.

In the exercise, the team runs a bounded synthetic import in its test environment and compares it with the baseline. They also measure an ordinary status update and an individual insert. They avoid manufacturing a spectacular load test unrelated to expected use. The report says which operations changed and by how much in that environment. It does not turn synthetic timings into a universal capacity guarantee or a claim of lower hosting bills.

## Review sorting and pagination together

A fast first page does not prove that later pages behave well. Check the query used to move through the result set and confirm that ordering remains deterministic. If records can be inserted or updated while staff are reading, define the expected browsing behaviour before choosing a pagination mechanism. This is both a data-access and a product decision.

For the fictional inbox, the review records the expected effect of a new enquiry arriving between two page requests. It checks the plan for the actual next-page query rather than repeatedly measuring only the initial request. The [MW Futuretech portfolio](/work) provides broader product context, but this example does not claim that a listed product uses a particular pagination design. The technique is to measure the interaction that will actually ship.

## Keep authorization inside the measured behaviour

Performance work must preserve who can see which records. Do not remove a scope predicate to obtain an attractive timing, then report the result as a safe improvement. Likewise, a cache introduced during optimization needs the same access boundaries as the original query. Faster disclosure of another office's records would be a regression regardless of the measured response time.

The exercise includes two staff accounts with different scopes and an unauthorized record identifier. The review confirms that the optimized request returns the same permitted set and rejects the same forbidden access. These checks are limited to the application contract being changed; they are not a substitute for a wider security review. Their purpose is to prevent a routine performance adjustment from quietly changing an essential business rule.

## Plan deployment as a separate operation

A proposed index may be harmless to discuss and still require care to create on a busy table. Consult the engine's supported creation options, locking behaviour and operational procedures. Decide who monitors the change and what evidence would stop it. Do not infer production safety from the fact that an index was created instantly on a small laptop dataset.

For the fictional release, the database owner reviews the deployment method and a rollback plan before scheduling the change. The application team keeps the old query behaviour available while the operational work completes. The report distinguishes preparing a migration from applying it. A reviewed file in a repository does not prove that the production database contains the index, just as a successful local query does not prove the public endpoint uses it.

## Compare like with like after release

After deployment, verify the schema state and the actual application path independently. Compare equivalent requests with similar parameters and explain which measurements are influenced by caches or other conditions. Keep an eye on errors and write behaviour as well as the targeted read. If the improvement is limited to one scenario, report it at that scope.

The example release record separates local experiment results from production observations. It names the deployed revision and the query path checked. It also records what was not tested, such as an unusually large reporting job. This prevents a narrowly successful optimization from becoming a vague promise that the entire application is now faster. A useful performance claim should be small enough that another engineer can reproduce and challenge it.

## Maintain the reason for each index

An index can outlive the feature that justified it. Keep a brief register linking each deliberate addition to its access pattern, migration and measured scenarios. Review that register when filters, retention rules or query shapes change. A once-useful index should not become permanent infrastructure solely because nobody remembers who requested it.

In the fictional application, the team attaches its plan captures and test parameters to the inbox change. When the reporting feature later moves to a different workflow, the database owner can examine whether any related structure is now redundant. Removal deserves its own validation and operational review. The principle is not to minimize the number of indexes at all costs; it is to keep the system's maintenance obligations connected to a current, understood purpose.

## A practical acceptance exercise

Give a reviewer the original inbox request, a common filter, an uncommon filter, an empty result and a later-page request. Ask them to confirm equivalent permitted results before comparing timings. Then have them inspect a normal insert, a status change and the approved synthetic import. Require the report to identify both the benefit and the operations that maintain the new structure.

A second reviewer should be able to repeat the experiment from the recorded environment and parameters. They do not need to obtain the identical duration to the millisecond. They need enough information to determine whether the claimed direction of change is plausible and whether the resulting behaviour is correct. If the conclusion depends on an unexplained one-off run, the proposal needs more investigation before becoming a production change.

## Connect optimization to the service being delivered

A staff inbox is useful when people can find and act on the correct work. Its database plan supports that experience; it is not the product by itself. Discussions about [software and connected-product services](/services) should connect technical choices to explicit tasks, access boundaries and operational ownership. This hypothetical review makes those relationships visible without inventing performance outcomes for the company or its projects.

The finished artifact is a decision record: the named slow action, the query contract, representative data cases, candidate plans, read and write comparisons, deployment method and post-release evidence. Sometimes that record justifies an index. Sometimes it points to a smaller response, a corrected query or another bottleneck. Either outcome is more useful than accumulating structures because a page felt slow and an index sounded like the familiar answer.

When sharing that record, check whether a query capture contains real names, identifiers or sensitive filter values. A performance investigation should not create an uncontrolled copy of business data in an issue tracker. Preserve the structural information needed to understand the plan and use approved synthetic parameters where possible. If a production observation is essential, follow the organization's handling rules and limit access to the people investigating it. Clear evidence and careful data handling can coexist; neither requires copying an entire customer record into a public optimization discussion.
