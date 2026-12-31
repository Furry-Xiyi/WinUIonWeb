# FrameworkElement native platform limitations

- CompositeMode: DOM/SVG SourceOver uses normal composition, MinBlend uses CSS darken (channel minima for opaque pixels within the same compositing context). Native DirectComposition, DirectX swap chains, and cross-isolation alpha/group semantics are not provided. Inherit does not create an additional CSS blend group.
- UIElement.RasterizationScale: native per-element render-scale hint, not devicePixelRatio or CSS zoom. Generic HTML has no equivalent; only XamlRoot display scale is a separate browser DPR measurement.
- CacheMode: browser controls paint caching internally; CSS will-change is a hint, not WinUI BitmapCache. Do not advertise exact bitmap caching for arbitrary interactive content.

- Transitions: Entrance and Reposition theme transitions for actual web visuals; not native deletion/collection transition semantics.
- DefaultStyleResourceUri: same-origin packaged XAML resource dictionaries with supported setters/resources. Native XBF, unrestricted remote dictionaries and arbitrary control-part contracts are not supported.
- UseLayoutRounding: explicit/inherited layout lengths and margins round to the actual display pixel grid; intrinsic, auto and flex layout remain browser layout.
- Template: runtime ControlTemplate and live TemplateBinding are supported for Button, ToggleButton and RepeatButton. Browser input and state semantics remain intact; arbitrary native PART_* contracts, VisualStateManager and collection/TextBox templates cannot be advertised as implemented.

- Panel.ChildrenTransitions and Border.ChildTransitions: real DOM entrance/reposition animations with stagger, reduced motion and a shared observer per panel. Removed children cannot use native WinRT compositor snapshots; AddDeleteThemeTransition removal and other native transition types remain unavailable through this implementation.

- ContentPresenter generated string content delegates to a real TextBlock for font family/style/weight/stretch/size, character spacing, wrapping, line height, line clamp, text scaling and line-box bounds. TextLineBounds uses browser text-box-trim where available; the native mixed-font per-line compositor is not equivalent. OpticalMarginAlignment.TrimSideBearings measures actual shaped ink for unwrapped, non-trimmed plain text; rich inlines and wrapping do not claim per-line optical trim. Explicit UIElement/DataTemplate content retains its own typography.
