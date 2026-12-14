## Worked example: a product story with three presentation states

Consider a fictional product landing page with a rotating device model, a scroll-driven introduction and a grid of product capabilities. In the full-motion presentation, the model settles into place while the introduction appears in stages. The page then moves naturally into the capability grid. The design has a clear sequence, but the essential information is the product name, its purpose, the capability descriptions and a link to a detailed page. None of those facts requires a rotating object to remain understandable.

Describe three states before writing animation code: full motion, reduced motion and unavailable enhancement. Reduced motion responds to a visitor's preference. Unavailable enhancement covers a renderer that cannot start, a resource that fails to load or a browser where the optional effect does not run. These states can share a readable foundation while differing in presentation. Treating them separately prevents a rendering failure from being mistaken for an accessibility preference and prevents either case from producing an empty section.

For the reduced-motion state, a stable product illustration may communicate the same relationship more clearly than a frozen model at an arbitrary angle. Show the introduction in its ordinary reading order and place the capabilities in a static layout. If the full-motion effect used several screen heights to animate the transition, remove that reserved distance from the alternative layout. The next section should follow the content rather than a timeline that is no longer playing.

For unavailable enhancement, keep the meaningful copy and navigation available even if the model disappears. If a visual is essential to explain the product, provide an appropriate fallback asset or text explanation. An endless loading indicator is not a complete reading state. Establish what the visitor can still do and how the page communicates a failed optional visual without making the whole company or product appear unavailable.

## Make an inventory of animation responsibilities

List every effect on the page and identify its purpose. A transition might indicate navigation, a moving highlight might show the active step, and a continuously rotating background might be decorative. Those effects deserve different alternatives. Removing a decorative loop is straightforward; removing the only indication of the current step requires another visible signal. The inventory should connect each effect to the information or action it supports.

Include effects outside the main visual scene. Navigation menus, auto-advancing cards, hover parallax, smooth scrolling, word reveals and video backgrounds can continue moving even after the largest animation has been disabled. A visitor's experience is the sum of those behaviours. Review the complete page instead of declaring success because one three-dimensional component reads the preference correctly.

For each effect, record whether the alternative should remove movement, shorten it, replace it with an immediate state change or offer a separate control. The choice should follow the task. A dialog opening can become immediate while preserving its focus behaviour. A capability carousel might become a static grid or retain deliberate next and previous controls. A progress indicator may need a stable label that explains the current state without depending on continuous movement.

Keep the alternatives close to the component that owns the behaviour. A distant stylesheet that disables all transforms may accidentally remove positioning required for a usable layout. A global rule can also leave JavaScript loops running even when their visual output is hidden. Prefer explicit component states with clear cleanup, then use shared conventions to make those states consistent across the website.

## Keep content outside transient presentation state

A word reveal often starts with text set to transparent. That can work when an observer reliably makes it visible, but it becomes fragile when the observer is disabled, an animation is interrupted or a preference changes before initialization completes. Make the readable state the foundation and apply the enhancement deliberately. An optional visual sequence should not be the only code path that turns essential copy into visible content.

Avoid maintaining separate abbreviated prose for the reduced-motion version unless there is a strong content reason. Two copies can drift: a new capability appears in the animated page while the alternative still describes an older product. Reuse the same meaningful source content and change how it is presented. This also makes editorial review easier because the writer does not need to compare several independently maintained descriptions.

Decorative duplicates need their own treatment. A large background word, a reflection of a heading or a repeated label used for a transition should not become several competing headings in the reading structure. Identify the meaningful heading and make the extra visual copies non-essential. Review the resulting accessibility tree rather than relying on what the designer sees in a single screenshot.

The page's navigation should work independently of timeline progress. A person following a product link should not need to wait for a model to complete a rotation or scroll to an exact animation frame. Where an interaction is intentionally staged, provide a clear alternative path. The visitor came to understand the product or contact the team; the effect should support that purpose rather than become a compulsory obstacle.

## Handle a preference change during an active journey

Test what happens when a visitor changes their device preference while partway through the page. A component may have active animation frames, timers, scroll observers and cached measurements. Moving to a reduced-motion state should stop unnecessary work and establish a coherent presentation. Leaving old callbacks active can keep changing styles after the static layout has been applied, producing flicker or unexpected content movement.

