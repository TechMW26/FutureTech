Reordering cards looks simple when a designer moves one item smoothly across a large monitor. The same task becomes less obvious with a narrow phone, a keyboard, magnification or a pointer that is difficult to hold steadily. A polished drag animation can hide an incomplete interaction contract: what exactly changed, when was it saved, and how can somebody complete the same task without dragging?

This guide develops a proposed reorder interface for a fictional editorial board called Shelf. Editors arrange project cards before publishing a collection. All scenarios are design exercises, not claims about a deployed client system. The aim is a useful ordering tool that remains understandable when gestures, network responses and the editor's intentions do not line up perfectly.

## Define the object being reordered

Shelf has a collection containing several project references. Reordering changes the position of those references inside that collection. It does not change a project's publication date, importance across the whole site or position in another collection. Writing that distinction down prevents a local visual action from accidentally modifying a global ranking field that several unrelated pages also use.

The proposed data contract gives every project a stable identity and represents the collection order independently. A position displayed to the editor is not used as the project's identity. Otherwise moving the first card to the third position can confuse selection, focus and saved state. Review the behavior with two projects that have the same visible title. The interface must still identify the correct object without depending on a label that happens to look unique in a demonstration.

## Offer a straightforward pointer alternative

W3C's [explanation of dragging movements](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html) distinguishes an alternative that works through ordinary pointer activation from keyboard access alone. Shelf should therefore provide clickable or tappable controls that complete the reorder task without requiring a continuous drag. A gesture remains an available convenience rather than the only way to finish the job.

For a short list, visible Move up and Move down controls may be sufficient. For a long collection, a Move to position action could reduce repeated taps. The proposed review compares both with actual editorial tasks: moving one adjacent item and moving the last project near the beginning. The alternative should perform the same meaningful operation as the gesture, including save and cancel behavior. A button that only scrolls toward a destination is not an equivalent reorder action.

## Separate keyboard operation from gesture shortcuts

Shelf uses ordinary controls with predictable keyboard navigation for the non-drag path. A person can reach a project's actions, choose a destination and confirm the change without learning a hidden key combination. Optional shortcuts may help experienced editors, but they should not be the sole evidence that the workflow is accessible. The team needs a complete path visible in the interface.

A proposed review starts with no prior knowledge of the product. The reviewer navigates to the collection, locates a named project and moves it before another named project using only the keyboard. They then repeat with simple taps. Record the first moment at which either path becomes ambiguous. This exercise focuses on task completion and discoverability rather than merely proving that each individual button can receive focus when inspected in isolation.

## Keep focus attached to the user's task

When a card moves, its position in the document changes. Focus should remain understandable rather than disappearing, jumping to the page beginning or silently landing on a different project's control. Shelf's proposed behavior keeps the active action associated with the moved project and communicates its new position. Stable identities make that possible even when the surrounding order changes.

Consider moving the first project down one place. If the same screen coordinate now belongs to another card, a second activation must not unexpectedly move that other project. A test should inspect the actual focused element after the first operation, not only the visible array order. The acceptance outcome is that repeated deliberate actions continue to concern the intended project. Where a destination dialog is used, closing it should also restore focus to a meaningful control for that same project.

## Make the proposed order visible before saving

Shelf can either save every movement immediately or maintain a draft order until an explicit Save action. Those models have different consequences. The proposed first version uses a draft order because editors may try several arrangements before deciding. The interface clearly distinguishes unsaved changes from the current published collection and provides a deliberate way to discard the draft.

A drag animation alone should not imply publication. After a move, the editor sees the changed sequence and a concise status describing the pending state. If they leave the page, the product follows its documented draft policy rather than inventing one through incidental component behavior. Review the experience with a person who makes three moves and then decides the original sequence was better. Cancel should have a comprehensible result, not become a hunt for an undocumented undo gesture.

## Describe positions in terms editors understand

An internal index beginning at zero is useful in code and unhelpful in editorial instructions. Shelf's proposed interface presents human positions and, where practical, neighboring project names. Moving a card before Greenhouse Notes is easier to verify than memorizing a number that changes as the list evolves. The destination control should translate clearly between the editor's intent and the saved order.

For the review fixture, include similar titles and a collection longer than one screen. Ask the editor to place a particular project immediately after another. Check whether the resulting confirmation identifies both the moved card and its destination unambiguously. A generic message saying updated does not help when the editor cannot see the final location. The message should describe the performed operation without announcing every visual animation frame or overwhelming someone making several deliberate changes.

## Preserve normal scrolling on small screens

Dragging on a phone can compete with the gesture used to scroll the page. Shelf should avoid making the entire surface of every card an eager drag target that captures ordinary reading and navigation. A deliberate handle can communicate where dragging begins, while the alternative controls give people a reliable way to move items without negotiating that gesture conflict.

The proposed mobile exercise starts with the target below the fold and the destination above it. The reviewer must be able to inspect both projects and complete the move. If dragging requires delicate edge scrolling for a long distance, the destination picker should offer a more direct route. This is not a reason to remove useful scrolling or lock the whole page. It is a reason to give the reorder task an operation that fits the available viewport.

## Decide what can move and why

