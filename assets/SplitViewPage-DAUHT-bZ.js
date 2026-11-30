import{Ai as e,Ci as t,Di as n,Ei as r,Gi as i,Ki as a,Li as o,Lt as s,Nt as c,Wt as l,_i as u,ai as d,et as f,o as p,pi as m,si as h,sr as g,t as _}from"./ScrollViewer-BPcrIWal.js";import{t as v}from"./Button-eZjdWz9i.js";import{t as y}from"./ComboBox-CXBiD_OE.js";import{t as b}from"./inlineControlProperties-CbyrksJO.js";import{t as ee}from"./ControlExample-B9iJR5ik.js";import{t as te}from"./ListView-sF9k08W_.js";import{t as ne}from"./Page-Py1-8l6f.js";import{t as re}from"./Slider-D-NuS5eJ.js";import{t as ie}from"./SplitView-Dsxqe50h.js";import{t as ae}from"./StackPanel-BQAa1FiS.js";import{t as oe}from"./ToggleButton-BS9pSveu.js";import{t as x}from"./ToggleSwitch-CbfDlGH1.js";import{t as S}from"./pageState-B4m4LgGs.js";var C=`--- header
A basic SplitView.
--- xaml
<SplitView x:Name="splitView" PaneBackground="$(PaneBackground)"
           IsPaneOpen="$(IsPaneOpen)" OpenPaneLength="$(OpenPaneLength)" CompactPaneLength="$(CompactPaneLength)" DisplayMode="$(DisplayMode)">
    <SplitView.Pane>
        <Grid>
            <Grid.RowDefinitions>
                <RowDefinition Height="Auto"/>
                <RowDefinition Height="*"/>
                <RowDefinition Height="Auto"/>
            </Grid.RowDefinitions>
            <TextBlock Text="PANE CONTENT" x:Name="PaneHeader" Margin="60,12,0,0" Style="{StaticResource BaseTextBlockStyle}"/>
            <ListView x:Name="NavLinksList" Margin="0,12,0,0" SelectionMode="Single" Grid.Row="1" VerticalAlignment="Stretch"
                    ItemClick="NavLinksList_ItemClick" IsItemClickEnabled="True"
                    ItemsSource="{x:Bind NavLinks}" ItemTemplate="{StaticResource NavLinkItemTemplate}"/>
        </Grid>
    </SplitView.Pane>
 
    <Grid>
        <Grid.RowDefinitions>
            <RowDefinition Height="Auto"/>
            <RowDefinition Height="*"/>
        </Grid.RowDefinitions>
        <TextBlock Text="SPLITVIEW CONTENT" Margin="12,12,0,0" Style="{StaticResource BaseTextBlockStyle}"/>
        <TextBlock x:Name="content" Grid.Row="1" Margin="12,12,0,0" Style="{StaticResource BodyTextBlockStyle}" />
    </Grid>
</SplitView>`,w=`// Copyright (c) Microsoft Corporation. All rights reserved.
// Licensed under the MIT License.

using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;
using System;
using System.Collections.ObjectModel;


namespace WinUIGallery.ControlPages;

public sealed partial class SplitViewPage : Page
{
    private ObservableCollection<NavLink> _navLinks = new ObservableCollection<NavLink>()
    {
        new NavLink() { Label = "People", Symbol = Symbol.People  },
        new NavLink() { Label = "Globe", Symbol = Symbol.Globe },
        new NavLink() { Label = "Message", Symbol = Symbol.Message },
        new NavLink() { Label = "Mail", Symbol = Symbol.Mail },
    };

    public ObservableCollection<NavLink> NavLinks
    {
        get { return _navLinks; }
    }

    public SplitViewPage()
    {
        this.InitializeComponent();
        this.Loaded += SplitViewPage_Loaded;
    }

    private void SplitViewPage_Loaded(object sender, RoutedEventArgs e)
    {
        UpdateNavLinkItemLayout();
    }

    private void NavLinksList_ItemClick(object sender, ItemClickEventArgs e)
    {
        if (e.ClickedItem is not NavLink navLink)
        {
            return;
        }

        content.Text = navLink.Label + " Page";
    }

    private void PanePlacement_Toggled(object sender, RoutedEventArgs e)
    {
        if ((sender as ToggleSwitch)?.IsOn is true)
        {
            splitView.PanePlacement = SplitViewPanePlacement.Right;
        }
        else
        {
            splitView.PanePlacement = SplitViewPanePlacement.Left;
        }

        UpdateNavLinkItemLayout();
    }

    private void UpdateNavLinkItemLayout()
    {
        if (splitView.PanePlacement == SplitViewPanePlacement.Right)
        {
            VisualStateManager.GoToState(this, "RightIconLayout", false);
        }
        else
        {
            VisualStateManager.GoToState(this, "LeftIconLayout", false);
        }
    }

    private void togglePaneButton_CheckedChanged(object sender, RoutedEventArgs e)
    {
        UpdateNavLinkItemLayout();
    }

    private void displayModeCombobox_SelectionChanged(object sender, SelectionChangedEventArgs e)
    {
        if ((e.AddedItems[0] as ComboBoxItem)?.Content.ToString() is not string displayMode)
        {
            return;
        }

        splitView.DisplayMode = (SplitViewDisplayMode)Enum.Parse(typeof(SplitViewDisplayMode), displayMode);
    }

    private void paneBackgroundCombobox_SelectionChanged(object sender, SelectionChangedEventArgs e)
    {
        if ((e.AddedItems[0] as ComboBoxItem)?.Content.ToString() is not string colorString)
        {
            return;
        }

        VisualStateManager.GoToState(this, colorString, false);
    }
}

public class NavLink
{
    public string Label { get; set; } = string.Empty;
    public Symbol Symbol { get; set; }
}
`,T={__name:`SplitViewPage`,setup(e,{expose:r}){r();let{t:o}=f(),l=u(`currentPage`),m=d(()=>l?.value||`splitview`),{isFavoriteState:h,pageTheme:T,toggleTheme:E,toggleFavorite:D}=S(m.value),O=a({});n(g,O);let k=d(()=>o(`text.splitview`)),A=d(()=>o(`text.a-container-with-two-views-one-view-for-the-main`)),j=d(()=>o(`text.a-basic-splitview`)),M=d(()=>o(`gallery.page-header.toggle-theme`)),N=d(()=>o(`gallery.page-header.favorite`)),P=d(()=>h.value?``:``),F=d(()=>o(`sample.splitview.pane-content`)),I=d(()=>o(`sample.splitview.splitview-content`)),L=d(()=>o(`sample.splitview.is-pane-open`)),R=d(()=>o(`sample.splitview.placement`)),z=d(()=>o(`sample.splitview.left`)),B=d(()=>o(`sample.splitview.right`)),se=d(()=>o(`sample.splitview.display-mode`)),V=d(()=>o(`sample.splitview.pane-background`)),H=d(()=>o(`sample.splitview.open-pane-length`)),U=d(()=>o(`sample.splitview.compact-pane-length`)),W=d(()=>o(`sample.splitview.inline`)),G=d(()=>o(`sample.splitview.compact-inline`)),K=d(()=>o(`sample.splitview.overlay`)),ce=d(()=>o(`sample.splitview.compact-overlay`)),le=d(()=>o(`sample.splitview.theme-background`)),ue=d(()=>o(`sample.splitview.red`)),de=d(()=>o(`sample.splitview.blue`)),fe=d(()=>o(`sample.splitview.green`)),q=d(()=>[{Label:o(`sample.splitview.people`),Symbol:`People`},{Label:o(`sample.splitview.globe`),Symbol:`Globe`},{Label:o(`sample.splitview.message`),Symbol:`Message`},{Label:o(`sample.splitview.mail`),Symbol:`Mail`}]),J=i(``),pe=d(()=>{let e=q.value.find(e=>e.Symbol===J.value);return e?o(`sample.splitview.navigation-page`,{page:e.Label}):``}),me=(e,t)=>{let n=t?.ClickedItem;n?.Symbol&&(J.value=n.Symbol)},he=(e,t)=>{let n=t?.AddedItems?.[0];n?.Symbol&&(J.value=n.Symbol)},Y=()=>{O.NavLinksList&&(O.NavLinksList.ItemTemplate=O.splitView?.PanePlacement===`Right`?`{StaticResource RightIconNavLinkItemTemplate}`:`{StaticResource LeftIconNavLinkItemTemplate}`)},ge=(e,t=e)=>{O.splitView&&(O.splitView.PanePlacement=t?.IsOn??e?.IsOn?`Right`:`Left`,Y())},X=()=>Y(),Z=e=>{let t=e?.SelectedItem;O.splitView&&[`Inline`,`CompactInline`,`Overlay`,`CompactOverlay`].includes(t?.Tag)&&(O.splitView.DisplayMode=t.Tag)},_e=e=>{let t=e?.SelectedItem;O.splitView&&typeof t?.Tag==`string`&&(O.splitView.PaneBackground=t.Tag.replace(/^\{\}/,``))};t(()=>{Z(O.displayModeCombobox),Y()});let Q=e=>String(e).replace(/&/g,`&amp;`).replace(/"/g,`&quot;`).replace(/</g,`&lt;`).replace(/>/g,`&gt;`),$={t:o,currentPage:l,pageKey:m,isFavoriteState:h,pageTheme:T,toggleTheme:E,toggleFavorite:D,namescope:O,pageTitle:k,pageDescription:A,sampleHeader:j,themeButtonName:M,favoriteButtonName:N,favoriteGlyph:P,paneContentLabel:F,splitViewContentLabel:I,isPaneOpenLabel:L,placementLabel:R,leftLabel:z,rightLabel:B,displayModeLabel:se,paneBackgroundLabel:V,openPaneLengthLabel:H,compactPaneLengthLabel:U,inlineLabel:W,compactInlineLabel:G,overlayLabel:K,compactOverlayLabel:ce,themeBackgroundLabel:le,redLabel:ue,blueLabel:de,greenLabel:fe,NavLinks:q,selectedNavSymbol:J,selectedContent:pe,NavLinksList_ItemClick:me,NavLinksList_SelectionChanged:he,UpdateNavLinkItemLayout:Y,PanePlacement_Toggled:ge,togglePaneButton_CheckedChanged:X,displayModeCombobox_SelectionChanged:Z,paneBackgroundCombobox_SelectionChanged:_e,escapeXaml:Q,splitViewXaml:d(()=>{let e=O.paneBackgroundCombobox?.SelectedItem?.Tag,t={PaneBackground:typeof e==`string`?e.replace(/^\{\}/,``):`{ThemeResource SystemControlBackgroundChromeMediumLowBrush}`,IsPaneOpen:O.splitView?.IsPaneOpen===!1?`False`:`True`,OpenPaneLength:O.openPaneLengthSlider?.Value??256,CompactPaneLength:O.compactPaneLengthSlider?.Value??48,DisplayMode:O.splitView?.DisplayMode??`Inline`},n=O.splitView?.PanePlacement===`Right`?`RightIconNavLinkItemTemplate`:`LeftIconNavLinkItemTemplate`;return`--- header
A basic SplitView.
--- xaml
<SplitView x:Name="splitView" PaneBackground="$(PaneBackground)"
           IsPaneOpen="$(IsPaneOpen)" OpenPaneLength="$(OpenPaneLength)" CompactPaneLength="$(CompactPaneLength)" DisplayMode="$(DisplayMode)">
    <SplitView.Pane>
        <Grid>
            <Grid.RowDefinitions>
                <RowDefinition Height="Auto"/>
                <RowDefinition Height="*"/>
                <RowDefinition Height="Auto"/>
            </Grid.RowDefinitions>
            <TextBlock Text="PANE CONTENT" x:Name="PaneHeader" Margin="60,12,0,0" Style="{StaticResource BaseTextBlockStyle}"/>
            <ListView x:Name="NavLinksList" Margin="0,12,0,0" SelectionMode="Single" Grid.Row="1" VerticalAlignment="Stretch"
                    ItemClick="NavLinksList_ItemClick" IsItemClickEnabled="True"
                    ItemsSource="{x:Bind NavLinks}" ItemTemplate="{StaticResource NavLinkItemTemplate}"/>
        </Grid>
    </SplitView.Pane>
 
    <Grid>
        <Grid.RowDefinitions>
            <RowDefinition Height="Auto"/>
            <RowDefinition Height="*"/>
        </Grid.RowDefinitions>
        <TextBlock Text="SPLITVIEW CONTENT" Margin="12,12,0,0" Style="{StaticResource BaseTextBlockStyle}"/>
        <TextBlock x:Name="content" Grid.Row="1" Margin="12,12,0,0" Style="{StaticResource BodyTextBlockStyle}" />
    </Grid>
</SplitView>`.split(/--- xaml\s*\r?\n/)[1]?.trim().replace(/\$\((\w+)\)/g,(e,n)=>Q(t[n]??``)).replace(`Text="PANE CONTENT"`,`Text="${Q(F.value)}"`).replace(`Text="SPLITVIEW CONTENT"`,`Text="${Q(I.value)}"`).replace(`StaticResource NavLinkItemTemplate`,`StaticResource ${n}`)??``}),computed:d,inject:u,onMounted:t,provide:n,ref:i,shallowReactive:a,Button:v,ComboBox:y,get ComboBoxItem(){return b},ControlExample:ee,Grid:s,ListView:te,Page:ne,ScrollViewer:_,Slider:re,SplitView:ie,StackPanel:ae,SymbolIcon:c,TextBlock:p,ToggleButton:oe,ToggleSwitch:x,get useI18n(){return f},get xamlNameScopeKey(){return g},get createPageState(){return S},get basicSplitViewSample(){return C},get splitViewCSharp(){return w}};return Object.defineProperty($,"__isScriptSetup",{enumerable:!1,value:!0}),$}};function E(t,n,i,a,s,c){let l=e(`ColumnDefinition`),u=e(`DataTemplate`),d=e(`RowDefinition`);return r(),h(a.Page,{"xmlns:controlPages":`using:WinUIGallery.ControlPages`},{default:o(()=>[m(a.Page.Resources,null,{default:o(()=>[m(u,{"x:Key":`LeftIconNavLinkItemTemplate`,"x:DataType":`controlPages:NavLink`},{default:o(()=>[m(a.Grid,{Margin:`2,0,0,0`,"AutomationProperties.Name":`{x:Bind Label}`},{default:o(()=>[m(a.Grid.ColumnDefinitions,null,{default:o(()=>[m(l,{Width:`Auto`}),m(l,{Width:`*`})]),_:1}),m(a.SymbolIcon,{"Grid.Column":`0`,Symbol:`{x:Bind Symbol}`}),m(a.TextBlock,{"Grid.Column":`1`,Margin:`24,0,0,0`,VerticalAlignment:`Center`,Text:`{x:Bind Label}`})]),_:1})]),_:1}),m(u,{"x:Key":`RightIconNavLinkItemTemplate`,"x:DataType":`controlPages:NavLink`},{default:o(()=>[m(a.Grid,{Margin:`0,0,2,0`,"AutomationProperties.Name":`{x:Bind Label}`},{default:o(()=>[m(a.Grid.ColumnDefinitions,null,{default:o(()=>[m(l,{Width:`*`}),m(l,{Width:`Auto`})]),_:1}),m(a.TextBlock,{"Grid.Column":`0`,Margin:`0,0,24,0`,VerticalAlignment:`Center`,Text:`{x:Bind Label}`}),m(a.SymbolIcon,{"Grid.Column":`1`,Symbol:`{x:Bind Symbol}`})]),_:1})]),_:1})]),_:1}),m(a.ScrollViewer,{class:`gallery-page-scroll`,VerticalScrollBarVisibility:`Auto`,VerticalScrollMode:`Auto`},{default:o(()=>[m(a.StackPanel,{class:`gallery-item-page`},{default:o(()=>[m(a.StackPanel,{class:`page-heading`},{default:o(()=>[m(a.TextBlock,{class:`page-header`,Text:`{x:Bind pageTitle, Mode=OneWay}`}),m(a.TextBlock,{class:`page-description`,Text:`{x:Bind pageDescription, Mode=OneWay}`,TextWrapping:`WrapWholeWords`}),m(a.StackPanel,{class:`page-header-actions`,Orientation:`Horizontal`},{default:o(()=>[m(a.Button,{class:`header-action`,"AutomationProperties.Name":`{x:Bind themeButtonName, Mode=OneWay}`,"ToolTipService.ToolTip":`{x:Bind themeButtonName, Mode=OneWay}`,Click:`toggleTheme`},{default:o(()=>[m(a.TextBlock,{class:`icon`,Text:``})]),_:1}),m(a.ToggleButton,{class:`header-action`,"AutomationProperties.Name":`{x:Bind favoriteButtonName, Mode=OneWay}`,"ToolTipService.ToolTip":`{x:Bind favoriteButtonName, Mode=OneWay}`,IsChecked:`{x:Bind isFavoriteState, Mode=TwoWay}`,Click:`toggleFavorite`},{default:o(()=>[m(a.TextBlock,{class:`icon`,Text:`{x:Bind favoriteGlyph, Mode=OneWay}`})]),_:1})]),_:1})]),_:1}),m(a.StackPanel,{class:`gallery-page-content`},{default:o(()=>[m(a.ControlExample,{class:`splitview-example`,"x:Name":`Example1`,SampleDefinition:`SplitView\\BasicSplitview.txt`,HeaderText:`{x:Bind sampleHeader, Mode=OneWay}`,Theme:`{x:Bind pageTheme, Mode=OneWay}`,Xaml:`{x:Bind splitViewXaml, Mode=OneWay}`,CSharp:`{x:Bind splitViewCSharp, Mode=OneWay}`},{default:o(()=>[m(a.ControlExample.Example,null,{default:o(()=>[m(a.Grid,{class:`split-view-sample-host`,Height:`300`,Width:`400`,VerticalAlignment:`Top`},{default:o(()=>[m(a.SplitView,{"x:Name":`splitView`,CompactPaneLength:`{x:Bind compactPaneLengthSlider.Value, Mode=OneWay}`,DisplayMode:`CompactOverlay`,IsPaneOpen:`{x:Bind togglePaneButton.IsChecked, Mode=TwoWay, Converter={StaticResource nullableBooleanToBooleanConverter}}`,IsTabStop:`False`,MaxWidth:`400`,OpenPaneLength:`{x:Bind openPaneLengthSlider.Value, Mode=OneWay}`,PaneBackground:`{ThemeResource SystemControlBackgroundChromeMediumLowBrush}`},{default:o(()=>[m(a.SplitView.Pane,null,{default:o(()=>[m(a.Grid,{class:`split-pane-layout`},{default:o(()=>[m(a.Grid.RowDefinitions,null,{default:o(()=>[m(d,{Height:`Auto`}),m(d,{Height:`*`}),m(d,{Height:`Auto`})]),_:1}),m(a.TextBlock,{"x:Name":`PaneHeader`,Margin:`60,12,0,0`,Style:`{StaticResource BaseTextBlockStyle}`,Text:`{x:Bind paneContentLabel, Mode=OneWay}`}),m(a.ListView,{"x:Name":`NavLinksList`,class:`nav-links-list`,"Grid.Row":`1`,Margin:`0,12,0,0`,VerticalAlignment:`Stretch`,IsItemClickEnabled:`True`,ItemClick:`NavLinksList_ItemClick`,ItemsSource:`{x:Bind NavLinks, Mode=OneWay}`,ItemTemplate:`{StaticResource LeftIconNavLinkItemTemplate}`,SelectionChanged:`NavLinksList_SelectionChanged`,SelectionMode:`Single`})]),_:1})]),_:1}),m(a.SplitView.Content,null,{default:o(()=>[m(a.Grid,{class:`split-content-layout`},{default:o(()=>[m(a.Grid.RowDefinitions,null,{default:o(()=>[m(d,{Height:`Auto`}),m(d,{Height:`*`})]),_:1}),m(a.TextBlock,{Margin:`12,12,0,0`,Style:`{StaticResource BaseTextBlockStyle}`,Text:`{x:Bind splitViewContentLabel, Mode=OneWay}`}),m(a.TextBlock,{"x:Name":`content`,"Grid.Row":`1`,Margin:`12,12,0,0`,Style:`{StaticResource BodyTextBlockStyle}`,Text:`{x:Bind selectedContent, Mode=OneWay}`,TextWrapping:`WrapWholeWords`})]),_:1})]),_:1})]),_:1})]),_:1})]),_:1}),m(a.ControlExample.Output,null,{default:o(()=>[m(a.TextBlock,{class:`splitview-output`,Text:`{x:Bind selectedContent, Mode=OneWay}`,TextWrapping:`WrapWholeWords`})]),_:1}),m(a.ControlExample.Options,null,{default:o(()=>[m(a.StackPanel,{class:`split-options`},{default:o(()=>[m(a.ToggleButton,{"x:Name":`togglePaneButton`,Content:`{x:Bind isPaneOpenLabel, Mode=OneWay}`,Checked:`togglePaneButton_CheckedChanged`,Unchecked:`togglePaneButton_CheckedChanged`,IsChecked:`True`}),m(a.ToggleSwitch,{MinWidth:`120`,Margin:`0,12,0,0`,Header:`{x:Bind placementLabel, Mode=OneWay}`,OffContent:`{x:Bind leftLabel, Mode=OneWay}`,OnContent:`{x:Bind rightLabel, Mode=OneWay}`,Toggled:`PanePlacement_Toggled`}),m(a.ComboBox,{"x:Name":`displayModeCombobox`,Width:`196`,Margin:`0,4,0,0`,VerticalAlignment:`Center`,Header:`{x:Bind displayModeLabel, Mode=OneWay}`,SelectedIndex:`0`,SelectionChanged:`displayModeCombobox_SelectionChanged`},{default:o(()=>[m(a.ComboBoxItem,{Content:`{x:Bind inlineLabel, Mode=OneWay}`,Tag:`Inline`}),m(a.ComboBoxItem,{Content:`{x:Bind compactInlineLabel, Mode=OneWay}`,Tag:`CompactInline`}),m(a.ComboBoxItem,{Content:`{x:Bind overlayLabel, Mode=OneWay}`,Tag:`Overlay`}),m(a.ComboBoxItem,{Content:`{x:Bind compactOverlayLabel, Mode=OneWay}`,Tag:`CompactOverlay`})]),_:1}),m(a.ComboBox,{"x:Name":`paneBackgroundCombobox`,Width:`196`,Margin:`0,12,0,0`,VerticalAlignment:`Center`,Header:`{x:Bind paneBackgroundLabel, Mode=OneWay}`,SelectedIndex:`0`,SelectionChanged:`paneBackgroundCombobox_SelectionChanged`},{default:o(()=>[m(a.ComboBoxItem,{Content:`{x:Bind themeBackgroundLabel, Mode=OneWay}`,Tag:`{}{ThemeResource SystemControlBackgroundChromeMediumLowBrush}`}),m(a.ComboBoxItem,{Content:`{x:Bind redLabel, Mode=OneWay}`,Tag:`Red`}),m(a.ComboBoxItem,{Content:`{x:Bind blueLabel, Mode=OneWay}`,Tag:`Blue`}),m(a.ComboBoxItem,{Content:`{x:Bind greenLabel, Mode=OneWay}`,Tag:`Green`})]),_:1}),m(a.Slider,{"x:Name":`openPaneLengthSlider`,Width:`196`,Margin:`0,12,0,0`,Header:`{x:Bind openPaneLengthLabel, Mode=OneWay}`,IsFocusEngagementEnabled:`False`,Maximum:`500`,Minimum:`128`,SnapsTo:`StepValues`,StepFrequency:`8`,Value:`256`}),m(a.Slider,{"x:Name":`compactPaneLengthSlider`,Width:`196`,Header:`{x:Bind compactPaneLengthLabel, Mode=OneWay}`,IsFocusEngagementEnabled:`False`,Maximum:`128`,Minimum:`24`,SnapsTo:`StepValues`,StepFrequency:`8`,Value:`48`})]),_:1})]),_:1})]),_:1})]),_:1})]),_:1})]),_:1})]),_:1})}var D=l(T,[[`render`,E],[`__scopeId`,`data-v-8f37536b`],[`__file`,`SplitViewPage.vue`]]);export{D as default};