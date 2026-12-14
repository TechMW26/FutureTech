## Worked example: a field checklist on an unreliable connection

Imagine a fictional field-service application used to inspect equipment. A technician can open an assigned checklist, read the last known instructions and record observations. The connection becomes unavailable halfway through the visit. A useful offline design starts by deciding which of those tasks remain possible and which require the server. Promising that everything works offline obscures important differences between reading a cached instruction and committing a new operational decision.

Write a narrow product contract. The technician may be able to read previously downloaded assignments and save observations locally for later review. They may not be able to accept a newly assigned job, confirm another colleague's changes or retrieve an attachment that was never downloaded. Those limits should be visible before the person relies on the application in a location where a connection is difficult to obtain.

Separate the local draft from the confirmed record. A note stored on the device is useful, but it is not yet proof that the company has received it. Give the interface distinct states for saved locally, waiting to synchronize, confirmed by the server and requiring attention. The technician should not have to infer persistence from whether a spinner disappeared or a text field retained its value after navigation.

Use the example to identify a complete return journey. When connectivity resumes, the application must establish the current assignment, reconcile pending observations and report any conflict. A connected indicator does not prove that synchronization succeeded. The offline feature is complete only when the person can understand what is available, what remains local and what the shared system has actually accepted.

## Choose which information may live on the device

Inventory the data required for the offline task. Previously downloaded instructions, selected attachments and a local observation draft may be sufficient. Avoid copying the entire account or every historical record simply because local storage is available. The smallest useful offline dataset is easier to keep fresh, protect and remove when the task or account changes.

Review sensitivity alongside utility. A shared or lost device changes the consequences of retaining customer details, internal notes or personal identifiers. Decide what the application may store, how long it remains and what happens on sign-out or account removal. A browser storage API provides a mechanism; it does not decide the organization's privacy policy or guarantee that every stored object remains available forever.

Distinguish public static resources from private task data. A company logo and an assigned checklist have different audiences and lifecycles. Do not use a broad cache rule that treats every successful response as suitable for long-term offline reuse. An authenticated endpoint can return data that is correct for one session but inappropriate to expose after another person signs into the same device.

Explain limitations without overwhelming the interface. A concise availability label and a clear download or preparation step can help the technician know which assignment is ready for an offline visit. Keep detailed retention and troubleshooting information available through an appropriate help path. The product should not require someone to understand storage internals to prepare for an ordinary field task.

## Define freshness for each offline representation

Record when an instruction or assignment was last confirmed. The relevant time may be the server's record update, the device's download or the last successful synchronization; those are different events. Label the timestamp according to what it actually means. A generic Updated now message can be misleading if it only means that the application loaded an old cached response into a new screen.

Decide which information becomes unsafe or unhelpful when too old. A general reference diagram may remain useful longer than a current assignment status. The product owner should connect the freshness requirement to the decision the technician makes. Avoid one universal expiration interval that either removes useful reference material too aggressively or leaves operational state looking current after it should be rechecked.

Plan the stale state explicitly. The application can keep information readable while warning that it has not been confirmed recently. For some actions, it may need to require reconnection before proceeding. The right choice depends on the workflow's consequences. A stale label is not a substitute for blocking an action that the product cannot safely authorize using outdated information.

Keep the offline copy's identity clear. If the technician switches between assignments, a previously cached response must not appear under the wrong task heading. Include the relevant account, organization and record scope in the data model and lookup path. Offline reuse should preserve the same boundaries that the online service enforces, rather than becoming a separate, less precise source of information.

## Design local drafts as a queue of intentions

For an observation entered offline, record enough context to describe the intended operation. That can include the task identity, the field or event being changed, the relevant baseline version and a stable local operation identifier. The exact schema depends on the application, but the principle is to preserve intention rather than merely storing the last visible screen as an opaque blob.

Keep the queue understandable to the person using it. Show which observations remain pending and offer a supported way to inspect or correct them. A hidden backlog that silently retries forever can leave the technician believing the visit is complete while the shared system has accepted nothing. Pending work should have a visible, actionable state without requiring access to developer tools.

