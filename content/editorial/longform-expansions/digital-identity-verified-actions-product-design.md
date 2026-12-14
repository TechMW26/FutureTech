## Begin with a claim small enough to understand

Imagine a fictional community programme called Green Block. Participants help maintain a neighbourhood garden, and an organiser records attendance at a Saturday session. A product designer wants participants to show that contribution on a profile. The first design question is not what colour the verified badge should be. It is what the record actually establishes: attendance, completed work, organiser approval or something else.

Write the claim in a sentence that the participant and viewer can both understand. For example, an organiser confirmed attendance at one named session on a particular date. That is a bounded statement. It does not establish that the participant is generally reliable, professionally qualified or suitable for unrelated responsibilities. Keeping the claim narrow prevents a small piece of evidence from acquiring an unjustified social meaning.

Separate the person, the action and the evidence. A profile identifies a participant within the service. An activity record describes an event or contribution. Evidence explains why someone considers that record credible. The interface can connect these elements without pretending they are interchangeable. This separation also makes correction possible when an event detail is wrong but the participant's account remains valid.

## Explain who is making the statement

A verification mark should have an identifiable source. In the Green Block example, the organiser may be authorised to confirm attendance at that session. The product should explain that role and its scope. A viewer should not have to guess whether the badge comes from another participant, an automated check or an organisation that independently reviewed the event.

Describe the verification method at an appropriate level. Attendance confirmed by an organiser and identity checked against an official document are different processes. Avoid using the same broad label for both without explanation. A short summary can lead to a fuller description where needed, while keeping private evidence protected. Transparency about the method does not require publishing the underlying personal documents.

Trust in the source also needs boundaries. An organiser may be credible for one programme without being an authority on every aspect of a participant's life. If an organiser's role changes or a source is no longer trusted, the product needs a policy for existing records. Do not leave historical badges implying a current endorsement that no one is prepared to stand behind.

## Distinguish a data model from a product promise

