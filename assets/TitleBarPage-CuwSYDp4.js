import{Cn as e,Di as t,Ei as n,Gi as r,Jr as i,Ki as a,Li as o,Lt as s,Mn as c,On as l,Q as u,Tr as d,Wt as f,Z as p,_i as m,a as h,ai as g,cr as ee,et as _,fi as v,mi as y,o as te,pi as b,si as x,sr as ne,t as re,xi as ie}from"./ScrollViewer-BPcrIWal.js";import{t as ae}from"./AutoSuggestBox-DrrhJewc.js";import{t as S}from"./Button-eZjdWz9i.js";import{t as C}from"./ComboBox-CXBiD_OE.js";import{a as oe,t as se}from"./ControlExample-B9iJR5ik.js";import{t as ce}from"./Page-Py1-8l6f.js";import{t as le}from"./PersonPicture-_ewL-3NR.js";import{t as ue}from"./RichTextBlock-Dzl1z9mk.js";import{t as de}from"./StackPanel-BQAa1FiS.js";import{t as fe}from"./TextBox-Bk7ZjDXj.js";import{d as pe,f as w,l as T,n as E,o as D,u as O}from"./mountSystemBackdropsWindow-nwve0sTr.js";import{t as me}from"./ToggleButton-BS9pSveu.js";import{t as k}from"./ToggleSwitch-CbfDlGH1.js";import{t as A}from"./inlineControlProperties-CbyrksJO.js";import{i as j}from"./IconSource-D32hyZeV.js";import{i as M}from"./systemBackdropHostAdapter-Dbo5wIbe.js";import{t as N}from"./pageState-B4m4LgGs.js";import{i as P,n as F,t as I}from"./TitleBarWindow-DIVfdyht.js";var L=(e,t,n,r)=>{let a=E(e,t,{Kind:n,locale:r,allowedBackdrops:[]});if(a)return a;let o=i(n===`TitleBarDragRegions`?F:I,{handle:t});o.component(`x:Double`,d),o.provide(u,p(r,{"en-US":O,"zh-CN":T}));let s=new AbortController,c=!1,l=!1,f,m={},h=()=>{c||(c=!0,s.abort(),m.Stop?.(),l&&o.unmount(),f?.())};return m.Stop=t.Subscribe(e=>{e.Status===`Closed`&&h()}),c&&m.Stop(),w(t.TitleBarHost,{ExtendsContentIntoTitleBar:!0,PreferredHeightOption:`Tall`},s.signal).then(()=>{c||t.State.Status===`Closed`||(f=D(e,t.TitleBarHost),o.mount(e),l=!0)}).catch(n=>{c||(e.ownerDocument.defaultView?.console.error(n),h(),t.Close().catch(t=>e.ownerDocument.defaultView?.console.error(t)))}),h},R=`--- header
TitleBar configuration
--- xaml
<TitleBar
    PreferredHeightOption="Tall"
    Title="$(Title)"
    Subtitle="$(Subtitle)"
    IsBackButtonVisible="$(BackButtonVisibility)"
    IsPaneToggleButtonVisible="$(PaneToggleVisibility)"
    IsCaptionButtonsVisible="$(CaptionButtonsVisibility)"
    CaptionButtonsFramework="$(CaptionButtonsFramework)"
    CaptionButtonRequested="TitleBar_CaptionButtonRequested">
    <TitleBar.Resources>
        <!-- TitleBar.Content uses Center alignment by default. Override to
             Stretch so the AutoSuggestBox grows with the title bar. -->
        <HorizontalAlignment x:Key="TitleBarContentHorizontalAlignment">Stretch</HorizontalAlignment>
    </TitleBar.Resources>
    <TitleBar.IconSource>
        <ImageIconSource ImageSource="/Assets/Tiles/GalleryIcon.ico" />
    </TitleBar.IconSource>
    <TitleBar.Content>
        <AutoSuggestBox
            MaxWidth="580"
            HorizontalAlignment="Stretch"
            VerticalAlignment="Center"
            PlaceholderText="Search..."
            QueryIcon="Find" />
    </TitleBar.Content>
    <TitleBar.RightHeader>
        <PersonPicture
            Width="30"
            Height="30"
            Initials="JD" />
    </TitleBar.RightHeader>
</TitleBar>
`,z=`--- header
TitleBar drag regions
--- xaml
<!-- Starting with WindowsAppSDK 2.1, TitleBar walks TitleBar.Content,
     auto-excludes interactive controls from the drag region, and lets
     non-interactive visuals (and empty space) remain draggable.

     Use TitleBar.IsDragRegion to override the framework decision:
       True   -> always draggable
       False  -> always clickable
       unset  -> framework decides (default) -->
<TitleBar x:Name="titleBar" PreferredHeightOption="Tall" Title="Drag regions">
    <TitleBar.Resources>
        <!-- TitleBar.Content uses Center alignment by default, so a child
             with HorizontalAlignment=Stretch will not actually grow.
             Override to Stretch to let the search box fill the content area. -->
        <HorizontalAlignment x:Key="TitleBarContentHorizontalAlignment">Stretch</HorizontalAlignment>
    </TitleBar.Resources>
    <TitleBar.Content>
        <Grid ColumnSpacing="8" HorizontalAlignment="Stretch">
            <Grid.ColumnDefinitions>
                <ColumnDefinition Width="*" />
                <ColumnDefinition Width="Auto" />
            </Grid.ColumnDefinitions>
            <!-- Interactive: auto-excluded from drag. -->
            <AutoSuggestBox
                MaxWidth="580"
                HorizontalAlignment="Stretch"
                VerticalAlignment="Center"
                PlaceholderText="Search..."
                QueryIcon="Find" />
            <!-- Interactive Button. Drag behavior is overridden via
                 TitleBar.IsDragRegion in code-behind. -->
            <Button
                x:Name="StatusBadge"
                Grid.Column="1"
                VerticalAlignment="Center"
                Click="StatusBadge_Click"
                Content="Status"
                Style="{StaticResource AccentButtonStyle}" />
        </Grid>
    </TitleBar.Content>
</TitleBar>
--- c#
// Set TitleBar.IsDragRegion at runtime.
TitleBar.SetIsDragRegion(StatusBadge, true);   // always draggable
TitleBar.SetIsDragRegion(StatusBadge, false);  // always clickable
StatusBadge.ClearValue(TitleBar.IsDragRegionProperty); // back to default

// After adding or removing elements in TitleBar.Content dynamically,
// ask the framework to recompute drag regions.
titleBar.RecomputeDragRegions();
`,B=`--- header
End to end TitleBar sample
--- xaml
<Grid>
    <Grid.RowDefinitions>
        <RowDefinition Height="Auto" />
        <!--  TitleBar  -->
        <RowDefinition Height="*" />
        <!--  NavigationView  -->
    </Grid.RowDefinitions>

    <TitleBar
        x:Name="titleBar"
        PreferredHeightOption="Tall"
        BackRequested="TitleBar_BackRequested"
        IsBackButtonVisible="{x:Bind navFrame.CanGoBack, Mode=OneWay}"
        IsPaneToggleButtonVisible="True"
        IsPaneOpen="{x:Bind navView.IsPaneOpen, Mode=OneWay}"
        PaneToggleRequested="TitleBar_PaneToggleRequested" />

    <NavigationView
        x:Name="navView"
        Grid.Row="1"
        IsBackButtonVisible="Collapsed"
        IsPaneToggleButtonVisible="False">
        <NavigationView.MenuItems... />
        <Frame x:Name="navFrame" />
    </NavigationView>
</Grid>
--- c#
this.ExtendsContentIntoTitleBar = true; // Extend the content into the title bar and hide the default titlebar
  this.SetTitleBar(titleBar); // Set the custom title bar
`,V=y({__name:`TitleBarPage`,setup(n,{expose:i}){i();let o=y({name:`HorizontalAlignment`,__xamlPrimitive:`HorizontalAlignment`,setup:()=>()=>null}),u=_(),{t:d}=u,f=m(`currentPage`),{isFavoriteState:p,pageTheme:v,toggleTheme:b,toggleFavorite:x}=N(f?.value||`titlebar`),w=g(()=>({title:d(`text.titlebar`),toggleTheme:d(`gallery.page-header.toggle-theme`),favorite:d(p.value?`gallery.remove-favorite`:`gallery.add-favorite`),customizationIntro:d(`sample.titlebar.customization-intro`),appWindowTitleBar:d(`sample.titlebar.app-window-title-bar`),sampleSuffix:d(`sample.titlebar.sample-suffix`),configurationHeader:d(`sample.titlebar.configuration-header`),dragHeader:d(`sample.titlebar.drag-header`),endToEndHeader:d(`sample.titlebar.end-to-end-header`),search:d(`sample.titlebar.search`),titleOption:d(`sample.titlebar.title-option`),subtitleOption:d(`sample.titlebar.subtitle-option`),defaultTitle:d(`sample.titlebar.default-title`),defaultSubtitle:d(`sample.titlebar.default-subtitle`),backButtonOption:d(`sample.titlebar.back-button-option`),paneToggleOption:d(`sample.titlebar.pane-toggle-option`),captionButtonsOption:d(`sample.titlebar.caption-buttons-option`),captionFrameworkOption:d(`sample.titlebar.caption-framework-option`),captionFrameworkManual:d(`sample.titlebar.caption-framework-manual`),captionFrameworkTauri:d(`sample.titlebar.caption-framework-tauri`),captionFrameworkElectron:d(`sample.titlebar.caption-framework-electron`),dragDescription:d(`sample.titlebar.drag-description`),endToEndDescription:d(`sample.titlebar.end-to-end-description`),showWindow:d(`sample.systembackdrops.show-window`)})),T=g(()=>p.value?``:``),E=a({}),D=(e,t)=>e.match(RegExp(`(?:^|\\r?\\n)--- `+t+`\\r?\\n([\\s\\S]*?)(?=\\r?\\n--- |$)`))?.[1]?.trim()??``,O=D(R,`xaml`),F=D(z,`xaml`),I=D(z,`c#`),V=D(B,`xaml`),H=D(B,`c#`),U=r(``),W=r(``),G=r(d(`sample.titlebar.caption-buttons-manual`)),K=new Set;ie(()=>{K.forEach(e=>e()),K.clear()});let q=async e=>{let t=e===`TitleBarDragRegions`?U:W;try{let n=(await M({title:d(e===`TitleBarDragRegions`?`sample.titlebar.drag-window-title`:`sample.titlebar.end-window-title`),width:1e3,height:700,theme:`Default`,backdrop:{Type:`Mica`,Kind:`Base`},mountContent:(t,n)=>L(t,n,e,u.locale)})).Subscribe(e=>{t.value=d(e.Status===`Closed`?`sample.systembackdrops.closed`:e.Reason===`NativeBackdropUnavailable`?`sample.titlebar.browser-host-unavailable`:`sample.systembackdrops.window-opened`)});K.add(n)}catch(e){t.value=d(e.Code===`PopupBlocked`?`sample.systembackdrops.popup-blocked`:`sample.systembackdrops.window-failed`)}},J=()=>q(`TitleBarDragRegions`),Y=()=>q(`TitleBarEndToEnd`),X=e=>{G.value=d(`sample.titlebar.caption-buttons-requested`,{button:e})},Z=()=>{P(window,v.value,document.getElementById(`app`)??void 0)},Q=()=>{window.open(`https://github.com/microsoft/WinUI-Gallery/tree/main/WinUIGallery/Samples/AppWindowTitleBar`,`_blank`,`noopener`)};t(ne,E),t(ee,{Labels:w,favoriteGlyph:T,isFavoriteState:p,pageTheme:v,toggleTheme:b,toggleFavorite:x,configurationXaml:O,dragXaml:F,dragCSharp:I,endToEndXaml:V,endToEndCSharp:H,dragOutput:U,endToEndOutput:W,captionButtonOutput:G,CreateTitleBarDragRegionsWindowClick:J,CreateTitleBarWindowClick:Y,TitleBar_LayoutUpdated:Z,TitleBar_CaptionButtonRequested:X,Hyperlink_Click:Q});let $={HorizontalAlignment:o,i18n:u,t:d,currentPage:f,isFavoriteState:p,pageTheme:v,toggleTheme:b,toggleFavorite:x,Labels:w,favoriteGlyph:T,names:E,section:D,configurationXaml:O,dragXaml:F,dragCSharp:I,endToEndXaml:V,endToEndCSharp:H,dragOutput:U,endToEndOutput:W,captionButtonOutput:G,subscriptions:K,openSample:q,CreateTitleBarDragRegionsWindowClick:J,CreateTitleBarWindowClick:Y,TitleBar_CaptionButtonRequested:X,TitleBar_LayoutUpdated:Z,Hyperlink_Click:Q,AutoSuggestBox:ae,Button:S,ComboBox:C,ControlExample:se,FontIcon:h,Grid:s,Page:ce,PersonPicture:le,RichTextBlock:ue,ScrollViewer:re,StackPanel:de,TextBlock:te,TextBox:fe,TitleBar:pe,ToggleButton:me,ToggleSwitch:k,get ComboBoxItem(){return A},get ImageIconSource(){return j},get Hyperlink(){return e},get Paragraph(){return l},get Run(){return c},get ControlExampleSubstitution(){return oe}};return Object.defineProperty($,"__isScriptSetup",{enumerable:!1,value:!0}),$}});function H(e,t,r,i,a,s){return n(),x(i.Page,null,{default:o(()=>[b(i.ScrollViewer,{class:`gallery-page-scroll`,VerticalScrollMode:`Auto`,VerticalScrollBarVisibility:`Auto`,HorizontalScrollMode:`Disabled`,HorizontalScrollBarVisibility:`Disabled`},{default:o(()=>[b(i.StackPanel,{class:`gallery-item-page`},{default:o(()=>[b(i.StackPanel,{class:`page-heading`},{default:o(()=>[b(i.TextBlock,{class:`page-header`,Text:`{x:Bind Labels.title, Mode=OneWay}`}),b(i.StackPanel,{class:`page-header-actions`,Orientation:`Horizontal`,Spacing:`4`},{default:o(()=>[b(i.Button,{class:`header-action`,Click:`toggleTheme`,"AutomationProperties.Name":`{x:Bind Labels.toggleTheme, Mode=OneWay}`},{default:o(()=>[b(i.FontIcon,{Glyph:``})]),_:1}),b(i.ToggleButton,{class:`header-action`,Click:`toggleFavorite`,IsChecked:`{x:Bind isFavoriteState, Mode=OneWay}`,"AutomationProperties.Name":`{x:Bind Labels.favorite, Mode=OneWay}`},{default:o(()=>[b(i.FontIcon,{Glyph:`{x:Bind favoriteGlyph, Mode=OneWay}`})]),_:1})]),_:1})]),_:1}),b(i.StackPanel,{class:`gallery-page-content`,Margin:`0,12,0,0`},{default:o(()=>[b(i.RichTextBlock,null,{default:o(()=>[b(i.Paragraph,null,{default:o(()=>[b(i.Run,{Text:`{x:Bind Labels.customizationIntro, Mode=OneWay}`}),b(i.Hyperlink,{Click:`Hyperlink_Click`},{default:o(()=>[b(i.Run,{Text:`{x:Bind Labels.appWindowTitleBar, Mode=OneWay}`})]),_:1}),b(i.Run,{Text:`{x:Bind Labels.sampleSuffix, Mode=OneWay}`})]),_:1})]),_:1}),b(i.ControlExample,{class:`titlebar-configuration-example`,HorizontalContentAlignment:`Stretch`,HeaderText:`{x:Bind Labels.configurationHeader, Mode=OneWay}`,SampleDefinition:`TitleBar\\TitlebarConfiguration.txt`,Theme:`{x:Bind pageTheme, Mode=OneWay}`,Xaml:`{x:Bind configurationXaml, Mode=OneWay}`},{default:o(()=>[b(i.ControlExample.Example,null,{default:o(()=>[b(i.Grid,{class:`titlebar-sample-card`,Width:`100%`,MinWidth:`0`,HorizontalAlignment:`Stretch`,VerticalAlignment:`Center`,Background:`{ThemeResource CardBackgroundFillColorDefaultBrush}`,BorderBrush:`{ThemeResource SurfaceStrokeColorDefaultBrush}`,BorderThickness:`1`,CornerRadius:`{StaticResource OverlayCornerRadius}`},{default:o(()=>[b(i.TitleBar,{"x:Name":`TitleBarControl`,Width:`100%`,MinWidth:`0`,HorizontalAlignment:`Stretch`,PreferredHeightOption:`Tall`,Title:`{Binding ElementName=TitleBox, Path=Text, Mode=OneWay}`,Subtitle:`{Binding ElementName=SubtitleBox, Path=Text, Mode=OneWay}`,IsBackButtonVisible:`{Binding ElementName=BackButtonToggle, Path=IsOn, Mode=OneWay}`,IsPaneToggleButtonVisible:`{Binding ElementName=PaneToggle, Path=IsOn, Mode=OneWay}`,IsCaptionButtonsVisible:`{Binding ElementName=CaptionButtonsToggle, Path=IsOn, Mode=OneWay}`,CaptionButtonsFramework:`{Binding ElementName=CaptionFramework, Path=SelectedValue, Mode=OneWay}`,CaptionButtonRequested:`TitleBar_CaptionButtonRequested`,LayoutUpdated:`TitleBar_LayoutUpdated`},{default:o(()=>[b(i.TitleBar.Resources,null,{default:o(()=>[b(i.HorizontalAlignment,{"x:Key":`TitleBarContentHorizontalAlignment`},{default:o(()=>[...t[0]||=[v(`Stretch`,-1)]]),_:1})]),_:1}),b(i.TitleBar.IconSource,null,{default:o(()=>[b(i.ImageIconSource,{ImageSource:`https://cdn.jsdelivr.net/gh/microsoft/WinUI-Gallery@main/WinUIGallery/Assets/Tiles/GalleryIcon.ico`})]),_:1}),b(i.TitleBar.RightHeader,null,{default:o(()=>[b(i.PersonPicture,{Width:`30`,Height:`30`,Initials:`JD`})]),_:1}),b(i.TitleBar.Content,null,{default:o(()=>[b(i.AutoSuggestBox,{MaxWidth:`580`,HorizontalAlignment:`Stretch`,VerticalAlignment:`Center`,PlaceholderText:`{x:Bind Labels.search, Mode=OneWay}`,QueryIcon:`Find`})]),_:1})]),_:1})]),_:1})]),_:1}),b(i.ControlExample.Output,null,{default:o(()=>[b(i.TextBlock,{Text:`{x:Bind captionButtonOutput, Mode=OneWay}`,TextWrapping:`WrapWholeWords`})]),_:1}),b(i.ControlExample.Options,null,{default:o(()=>[b(i.StackPanel,{Width:`240`,Orientation:`Vertical`,Spacing:`12`},{default:o(()=>[b(i.TextBox,{"x:Name":`TitleBox`,Header:`{x:Bind Labels.titleOption, Mode=OneWay}`,Text:`{x:Bind Labels.defaultTitle, Mode=OneWay}`}),b(i.TextBox,{"x:Name":`SubtitleBox`,Header:`{x:Bind Labels.subtitleOption, Mode=OneWay}`,Text:`{x:Bind Labels.defaultSubtitle, Mode=OneWay}`}),b(i.ToggleSwitch,{"x:Name":`BackButtonToggle`,Header:`{x:Bind Labels.backButtonOption, Mode=OneWay}`,IsOn:`False`}),b(i.ToggleSwitch,{"x:Name":`PaneToggle`,Header:`{x:Bind Labels.paneToggleOption, Mode=OneWay}`,IsOn:`False`}),b(i.ToggleSwitch,{"x:Name":`CaptionButtonsToggle`,Header:`{x:Bind Labels.captionButtonsOption, Mode=OneWay}`,IsOn:`False`}),b(i.ComboBox,{"x:Name":`CaptionFramework`,Header:`{x:Bind Labels.captionFrameworkOption, Mode=OneWay}`,SelectedIndex:`0`,SelectedValuePath:`Tag`,IsEnabled:`{Binding ElementName=CaptionButtonsToggle, Path=IsOn, Mode=OneWay}`},{default:o(()=>[b(i.ComboBoxItem,{Content:`{x:Bind Labels.captionFrameworkManual, Mode=OneWay}`,Tag:``}),b(i.ComboBoxItem,{Content:`{x:Bind Labels.captionFrameworkTauri, Mode=OneWay}`,Tag:`Tauri`}),b(i.ComboBoxItem,{Content:`{x:Bind Labels.captionFrameworkElectron, Mode=OneWay}`,Tag:`Electron`})]),_:1})]),_:1})]),_:1}),b(i.ControlExample.Substitutions,null,{default:o(()=>[b(i.ControlExampleSubstitution,{Key:`Title`,Value:`{x:Bind TitleBox.Text, Mode=OneWay}`}),b(i.ControlExampleSubstitution,{Key:`Subtitle`,Value:`{x:Bind SubtitleBox.Text, Mode=OneWay}`}),b(i.ControlExampleSubstitution,{Key:`BackButtonVisibility`,Value:`{x:Bind BackButtonToggle.IsOn, Mode=OneWay}`}),b(i.ControlExampleSubstitution,{Key:`PaneToggleVisibility`,Value:`{x:Bind PaneToggle.IsOn, Mode=OneWay}`}),b(i.ControlExampleSubstitution,{Key:`CaptionButtonsVisibility`,Value:`{x:Bind CaptionButtonsToggle.IsOn, Mode=OneWay}`}),b(i.ControlExampleSubstitution,{Key:`CaptionButtonsFramework`,Value:`{x:Bind CaptionFramework.SelectedValue, Mode=OneWay}`})]),_:1})]),_:1}),b(i.ControlExample,{HorizontalContentAlignment:`Stretch`,HeaderText:`{x:Bind Labels.dragHeader, Mode=OneWay}`,SampleDefinition:`TitleBar\\TitlebarDragRegions.txt`,Theme:`{x:Bind pageTheme, Mode=OneWay}`,Xaml:`{x:Bind dragXaml, Mode=OneWay}`,CSharp:`{x:Bind dragCSharp, Mode=OneWay}`},{default:o(()=>[b(i.ControlExample.Example,null,{default:o(()=>[b(i.StackPanel,{MaxWidth:`560`,Orientation:`Vertical`,Spacing:`12`},{default:o(()=>[b(i.TextBlock,{HorizontalAlignment:`Center`,TextAlignment:`Center`,TextWrapping:`WrapWholeWords`,Text:`{x:Bind Labels.dragDescription, Mode=OneWay}`}),b(i.Button,{HorizontalAlignment:`Center`,Click:`CreateTitleBarDragRegionsWindowClick`,Content:`{x:Bind Labels.showWindow, Mode=OneWay}`,Style:`{StaticResource AccentButtonStyle}`})]),_:1})]),_:1}),b(i.ControlExample.Output,null,{default:o(()=>[b(i.TextBlock,{Text:`{x:Bind dragOutput, Mode=OneWay}`,TextWrapping:`WrapWholeWords`})]),_:1}),b(i.ControlExample.Options)]),_:1}),b(i.ControlExample,{HorizontalContentAlignment:`Stretch`,HeaderText:`{x:Bind Labels.endToEndHeader, Mode=OneWay}`,SampleDefinition:`TitleBar\\EndEndTitlebarSample.txt`,Theme:`{x:Bind pageTheme, Mode=OneWay}`,Xaml:`{x:Bind endToEndXaml, Mode=OneWay}`,CSharp:`{x:Bind endToEndCSharp, Mode=OneWay}`},{default:o(()=>[b(i.ControlExample.Example,null,{default:o(()=>[b(i.StackPanel,{MaxWidth:`560`,Orientation:`Vertical`,Spacing:`12`},{default:o(()=>[b(i.TextBlock,{HorizontalAlignment:`Center`,TextAlignment:`Center`,TextWrapping:`WrapWholeWords`,Text:`{x:Bind Labels.endToEndDescription, Mode=OneWay}`}),b(i.Button,{HorizontalAlignment:`Center`,Click:`CreateTitleBarWindowClick`,Content:`{x:Bind Labels.showWindow, Mode=OneWay}`,Style:`{StaticResource AccentButtonStyle}`})]),_:1})]),_:1}),b(i.ControlExample.Output,null,{default:o(()=>[b(i.TextBlock,{Text:`{x:Bind endToEndOutput, Mode=OneWay}`,TextWrapping:`WrapWholeWords`})]),_:1}),b(i.ControlExample.Options)]),_:1})]),_:1})]),_:1})]),_:1})]),_:1})}var U=f(V,[[`render`,H],[`__scopeId`,`data-v-512d568f`],[`__file`,`TitleBarPage.vue`]]);export{U as default};