Avoid deleting a local draft before server confirmation is established. A successful network send is not necessarily a successful business operation. Conversely, after a confirmed acceptance, reconcile or remove the pending item so a later restart does not submit it again as a new observation. The queue needs a lifecycle that survives interruptions at both sides of that confirmation boundary.

Review edits to a pending observation. If the technician corrects a note before synchronization, decide whether the queue updates the same intended operation or adds another event. If a request for the earlier version is already active, prevent its response from incorrectly marking the new version confirmed. The local editor and synchronization owner must agree on which draft each attempt represents.

## Reconcile conflicts rather than hiding them

While the technician is offline, a supervisor may reassign the task or change the instructions. When the device reconnects, the server must evaluate the current record and permission state. An offline draft does not preserve authority indefinitely. The application should explain when a pending observation needs review because its baseline or assignment changed.

Choose conflict handling at the level of the business operation. An append-only observation may be acceptable alongside a newer instruction, while replacing a completed status could contradict another confirmed decision. Do not assume every local field can simply overwrite the current server field. Write the intended merge or review policy for the specific task and test it with realistic concurrent changes.

Preserve the technician's work during a conflict where appropriate. Showing that the observation could not be applied is more useful when the person can still read or copy their note through an authorized path. Avoid silently discarding it to make the pending count reach zero. A clean synchronization indicator should reflect resolved work, not hidden loss.

Record the outcome of reconciliation clearly. A pending item can become accepted, superseded, rejected with a repair action or held for review. Those states should not all collapse into synchronized. The interface and operational team need enough information to explain why a particular observation did or did not enter the shared record, without spreading sensitive field content into unrelated logs.

## Plan for storage and lifecycle failure

Offline storage can fail or become unavailable. A device may have limited capacity, a user may clear site data or a browser context may provide different persistence behaviour. Test the actual supported environment and report failures when local saving does not succeed. Do not show Saved locally merely because the application attempted a storage call.

A software update can change the shape of cached data. Decide how the application migrates, invalidates or continues reading older local records. An update that clears all pending observations may destroy work, while an update that assumes every old object has new fields can break recovery. Keep schema and version handling part of the offline design rather than treating cached data as disposable by default.

Sign-out and account switching require a deliberate cleanup policy. Public resources may remain reusable, but private task data and pending observations need treatment consistent with the product's privacy and recovery promises. Explain any consequence that affects unsent work before the person confirms sign-out. Avoid a surprising choice between retaining private data indefinitely and deleting a completed visit's only local record without warning.

Provide an operational recovery path for a device that cannot synchronize. Support staff should be able to identify the task and state without asking the technician to export sensitive storage wholesale or share credentials. A safe diagnostic identifier and a clear description of pending work can help. If manual recovery is supported, document its authorization and data-handling requirements explicitly.

## A field-ready acceptance exercise

Prepare a representative assignment while online, then disconnect in a controlled test. Read the available instructions, enter observations, restart the application and confirm the local state. Reconnect after another session changes the assignment. Verify that the application distinguishes available reference data, pending intention and server-confirmed outcome throughout the journey.

Repeat with a storage failure, an expired session, a duplicated synchronization attempt and a device update. Check the final shared record and the retained local draft. The useful result is a narrow offline promise that remains true under interruption, not an optimistic banner that says offline mode while important work disappears or stale information masquerades as current operational state.

## Make the return to normal an explicit design step

An offline experience also needs an ending. Once the server has acknowledged a change, replace the pending marker with the authoritative record and its confirmation time. Keep a readable explanation if the accepted value differs from the local proposal. Do not silently erase an unresolved conflict because the connection indicator turned green. In the field checklist example, the operator should be able to distinguish the inspection they recorded, the version the server accepted, and any follow-up still assigned to them. That final reconciliation is the point where temporary local convenience becomes a dependable shared workflow.