The [W3C Verifiable Credentials Data Model](https://www.w3.org/TR/vc-data-model-2.0/) describes claims involving issuers, holders and verifiers. It provides useful terminology when a product is considering that kind of credential exchange. Choosing such a model does not automatically prove that every claim is true, that an issuer is appropriate or that a particular user experience protects privacy.

A product may also use ordinary application records without implementing that standard. Be explicit about the actual implementation and avoid suggesting interoperability that has not been tested. A verified activity label in a prototype is not evidence of a standards-conformant credential system. The user should not need to understand cryptographic machinery to discover what the product is claiming on their behalf.

Keep technical verification and real-world meaning separate in the review. A record can be intact and still contain an incorrect claim. A source can genuinely sign something beyond its legitimate authority. The design therefore needs both an integrity mechanism, where applicable, and a human process for assessing scope, mistakes and disputes. Neither replaces the other.

## Give the participant meaningful control

Show the participant the claim before it becomes public where the workflow allows. Explain what will be displayed, who can see it and what sharing means. A person may welcome a contribution record while not wanting the location or exact time attached to a public profile. Treat those as separate disclosure choices rather than one unavoidable package.

Use clear visibility defaults. A private record, a record shared with a community and a public profile item should not look identical in the editing interface. Preview the public view in plain language. Avoid a control labelled only share if the action also makes the record searchable or available beyond the expected audience. The effect matters more than the friendly label.

Provide a route to hide or remove a public display without unnecessarily destroying the underlying administrative record. The organisation may have legitimate retention needs, but those should be explained separately from profile visibility. A participant should understand which action changes public presentation, which requests a correction and which asks for deletion under the applicable policy.

## Collect evidence proportionately

Decide the minimum evidence required for the claim. Confirming participation in a garden session should not casually require a full identity document, precise location history and unrelated contacts. Each additional data item increases the handling burden and potential harm. More data is not automatically better verification, especially when it does not materially help establish the specific action.

Keep evidence access restricted. A public profile can state the nature of the verification without exposing attendance sheets or private messages. Review how evidence is uploaded, stored, previewed and eventually deleted. If reviewers need temporary access, define that access rather than sending permanent public links. A trustworthy badge should not depend on an insecure evidence collection process.

Record uncertainty where the process cannot establish a fact. An incomplete attendance sheet may support a review request rather than an automatic rejection or acceptance. Avoid forcing every case into a binary verified or fraudulent label. A pending or disputed state can be more accurate and less harmful when the available evidence is genuinely incomplete.

## Design correction and appeal before scale

Mistakes are ordinary. An organiser may select the wrong participant, enter the wrong date or misunderstand a contribution. Give the affected person an accessible way to challenge the record. Explain what information helps the review and who handles it. A hidden support email is a weak substitute for a correction route attached to the claim itself.

Preserve a traceable correction history while limiting unnecessary exposure. Reviewers may need to understand what changed, but public viewers may only need the current corrected statement and a suitable status. Decide how disputes affect display during review. Automatically retaining a misleading badge until a long process ends can be harmful, while deleting all context can make fair investigation difficult.

Do not make reputation retaliation part of the correction process. A person should not lose unrelated standing simply because they report an error. Keep dispute handling separate from broad scoring where possible. The Green Block example can be resolved by correcting one session record without making a sweeping judgment about the participant's character.

## Avoid turning activity into an unexplained score

A large numerical reputation score is easy to display and hard to justify. Ask what it measures, which actions contribute, how different activities are weighted and what a viewer is expected to do with it. A score that combines unrelated behaviours can appear authoritative while hiding subjective choices. If those choices cannot be explained, the product should reconsider the summary.

Prefer meaningful records and context where they answer the user's question. A viewer interested in community participation may benefit from a list of confirmed contributions with clear dates and sources. That is different from ranking people on a universal trust scale. The interface can be engaging without suggesting that a person's value has been reduced to one comparable number.

If a summary is used, test for unequal opportunity. People have different time, mobility, connectivity and access to organised events. A low activity count may reflect those circumstances rather than unwillingness to contribute. Avoid presenting absence of recorded evidence as evidence of absence, and make clear that the profile reflects what the service knows within its limited scope.

## Control verification authority in the application

The server should decide who may issue, modify or revoke a record. Hiding a button from ordinary participants does not enforce that rule. Check the actor, the relevant programme, the claim state and any delegation at the moment of change. An organiser for one group should not be able to confirm activity for every group by changing a request parameter.

Protect against duplicate and conflicting actions. Two reviewers may act on the same pending record, or a participant may withdraw a submission while it is under review. Use an appropriate current-state or version check so an old screen cannot restore a superseded claim. Show the reviewer what happened and offer a fresh view instead of silently accepting incompatible changes.

Audit consequential actions without collecting unnecessary personal content in logs. An investigation should be able to identify who changed which record and why. Access to that history should be scoped too. Administrative convenience does not justify exposing a participant's evidence or dispute notes to everyone who can manage an unrelated programme.

## Test understanding with real questions

Give a participant a fictional activity record and ask what the badge says about them. Then ask a viewer the same question. If one believes it confirms attendance while the other believes it guarantees personal trustworthiness, the product has a communication problem. Revise the label, evidence summary and surrounding copy until the scope is understood consistently.

Test the visibility controls by asking the participant to share the record with one audience and keep it hidden from another. Have them inspect the resulting view rather than merely reporting that the control looked clear. Repeat with a correction request and a revoked source. The important evidence is whether the person can predict and verify the effect of the action.

Include mobile, keyboard and enlarged-text review. Verification details often get placed in tiny badges or hover-only panels that disappear from practical use on a phone. The source, claim and correction route should remain readable. A sophisticated trust model is not useful if the interface reduces its explanation to an inaccessible icon.

## Keep governance visible as the programme evolves

Assign ownership for claim definitions, reviewer eligibility, evidence retention and appeals. Review those rules when new activity types are added. A process suitable for a garden session may be unsuitable for professional qualifications or financial eligibility. Expanding the subject matter changes the consequences and may require a fundamentally different verification process.

Publish explanations that match the actual product. Avoid broad promises that every action is independently verified if the process varies. Distinguish intended features from deployed ones and document limitations honestly. A profile system earns confidence through understandable scope, correction and accountability, rather than through a badge that asks viewers to trust an undefined process.

The useful design outcome is a claim someone can read, a source they can assess and a participant who retains meaningful control. That creates a stronger foundation for digital identity than an unexplained ranking. It also leaves room to improve the evidence process without silently changing what earlier records were understood to mean.
