import assert from 'node:assert/strict'
import { createServer } from 'vite'
import { h } from 'vue'

const server = await createServer({
  configFile: false,
  server: { middlewareMode: true, ws: false },
  appType: 'custom',
})
try {
  const { resolveXamlValue, normalizeXamlVNode, materializeXamlVNode, updateXamlBinding } =
    await server.ssrLoadModule('/src/components/xamlRuntime.ts')
  const { ComboBoxItem } = await server.ssrLoadModule('/src/components/inlineControlProperties.ts')
  const scope = {
    ViewModel: { NullString: null, EmptyString: '', Value: 'available' },
    NamedBox: { Text: 'named object' },
  }
  const get = (value, data = scope) => resolveXamlValue(value, null, data)

  // WinUI Gallery DatePickerPage.xaml, SplitViewPage.xaml,
  // XamlResourcesPage.xaml and BindingPage.xaml.
  const format = '{}{day.integer} ({dayofweek.abbreviated})'
  const tag = '{}{ThemeResource SystemControlBackgroundChromeMediumLowBrush}'
  assert.equal(get(format), '{day.integer} ({dayofweek.abbreviated})')
  assert.equal(get(tag), '{ThemeResource SystemControlBackgroundChromeMediumLowBrush}')
  assert.equal(get('{}{StaticResource Key}'), '{StaticResource Key}')
  assert.equal(get('{x:Bind ViewModel.NullString, Mode=OneWay, TargetNullValue=\'Anonymous User\'}'), 'Anonymous User')
  assert.equal(get('{Binding ViewModel.NullString, Mode=OneWay, TargetNullValue=\'Anonymous, {User}\'}'), 'Anonymous, {User}')
  assert.equal(get('{Binding ViewModel.EmptyString, FallbackValue=Missing, TargetNullValue=NoValue}'), '')
  assert.equal(get('{Binding ViewModel.NullString, FallbackValue=Missing}'), null)
  assert.equal(get('{Binding ViewModel.Unavailable, FallbackValue=Missing, TargetNullValue=NoValue}'), 'Missing')
  assert.equal(get('{Binding ViewModel.Unavailable, FallbackValue={StaticResource Placeholder}}'), 'var(--Placeholder)')
  assert.equal(get('{Binding ElementName=NamedBox, Path=Text, FallbackValue=Missing}'), 'named object')
  assert.equal(get('{x:Bind Mode=OneTime}', { item: 'item image URL' }), 'item image URL')
  assert.equal(get('{Binding}', { item: null }), null)
  assert.equal(get('{x:Null}'), null)

  const parent = { type: {}, appContext: { config: {} }, vnode: { props: { DataContext: { Text: 'inherited', Entries: ['zero', 'one'] } } }, setupState: {}, provides: {}, parent: null }
  const child = { type: {}, appContext: { config: {} }, vnode: { props: {} }, setupState: {}, provides: {}, parent, exposed: { Text: 'local' } }
  assert.equal(resolveXamlValue('{Binding Text}', child), 'inherited')
  assert.equal(resolveXamlValue('{Binding Path=Entries[1]}', child), 'one')
  assert.equal(resolveXamlValue('{Binding Text, RelativeSource={RelativeSource Mode=Self}}', child), 'local')
  assert.strictEqual(resolveXamlValue('{Binding}', child), parent.vnode.props.DataContext)
  assert.equal(resolveXamlValue('{Binding Text, Source={x:Null}, FallbackValue=Unavailable}', child), 'Unavailable')
  assert.equal(get('{Binding Value}', { item: { Value: 'item wins' }, Value: 'outer' }), 'item wins')
  assert.equal(get('{x:Bind Value}', { item: { Value: 'item' }, Value: 'compiled scope' }), 'compiled scope')
  updateXamlBinding('{Binding Text, Mode=TwoWay}', 'written', child)
  assert.equal(parent.vnode.props.DataContext.Text, 'written')
  let boundBack
  parent.provides = {}
  const { xamlScopeKey } = await server.ssrLoadModule('/src/components/xamlRuntime.ts')
  parent.provides[xamlScopeKey] = { SetValue: value => { boundBack = value } }
  updateXamlBinding('{x:Bind GetValue(), Mode=TwoWay, BindBack=SetValue}', 123, child)
  assert.equal(boundBack, 123)

  const item = h(ComboBoxItem, { Tag: tag })
  assert.equal(normalizeXamlVNode(item, null).props.Tag, tag, 'structural node keeps original escaped literal for ComboBox')
  assert.equal(materializeXamlVNode(item, {}, null).props.Tag, tag, 'template realization keeps original escaped literal for ComboBox')
  assert.equal(normalizeXamlVNode(h('span', { title: tag }), null).props.title,
    '{ThemeResource SystemControlBackgroundChromeMediumLowBrush}', 'native node gets literal text directly')
  console.log('Official XAML escape, binding fallbacks, x:Null, named path and item expressions passed')
} finally {
  await server.close()
}
