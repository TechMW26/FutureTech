## A worked attachment lifecycle

Consider a fictional project enquiry service that accepts one PDF brief and a small set of reference images. The visitor fills in a message, selects files and submits. The delivery team can later review the brief from a private inbox. This apparently simple feature includes several separate promises: the files arrive, the service checks them, the correct enquiry owns them and only an authorized reviewer can retrieve them.

Describe the lifecycle before choosing a storage provider. A file can be selected locally, transferring, received, under review, accepted, rejected, associated with a submitted enquiry or awaiting cleanup. Those states should not all be represented by a single uploaded flag. A complete transfer does not prove that processing succeeded, and a processed file does not prove that the enquiry submission itself was accepted.

Use a stable server-side identifier for the received object. Keep the visitor's display name as metadata where appropriate, with suitable cleaning for presentation. The storage location should be controlled by the service rather than derived directly from the supplied filename. This makes it easier to manage duplicate names, replacements and cleanup without treating a person's chosen filename as part of the application's authority model.

The private inbox needs its own retrieval decision. Knowing an attachment identifier should not automatically grant download access. Check the relationship between the reviewer, the enquiry and the attachment when the file is requested. Apply the same reasoning to thumbnails, extracted text and alternate formats. A protected original with an unrestricted preview can still expose the information the protection was intended to control.

## Define limits that match the actual task

Start with the formats the delivery team can use. If the workflow needs a readable PDF and common image formats, accepting arbitrary archives may add processing and review complexity without improving the enquiry. Explain the accepted types and size limits before the visitor chooses a file. A useful restriction is easier to accept when the interface makes its purpose and alternatives clear.

Define limits at more than one level. An individual file limit does not bound the total size of many files in one request or the storage consumed by repeated attempts. A transfer limit does not necessarily bound the work required to decode, inspect or transform the content. Review the request body, number of files, pixel dimensions where relevant, processing time and storage retention as related but distinct controls.

Do not choose large limits solely because the hosting provider permits them. Ask what a reasonable project brief looks like and how the team would handle an exception. An official alternative contact route may be more appropriate for an unusually large asset collection than increasing every public request's resource allowance. The standard path should remain predictable under ordinary traffic and deliberate repeated use.

Make the error language match the limit that failed. A visitor should know whether to choose a supported format, reduce file size, submit fewer files or retry after a temporary service problem. Avoid collapsing these cases into Upload failed. Preserve the rest of the enquiry so a rejected attachment does not erase a carefully written project explanation.

## Keep inspection separate from public availability

Place received files in a state where ordinary visitors cannot retrieve them while required checks are incomplete. The application can expose processing progress without exposing the object itself. If a review worker fails, leave the object unavailable and record an actionable processing state. Do not make a timeout mean accepted simply because the interface needs to stop showing a spinner.

Validation should use several relevant signals rather than trusting a filename or a browser-supplied content label. The exact controls depend on the accepted format and threat model. Treat the cited security guidance as a reference for that review, then test the actual library and configuration used in the service. A checklist copied into a repository does not establish that the processing path enforces it.

Keep the worker's permissions narrow. A component that creates a preview should not automatically have broad access to unrelated enquiries or production configuration. Bound its resource use and define how failures are reported. The service should be able to reject or quarantine a problematic object without giving the processing component more authority than the task requires.

When a file is accepted, record which checks completed and which representation is being released. If the application transforms an image, distinguish the approved output from the original input. If it retains both, define who can access each and why. This distinction helps reviewers avoid accidentally publishing the unprocessed original through a link intended for a safe preview.

## Treat preview generation as another input boundary

A thumbnail generator, document text extractor or archive inspector is another consumer of untrusted content. Its output can be useful, but the application should not assume that the initial transfer checks make every later operation harmless. Review the specific processing steps, libraries, resource limits and failure paths. A file that is acceptable for private storage may still be unsuitable for inline rendering.

