import { createApp, h } from 'vue'
import WinUI, { Button, Rating, RatingControl, ListBox, RadioButton, SelectorBarItem, Binding, TextBox, TextBlock } from 'winuionweb'
import * as api from 'winuionweb/api'
import * as runtime from 'winuionweb/runtime'
import * as system from 'winuionweb/system'
import * as windowing from 'winuionweb/windowing'
import * as accent from 'winuionweb/system-accent-color'

const transition: api.NavigationTransitionInfo = api.createSlideNavigationTransitionInfo('FromRight')
const app = createApp({ render: () => h(Button, { Content: transition.Type }) })
app.use(WinUI)
const markers = [Rating.ItemInfo, RatingControl.ItemInfo, ListBox.ItemTemplate,
  RadioButton.ContentTemplate, SelectorBarItem.Icon]
void [markers, runtime, system, windowing, accent]

const textProperty: 'Text' = TextBox.TextProperty
void [textProperty, Binding, TextBlock.Text, TextBlock.Foreground]
