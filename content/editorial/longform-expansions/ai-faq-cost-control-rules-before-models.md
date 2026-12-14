## Separate known answers from generated assistance

Imagine a fictional service website with a small set of common questions about its projects, contact process and locations. The team adds an AI box because visitors sometimes ask questions in their own words. If every click on an existing FAQ calls a model, the site is paying to regenerate information it already knows. It is also introducing variation into answers that should remain consistent with reviewed company content.

Divide the experience into two paths. Preset questions should return prewritten answers immediately. Manually entered questions can first be matched against that reviewed knowledge, then use a model only when the product has a legitimate reason to do so. The distinction should be enforced on the server where costs occur, rather than relying on the browser to behave politely.

The goal is not to make the visitor understand the implementation. The interface should simply answer ordinary questions clearly and explain its limits. A preset answer can include a useful project or contact link. A manual answer can identify the information it used and avoid inventing company details. Both paths need a maintained source of truth and a clear owner.

## Build the deterministic answer set first

List questions the website can answer confidently from reviewed content. Include project scope, how to start a conversation and where to find official information. Give each answer a stable identifier and review date. Keep operational details such as contact addresses in one maintained place so the FAQ does not drift away from the footer or contact page.

Map common variations carefully. A person asking how to discuss a project may not use the exact preset wording. Simple normalisation and an explicit set of aliases can cover many such cases without a model. Be conservative when meaning is uncertain: two questions sharing a word are not necessarily equivalent. An incorrect deterministic match can be just as confusing as a generated mistake.

Keep the public answer set free of private administrative information. A FAQ does not need internal credentials, unpublished customer details or a complete operational handbook. Review the links too. A correct sentence leading to a broken or unrelated page is still an unsuccessful answer. This low-cost maintenance work often improves the experience more than changing the model provider.

## Put the billable boundary on the server

Keep provider credentials out of browser code, public assets and source-controlled configuration. The browser should call a controlled application endpoint that validates the request and decides whether a model call is permitted. Removing a key from a visible component is insufficient if an old endpoint still accepts unlimited traffic or the secret remains embedded in a generated bundle.

Validate the request shape and size before doing expensive work. Accept only the fields the FAQ needs, cap question length and reject unsupported payloads. Do not let a caller supply arbitrary system instructions, model names, token limits or provider URLs. Those are application decisions. A public endpoint that forwards caller-controlled settings can bypass the cost assumptions of the visible interface.

Check the deterministic answer path before consuming the AI allowance. Repeated clicks on known questions should remain useful even when the model budget is exhausted. Distinguish an invalid request from a quota refusal and a provider outage in operational records, while keeping public error text simple and free of internal details.

## Define layered limits with real scope

A session allowance can improve fairness for ordinary visitors, but a browser-generated identifier is easy to replace. Use a server-controlled session mechanism where appropriate and combine it with other abuse controls. Network-level limits can help, but shared offices and event venues may place many legitimate visitors behind one address. No single signal should be mistaken for a perfect identity.

Set limits at several levels: a short burst, a longer visitor window, a provider concurrency ceiling and an overall budget or request allowance. The exact values should follow the site's traffic and agreed spending boundary. Document what happens when each limit is reached. A daily cap is useful only if the endpoint actually stops billable work rather than merely displaying a warning in the admin panel.

Handle concurrent requests atomically. Two requests arriving together should not both consume the final available allowance because they read the same old counter. In a multi-instance deployment, in-memory counters alone will not provide a shared ceiling. Use a suitable durable or coordinated store and test the decision under concurrency, including failure of that store.

## Control the size and duration of each call

A small number of uncontrolled requests can still be expensive. Bound the input context, output size, number of tool steps and request duration. A public company FAQ rarely needs an unlimited conversation history or a large retrieval corpus. Provide only the reviewed content needed for its narrow task, and avoid sending personal information that the answer does not require.

Keep provider retries bounded. If a request times out, automatically repeating it several times may multiply spend without improving the visitor's experience. Distinguish a failure before dispatch from an uncertain outcome after dispatch. Use a conservative retry policy and avoid falling back to a paid provider without an explicit application decision and a tested budget rule.

