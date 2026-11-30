import{Di as e,Ei as t,Ki as n,Li as r,Lt as i,Wt as a,_i as o,a as s,ai as c,cr as l,et as u,o as d,pi as f,si as p,sr as m,t as h,xi as g}from"./ScrollViewer-BPcrIWal.js";import{n as _}from"./ContentPresenter-pfOSEoMS.js";import{t as v}from"./Button-eZjdWz9i.js";import{a as y,t as b}from"./ControlExample-B9iJR5ik.js";import{t as x}from"./Page-Py1-8l6f.js";import{t as S}from"./Slider-D-NuS5eJ.js";import{t as C}from"./StackPanel-BQAa1FiS.js";import{t as w}from"./ThemeShadow-mb_u6_ap.js";import{t as T}from"./ToggleButton-BS9pSveu.js";import{t as E}from"./pageState-B4m4LgGs.js";var D=`--- header
ThemeShadow applied to a Border
--- xaml
<Grid>
    <Grid x:Name="ShadowCastGrid"/>
    <Border x:Name="ShadowRect" Translation="0,0,$(TranslationSlider)" Loaded="ShadowRect_Loaded" Width="200" Height="200" CornerRadius="{ThemeResource OverlayCornerRadius}" Background="{ThemeResource CardBackgroundFillColorDefaultBrush}">
        <Border.Shadow>
            <ThemeShadow x:Name="shadow"/>
        </Border.Shadow>
    </Border>
</Grid>
--- c#
private void ShadowRect_Loaded(object sender, RoutedEventArgs e)
{
    shadow.Receivers.Add(ShadowCastGrid);
}
`,O={__name:`ThemeShadowPage`,setup(t,{expose:r}){r();let{t:a}=u(),f=o(`currentPage`),p=c(()=>f?.value||`themeshadow`),{isFavoriteState:O,pageTheme:k,toggleTheme:A,toggleFavorite:j}=E(p.value),M=n({});e(m,M);let N=e=>c(()=>a(e)),P=N(`text.theme-shadow`),F=N(`text.theme-shadow-description`),I=N(`sample.themeshadow.applied-border`),L=N(`sample.themeshadow.shadow-intensity`),R=N(`sample.themeshadow.z-translation`),z=N(`gallery.toggle-theme`),B=c(()=>a(O.value?`gallery.remove-favorite`:`gallery.add-favorite`)),V=c(()=>O.value?``:``),H=`--- header
ThemeShadow applied to a Border
--- xaml
<Grid>
    <Grid x:Name="ShadowCastGrid"/>
    <Border x:Name="ShadowRect" Translation="0,0,$(TranslationSlider)" Loaded="ShadowRect_Loaded" Width="200" Height="200" CornerRadius="{ThemeResource OverlayCornerRadius}" Background="{ThemeResource CardBackgroundFillColorDefaultBrush}">
        <Border.Shadow>
            <ThemeShadow x:Name="shadow"/>
        </Border.Shadow>
    </Border>
</Grid>
--- c#
private void ShadowRect_Loaded(object sender, RoutedEventArgs e)
{
    shadow.Receivers.Add(ShadowCastGrid);
}
`.split(/--- xaml\s*\r?\n/)[1]?.split(/--- c#\s*\r?\n/)[0]?.trim()??``,U=`--- header
ThemeShadow applied to a Border
--- xaml
<Grid>
    <Grid x:Name="ShadowCastGrid"/>
    <Border x:Name="ShadowRect" Translation="0,0,$(TranslationSlider)" Loaded="ShadowRect_Loaded" Width="200" Height="200" CornerRadius="{ThemeResource OverlayCornerRadius}" Background="{ThemeResource CardBackgroundFillColorDefaultBrush}">
        <Border.Shadow>
            <ThemeShadow x:Name="shadow"/>
        </Border.Shadow>
    </Border>
</Grid>
--- c#
private void ShadowRect_Loaded(object sender, RoutedEventArgs e)
{
    shadow.Receivers.Add(ShadowCastGrid);
}
`.split(/--- c#\s*\r?\n/)[1]?.trim()??``,W=c(()=>{let e=M.ShadowRect?.Translation??{X:0,Y:0,Z:0};return a(`sample.themeshadow.translation-output`,{x:e.X,y:e.Y,z:e.Z})}),G=c(()=>a(`sample.themeshadow.receivers-output`,{count:M.shadow?.Receivers.Count??0})),K=(e,t)=>{M.ShadowRect&&(M.ShadowRect.Translation={X:0,Y:0,Z:Number(t?.NewValue??e?.Value??32)})},q=()=>{M.shadow?.Receivers.Add(M.ShadowCastGrid),M.ShadowRect&&M.TranslationSliderInApp&&(M.ShadowRect.Translation={X:0,Y:0,Z:Number(M.TranslationSliderInApp.Value)})};g(()=>{M.shadow&&M.ShadowCastGrid&&M.shadow.Receivers.Remove(M.ShadowCastGrid)}),e(l,{PageTitle:P,PageDescription:F,SampleHeader:I,ShadowIntensityName:L,TranslationHeader:R,ThemeButtonLabel:z,FavoriteButtonLabel:B,FavoriteGlyph:V,SampleXaml:H,SampleCSharp:U,TranslationOutput:W,ReceiversOutput:G,isFavoriteState:O,pageTheme:k,toggleTheme:A,toggleFavorite:j,TranslationSliderInApp_ValueChanged:K,ShadowRect_Loaded:q});let J={t:a,currentPage:f,pageKey:p,isFavoriteState:O,pageTheme:k,toggleTheme:A,toggleFavorite:j,namescope:M,resource:N,PageTitle:P,PageDescription:F,SampleHeader:I,ShadowIntensityName:L,TranslationHeader:R,ThemeButtonLabel:z,FavoriteButtonLabel:B,FavoriteGlyph:V,SampleXaml:H,SampleCSharp:U,TranslationOutput:W,ReceiversOutput:G,TranslationSliderInApp_ValueChanged:K,ShadowRect_Loaded:q,computed:c,inject:o,onBeforeUnmount:g,provide:e,shallowReactive:n,Border:_,Button:v,ControlExample:b,get ControlExampleSubstitution(){return y},FontIcon:s,Grid:i,Page:x,ScrollViewer:h,Slider:S,StackPanel:C,TextBlock:d,ThemeShadow:w,ToggleButton:T,get useI18n(){return u},get xamlNameScopeKey(){return m},get xamlScopeKey(){return l},get createPageState(){return E},get sample(){return D}};return Object.defineProperty(J,"__isScriptSetup",{enumerable:!1,value:!0}),J}};function k(e,n,i,a,o,s){return t(),p(a.Page,null,{default:r(()=>[f(a.ScrollViewer,{class:`gallery-page-scroll`,VerticalScrollBarVisibility:`Auto`,VerticalScrollMode:`Auto`},{default:r(()=>[f(a.StackPanel,{class:`gallery-item-page`},{default:r(()=>[f(a.StackPanel,{class:`page-heading`},{default:r(()=>[f(a.TextBlock,{class:`page-header`,Text:`{x:Bind PageTitle, Mode=OneWay}`}),f(a.TextBlock,{class:`page-description`,Text:`{x:Bind PageDescription, Mode=OneWay}`,TextWrapping:`WrapWholeWords`}),f(a.StackPanel,{class:`page-header-actions`,Orientation:`Horizontal`},{default:r(()=>[f(a.Button,{class:`header-action`,Click:`toggleTheme`,"AutomationProperties.Name":`{x:Bind ThemeButtonLabel, Mode=OneWay}`,"ToolTipService.ToolTip":`{x:Bind ThemeButtonLabel, Mode=OneWay}`},{default:r(()=>[f(a.FontIcon,{Glyph:``})]),_:1}),f(a.ToggleButton,{class:`header-action`,IsChecked:`{x:Bind isFavoriteState, Mode=OneWay}`,Click:`toggleFavorite`,"AutomationProperties.Name":`{x:Bind FavoriteButtonLabel, Mode=OneWay}`,"ToolTipService.ToolTip":`{x:Bind FavoriteButtonLabel, Mode=OneWay}`},{default:r(()=>[f(a.FontIcon,{Glyph:`{x:Bind FavoriteGlyph, Mode=OneWay}`})]),_:1})]),_:1})]),_:1}),f(a.StackPanel,{class:`gallery-page-content`},{default:r(()=>[f(a.ControlExample,{"x:Name":`Example3`,SampleDefinition:`ThemeShadow\\ThemeshadowAppliedBorder.txt`,HeaderText:`{x:Bind SampleHeader, Mode=OneWay}`,Theme:`{x:Bind pageTheme, Mode=OneWay}`,Xaml:`{x:Bind SampleXaml, Mode=OneWay}`,CSharp:`{x:Bind SampleCSharp, Mode=OneWay}`},{default:r(()=>[f(a.ControlExample.Example,null,{default:r(()=>[f(a.Grid,{"x:Name":`Example3Grid`,Padding:`36`},{default:r(()=>[f(a.Grid,{"x:Name":`ShadowCastGrid`}),f(a.Border,{"x:Name":`ShadowRect`,Width:`200`,Height:`200`,Background:`{ThemeResource CardBackgroundFillColorDefaultBrush}`,CornerRadius:`{ThemeResource OverlayCornerRadius}`,Loaded:`ShadowRect_Loaded`},{default:r(()=>[f(a.Border.Shadow,null,{default:r(()=>[f(a.ThemeShadow,{"x:Name":`shadow`})]),_:1})]),_:1})]),_:1})]),_:1}),f(a.ControlExample.Output,null,{default:r(()=>[f(a.StackPanel,null,{default:r(()=>[f(a.TextBlock,{Text:`{x:Bind TranslationOutput, Mode=OneWay}`,TextWrapping:`WrapWholeWords`}),f(a.TextBlock,{Text:`{x:Bind ReceiversOutput, Mode=OneWay}`,TextWrapping:`WrapWholeWords`})]),_:1})]),_:1}),f(a.ControlExample.Options,null,{default:r(()=>[f(a.Slider,{"x:Name":`TranslationSliderInApp`,Width:`200`,HorizontalAlignment:`Left`,"AutomationProperties.Name":`{x:Bind ShadowIntensityName, Mode=OneWay}`,Header:`{x:Bind TranslationHeader, Mode=OneWay}`,IsFocusEngagementEnabled:`False`,Maximum:`64`,Minimum:`0`,SmallChange:`1`,StepFrequency:`1`,ValueChanged:`TranslationSliderInApp_ValueChanged`,Value:`32`})]),_:1}),f(a.ControlExample.Substitutions,null,{default:r(()=>[f(a.ControlExampleSubstitution,{Key:`TranslationSlider`,Value:`{x:Bind TranslationSliderInApp.Value, Mode=OneWay}`})]),_:1})]),_:1})]),_:1})]),_:1})]),_:1})]),_:1})}var A=a(O,[[`render`,k],[`__scopeId`,`data-v-7d3c1f3d`],[`__file`,`ThemeShadowPage.vue`]]);export{A as default};