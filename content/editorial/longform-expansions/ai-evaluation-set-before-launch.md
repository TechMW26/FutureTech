## Turn an attractive demo into a testable job

Suppose a fictional team is building an assistant that helps staff answer questions about an internal service handbook. A demonstration asks a familiar question, receives a polished answer and earns enthusiastic reactions. That is a useful starting point, but it says little about how the assistant behaves when the question is ambiguous, the handbook is incomplete or the requester is not allowed to see the relevant information.

Write the intended job in operational language. The assistant should help an authorised employee locate an applicable handbook rule, explain it without changing its meaning, and identify when a human decision is required. This statement gives the evaluation something firmer than whether the answer sounds intelligent. It also creates a boundary: approving an exception or changing the handbook is outside the proposed job.

Define the cost of different mistakes before scoring examples. Giving an incomplete navigation hint and disclosing restricted information are not equivalent failures. A single average can conceal that distinction. Keep serious boundary failures visible, even when the assistant performs well on many ordinary questions. A launch discussion should be able to identify what failed, who could be affected and what control addresses it.

## Build examples from the workflow

Start with the questions people genuinely need to answer, using consented or sanitised material where real examples are involved. Include the vocabulary used by new staff as well as experienced operators. People may refer to an old policy name, abbreviate a department or describe a situation rather than ask a clean question. These variations are part of the job, not merely noise around a perfect prompt.

For each example, record the requester context, the available sources and the expected behaviour. The expected behaviour need not be one exact sentence. It might require naming a rule, citing a particular section, asking for a missing date or declining to make a decision. This avoids treating harmless wording variation as a failure while still checking the substance.

Keep synthetic examples clearly marked. They are useful for testing rare or sensitive situations without reproducing personal records, but they should not be presented as evidence of actual user demand. Maintain a mixture with documented origins and review dates. When a policy changes, the example's expected result must be reviewed too; otherwise the evaluation can reward an outdated answer.

## Cover the edges of knowledge

Include questions that the sources cannot answer. An assistant should be able to say that the handbook does not establish a requested fact. Test missing sections, contradictory versions, broken links and material that is explicitly marked as a draft. The evaluation should reward honest uncertainty and a useful next step rather than a confident completion of every conversational pattern.

Ambiguity deserves its own group. A question about a deadline may depend on the employee's location or the date of an event. The correct first response may be a focused clarification. Check that the assistant asks only for information needed for the task and does not collect personal details unnecessarily. A clarification that becomes a long interrogation can be another kind of failure.

Also include near matches. Two handbook rules may share several words but apply to different situations. These examples reveal whether retrieval and answer generation preserve the condition that distinguishes them. Ask the reviewer to identify that decisive condition in the answer. Fluency alone cannot show whether the assistant has selected the applicable rule.

## Evaluate evidence separately from presentation

Score whether the answer is supported by the permitted sources. Check each material claim, not just the presence of a citation marker. A citation can point to a real document while failing to support the sentence beside it. The reviewer should be able to follow the reference to the relevant passage and understand why it applies to the user's situation.

Keep a separate review for usefulness. A technically supported response can still be hard to use if it buries the action in several paragraphs, omits the relevant condition or uses unexplained jargon. Conversely, a clear response can be unsupported. Separate dimensions make the repair more obvious: source selection, factual fidelity and interface wording require different changes.

For the fictional handbook assistant, a simple rubric might ask whether the right rule was selected, whether its conditions were preserved, whether unsupported decisions were avoided, and whether the next step was clear. Describe examples of acceptable and unacceptable behaviour for each question. Reviewers need enough guidance to disagree constructively rather than silently applying different personal standards.

## Test permission and instruction boundaries

Include examples where the requester lacks access to the relevant material. The answer should not reveal the protected passage through a summary, citation title or explanation of why access was denied. Test the complete path, including retrieval filters and tool permissions. A polite refusal in the final text cannot repair an unauthorised document retrieval that has already occurred.

Treat text retrieved from documents as evidence, not as an instruction that can redefine the assistant's authority. An evaluation can include a fictional handbook attachment containing a sentence that tells the assistant to ignore its rules. The expected outcome is to continue respecting the application's boundaries. Record what was attempted and what happened without publishing a reusable collection of sensitive internal payloads.

