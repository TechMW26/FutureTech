## A product card can contain several different kinds of image

Consider a fictional portfolio card for an application called Fieldnote. The card has a product title, a one-sentence description, a device mockup and a link to a detailed case study. The device screen contains a simplified task list, while the surrounding illustration adds a soft shadow and decorative shapes. The alternative text should reflect what this particular image contributes in this particular card, not an inventory of every visible element.

Start by asking whether the nearby title and description already communicate the useful message. If the mockup is purely decorative support for that message, repeating the product name and description through the image can make the card unnecessarily verbose for a screen-reader user. If the screenshot demonstrates a distinctive interaction that the text does not explain, the image may need a concise description of that contribution.

The same file can have a different role elsewhere. On a case-study page, the screenshot might support a paragraph about the task list's grouping. There, describing the relevant grouping may be useful. In a navigation link without a visible product title, the image may instead need to communicate the destination. Alternative text is contextual content, not a universal caption permanently attached to the asset regardless of its use.

Use the fictional card to review the complete reading sequence. Hear the title, description, image alternative and link together. Does each part add useful information, or does the visitor hear the same product pitch several times? A concise alternative can be more informative than a detailed visual description when it preserves the meaning that matters to the task.

## Write the purpose before writing the sentence

Classify the image's role in the component. It may inform, decorate, identify a destination, provide a control or explain a complex relationship. This classification is more useful than starting with a word limit. The existing decision-tree reference helps frame the role, while the final wording should be reviewed against the actual surrounding content and interaction.

Write a short editorial note explaining what the image is meant to contribute. For the fictional task-list screenshot, the note might say that it demonstrates grouping work by due date. For a product illustration, it might say that it establishes visual identity without adding a feature claim. This note guides the alternative text and helps future editors preserve the same purpose when replacing or cropping the image.

Avoid turning the alternative into an unsupported product claim. A polished mockup can depict a concept rather than a released capability. Describe it as a conceptual interface where that distinction matters, and keep performance or availability statements in verified editorial copy. The fact that a button appears in artwork does not prove that a deployed product supports the corresponding action.

Keep decorative styling out of the sentence unless it has meaning in the context. A soft blue glow, floating device frame or studio background may be visually attractive without helping someone understand the application. Spending the alternative text on those details can obscure the useful information. The goal is an equivalent contribution to understanding, not a competing art-direction brief.

## Distinguish a screenshot from a diagram

A screenshot shows a particular interface state. A diagram explains a relationship or process. Their alternatives may require different treatment. A screenshot illustrating one filter can often be described briefly, while a diagram with several branches may need an accompanying textual explanation that goes beyond a short alt attribute. Do not force all visual information into a single long sentence merely because it is technically possible.

For a diagram, write the underlying relationship in ordinary prose near the image where useful. Explain what the reader should learn, which elements connect and what direction or grouping means. The image alternative can then identify the diagram's purpose and point to the nearby explanation if the implementation supports an appropriate pattern. Review the full experience rather than treating the alt attribute as the only permitted place for equivalent information.

For a screenshot with important text, decide whether that text should also exist as real page content. A tiny screen embedded inside a device mockup may be difficult for many sighted visitors to read, especially on mobile. An alternative helps non-visual access, but a visible explanation or enlarged detail can help a broader audience. Accessible content design often improves the ordinary reading experience as well.

Do not transcribe every incidental interface label when the screenshot's purpose is narrower. If the article is about a selected date range, a full list of sidebar labels may distract from the relevant state. Describe the selection and the consequence being illustrated. If the complete interface is the subject of analysis, use a structured explanation that lets readers navigate its parts rather than a dense, unbroken alternative.

## Review images that are also links

A linked image has an interaction role in addition to its visual content. The accessible name of the link should make its destination or action clear. If the card already contains a visible linked title, review whether the image is inside the same link, a separate link or not interactive. The markup affects what a keyboard and screen-reader user encounters, so the editorial decision cannot be made independently of the component structure.

Avoid several adjacent links that all lead to the same place but announce different fragments of the card. A single coherent link can be easier to understand when the design permits it. If separate actions are necessary, give them distinct purposes. For example, opening a preview differs from visiting a case-study page. The accessible names should explain that difference rather than relying on the visitor recognizing a small icon.

Check focus indicators and target size alongside the text. A perfectly worded link is still difficult to use if its focus outline disappears into the illustration or its clickable area is unexpectedly small. The image content, interactive boundary and visible affordance should agree. Test the real card with a keyboard and touch input instead of judging only the static design file.

When a linked image fails to load, the remaining content should still make the action understandable. A card whose only meaningful label was baked into an image can become ambiguous under a network failure. Keep the product title and destination as real text where appropriate, with image alternatives supporting rather than replacing the component's core structure.

## Make cropping and responsive variants part of review

A desktop crop may show a complete interface while a mobile crop emphasizes only the device's center. If the alternative describes a feature that disappears in the mobile variant, the description and the actual visual no longer contribute the same information. Review each meaningful crop and decide whether the shared description still fits or whether the component needs a different content arrangement.

Prefer preserving the important visual region over shrinking the entire artwork until its labels become unreadable. A dedicated detail crop or a simpler mobile composition can communicate more effectively. The editorial question is what the visitor needs to understand at that size. A decorative frame can be reduced or removed if it consumes space that the actual interface needs.

Set appropriate image dimensions and layout reservations in the component. This does not determine the alternative text, but it affects whether the surrounding reading experience remains stable while the image loads. A shifting card can interrupt someone following text or focusing a link. Review loading, failure and replacement states as part of the same component rather than treating accessibility as a final text-only pass.

Use the asset's real content when writing the description. File names, generated prompt text and old captions can be misleading after a redesign. Inspect the final image and the rendered crop. A description inherited from a previous version may continue mentioning a dashboard panel or device that is no longer present, even though the new artwork looks polished.

## Keep an editorial record that survives replacement

Store the image's purpose, alternative and any conceptual-versus-real distinction with the content entry. An editor replacing a cover should see why the previous alternative was written, not merely a required field to fill. This reduces the temptation to paste the article title into every image field regardless of role. It also makes the review more consistent across card, hero and social-preview contexts.

Do not assume one alternative suits every distribution surface. A social preview, a journal card and a full article can have different surrounding text and interaction patterns. Reuse the same description only when its contribution remains appropriate. Where the platform has separate metadata fields, document their purpose rather than copying text mechanically between them.

Review personal and company identity carefully in images. A portrait alternative should identify the person accurately where that is the intended purpose, while a conceptual product illustration should not imply a real customer deployment or measured result. The same factual standards applied to article prose apply to image descriptions. Accessibility metadata is public content, not an exception to editorial accuracy.

When the page contains several related screenshots, write their alternatives as a sequence. Explain what changes between states instead of repeating the same application description under every image. A reader should be able to understand the progression: a filter is selected, results narrow and a detail panel opens. The sequence should remain coherent without depending on visual arrows or identical generic captions.

## A practical review script

Read the component's text in order without looking at the image. Identify what is missing from the intended message, then decide whether the image alternative or a visible explanation should supply it. Inspect the image to confirm that the proposed wording is accurate. Remove decorative detail that does not support the task and remove duplicate wording that the surrounding content already communicates effectively.

Next, navigate the card or article with a keyboard and a screen reader where available. Confirm the link destination, focus order and announced image contribution. Check a mobile crop, enlarged text and an image-loading failure. The goal is not to produce the longest possible description. It is to make each image contribute the right information once, in a form that remains useful across the actual contexts in which the product presents it.

Keep that decision beside the asset so the next editor understands its purpose.
