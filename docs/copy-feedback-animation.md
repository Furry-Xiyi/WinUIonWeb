# Copy feedback animation

This resource is a Lottie port of the WinUI Gallery CopyButton success
Storyboard, not an upstream Lottie file. The source animates two glyphs'
scale and opacity; the conversion preserves its timestamps and key splines.
It uses the project's redistributable Fluent copy/check glyph outlines.

In a Vue project, increment `sequence` after a successful clipboard write:

```vue
<CopyFeedbackIcon :sequence="copySequence" :size="16" />
```

Import `CopyFeedbackIcon` from `winuionweb`. A slot can supply custom idle
content; the success mark and timing are preserved. Set the sequence only
on success, or call the component's `Play()` method for a demo.
`copyFeedbackLottie` is also exported for Lottie renderers and is
downloadable in the AnimatedIcon Gallery. `createAnimatedCopyVisualSource`
creates a web `AnimatedIcon` source from the same animation.

To regenerate the portable file, run `node scripts/generate-copy-feedback-lottie.mjs <path-to-WinUI-Gallery-CopyButton.xaml>`
with the pinned Gallery source referenced in the third-party notices.
`node scripts/check-copy-feedback.mjs` checks the production Gallery in Edge
with Playwright, including a clipboard write, preview replay, and color tile sizing.
