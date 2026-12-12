# WinUI Typography
The exported typographyStyles table describes the nine WinUI text roles. CSS
variables in src/styles/typography.css provide the same sizes, line heights,
weights, and Segoe UI Variable optical families for the built-in XAML
TextBlock styles and the corresponding control labels. Controls without a
named role retain Body defaults. Explicit font properties, code/monospace
content, symbol glyphs and control-specific geometry remain independent.
Reference: https://learn.microsoft.com/windows/apps/design/style/typography

The library also exports the spacingScale and DesignResourceTable resources.
The Gallery uses the shared table in Typography and Spacing. It owns row
rendering, visual spacing markers, sizing, and copying the font resource
key; the page supplies localized names and captions through its Text
callback. DesignResourceTable is a WinUI on Web helper, not an OS class.