Define the transition in terms of content position rather than trying to preserve an exact visual frame. If the visitor is reading a capability description, keep that section available and understandable. Do not automatically send them back to the top solely because the presentation mode changed. A preference update should improve comfort without discarding the reading context they have already established.

The reverse transition also deserves care. Turning full motion back on should not replay a long introductory sequence over content the visitor is currently reading. Decide whether to initialize the enhanced scene at the current section or leave the static state until a future navigation. The appropriate policy depends on the design, but it should be intentional and testable rather than an accidental consequence of remounting the entire page.

Review persisted state separately from presentation state. A saved filter, selected product or partially completed form should survive a motion-preference change where appropriate. Recreating the whole application to reset an animation can erase unrelated work. Keep the boundary narrow: the renderer and its visual measurements may change, while the visitor's task and meaningful selections remain intact.

## Measure the layout at awkward viewport sizes

A static alternative is not automatically responsive. A portrait, heading and adjacent cards that fit on a tall phone may collide on a short landscape screen. Test width and height together. Use realistic content lengths and enlarged text. If the alternative still depends on absolute positioning around a central object, it may need a different document flow to accommodate those constraints reliably.

Look for fixed-height containers that clip text or leave large gaps. A headline with a descender or a translated label may extend beyond a line box designed for a short placeholder. A sticky panel may occupy the entire screen while the next section remains unreachable. Prefer content-driven sizing in the reading mode and reserve explicit dimensions only where they are necessary for a visual asset or a predictable media ratio.

Check the relationship between a fixed header and the first meaningful heading. A static version can accidentally place the title underneath navigation because the animated version originally moved it into place later. Anchor links need similar attention. A visitor jumping directly to a section should see its heading and understand the destination without needing to scroll backwards to uncover it.

Do not solve an overflow by shrinking all text until the original composition fits. That preserves the picture at the expense of the reader. Reorder or stack supporting content, simplify decorative framing and let the page become longer when necessary. A readable sequence with a clear destination is more valuable than reproducing the same arrangement at every viewport height.

## Review video and automatic advancement separately

A background video can continue moving even when nearby CSS transitions are disabled. Decide whether the reduced-motion mode should use a still frame, a deliberate play control or a different visual. Keep meaningful information from the video available in an appropriate form. Do not assume that an attractive poster frame explains a product demonstration whose important content only appears later in the clip.

Auto-advancing carousels present another independent behaviour. If advancement pauses in the alternative mode, the remaining cards must still be discoverable through usable controls or a static arrangement. A pause that leaves most content permanently outside the viewport is incomplete. Test the first, middle and final items, including how a keyboard user reaches the controls and identifies the currently visible content.

Loading placeholders should also respect the overall presentation choice. A constant shimmer or pulsing skeleton can become the most prominent movement on an otherwise static page. A stable placeholder may be sufficient if it reserves the right space and communicates that content is loading. The goal is a coherent experience during loading as well as after all resources have arrived.

Keep animation controls distinct from product controls. A pause button should explain which movement it affects and should not silently pause data updates or a real business workflow. When one control governs several effects, document that scope. A visitor should be able to understand whether they stopped a decorative carousel, a video demonstration or an operational process.

## A practical acceptance exercise

Begin with the preference enabled before opening the page. Read the introduction, follow the product link, return using browser history and navigate to a lower section. Confirm that all meaningful content is present and no reserved timeline creates an empty journey. Repeat after disabling the optional renderer's network resource in a safe test environment, so the unavailable-enhancement state is reviewed independently.

Next, change the preference halfway through a section. Check content visibility, current selections, page position and the number of active animation loops where development tools make that observable. Repeat on a short landscape viewport and with enlarged text. Keep screenshots of representative states, but record the interactions that produced them; a static image cannot prove that the transition preserved the visitor's task.

Finally, ask a reviewer to use only the ordinary reading and navigation controls without explaining the intended animation. They should still understand the product, find the next section and reach the call to action. If they need a walkthrough of the timeline to discover essential information, the alternative needs more work. A complete reduced-motion mode succeeds when the story remains clear even after the movement has stopped being the main event.
