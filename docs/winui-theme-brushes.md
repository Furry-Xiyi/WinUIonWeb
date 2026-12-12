# WinUI theme brushes

The web brush dictionary is generated from Microsoft UI XAML at
[0f90b61a0d0fb40f2ec60c4a4d12abe3f7c0fd01](https://github.com/microsoft/microsoft-ui-xaml/tree/0f90b61a0d0fb40f2ec60c4a4d12abe3f7c0fd01)
under its [MIT license](./WinUI.LICENSE.txt). It is loaded by both the Gallery and the npm stylesheet.

The generator reads the resource dictionaries in framework generic.xaml
and the baseline per-control and common theme XAML under controls/dev.
It ports global color resources, solid brushes, linear gradients, and
brush aliases (including controls whose resource key does not end in
Brush), preserving Light, Dark (the XAML Default theme), and High
Contrast. The current audit covers 83 source files and yields 2,216 brush
keys: 2,200 Light, 2,199 Dark, and 2,207 High Contrast. The dynamic
system accent variants remain CSS variables, and Windows high-contrast
colors use the browser equivalents (such as Canvas, CanvasText, and
Highlight). Local theme scopes also recompute aliases. Use the original XAML key:

    <TextBlock Foreground="{ThemeResource TextFillColorSecondaryBrush}" />

or, in CSS:

    color: var(--TextFillColorSecondaryBrush);

The generated cascade layer only fills the dictionary; a control with an
existing web implementation keeps its higher-priority CSS, including
specialized control-border rendering. Gradient stops, direction, and
pixel or relative lengths are preserved when expressible in CSS, but
the browser cannot reproduce WinUI's exact native pixel rasterization.

Not included: material source dictionaries, 29 material resources or
dependent keys found in the scanned dictionaries, experimental/versioned
alternate templates, XAML template-local brushes and implicit objects.
No native composition brush, effect, or backdrop implementation is changed.

To regenerate from an official checkout pinned to the revision above, run:

    node scripts/generate-winui-theme-brushes.mjs /path/to/microsoft-ui-xaml

Set WINUI_BRUSH_STATS to a file path to emit the inventory, including
material-dependent exclusions and unresolved keys. None were unresolved in
the pinned input. The generated stylesheet is committed to the package
sources; the application does not download upstream XAML at runtime.

## Existing control consumption

Existing controls now read the canonical color and control-state resources
instead of the legacy web palette names. Normal, pointer-over, pressed,
selected and disabled states each use their matching WinUI entry where
defined. Shared defaults previously duplicated in theme.css and the local
theme wrapper were removed for keys present in all three official themes.

The old host palette remains defined for consumer compatibility; it is
not the paint source for existing controls. Use the public WinUI names
to override brush resources on a component or an enclosing theme scope.
Web-only layout/style tokens, semantic overrides for nested controls,
material fallbacks, native host accent inputs, color-picker sample colors,
and the four-edge/elevation adaptation remain intentional.

## Acrylic control-template audit

Acrylic resources in the pinned WinUI dictionaries are resolved at the
surface that paints the brush, not by applying blur to an entire control.
The nested surfaces include suggestion and picker flyouts, ComboBox
drop-down, LoopingSelector buttons, FlipView arrows, ScrollBar track,
media transport controls, NavigationView overlay pane, ToolTip,
TeachingTip, generic Flyout and MenuFlyout presenters, and CommandBar
open/overflow surfaces. The stock transparent host behind MenuFlyout
and CommandBarFlyout remains transparent so it does not obscure the
Desktop Acrylic layer underneath. Transparent WinUI variant states
remain transparent unless the control explicitly provides a different brush.

This project explicitly uses in-app Acrylic on the enabled PipsPager
navigation buttons (normal, pointer-over and pressed); stock WinUI leaves
these backgrounds transparent. Its page dots and disabled behavior still
use the regular WinUI resources. Button template state backgrounds pass
brush objects to the content presenter rather than coercing them into
CSS color variables; the component's radius, hit area and press animation
are unchanged.

The paint wrapper is an absolute layer of the entire host surface, not a
Grid child assigned to its first content cell. Keep its grid placement
automatic; otherwise a padded Grid offsets the acrylic from its card or
popup border. The CSS renderer samples the browser backdrop, not the OS
desktop; a uniform underlying surface does not acquire detail from blur.
The Gallery's Acrylic Brush samples use colored shapes beneath the
material specifically to make real background sampling easy to see.


### In-app Acrylic compositing

The browser applies the Gaussian, luminosity, and tint operations in one
sRGB SVG backdrop filter where supported. Using CSS mix-blend-mode layers
alone made the dark default look nearly flat even on a saturated backdrop.
The brush parameters and WinUI noise texture are unchanged. The browser
filter samples the app's rendered background, not the desktop. Browsers
without SVG backdrop filtering retain the CSS approximation and the
existing solid/high-contrast fallbacks.

To check the generated library after building, run
`node scripts/check-in-app-acrylic.mjs` with Playwright and Edge available.
The test compares light and dark pixels in a Rectangle and a padded Grid
to a Windows Direct2D reference, with noise disabled during measurement.

### Accent Acrylic palette

Accent Acrylic uses the same Windows palette for both themes: Light3 in Light,
Dark2 for Base and Dark1 for Default in Dark. Its tint opacity remains 0.8 and
its luminosity opacity is 0.9 in Light or 0.8 in Dark. The Windows host can
supply exact shade values through the system-accent adapter. When only one
browser AccentColor is available, the three shades are approximated from that
single base color, not from the theme-specific control accent. For scoped
customization use the `--winui-acrylic-accent-light-3`,
`--winui-acrylic-accent-dark-1` and `--winui-acrylic-accent-dark-2` properties.
See `scripts/check-accent-acrylic.mjs` for Edge coverage of the Gallery tiles.
