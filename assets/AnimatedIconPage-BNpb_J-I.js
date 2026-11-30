import{Ai as e,Di as t,Ei as n,Ki as ee,Li as r,Pi as te,Wt as i,_i as ne,ai as a,cr as o,et as s,mi as c,o as l,pi as u,si as d,sr as f,t as p}from"./ScrollViewer-BPcrIWal.js";import{i as re,t as ie}from"./AnimatedIcon-B0mWSr9A.js";import{t as ae}from"./Button-eZjdWz9i.js";import{t as oe}from"./ComboBox-CXBiD_OE.js";import{t as se}from"./inlineControlProperties-CbyrksJO.js";import{a as ce,t as le}from"./ControlExample-B9iJR5ik.js";import{r as ue,t as de}from"./NavigationView-B0QtU3Sn.js";import{t as fe}from"./Page-Py1-8l6f.js";import{t as pe}from"./StackPanel-BQAa1FiS.js";import{t as me}from"./ToggleButton-BS9pSveu.js";import{n as m}from"./animatedIconInput-Ckj1wymB.js";import{t as he}from"./pageState-B4m4LgGs.js";var h=`--- header
Adding AnimatedIcon to a button
--- xaml
<Button PointerEntered="Button_PointerEntered" PointerExited="Button_PointerExited" Width="75">
    <AnimatedIcon x:Name="SearchAnimatedIcon">
        <AnimatedIcon.Source>
            <animatedvisuals:$(AnimatedVisualSourceKind)/>
        </AnimatedIcon.Source>
        <AnimatedIcon.FallbackIconSource>
            <SymbolIconSource Symbol="Find"/>
        </AnimatedIcon.FallbackIconSource>
    </AnimatedIcon>
</Button>
--- c#
private void Button_PointerEntered(object sender, PointerRoutedEventArgs e)
{
    AnimatedIcon.SetState(this.SearchAnimatedIcon, "PointerOver");
}

private void Button_PointerExited(object sender, PointerRoutedEventArgs e)
{
    AnimatedIcon.SetState(this.SearchAnimatedIcon, "Normal");
}
`,g=`--- header
Adding AnimatedIcon to a button
--- xaml
<Button Click="Button_Click"
        PointerEntered="Button_PointerEntered"
        PointerExited="Button_PointerExited"
        PointerPressed="Button_PointerPressed"
        PointerReleased="Button_PointerReleased"
        PointerCanceled="Button_PointerCanceled"
        PointerCaptureLost="Button_PointerCaptureLost"
        Width="75" HorizontalAlignment="Left">
    <AnimatedIcon x:Name="SearchAnimatedIcon" AnimatedIcon.State="NormalOff">
        <AnimatedIcon.Source>
            <animatedvisuals:$(AnimatedVisualSourceKind)/>
        </AnimatedIcon.Source>
        <AnimatedIcon.FallbackIconSource>
            <SymbolIconSource Symbol="Find"/>
        </AnimatedIcon.FallbackIconSource>
    </AnimatedIcon>
</Button>
--- c#
private bool isDirectionOn;
private bool isPointerOver;

private string DirectionalState(string state)
{
    return state + (isDirectionOn ? "On" : "Off");
}

private void RestoreDirectionalState()
{
    AnimatedIcon.SetState(this.SearchAnimatedIcon,
        DirectionalState(isPointerOver ? "PointerOver" : "Normal"));
}

private void Button_Click(object sender, RoutedEventArgs e)
{
    isDirectionOn = !isDirectionOn;
    RestoreDirectionalState();
}

private void Button_PointerEntered(object sender, PointerRoutedEventArgs e)
{
    isPointerOver = true;
    AnimatedIcon.SetState(this.SearchAnimatedIcon, DirectionalState("PointerOver"));
}

private void Button_PointerExited(object sender, PointerRoutedEventArgs e)
{
    isPointerOver = false;
    RestoreDirectionalState();
}

private void Button_PointerPressed(object sender, PointerRoutedEventArgs e)
{
    AnimatedIcon.SetState(this.SearchAnimatedIcon, DirectionalState("Pressed"));
}

private void Button_PointerReleased(object sender, PointerRoutedEventArgs e)
{
    RestoreDirectionalState();
}

private void Button_PointerCanceled(object sender, PointerRoutedEventArgs e)
{
    isPointerOver = false;
    RestoreDirectionalState();
}

private void Button_PointerCaptureLost(object sender, PointerRoutedEventArgs e)
{
    RestoreDirectionalState();
}
`,ge=`--- header
Adding AnimatedIcon to a NavigationView
--- xaml
<NavigationView>
    <NavigationView.MenuItems>
        <NavigationViewItem Content = "Game Settings">
            <NavigationViewItem.Icon>
                <AnimatedIcon x:Name='AnimatedIcon'>
                    <AnimatedIcon.Source>
                        <animatedvisuals:AnimatedSettingsVisualSource/>
                    </AnimatedIcon.Source>
                    <AnimatedIcon.FallbackIconSource>
                        <FontIconSource Glyph="&#xE713;"/>
                    </AnimatedIcon.FallbackIconSource>
                </AnimatedIcon>
            </NavigationViewItem.Icon>
        </NavigationViewItem>
    </NavigationView.MenuItems>
</NavigationView>
`,_=c({__name:`AnimatedIconPage`,setup(e,{expose:n}){n();let r=ne(`currentPage`),i=a(()=>r?.value||`animatedicon`),{isFavoriteState:c,pageTheme:u,toggleTheme:d,toggleFavorite:_}=he(i.value),{t:v}=s(),y=a(()=>v(`sample.animatedicon.page-title`)),b=a(()=>v(`sample.animatedicon.page-description`)),x=a(()=>v(`sample.animatedicon.button-header`)),S=a(()=>v(`sample.animatedicon.navigation-header`)),C=a(()=>v(`sample.animatedicon.button-description`)),w=a(()=>v(`sample.animatedicon.lottie`)),T=a(()=>v(`sample.animatedicon.animation-guidance`)),E=a(()=>v(`sample.animatedicon.navigation-description`)),D=a(()=>v(`sample.animatedicon.custom-animation-description`)),O=a(()=>v(`sample.animatedicon.example-button-name`)),k=a(()=>v(`sample.animatedicon.kind`)),A=a(()=>v(`sample.animatedicon.game-settings`)),_e=a(()=>v(`gallery.page-header.toggle-theme`)),j=a(()=>v(`gallery.page-header.favorite`)),M=a(()=>c.value?``:``),N=ee({}),P=a(()=>v(`sample.animatedicon.source.back`)),F=a(()=>v(`sample.animatedicon.source.chevron-down-small`)),I=a(()=>v(`sample.animatedicon.source.chevron-right-down-small`)),L=a(()=>v(`sample.animatedicon.source.chevron-up-down-small`)),R=a(()=>v(`sample.animatedicon.source.find`)),z=a(()=>v(`sample.animatedicon.source.global-navigation-button`)),B=a(()=>v(`sample.animatedicon.source.settings`)),V=a(()=>N.AnimatedVisualSourceSelection?.SelectedItem?.Tag??`AnimatedFindVisualSource`),H=a(()=>/AnimatedChevron(?:RightDown|UpDown)SmallVisualSource$/.test(V.value)),U=a(()=>H.value?`NormalOff`:`Normal`),W=!1,G=!1,K=new Map,ve=e=>e?(K.has(e)||K.set(e,re(e)),K.get(e)??null):null,ye={AnimatedIconPage:{GetAnimationSourceFromString:ve}},q=e=>e+(G?`On`:`Off`),J=()=>m.SetState(N.SearchAnimatedIcon,q(W?`PointerOver`:`Normal`)),be=()=>{W=!0,m.SetState(N.SearchAnimatedIcon,H.value?q(`PointerOver`):`PointerOver`)},Y=()=>{W=!1,m.SetState(N.SearchAnimatedIcon,H.value?q(`Normal`):`Normal`)},xe=()=>{H.value&&m.SetState(N.SearchAnimatedIcon,q(`Pressed`))},X=()=>{H.value&&J()},Se=Y,Ce=X,we=()=>{H.value&&(G=!G,J())};te(V,()=>{W=!1,G=!1,m.SetState(N.SearchAnimatedIcon,U.value)},{flush:`post`});let Z=(e,t)=>e.match(RegExp(`(?:^|\\r?\\n)--- `+t+`\\r?\\n([\\s\\S]*?)(?=\\r?\\n--- |$)`))?.[1].trim()??``,Q=a(()=>Z(H.value?g:h,`xaml`)),Te=a(()=>Z(H.value?g:h,`c#`)),Ee=Z(ge,`xaml`);t(f,N),t(o,{pageTitle:y,pageDescription:b,buttonHeader:x,navigationHeader:S,buttonDescription:C,lottieLabel:w,animationGuidance:T,navigationDescription:E,customAnimationDescription:D,exampleButtonName:O,kindLabel:k,gameSettingsLabel:A,toggleThemeLabel:_e,favoriteLabel:j,favoriteGlyph:M,isFavoriteState:c,pageTheme:u,buttonXaml:Q,buttonCSharp:Te,navigationXaml:Ee,toggleTheme:d,toggleFavorite:_,Button_Click:we,Button_PointerEntered:be,Button_PointerExited:Y,Button_PointerPressed:xe,Button_PointerReleased:X,Button_PointerCanceled:Se,Button_PointerCaptureLost:Ce,initialAnimationState:U,backLabel:P,downArrowLabel:F,rightDownArrowLabel:I,upDownArrowLabel:L,findLabel:R,navigationLabel:z,settingsLabel:B,controlPages:ye});let $={currentPage:r,pageKey:i,isFavoriteState:c,pageTheme:u,toggleTheme:d,toggleFavorite:_,t:v,pageTitle:y,pageDescription:b,buttonHeader:x,navigationHeader:S,buttonDescription:C,lottieLabel:w,animationGuidance:T,navigationDescription:E,customAnimationDescription:D,exampleButtonName:O,kindLabel:k,gameSettingsLabel:A,toggleThemeLabel:_e,favoriteLabel:j,favoriteGlyph:M,names:N,backLabel:P,downArrowLabel:F,rightDownArrowLabel:I,upDownArrowLabel:L,findLabel:R,navigationLabel:z,settingsLabel:B,selectedSourceName:V,isDirectionalArrow:H,initialAnimationState:U,get previewPointerOver(){return W},set previewPointerOver(e){W=e},get previewDirectionOn(){return G},set previewDirectionOn(e){G=e},animationSources:K,GetAnimationSourceFromString:ve,controlPages:ye,directionalState:q,restoreDirectionalState:J,Button_PointerEntered:be,Button_PointerExited:Y,Button_PointerPressed:xe,Button_PointerReleased:X,Button_PointerCanceled:Se,Button_PointerCaptureLost:Ce,Button_Click:we,sampleSection:Z,buttonXaml:Q,buttonCSharp:Te,navigationXaml:Ee,AnimatedIcon:ie,Button:ae,ComboBox:oe,get ComboBoxItem(){return se},ControlExample:le,NavigationView:de,Page:fe,ScrollViewer:p,StackPanel:pe,TextBlock:l,ToggleButton:me,get ControlExampleSubstitution(){return ce},get NavigationViewItem(){return ue}};return Object.defineProperty($,"__isScriptSetup",{enumerable:!1,value:!0}),$}});function v(t,ee,te,i,ne,a){let o=e(`Run`),s=e(`Hyperlink`),c=e(`LineBreak`),l=e(`SymbolIconSource`),f=e(`animatedvisuals:AnimatedSettingsVisualSource`),p=e(`FontIconSource`);return n(),d(i.Page,null,{default:r(()=>[u(i.ScrollViewer,{class:`gallery-page-scroll`,VerticalScrollBarVisibility:`Auto`,VerticalScrollMode:`Auto`},{default:r(()=>[u(i.StackPanel,{class:`gallery-item-page`},{default:r(()=>[u(i.StackPanel,{class:`page-heading`},{default:r(()=>[u(i.TextBlock,{class:`page-header`,Text:`{x:Bind pageTitle, Mode=OneWay}`}),u(i.TextBlock,{class:`page-description`,Text:`{x:Bind pageDescription, Mode=OneWay}`,TextWrapping:`WrapWholeWords`}),u(i.StackPanel,{class:`page-header-actions`,Orientation:`Horizontal`},{default:r(()=>[u(i.Button,{class:`header-action`,"AutomationProperties.Name":`{x:Bind toggleThemeLabel, Mode=OneWay}`,"ToolTipService.ToolTip":`{x:Bind toggleThemeLabel, Mode=OneWay}`,Click:`toggleTheme`},{default:r(()=>[u(i.TextBlock,{class:`icon`,Text:``,FontFamily:`{ThemeResource SymbolThemeFontFamily}`})]),_:1}),u(i.ToggleButton,{class:`header-action`,"AutomationProperties.Name":`{x:Bind favoriteLabel, Mode=OneWay}`,"ToolTipService.ToolTip":`{x:Bind favoriteLabel, Mode=OneWay}`,IsChecked:`{x:Bind isFavoriteState, Mode=OneWay}`,Click:`toggleFavorite`},{default:r(()=>[u(i.TextBlock,{class:`icon`,Text:`{x:Bind favoriteGlyph, Mode=OneWay}`,FontFamily:`{ThemeResource SymbolThemeFontFamily}`})]),_:1})]),_:1})]),_:1}),u(i.StackPanel,{class:`gallery-page-content`},{default:r(()=>[u(i.ControlExample,{"x:Name":`AnimatedIconExample1`,HeaderText:`{x:Bind buttonHeader, Mode=OneWay}`,Theme:`{x:Bind pageTheme, Mode=OneWay}`,Xaml:`{x:Bind buttonXaml, Mode=OneWay}`,CSharp:`{x:Bind buttonCSharp, Mode=OneWay}`},{default:r(()=>[u(i.ControlExample.Example,null,{default:r(()=>[u(i.StackPanel,{class:`animated-icon-example`},{default:r(()=>[u(i.TextBlock,{TextWrapping:`WrapWholeWords`},{default:r(()=>[u(o,{Text:`{x:Bind buttonDescription, Mode=OneWay}`}),u(s,{NavigateUri:`https://aka.ms/lottie`},{default:r(()=>[u(o,{Text:`{x:Bind lottieLabel, Mode=OneWay}`})]),_:1}),u(o,{Text:`{x:Bind animationGuidance, Mode=OneWay}`}),u(c)]),_:1}),u(i.Button,{Width:`75`,HorizontalAlignment:`Left`,"AutomationProperties.Name":`{x:Bind exampleButtonName, Mode=OneWay}`,Click:`Button_Click`,PointerEntered:`Button_PointerEntered`,PointerExited:`Button_PointerExited`,PointerPressed:`Button_PointerPressed`,PointerReleased:`Button_PointerReleased`,PointerCanceled:`Button_PointerCanceled`,PointerCaptureLost:`Button_PointerCaptureLost`},{default:r(()=>[u(i.AnimatedIcon,{"x:Name":`SearchAnimatedIcon`,Source:`{x:Bind controlPages:AnimatedIconPage.GetAnimationSourceFromString(AnimatedVisualSourceSelection.SelectedItem.Tag), Mode=OneWay}`,"AnimatedIcon.State":`{x:Bind initialAnimationState, Mode=OneWay}`},{default:r(()=>[u(i.AnimatedIcon.FallbackIconSource,null,{default:r(()=>[u(l,{Symbol:`Find`})]),_:1})]),_:1})]),_:1})]),_:1})]),_:1}),u(i.ControlExample.Output),u(i.ControlExample.Options,null,{default:r(()=>[u(i.ComboBox,{"x:Name":`AnimatedVisualSourceSelection`,class:`animated-icon-kind`,MinWidth:`340`,VerticalAlignment:`Center`,Header:`{x:Bind kindLabel, Mode=OneWay}`,SelectedIndex:`4`},{default:r(()=>[u(i.ComboBoxItem,{Content:`{x:Bind backLabel, Mode=OneWay}`,Tag:`AnimatedBackVisualSource`}),u(i.ComboBoxItem,{Content:`{x:Bind downArrowLabel, Mode=OneWay}`,Tag:`AnimatedChevronDownSmallVisualSource`}),u(i.ComboBoxItem,{Content:`{x:Bind rightDownArrowLabel, Mode=OneWay}`,Tag:`AnimatedChevronRightDownSmallVisualSource`}),u(i.ComboBoxItem,{Content:`{x:Bind upDownArrowLabel, Mode=OneWay}`,Tag:`AnimatedChevronUpDownSmallVisualSource`}),u(i.ComboBoxItem,{Content:`{x:Bind findLabel, Mode=OneWay}`,Tag:`AnimatedFindVisualSource`}),u(i.ComboBoxItem,{Content:`{x:Bind navigationLabel, Mode=OneWay}`,Tag:`AnimatedGlobalNavigationButtonVisualSource`}),u(i.ComboBoxItem,{Content:`{x:Bind settingsLabel, Mode=OneWay}`,Tag:`AnimatedSettingsVisualSource`})]),_:1})]),_:1}),u(i.ControlExample.Substitutions,null,{default:r(()=>[u(i.ControlExampleSubstitution,{Key:`AnimatedVisualSourceKind`,Value:`{x:Bind AnimatedVisualSourceSelection.SelectedItem.Tag, Mode=OneWay}`})]),_:1})]),_:1}),u(i.ControlExample,{"x:Name":`AnimatedIconExample2`,HeaderText:`{x:Bind navigationHeader, Mode=OneWay}`,Theme:`{x:Bind pageTheme, Mode=OneWay}`,Xaml:`{x:Bind navigationXaml, Mode=OneWay}`},{default:r(()=>[u(i.ControlExample.Example,null,{default:r(()=>[u(i.StackPanel,{class:`animated-icon-example`},{default:r(()=>[u(i.TextBlock,{TextWrapping:`WrapWholeWords`},{default:r(()=>[u(o,{Text:`{x:Bind navigationDescription, Mode=OneWay}`}),u(c),u(c),u(o,{Text:`{x:Bind customAnimationDescription, Mode=OneWay}`}),u(c),u(c)]),_:1}),u(i.NavigationView,{class:`animated-icon-navigation`,Height:`300`,MinHeight:`300`,IsSettingsVisible:`False`},{default:r(()=>[u(i.NavigationView.MenuItems,null,{default:r(()=>[u(i.NavigationViewItem,{Content:`{x:Bind gameSettingsLabel, Mode=OneWay}`},{default:r(()=>[u(i.NavigationViewItem.Icon,null,{default:r(()=>[u(i.AnimatedIcon,{"x:Name":`GameSettingsIcon`},{default:r(()=>[u(i.AnimatedIcon.Source,null,{default:r(()=>[u(f)]),_:1}),u(i.AnimatedIcon.FallbackIconSource,null,{default:r(()=>[u(p,{Glyph:``})]),_:1})]),_:1})]),_:1})]),_:1})]),_:1})]),_:1})]),_:1})]),_:1}),u(i.ControlExample.Output),u(i.ControlExample.Options)]),_:1})]),_:1})]),_:1})]),_:1})]),_:1})}var y=i(_,[[`render`,v],[`__scopeId`,`data-v-eeb08ed1`],[`__file`,`AnimatedIconPage.vue`]]);export{y as default};