Choose models using current provider documentation and measured results rather than assumptions attached to a familiar product name. A free allowance can change or be exhausted, and a low listed price does not guarantee a low total cost. Verify the account's actual billing configuration and enforce an application-side ceiling independently of optimistic expectations about the provider's plan.

## Cache only answers that are safe to share

Reviewed preset answers are straightforward to serve repeatedly. Generated answers require more care. A response may depend on a question's wording, the current content version or visitor-specific context. If caching is appropriate, use a key that captures the meaningful inputs and a lifetime that respects content changes. Do not let an old answer outlive a corrected company fact indefinitely.

Avoid shared caching of personal questions or responses. A visitor may type contact information or a private project description even when the interface asks them not to. Consider whether the question should be handled at all, and minimise storage. A cost optimisation that exposes one visitor's text to another is not an acceptable trade.

Normalisation should not erase important meaning. Removing every number or punctuation mark could make distinct questions collide. Prefer caching a narrow set of reviewed intents over an aggressive universal answer cache. Keep a clear invalidation route when project information, contact details or policy wording changes, and verify the invalidated answer actually disappears from the serving path.

## Treat answers as untrusted output

A generated response should not become executable HTML or a privileged instruction. Render it safely and restrict any links to the product's intended behaviour. The FAQ should not run administrative tools, modify records or request credentials from visitors. Keeping the role narrow reduces both security exposure and the amount of work required to review its output.

The [OWASP GenAI guidance](https://genai.owasp.org/) provides broader security context for applications using language models. The specific FAQ design proposed here is deliberately limited: reviewed public context, bounded manual questions and no autonomous business actions. That boundary should remain visible in the implementation, not merely in a prompt that a model is asked to obey.

Tell the model to acknowledge missing information, but enforce important limits outside the model too. A prompt cannot securely implement a spending cap, access control or secret storage. Check generated answers against representative questions and inspect whether they invent project capabilities, locations or response guarantees. Those errors are product-content failures even when the text is fluent.

## Measure spend without collecting every question

Track the counts needed to explain cost: deterministic answers, manual requests, permitted model calls, refusals, timeouts and token usage where available. Aggregate by useful operational dimensions without copying all visitor text into logs. Provider billing and application counts should be reconciled periodically so an unexpected difference has a chance to be investigated early.

Use alerts with an owner and an action. A warning that no one sees does not protect a budget. A cost spike should lead to a clear choice, such as disabling manual AI while leaving preset answers available. Provide that switch in a controlled administrative route, and test that disabling the feature stops new provider requests across deployment instances.

Avoid equating fewer requests with a better experience automatically. If visitors repeatedly reformulate questions because answers are unhelpful, the underlying content may need improvement. Review a privacy-conscious sample or collect explicit feedback. A better reviewed answer or clearer navigation can reduce both cost and frustration without adding another layer of model logic.

## Rehearse abuse, outage and ordinary use

Test preset questions with the provider unavailable. They should still work and should produce no billable call. Test a manual question within the allowance, then exceed the allowance and verify refusal at the server. Repeat using direct endpoint requests so the result does not depend on a disabled browser button. Check the provider-side usage evidence where available.

Test concurrent requests near the limit, a restarted application instance and an unavailable rate-limit store. Decide whether uncertain enforcement should fail closed for billable AI while preserving the deterministic FAQ. Test a long question and a slow provider response. The visitor should receive understandable feedback without the application continuing an unlimited background request after the page has moved on.

Finally, inspect the deployed configuration without exposing secret values. Confirm that retired provider keys are no longer referenced by the application and that production uses the intended bounded path. Revocation is a separate provider action and should be verified by the authorised owner when required. A code change alone does not prove that an old credential has ceased to exist elsewhere.

A dependable AI FAQ is mostly a small, well-maintained information service. Prewritten answers do the predictable work, the server controls the exceptional work, and a hard budget boundary protects the organisation when assumptions fail. That structure makes it possible to improve assistance without turning every visitor interaction into an uncontrolled bill.

Keep the spending boundary documented beside the operational controls so a later configuration change cannot silently bypass it.