For a document preview, decide whether to render content inside the application, offer a controlled download or use another supported approach. Each choice has usability and security implications. A browser preview may behave differently from a generated image of a page. Explain the chosen interaction and verify that the retrieval endpoint supplies appropriate content handling rather than relying on the extension alone.

Text extraction can create sensitive secondary data. If the service indexes a brief for search, that text should follow the enquiry's access and retention policy. Deleting the original file should not leave an unintended searchable copy behind indefinitely. Include derived objects in the lifecycle diagram so previews, indexes and temporary processing outputs do not become forgotten exceptions.

If extracted content is later sent to an assistant, preserve the distinction between document data and instructions governing the application. A project brief can contain arbitrary text. Its contents should not gain authority to change system behaviour or expose unrelated records. The upload feature and the assistant integration need a shared boundary review rather than treating extraction as the end of the trust problem.

## Make association and replacement explicit

A visitor may finish uploading a file but abandon the enquiry before submission. Decide how long that unattached object remains and which process cleans it up. An object should not become permanent merely because its transfer succeeded. Use a lifecycle state or association record that allows cleanup to distinguish abandoned uploads from files belonging to a confirmed enquiry.

Replacing an attachment introduces another transition. The user may select a new brief while the earlier version is still processing. Tie every processing result to the specific object version so the old result cannot mark the replacement accepted. Keep the displayed filename and preview aligned with the currently selected file. Otherwise, the visitor may believe they submitted one document while the enquiry retains another.

If the enquiry is submitted while processing is incomplete, define the product rule. The service might wait for acceptance, save the enquiry with an attachment pending state or reject the submission with a clear recovery path. These options have different operational consequences for the delivery team. Choose one deliberately and ensure the inbox explains it accurately.

Avoid making retries create duplicate permanent attachments. A connection can fail after the server receives bytes but before the browser receives confirmation. A supported resumable or idempotent design can help, but its exact semantics need to be tested. At minimum, distinguish an uncertain transfer result from a confirmed rejection and provide a safe way to reconcile the selected file with server state.

## Review retention and deletion across every copy

Write down the purpose and retention rule for accepted originals, previews, processing logs and temporary objects. Different copies may have different useful lifetimes, but those differences should be intentional. The operational team needs to know what happens when an enquiry is archived, deleted or transferred to another scope. A storage bucket full of unexplained objects is difficult to manage responsibly.

Deletion should account for derived copies and access mechanisms. A revoked application link may stop ordinary retrieval while a previously issued download URL remains usable for its permitted lifetime. A removed original may still have a preview or search entry. Review the provider's actual behaviour and the application's own records before promising an immediate, complete removal across every layer.

Do not put file contents into ordinary error logs to diagnose processing failures. Record a safe identifier, format category and failure stage where sufficient. If a deeper investigation requires accessing the original, use an authorized procedure with a clear purpose. Observability should help the team understand the pipeline without creating a second uncontrolled document repository.

Include backup and recovery expectations in the operating notes. A restored database and a restored object store may represent different moments in time. The application should handle a missing object or an orphaned association clearly rather than returning a broken link with no explanation. Reconciliation procedures matter even when the normal upload path is simple.

## Exercise the pipeline with deliberate edge cases

In a safe environment, test an accepted PDF, an unsupported type, a renamed extension, excessive image dimensions, an interrupted transfer and repeated submission. Confirm the visitor-facing message, the enquiry association and the final storage state. A rejected object should not be retrievable through an ordinary public path, and a failed preview should not become a silent acceptance.

Then test authorization and cleanup. Attempt to retrieve another enquiry's attachment, abandon an upload and replace a file while processing is active. Verify that the old worker cannot update the new object and that the cleanup process preserves confirmed attachments. Check the inbox state when an enquiry exists without an accepted file, so staff know whether they are waiting for processing or need to contact the visitor.

Finally, review the journey on a mobile connection with a realistic brief and message. The useful result is not simply a completed progress bar. It is a confirmed association between the right enquiry and the right approved file, with a clear recovery path when any stage fails. That lifecycle turns an attractive file picker into an attachment feature a team can operate safely.
