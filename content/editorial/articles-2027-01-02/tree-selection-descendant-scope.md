A folder-shaped interface can hide several different actions. Expanding a branch reveals children. Moving focus changes where the next keyboard action applies. Selecting a branch may choose only that branch, its currently loaded children or every descendant in the system. If the product does not choose among those meanings, a tidy tree can become an unreliable way to request work.

Consider Hazel, a fictional equipment directory used to select assets for a review. It contains sites, rooms and individual machines. This guide develops local acceptance exercises for that hierarchy. Hazel is not a Futuretech customer or an account of a production accessibility audit. The aim is to connect the visible tree, the selection model and the exact authorized asset set submitted by the application.

## Ask whether a tree is needed

A hierarchy can help when location and parent-child relationships are central to the task. It can also make a simple selection harder if the person only needs to find one machine by reference. Hazel should evaluate the task before choosing a complex widget because it looks familiar in a design library.

Compare a small tree with a simpler searchable list using the same fictional assets. Ask a reviewer to locate a known machine, understand its site and select the intended review set. Record where the hierarchy helps and where it creates extra navigation. The outcome may be a tree, a list or two complementary paths. The product should not force every lookup through several expanded levels merely to preserve a visual metaphor that does not support the actual work.

## Separate expansion, focus and selection

The [W3C Tree View Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/treeview/) distinguishes focus from selection and describes the expanded and collapsed relationships of hierarchical items. In a multi-select tree, the focused item and selected items need separate meaning. Hazel should preserve that distinction in its visual model and interaction contract.

Write down what each supported action does. Moving through nodes should not quietly add every focused machine to a review unless the product deliberately defines that behavior. Expanding a room should reveal content rather than automatically requesting maintenance for it. The first local fixture moves focus, expands a branch and then explicitly selects one machine. Inspect the effective selection after each step. A screenshot with several highlighted rows is insufficient unless the team can explain which highlight represents which state.

## Define what selecting a parent means

Hazel's room node contains several machines. Selecting the room might mean choose the room record itself, choose every eligible descendant or choose the descendants that existed at the moment of selection. These are different business requests. A generic checkbox does not decide among them.

Choose a policy and state it near the interaction where needed. For the worked exercise, Hazel can define a room selection as a proposed set of currently eligible machines, confirmed before the review is created. Another product may reasonably use a live descendant rule. The important requirement is that the submitted operation follows the documented meaning. Test with a room containing several fictional machines and inspect their exact references in the request and result, rather than relying only on a selected-count badge.

## Make partial selection understandable

If two of a room's five eligible machines are selected, the parent should not imply that all five are included. Hazel needs a presentation for partial selection that remains understandable without depending on color alone. The count and any checkbox state should reflect the same effective set.

The local fixture selects two descendants, closes the branch and reopens it. Review the parent's summary and the restored child states. A person should be able to understand that only part of the room is included even while the children are hidden. Do not treat an intermediate visual state as a complete model by itself. The application still needs to define what activating that partial parent will do next: select all, clear all or open another explicit choice under its documented interaction policy.

## Account for children that are not loaded

Hazel may load room contents only when the branch opens. A parent selection made before that load must not silently mean select all five when the browser currently knows about only two. The product needs to distinguish an incomplete local view from the complete authorized hierarchy.

Use a fixture where the first response contains a subset and another response completes the branch. Select the parent before and after completion. Inspect the actual requested asset set under the chosen policy. If the application cannot establish the complete set yet, it can delay the selection, describe the limited scope or use a server-resolved rule with an appropriate confirmation. What it should not do is claim all assets selected while its implementation merely copied the currently rendered child references.

## Preserve stable node identity

A room's display name may change while its underlying identity remains the same. Two rooms may also share a label under different sites. Hazel should not use visible text alone to decide whether a node is selected, expanded or already present in the hierarchy.

The local fixture gives two branches the same room label, then selects a machine under one of them. Rename the room and refresh the supported tree data. The selected identity should remain associated with the intended object according to the product's policy. Inspect the displayed path so the person can still distinguish the branches. This is a model-level requirement: a unique rendering key can help an implementation, but it does not by itself establish that submitted references and server-side authorization identify the same assets.

## Reconcile a moved asset deliberately

A machine can move from one room to another while a person is building a review set. Hazel must decide whether selection follows the machine identity, follows a previously selected room rule or requires a refresh decision. Those policies produce different results after a move.

Create a bounded fixture with one selected machine, change its parent and refresh the hierarchy through the supported path. Observe both its new visible location and its selection state. If selecting a room means a snapshot of its descendants, the selected set may differ from a live room-membership policy. Document that difference instead of leaving it to whichever data refresh arrives last. The confirmation step should make the effective asset set inspectable before the operation becomes a real business request.

## Keep filtering separate from the selected set

Hazel's search field may hide unmatching branches while previously selected machines remain included. That can be useful, but the interface should not imply that the filtered visible rows are the entire selection. Conversely, clearing a filter should not silently select every newly visible asset.

