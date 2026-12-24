A green link report can conceal an unhelpful website. The server answered, but the visitor reached a sign-in screen instead of a brochure, a homepage instead of a project, or a page whose heading no longer matches the promise made by the link. Availability is necessary evidence. It is only part of what a useful link needs to establish.

Consider a fictional equipment studio called North Pier. Its website links to project stories, reference documents, office directions and a customer portal. The review below is a proposed maintenance exercise for that studio, not a report of checks performed on a real customer's infrastructure. Its goal is to build a small, bounded link inventory that can distinguish a network problem from an editorial mistake.

## Begin with the promise at the starting point

North Pier has a link labeled Download the installation guide beneath a device photograph. Before any request is made, the reviewer records what a visitor reasonably expects: a guide for that particular device, in a readable format, without needing a staff account. Another link labeled Customer portal has a different expectation. A sign-in screen may be the correct destination there. Status codes alone cannot distinguish these two contracts.

The inventory therefore includes the source page, visible link text, intended destination type and a short owner-written expectation. It does not need a paragraph of documentation for every navigation item. A concise note such as public installation PDF is enough to explain why a working authentication redirect would still fail this link's review. The purpose is to make the expectation inspectable before a future maintainer inherits a list of unexplained green and red results.

## Keep the crawl boundary deliberately small

North Pier's first checker reads an approved list of public company URLs and their intended outbound destinations. It does not accept arbitrary addresses from an open form, recursively traverse the whole internet or fetch every document it encounters. A page-count limit, per-request deadline and explicit domain policy make the run predictable. Those limits also make a slow supplier website less likely to turn routine maintenance into uncontrolled work.

A practical review starts with one collection: the main navigation, footer and current project pages. The owner can understand the complete set and decide which external destinations deserve a request. Expanding coverage is a later decision supported by the first run's usefulness. Treating maximum coverage as an automatic virtue can collect irrelevant links, private query strings and huge downloads without improving the visitor journeys that matter to the business.

## Record HTTP evidence without turning it into a verdict

MDN's [HEAD reference](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Methods/HEAD) explains that the method obtains response metadata without the response body that GET would provide. That can be useful when inspecting a large resource, but it does not establish what the visitor would read. North Pier records which method was used instead of treating every successful probe as equivalent evidence.

For an ordinary public page, a bounded GET check can inspect the final response and some content. For a large manual, the initial metadata check may avoid an unnecessary download, followed by a separately approved content sample or manual review. If a server handles HEAD differently, the checker reports that limitation rather than declaring the page broken from one unsupported probe. The report should preserve the observation and the confidence it supports, leaving the product verdict to an explicit rule.

## Follow redirects as a sequence of decisions

Suppose North Pier's old project address redirects to its new canonical story. That may be correct. Suppose an old guide address redirects to the general homepage. The HTTP journey completes successfully, but the promised guide has vanished. The checker should retain the redirect destination and compare its role with the original expectation instead of reducing the whole chain to the final successful status.

Use a small fixture with both cases. The project migration passes when the destination still describes the same project. The guide migration fails meaningfully because the final page no longer fulfills the link. A loop or excessive chain receives a different operational category. This separation gives the maintainer a concrete action: repair the destination, update the source text or investigate delivery. It avoids the vague instruction to fix redirects when some redirects are deliberate and useful.

## Recognize the success page that means failure

A supplier may return a styled not-found page with a success response. North Pier's checker cannot assume that every public website uses the response semantics perfectly. For important destinations, the inventory can include a lightweight content expectation, such as a known document title or project heading. A mismatch becomes a review item, not an automatic license to rewrite the link without understanding the destination.

Content checks should also avoid becoming brittle replicas of the page. Matching a complete HTML snapshot would flag every harmless layout change. The reviewer chooses a small signal tied to the promise, then records when it was last confirmed. If a supplier renames a guide, the correct maintenance action may be to update the expectation after reviewing the new document. A useful checker supports that judgment rather than presenting a fragile text comparison as unquestionable truth.

## Test the visitor's access state

The North Pier editor is signed into several company services. A brochure link might work in that browser because an authentication cookie is already present. A new visitor may receive a login screen. Public-link verification therefore includes an unauthenticated request and, when browser access is available, a clean visitor session. The editor's convenient warm session remains useful for editing but is not the sole publication proof.

Private destinations need a different contract. The customer portal link should reach its approved entry point without exposing private records to the checker. The reviewer does not copy session cookies into a generic crawler to make all links green. Authentication boundaries belong in the inventory so that the maintenance tool can say public page verified, sign-in expected or private destination not examined. Those are more honest outcomes than a universal working label based on privileged access.

## Check the destination within the page

A link can reach the correct document but still fail the intended task. North Pier's support page links to a specific installation section. The page loads, yet the visitor lands at the beginning because the named section was removed during editing. Reviewing the page address without the section destination would miss the broken shortcut and leave mobile readers searching through a long guide.

For company-owned HTML, the proposed check verifies that important section links correspond to an actual target in the delivered content. A rendered review then confirms that navigation reveals the heading clearly rather than hiding it beneath a sticky header. These are separate observations: a target can exist in markup and still be awkward to use. Record both when the shortcut is central to support, while keeping optional decorative anchors outside the first bounded maintenance scope.

## Distinguish a document from its filename

