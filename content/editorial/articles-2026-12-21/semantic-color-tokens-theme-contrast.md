A dashboard looks calm in its default theme. After a customer switches the page background, muted labels fade into their cards, a selected filter becomes difficult to identify and the warning state looks almost identical to a decorative accent. The individual colour values were attractive; the relationships between them were never specified. A theme needs a meaning contract as well as a palette.

Consider a fictional service dashboard with a light theme and an optional darker presentation. This is a planning exercise, not an accessibility certification or a description of an MW Futuretech deployment. The proposed review asks how text, surfaces, controls and state indicators remain understandable when their surroundings change. It treats colour as a coordinated product system rather than a collection of isolated design choices.

## Name roles before selecting swatches

Begin with the jobs colours perform: primary text, secondary text, page surface, raised surface, border, focus indication, selected control and important status. These roles help a team discuss intent without confusing one particular shade with the reason it exists. A name such as muted text describes a relationship that can be reviewed in different themes.

In the fictional dashboard, the team records a small role inventory before adjusting any component. It distinguishes a decorative blue flourish from the colour used to identify the selected office. Both may share a family of shades, but they have different responsibilities. Changing a brand accent should not quietly erase the only visible indication of an active filter simply because those two purposes happened to use the same raw value during an early design experiment.

## Build surface and foreground pairs

A foreground colour is evaluated against the surface on which it actually appears. Record the intended pairs rather than reviewing a text swatch on an empty design canvas. Include nested cards, sticky headers and modal surfaces, because the same text role may be placed above different backgrounds in the finished interface.

The example team maps each text role to its supported surface roles. A component requesting an unsupported combination becomes a review item instead of a silent exception. This does not require a vast token taxonomy. A compact, understandable set of approved relationships can be more useful than hundreds of names that nobody can confidently apply. The essential outcome is that a maintainer can explain which combinations a component is designed to support.

## Use contrast guidance precisely

The [W3C explanation of text contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) describes the relevant success criterion, distinctions and exceptions. Use the guidance applicable to the content being reviewed rather than treating one remembered number as a complete accessibility assessment. A passing measurement for one text sample does not certify the whole screen.

For the fictional review, designers record the actual text size, weight, foreground and background for important labels. They use an appropriate contrast-checking process and retain the result with the component example. They do not claim that every page is compliant because the main heading passed. The source informs the review boundary; the product still needs to inspect its specific text, controls, states and supported presentation conditions.

## Do not make colour carry the entire message

The [W3C guidance on use of colour](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html) explains why information should not depend on colour alone. A red border without an understandable error message is an incomplete recovery design. Likewise, a selected item should remain identifiable through more than a subtle change of hue that some people may not perceive reliably.

In the exercise, a failed record has a clear text label and an appropriate indicator, not merely a different row tint. A selected filter has a persistent structural treatment as well as colour. The team checks what remains understandable when the screen is viewed without relying on its palette. This is a practical information review, not a suggestion that every state needs a large badge or a noisy icon competing with the content.

## Separate status from decoration

Reserve meaningful status roles for actual state. A decorative green glow should not accidentally resemble confirmed completion, and a playful red illustration should not make an ordinary card look like an error. People learn visual conventions across the interface even when designers did not intend to create a formal system.

The fictional dashboard uses status labels only when the underlying record supports them. Decorative artwork stays visually distinct from those labels. When a new illustration is introduced, reviewers inspect its relationship to nearby warnings and success indicators. This prevents a theme update from changing the apparent meaning of the page without changing a single business rule. Visual consistency matters because the interface is communicating operational information, not merely displaying a collection of independently attractive components.

## Review transparency against real content

A translucent surface can appear readable over an empty background and become difficult over an image, moving scene or dense neighbouring content. Identify the actual compositing conditions a component supports. A foreground and a nominal surface colour may not describe the final visible background when transparency is involved.

For the exercise, the team places the header above the busiest approved background rather than testing only its cleanest screenshot. If readability depends on a stronger backing surface, that becomes part of the component contract. The review also checks the still and reduced-motion versions. An elegant glass treatment should not require a person to wait for the background animation to move into a favourable position before they can identify a navigation action.

## Give secondary text a purpose

Muted text often carries dates, supporting explanations and field guidance that people need to make a decision. Do not make it nearly invisible simply because it is visually subordinate. Decide which information deserves less emphasis and which information must remain comfortably readable. Hierarchy and legibility are related choices rather than opposing goals.

In the fictional screen, an item's last-updated time appears below its main label. The time is not the headline, but it determines whether the person should rely on the result. The team gives it an appropriate, reviewed secondary treatment instead of fading it into the card. A quieter role should mean less visual competition, not that essential context disappears for the people who most need to inspect it.

## Treat focus indication as an active state

Keyboard focus needs a visible treatment across the supported surfaces. Review its relationship to selected, hovered and disabled states. If those states can occur together, test the combination instead of inspecting each colour in isolation. A selected item can still be the current keyboard target and needs to communicate both facts.

The fictional review follows the keyboard through the navigation, filters, table actions and a dialog. It checks whether focus remains identifiable after a theme switch. The designers avoid choosing a ring that disappears on one of the raised surfaces. They also confirm that the component does not remove the browser's useful indication without providing an adequate alternative. The resulting convention belongs in real interaction examples, not only in a static token spreadsheet.

