An administrator uploads a file, sees a reassuring preview and presses Apply. The final message says that six records were processed, although the file contained eight rows. Two entries were skipped, one title was changed unexpectedly and a duplicate reference was resolved using a rule nobody reviewed. A preview is useful only when the person can connect every input row to an explained outcome.

This guide develops a fictional museum-exhibit catalogue import using synthetic records. It is not a description of MW Futuretech's systems or a claim that a real import was tested. The example concentrates on mapping, validation, duplicate decisions and reconciliation before applying changes. It treats a dry run as a reviewable proposal with defined ownership rather than a decorative table that disappears when processing begins.

## Define what one input row represents

Write down the business identity represented by a row. Is it a new exhibit, an update to a known item or an instruction that may affect several records? Decide which field identifies the target and which fields are editable attributes. A convenient spreadsheet row number is useful for locating input but is not necessarily a durable record identity.

In the fictional catalogue, each row refers to one exhibit through a stable reference. The title and room are separate attributes. The importer does not decide that two similar titles must represent the same exhibit. This identity contract gives the preview a foundation: it can explain which existing record is being considered and why. Without it, a polished mapping interface may conceal an unreliable matching rule that changes meaning as the dataset grows.

## Record the original row location

Retain a way to connect a validation message to the selected input file and its row. The person needs to find and repair the source without guessing which of several similar entries caused the problem. Keep this locator separate from the business reference so a later corrected file can be reviewed clearly.

For the exercise, the preview shows the source row position alongside the exhibit reference where available. A missing reference still receives an understandable location. The design does not expose private input contents through a general error log. It keeps enough context in the authorized review flow to make correction practical. A useful error identifies the affected input and the decision that failed, rather than merely reporting that the entire file was invalid somewhere near the beginning.

## Make column mapping an explicit decision

An unfamiliar header should not silently map to the nearest-looking field. Show the proposed correspondence between source columns and supported catalogue attributes. Explain whether an unmapped column is ignored, rejected or retained for review. The mapping itself belongs to the proposal that the person approves.

The fictional file has columns for reference, display title and location label. The administrator can inspect how those values will become catalogue fields. If a later file uses a different header, the importer does not assume the earlier mapping remains appropriate. The team proposes a reviewed mapping record with the import's identity. This protects against a subtle failure in which each cell is structurally readable but its business meaning shifts because an automatic header guess selected the wrong destination field.

## Separate structural and business validation

A row can have the expected shape while still referring to an unknown room or violating a catalogue rule. Distinguish those checks in the preview. Structural validation helps establish that the input can be interpreted; business validation determines whether the proposed operation is allowed for the selected catalogue state and user's permissions.