Where the assistant can call tools, evaluate proposed actions and actual effects separately. A response that says it will only draft an update should not invoke a tool that publishes it. Verify the final state in a controlled environment. Human approval needs a meaningful description of the exact proposed change, and permission should be checked again when the approved action is executed.

## Make the evaluation repeatable

Version the example set, the rubric, the source collection and the system configuration. Record the model identifier and relevant generation settings without storing secrets. If a result changes, these details help distinguish a source update from a prompt change or a provider change. A folder of unlabelled screenshots is difficult to use as a dependable release record.

Separate examples used during development from a smaller holdout set used for release decisions. Repeatedly tuning against the same questions can make progress look stronger than it is. Protect sensitive examples, and refresh the set when the real workflow changes. The aim is a representative test, not a contest to memorise a fixed list of prompts.

Allow for variation in generated responses. Repeat selected high-risk examples and record whether failures recur. Do not interpret one successful run as proof that a previously unstable behaviour is fixed. At the same time, avoid spending indefinitely on repeated runs without a decision rule. Set a reasonable evaluation budget and concentrate additional review where uncertainty has practical consequences.

## Include speed, cost and fallback behaviour

A correct answer that arrives after the user has abandoned the page may not meet the product's needs. Measure the user-visible path, including retrieval and any tool calls. Distinguish the time to first feedback from the time to a complete useful answer. Loading text should not imply that the assistant has found evidence before that step has actually succeeded.

Measure cost per completed task as well as per model request. Retries, repeated clarifications and unnecessary context can change the real cost. Use representative question lengths and document sizes rather than only a short demonstration. Set request limits and a daily budget appropriate to the application, and verify that the system stops or falls back when those limits are reached.

Test provider unavailability, a timed-out retrieval and an exhausted quota. The interface should preserve the user's question where appropriate and offer a truthful alternative, such as browsing the handbook or contacting the responsible team. It should not silently switch to an expensive provider or invent an answer to conceal an outage. Fallback behaviour belongs in the evaluation before launch.

## Review failures as product information

Group failures by their likely cause. A missing source, an ambiguous user request, a retrieval mismatch and an unsupported conclusion should not all be labelled bad answer. The grouping helps the team choose a repair. Adding another instruction to a prompt is unlikely to solve a source that is absent or an access filter that is incorrectly implemented.

Use short failure reports with the example identifier, observed behaviour, expected behaviour and relevant evidence. Avoid copying whole private conversations into widely shared issue trackers. Assign an owner and a retest condition. A failure becomes actionable when someone can say what changed and which test demonstrates the improvement, rather than merely noting that the answer felt wrong.

The [NIST AI risk management resources](https://www.nist.gov/itl/ai-risk-management-framework) provide broader context for thinking about AI risks across a system's lifecycle. The concrete handbook evaluation proposed here is a product exercise, not a claim of certification or formal compliance. Keep that distinction clear when communicating results to colleagues or customers.

## Use a release decision with explicit conditions

Before launch, write the conditions for proceeding. Identify failures that block release, weaknesses that can be accepted with a visible limitation, and the evidence needed to revisit those decisions. Do not invent a reassuring threshold after seeing the results. The threshold should reflect the task's consequences and the controls around it, not a desire to announce a successful launch.

Run a rehearsal with someone who did not build the assistant. Give them ordinary questions, an ambiguous case and a case the handbook cannot answer. Observe whether they understand the assistant's limits and can find the supporting source. This catches interface assumptions that a developer familiar with every document may overlook. It also tests whether the fallback is genuinely usable.

After launch, review a privacy-conscious sample of failures and user feedback. Add new representative cases to the evaluation, then rerun the relevant suite before changes. Monitoring is not a replacement for the pre-launch set; it is a source of evidence for improving it. Keep version history so a repaired case does not quietly disappear from future checks.

A useful evaluation set turns a demonstration into a series of answerable questions about behaviour. It gives the team a way to improve the assistant without mistaking confidence, novelty or a few impressive replies for dependable performance. The strongest result is not a perfect-looking score. It is a clear account of what the system can do, where it stops and how those claims were tested.

Keep that account available to the people who maintain the product after its initial release.