## Define disabled behaviour beyond opacity

A disabled control may need explanation, especially when the person expects to use it. Reducing opacity alone can make the label difficult to read while leaving the reason unavailable. Review the control's semantics, visual state and supporting explanation together. Do not use a disabled-looking treatment on an action that remains fully active.

For the example, an unavailable export action has a documented reason and a clear relationship to the record state. The team checks how that explanation is reached through supported input methods. The theme role does not attempt to solve the entire interaction by choosing a pale grey. This keeps the visual system connected to actual behaviour: the person should understand both whether an action is available and what, if anything, can make it available later.

## Keep themes as complete mappings

A darker presentation should map the full set of meaningful roles rather than invert random values. Check page surfaces, cards, text, borders, focus and status together. A token left without a deliberate value can quietly inherit a colour chosen for a very different background. Review exceptions explicitly instead of allowing them to accumulate invisibly.

The fictional team maintains a small matrix showing each role in both supported themes. It includes mixed examples such as a warning inside a raised card and a focused selected filter. The matrix is not proof of every final page, but it makes missing decisions visible early. A theme becomes easier to maintain when changing one role has a known scope and the corresponding components have examples that can be checked.

## Test content that stresses hierarchy

Use long labels, dense guidance, empty states and multiple simultaneous statuses. A sparse demonstration with one perfect heading may conceal weak relationships that become obvious in real work. The review should include the amount and type of information the product actually permits rather than a composition selected only to flatter the palette.

In the exercise, one row has a long office name, a stale-data note and an available review action. Another contains a validation problem. Reviewers can still identify the primary label, important warning and next action in both themes. This tests the colour system's usefulness within a realistic information hierarchy. It does not require inventing business records or using private customer data; synthetic examples can exercise the supported layout and state combinations effectively.

## Check small screens and enlarged text

A theme that works on a wide display can become confusing when content wraps and supporting information moves beneath a label. Check the actual narrow layout with enlarged text. Review whether surface boundaries and state indicators still help group the content after the composition changes. Colour should support the resulting reading order rather than compensate for a broken one.

For the fictional dashboard, the table becomes a stacked record view at the supported narrow width. The same semantic roles remain meaningful, but the surrounding surfaces differ. The team checks those combinations separately. It avoids shrinking important text or weakening its contrast to preserve the desktop arrangement. A responsive design is complete when people can understand the same states through the new composition, not when every component retains its original dimensions.

## Establish an exception process

A new component may legitimately need a role the existing system does not cover. Give designers and engineers a way to request and review that addition. Without such a path, people will either misuse a vaguely similar token or introduce unexplained raw colours that bypass the system. Both choices make later changes harder to reason about.

The example review asks for the new role's purpose, supported surfaces and state relationships. If an existing role already serves the need, the team uses it. If not, the addition receives examples in each theme. This is a maintenance practice rather than a requirement for a large governance committee. The goal is to keep decisions understandable so the visual language can grow without becoming a collection of accidental dependencies.

## Measure and inspect different things

Automated checks can help identify unapproved values or evaluate known colour pairs. They do not replace rendered inspection of transparency, imagery, focus and actual content. Keep the distinction clear in the report. A token-level check and a completed page review answer related questions at different levels of the system.

In the fictional release, the team records both the reviewed pairs and the interaction scenarios it inspected. It names its tools and supported environments without claiming universal accessibility. An unresolved combination remains an explicit issue even when other automated checks pass. This makes evidence useful to the next maintainer, who can determine whether a new background or layout falls within the reviewed conditions rather than assuming a previous green report covers every future variation.

## Rehearse a theme change as a release

Choose an approved token change and examine the components that depend on it. Follow a keyboard task, inspect dense content and test the narrow composition. Confirm that status meaning remains accurate and that the change did not create a new dependence on colour alone. Keep the reviewed examples with the component documentation.

The exercise should produce a decision a colleague can repeat: which role changed, why, where it appears and what evidence supports the result. If a critical state loses clarity, revise the mapping or the component rather than explaining away the regression as a subjective preference. A theme update changes how people perceive the product's information, so it deserves the same deliberate review as other changes affecting their ability to make decisions.

## Relate the system to a real product discussion

The [MW Futuretech services overview](/services) and [published portfolio](/work) provide context for conversations about considered digital interfaces. This fictional dashboard does not establish an accessibility outcome or particular token implementation in those projects. Any real assessment needs its own current components, content and supported environments.

The practical output is a compact set of meaningful roles, reviewed surface relationships, redundant status cues and repeatable interaction examples. That system lets a team change appearance without accidentally changing meaning. A successful palette is therefore more than a pleasing group of colours: it remains a useful language for reading, navigating and understanding the interface when the theme, layout and content are all allowed to vary.

A saved theme preference also needs a predictable first render. Review whether the page initially uses an appropriate readable mapping before applying a stored choice, and test a missing or unavailable preference. This is a small integration boundary between appearance and loading behaviour. A complete colour system should not flash an unreadable mixture of two mappings while the application decides which presentation the person selected previously.