The [JSON Schema object reference](https://json-schema.org/understanding-json-schema/reference/object) describes properties, required fields and additional-property behaviour. It can inform a supported structural contract, but it does not know the museum's current rooms or who may edit them. In the exercise, the team keeps those decisions in the appropriate application layer. A row does not become ready to apply merely because it passed a schema check that was never intended to establish business eligibility.

## Preserve literal identifiers and types

An exhibit reference containing digits may still be text. A blank value may mean missing input rather than a request to erase an existing field. Define these meanings before normalization. Otherwise the importer can produce technically valid values while changing the identity or intent the source author expected to preserve.

For the fictional catalogue, a reference with leading zeros remains the same literal identifier. A room field has a reviewed mapping to known room identifiers rather than a guessed free-text match. The preview shows how supported normalizations affect a row. It does not hide every transformation behind a generic clean-up step. People can approve meaningful changes only when the proposal makes the difference between original input and interpreted values visible at a useful level.

## Give blank values a deliberate policy

Specify whether a blank editable field means retain the existing value, clear it or reject the row. These choices have materially different effects. Do not allow one interpretation in the preview and another in the apply path. An importer should not erase an existing title because its author assumed blank cells were harmless omissions.

The exercise proposes that an omitted optional room value preserves the current assignment, while an explicit supported clearing operation requires separate representation and review. That is an example policy, not a universal import rule. The important outcome is an unambiguous contract shared by source guidance, preview and application. A reviewer can then explain what a blank cell will do without reading the implementation or relying on the behaviour of an earlier unrelated importer.

## Distinguish duplicate input from an existing record

Two rows in the uploaded file sharing an identity are a different condition from one row matching a record already in the catalogue. Decide how each is presented. A silent last-row-wins rule can conceal conflicting instructions, while rejecting every existing identity would make legitimate updates impossible.

In the fictional file, a duplicate exhibit reference is held for explicit correction rather than resolved through accidental ordering. A single matching reference can produce a reviewed update proposal. The preview explains those categories separately. This helps the administrator distinguish a source-file problem from an expected relationship to current data. It also prevents a count labelled duplicates from mixing several different conditions whose recovery actions have little in common.

## Build a complete reconciliation table

Every input row should belong to an explained category. In the synthetic eight-row example, three rows propose new records, two propose updates, one is unchanged, one is invalid and one is held because of an input-identity conflict. The categories reconcile to the eight reviewed rows. They do not all represent changes that will be applied.

The preview states both the number of input rows and the proposed effect counts. It explains whether categories are mutually exclusive under the chosen contract. This matters because adding overlapping counters can produce an apparently plausible total that means little. A complete review lets the person account for each row and understand which subset can proceed, rather than using a single processed count that conceals skipped or unresolved input.

## Show differences where a decision is required

An update proposal should identify the existing record and the fields that would change. Display the relevant before and after values in an understandable form. Avoid forcing the administrator to compare two full records manually when only one attribute differs. At the same time, retain enough context to confirm that the intended target was selected.

For the exercise, a room reassignment appears with the exhibit reference, title and old and proposed room. A title correction is shown as its own field change. The administrator can inspect the proposal without being overwhelmed by unrelated metadata. This is a proposed presentation pattern for the fictional task, not a claim that one diff layout fits every dataset. The guiding question is whether the person can explain the proposed effect before authorizing it.

## Tie the preview to an input version

If the source file or mapping changes, the earlier preview may no longer describe the operation about to run. Associate the reviewed proposal with its input and interpretation version. A new selection should not quietly inherit approval from a different file just because it has a similar name or the same number of rows.

The fictional workflow creates a newly identified proposal when the file or mapping changes. It keeps the previous review available where the product supports that history, but it does not treat it as authorization for the new content. The team proposes tests with two synthetic files sharing a filename and different values. The acceptance requirement is that applying a proposal uses the exact reviewed input context, not whichever local variable most recently received a file selection event.

## Recheck current records before applying

Existing catalogue state can change between preview and apply. Decide which assumptions must still hold before a proposed change is committed. A dry run is not a reservation of every target record unless the system deliberately provides such a mechanism. The person needs an understandable conflict path when relevant state has changed.

In the exercise, another authorized editor moves an exhibit after the preview was prepared. The apply path detects the relevant mismatch under its reviewed version contract and requests a fresh review rather than silently replacing the newer assignment. This is separate from checking that the uploaded file stayed the same. Both the source proposal and the current target state matter when an importer turns reviewed input into actual business-record changes.

## Keep permission checks in the apply path

A preview may be useful for explaining data, but it should not become a permanent authorization token for operations the person can no longer perform. Check current access to the selected catalogue and affected records when accepting the apply operation. Hiding a preview button is not a substitute for enforcing those rules at the receiving service.

For the fictional catalogue, a role can review one collection without editing another. The test plan includes both permitted and denied targets and a permission change after preview. The supported result preserves the access boundary even when a previously reviewed proposal exists. This makes the preview an aid to an authorized decision rather than a shortcut around the controls that protect the records it describes.

## Define all-or-nothing and partial policies clearly

Some imports require every eligible change to succeed together, while others permit a reviewed partial result. Choose the policy that matches the actual operation and explain its consequences. Do not let implementation convenience decide silently whether an error near the end leaves earlier changes committed.

In the exercise, the museum chooses a documented policy for the selected import type and exposes it before apply. The final result distinguishes applied changes from rows that never started or required correction. Cancellation and recovery receive their own supported flow rather than being inferred from closing a progress panel. This article does not prescribe a universal transaction boundary; it requires the product to make its chosen boundary visible enough that the administrator can account for the resulting records.

## Preserve correction context after failure

A failed apply step should not erase the information needed to repair the unresolved rows. Keep a useful result linked to the proposal and its source locations. Explain whether the person should correct the original file, revise a mapping or refresh the preview against changed catalogue state. These are different actions.

For the fictional importer, the administrator can inspect the unresolved subset through the authorized review interface. The system does not encourage another full upload without explaining which effects already happened. The team proposes a safe test that introduces a business-validation failure during apply and examines the final reconciliation. The purpose is a recoverable workflow, not merely a successful parsing demonstration. A useful result should support the next correct action even when the initial operation did not finish as hoped.

## Keep the evidence proportionate

An import investigation needs proposal identity, relevant version information, categorized outcomes and authorized actors. It does not necessarily need every original field copied into every event log. Review where source files and detailed row information belong, who can access them and how the organization handles retention.

The exercise keeps detailed review data within the supported administrative boundary and uses concise references in operational logs. It avoids placing a complete catalogue import in a public support issue. This is an engineering design consideration, not a legal compliance statement. The aim is enough evidence to explain a disputed result without creating an uncontrolled second dataset merely because logging an entire object was easier during development.

## Rehearse the counts as well as the buttons

Use synthetic files with missing identities, conflicting duplicates, unchanged rows, valid changes, a changed mapping and target records modified after preview. Confirm that every source row appears in the supported reconciliation and that the final effects agree with the reviewed apply policy. Keep writing tests in an approved environment rather than manufacturing production imports.

A second reviewer should be able to explain the eight-row example's categories and identify which rows can proceed. If they interpret a held conflict as a successful update, improve the preview's wording and hierarchy. The acceptance exercise evaluates the person's understanding and the system's effects together. A responsive Apply button is not enough if the result cannot be reconciled with the input the administrator believed they approved.

## Use the pattern in company discussions

The [MW Futuretech software-services overview](/services) and [published portfolio](/work) provide context for conversations about dependable business interfaces. The fictional exhibit catalogue does not establish an import feature or a particular validation library in those projects. A real implementation should review its own identities, permissions, transaction boundaries and operational requirements.

The practical outcome is a proposal that can be explained row by row: original input, interpreted values, current target, proposed effect and final result. Counts reconcile because their categories have deliberate meanings. A dry run then becomes a useful decision surface rather than a ceremonial step before the system performs an operation nobody can fully account for afterwards.