North Pier's brochure address ends in a familiar document suffix. The server can still return an error page at that address. The checker records the response type and, for high-value documents, verifies that the received resource is actually the intended format. A path that looks plausible is not evidence about its bytes. This is particularly important when an old storage link begins redirecting through a different access system.

The proposed fixture pairs a real public document with an HTML sign-in response using a document-looking filename. The first should pass the format expectation; the second should produce an access or content mismatch. The report does not need to retain the complete brochure or private response body. It can preserve the status, content type, approved title signal and observation time, providing enough evidence for a maintainer without turning the daily run into a document archive.

## Make transient failures a separate category

One failed request does not establish that a destination has permanently disappeared. North Pier's report distinguishes confirmed missing resources from timeouts, temporary server errors and requests blocked by an external service. A small, bounded retry policy can clarify a transient result. It should not hammer an unavailable host until the desired green result appears, nor silently erase the first failure from the evidence.

A review worksheet shows an initial timeout followed by a successful bounded repeat. The appropriate result includes both observations and the remaining uncertainty. If the same destination fails repeatedly across later runs, its owner can investigate the pattern. This approach avoids two opposite mistakes: treating every network wobble as a content emergency and treating eventual success as proof that visitors never experienced a problem. Maintenance reports become more useful when they retain uncomfortable observations rather than optimizing their own pass rate.

## Give every result an actionable owner

North Pier divides its findings into source-text mistakes, destination changes, access problems and delivery failures. The content editor can correct an outdated label. The project owner can confirm which replacement story is appropriate. The infrastructure maintainer can investigate a company-owned route returning an error. An external supplier problem may require an approved fallback rather than a code change on North Pier's site.

Assigning an owner does not mean sending automatic outreach. The bounded run prepares a review queue with the source address, expected task and observed mismatch. A person decides whether communication is warranted and authorized. This matters because automated link tools can otherwise turn routine checking into unsolicited messages or broad edits that nobody requested. A useful report reduces ambiguity for the next responsible person without extending its own authority beyond inspection and scoped maintenance.

## Fix both sides of an outdated promise

Suppose an installation PDF has been replaced by an interactive setup guide. Updating the address alone leaves the source link labeled Download the PDF, which still misleads the visitor. North Pier's review treats destination and wording as a pair. The maintainer confirms the new resource's purpose, then updates the label and any adjacent explanation so the visitor knows what will happen.

The acceptance check starts from the original page rather than pasting the new destination directly into a browser. It asks whether the link is discoverable, whether the label is accurate and whether the destination fulfills the task. A successful direct request is evidence about the destination only. Starting from the real source catches stale labels, accidental hidden links and navigation mistakes that an isolated URL probe cannot reveal. This is where technical checking becomes an improvement to an actual visitor journey.

## Avoid broad repairs that erase useful distinctions

A tempting response to several missing project pages is to redirect every old address to the work index. That can remove red status codes while discarding the specific stories visitors expected. North Pier would first map each retired address to its intended replacement or deliberate removal outcome. A collection page is used only when it genuinely serves the original purpose well enough to justify the change.

The proposed exercise includes two retired guides and one renamed project. Only the renamed project has a direct equivalent. The reviewer must explain what happens to the others without pretending they still exist. This small exercise resists a common measurement failure: improving the checker score by weakening the website's promises. The target is a truthful route through useful content, not the smallest possible count of non-success responses regardless of what the visitor was trying to accomplish.

## Preserve a review history without preserving secrets

The inventory can retain observation dates, source pages, destination identities and concise outcomes. It should not indiscriminately store full query strings, private tokens or response bodies. North Pier's approved public list makes this easier, but reviewers still inspect new links before adding them. A copied download URL may contain temporary access material that should never enter a public report or repository.

For a safe local test, use invented token-shaped placeholders and verify that the report omits them. The checker can identify the affected source record through an internal reference without reproducing sensitive parameters. The evidence should answer what failed and who owns the repair. If it instead becomes a searchable collection of privileged links, the maintenance process has created a new problem while solving a smaller one. Data minimization is part of a dependable review design.

## Keep automated and rendered findings separate

North Pier's checker can confirm a response and a small content expectation without proving that the destination is comfortable to use. A link may be present in delivered HTML but covered by another element at a narrow viewport. A document may open correctly while its important text is unreadable on a phone. The report therefore keeps automated response checks and rendered journey observations as separate fields.

When browser access is unavailable, the reviewer records that limitation instead of marking the rendered task complete from a network result. This distinction makes later follow-up precise. The next person can inspect the known destination and layout without repeating an entire crawl or wondering whether the original green result included an actual visitor interaction.

## Finish with a bounded acceptance route

North Pier's final exercise follows a visitor from the homepage to a project, from that project to its guide and from the guide to support. It includes one deliberate redirect, one public document and one section shortcut. The reviewer confirms the content promise at every step and records which checks were automated, which were rendered and which remain unverified. The evidence is useful because its limits are visible.

A small inventory maintained consistently is more valuable than an enormous report nobody can interpret. Begin with links that help people understand products, seek support or contact the team, and expand only where the additional coverage earns its cost. Explore [our work](/work) for examples of product destinations, browse the [journal](/insights) for related engineering decisions, or use [contact](/contact) to discuss a website whose links need to work as journeys rather than merely respond as URLs.
