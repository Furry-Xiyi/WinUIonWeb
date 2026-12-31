const selectorParser = require('postcss-selector-parser')
const hoverGuard = ':where(:not(.winui-touch-input *))'

// Touch can leave :hover latched after a tap, and some engines never match
// :active during a hold. Keep the specificity of the original pseudo-classes.
const touchHover = {
  postcssPlugin: 'winui-touch-hover',
  Rule(rule) {
    const file = rule.source?.input.file || ''
    if (!/[\\/]src[\\/](?:components|gallery|styles)[\\/]/.test(file)) return
    if (rule.selector.includes(':active') && !rule.selector.includes('[data-winui-touch-pressed]')) {
      rule.selector = rule.selector.replace(/:active\b/g, ':is(:active,[data-winui-touch-pressed])')
    }
    if (rule.selector.includes(':focus-visible') && !rule.selector.includes('[data-winui-keyboard-focus]')) {
      rule.selector = rule.selector.replace(/:focus-visible\b/g, ':is(:focus-visible,[data-winui-keyboard-focus]):where(:not([data-winui-focus-suppressed]))')
    }
    if (!rule.selector.includes(':hover')) return
    rule.selector = selectorParser(selectors => {
      selectors.walkPseudos(pseudo => {
        if (pseudo.value === ':hover' && pseudo.next()?.toString() !== hoverGuard) {
          pseudo.parent.insertAfter(pseudo, selectorParser().astSync(hoverGuard).first.first)
        }
      })
    }).processSync(rule.selector)
  }
}

module.exports = { plugins: [touchHover] }