The exercise selects one machine, filters to another room and selects a second machine. Check the summary and final request. The person should understand that two assets are included even though only one appears in the current filtered tree. Provide a deliberate way to inspect or clear the complete selection. A hidden selected item is not necessarily a defect, but an unexplained hidden effect can be. The product's language should distinguish visible matches, loaded nodes and selected assets.

## Give keyboard movement a complete path

A tree's keyboard behavior should follow a coherent pattern rather than a collection of shortcuts added to individual rows. Hazel needs a predictable way to enter the hierarchy, navigate the visible relationships, expand branches and perform the supported selection action.

Review the current W3C pattern when implementing that behavior, then test the actual chosen model in the relevant environment. Use a small hierarchy with several levels and both leaf and parent nodes. A reviewer should reach the intended machine and return to the next control without becoming trapped or unexpectedly changing the selection. Do not infer full accessibility from a few role attributes. Structural checks, keyboard tasks and actual assistive-technology observations provide different evidence, and the release should state which combinations were exercised.

## Keep labels useful when branches repeat

A machine label such as Pump 1 may appear in several rooms. Hazel's selection summary should include enough context to distinguish those assets without forcing the person to reopen the whole hierarchy. The visible path can be useful, while a stable machine reference remains available where the workflow needs it.

The local fixture selects two identically named machines from different sites. Ask a reviewer to identify each in the summary and remove the intended one. Inspect the resulting set. Avoid relying on row order to distinguish them, because sorting or data updates may change that order. The accessible names of controls should also carry the context needed for the task. Test the actual label rather than assuming that a nearby visual breadcrumb automatically becomes part of every control's usable name.

## Treat unavailable nodes as a current access decision

A remembered selection may include an asset the person can no longer review. Hazel's server must check current permission when the operation is submitted, even if the browser originally loaded the node under valid access. Removing a checkbox in the interface is not the whole boundary.

Use two fictional roles and a controlled permission change after selection. Inspect the service response and the effective review set. The application should explain the safe next action without exposing private details about unavailable assets. Decide whether the whole request is rejected or whether an explicit partial result is supported; do not silently omit assets while still claiming the original complete request succeeded. The selection model and the operation's authorization result should remain connected through that recovery path.

## Handle a deleted branch without guessing

If Hazel refreshes and a selected room no longer exists, the product needs a deliberate outcome. Silently selecting a different room with a similar label would be incorrect. Leaving an unexplained count that cannot be inspected would also make the review difficult to trust.

The fixture selects a room, removes it through the supported local data setup and refreshes. Check the visible message, selection summary and next submission. A stale identity may need to be removed with explanation or retained as an unresolved item requiring a decision. The correct choice follows the product's operation contract. The acceptance evidence should show what happened to the exact selected references, rather than treating any reduced count as automatic proof that the stale-selection problem was safely resolved.

## Reflow the hierarchy on a narrow screen

Deep indentation can consume most of a phone's width before the machine name begins. Hazel should preserve the relationships without shrinking every label until the tree technically fits. Long names, selection controls and expansion controls still need usable space.

Review the chosen layout with several levels, long fictional labels and increased text size. The person should be able to distinguish expansion from selection and inspect the current path. A mobile design may use a different presentation while preserving the same underlying model. Record the actual layouts tested, and check the full selection summary as well as the tree itself. Preventing horizontal overflow is useful, but it does not alone establish that people can understand which assets will receive the requested review.

## Keep bulk selection bounded and inspectable

Selecting an entire site can represent far more work than selecting one machine. Hazel should make the resulting scope visible before creating a large operation. A parent checkbox that looks identical at every level may conceal a substantial difference in the number of affected assets.

Use a small local fixture to verify the scope resolution and confirmation behavior; do not generate a large production review merely to test the count display. The server should enforce the operation's supported limits independently. If the set exceeds them, offer a useful response that preserves the person's context. A selection interface should not imply that an arbitrarily large request is accepted simply because the browser can display a checked state beside a high-level node.

## Test the final requested set

Hazel's most important assertion is the exact set of authorized asset references that becomes the review. Visual snapshots can support that check, but they cannot replace it. A parent may look selected while the request contains only the loaded descendants, or a filter may accidentally discard a hidden selection.

Create a fixture with known references, perform a short sequence of expand, select, filter, move and remove actions, then inspect the submitted set and resulting local business records. Compare against the documented policy at each boundary. Keep the test deterministic and small enough for another maintainer to understand. When the selection policy changes, update both the task wording and these fixtures so the product does not retain an older promise in its interface while implementing a new rule underneath.

## Finish with a selection the person can explain

The final Hazel task asks a reviewer to choose a specific cross-room asset set, inspect it while some branches are collapsed and create the intended review. It includes one stale node and one hidden selection. The resulting work should match the supported policy, with any unresolved scope clearly identified.

Explore [Futuretech's work](/work), browse the [engineering journal](/insights), or [contact the team](/contact) about a hierarchical interface whose expansion, focus and selection need a clearer shared meaning. A good tree makes relationships usable without making the requested effect a guessing game.