Some collections contain a fixed introductory card or a section divider. Shelf must explain any position restrictions in the product model. A card that refuses to move with no explanation looks broken. A visible lock state can be helpful, but it should name the actual constraint instead of relying on a symbol whose meaning an editor has to guess.

Create a fixture with an immovable introduction and three movable projects. Verify that every operation respects the same rule: dragging, adjacent controls, destination selection and the server save. A client-only restriction is incomplete because a request can bypass the interface. Conversely, a server restriction that the interface never explains forces an editor through a sequence that can only fail. The design succeeds when the available actions and their outcomes match the documented collection rules.

## Treat simultaneous editing as a product decision

Two editors may arrange the same collection. Shelf's proposed save request includes the collection revision on which the draft was based. If another editor has saved a different order, the server can reject the stale save and return a clear conflict outcome instead of silently replacing the newer work. The exact resolution experience should be chosen deliberately rather than emerging from whichever request arrives last.

In the review exercise, editor A moves a project to the beginning while editor B removes a different project from the collection. A's draft should not resurrect the removed reference or erase B's change without explanation. The interface can offer a refreshed list and let A reapply the intended move. It should preserve enough context to explain what happened, but it should not claim that a merged sequence is correct unless the merge policy has actually been defined and tested.

## Handle a failed save without lying about the order

A network failure after Save creates uncertainty. The browser may not know whether the server accepted the new sequence. Shelf should not label the draft as published merely because the request started, nor should it discard the editor's arrangement immediately on every error. The proposed recovery checks the collection revision through an authorized read and compares it with the intended sequence.

If the server confirms the saved order, the interface can resolve the uncertain result. If the order remains unchanged, the draft stays available for a deliberate retry. If a different revision exists, the product enters the conflict path. These outcomes should be distinguishable in both interface copy and tests. A single retry button that blindly resends every uncertain operation can hide conflicts and teach editors that repeated clicking is the normal way to make a collection reliable.

## Test boundaries as well as ordinary moves

The first card cannot move upward and the last cannot move downward. Shelf should represent those limits clearly while preserving a sensible navigation path. Empty collections, one-card collections and recently removed projects also need deliberate behavior. A reorder implementation tested only with five tidy cards can fail as soon as a collection is being assembled or cleaned up.

The proposed fixture suite includes zero, one and several projects, duplicate visible titles, a locked introduction and a project removed during editing. Each case names the expected available controls, saved order and focus result. It also checks that a failed operation leaves the collection unchanged. Testing the array alone misses essential interaction outcomes, while testing only button visibility misses the server's authority over which collection members can actually be reordered.

## Use animation to explain, not obscure

A small movement can help an editor understand where a card went. Shelf should keep that visual aid separate from the underlying operation. The new order must remain understandable without animation, and controls should not disappear while a decorative transition runs. A reduced-motion presentation can show the final sequence and a concise confirmation without requiring the user to follow a moving object across the screen.

During review, perform the same move with animation enabled and with motion reduced. The resulting order, focus and save state should agree. If the animation is the only indication of the destination, the reduced-motion path exposes a missing explanation. If the movement causes layout jumps that move the next control away from the pointer, the effect is interfering with repeated work. The product needs continuity and clarity more than a dramatic demonstration of drag physics.

## Keep the read experience useful

An editorial reorder screen still needs readable project names, useful thumbnails and enough context to distinguish similar items. Shelf should not shrink every card into a tiny handle and filename just to fit the complete collection onto one screen. A list that is visually compact but difficult to interpret increases the risk of moving the wrong item, especially when the editor is comparing related projects.

The proposed narrow-screen layout stacks content and controls with sufficient room to understand each project. It avoids putting explanatory text inside a drag-only tooltip that cannot be relied upon for every input method. An editor should be able to open a project's details without accidentally initiating a move. These are interaction boundaries worth testing with real rendered layouts, because a correct data model does not prove that the controls remain readable and separable at the smallest supported viewport.

## Review a filtered collection deliberately

Suppose an editor searches within Shelf before moving a project. The screen now shows only two matches from a much larger collection. Moving the first visible match down might mean swapping the matches, moving within the complete collection or doing nothing outside the filtered view. None of those meanings should be guessed from the animation. The proposed initial policy disables reordering while a filter hides other members and offers a clear way to return to the complete collection.

A later version could support filtered movement, but it would need an explicit destination model and a preview of the resulting full order. The acceptance exercise checks that clearing the filter reveals the sequence the editor intended. This prevents a correct-looking local gesture from making a surprising change to projects that were temporarily invisible.

## Rehearse the complete editorial task

A final proposed acceptance exercise asks an editor to rearrange a collection, inspect the draft, cancel once, repeat the change and save it. Another reviewer confirms the public order through a separate read. Repeat with pointer controls, keyboard navigation and dragging where supported. The task is complete only when these paths produce the same intended collection state and an understandable account of what was saved.

The result is a reorder tool that earns its animation. The gesture, buttons, persistence and recovery all describe the same operation. That is the useful design objective for a project board, a portfolio collection or a business queue. Explore [our work](/work) for product contexts, read related discussions in the [journal](/insights), or use [contact](/contact) to discuss an interface whose polished demonstration needs to become a dependable everyday workflow.
