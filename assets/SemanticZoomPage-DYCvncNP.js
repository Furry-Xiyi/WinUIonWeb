import{Ei as e,Li as t,Wt as n,_i as r,a as i,ai as a,et as o,l as s,mi as c,o as l,pi as u,si as d,t as f,x as p}from"./ScrollViewer-BPcrIWal.js";import{t as m}from"./Button-eZjdWz9i.js";import{t as h}from"./CollectionViewSource-Cg2IWSik.js";import{t as g}from"./ControlExample-B9iJR5ik.js";import{t as _}from"./GridView-Be1YOAgJ.js";import{t as v}from"./ListView-sF9k08W_.js";import{t as y}from"./Page-Py1-8l6f.js";import{t as b}from"./SemanticZoom-DXNQnRy7.js";import{t as x}from"./StackPanel-BQAa1FiS.js";import{t as S}from"./ToggleButton-BS9pSveu.js";import{t as C}from"./pageState-B4m4LgGs.js";import{t as w}from"./ControlInfoGroups-DCQADezn.js";var T=`// Copyright (c) Microsoft Corporation. All rights reserved.
// Licensed under the MIT License.

using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Navigation;
using System.Collections.Generic;
using WinUIGallery.Helpers;
using WinUIGallery.Models;

namespace WinUIGallery.ControlPages;

public sealed partial class SemanticZoomPage : Page
{
    private IEnumerable<ControlInfoDataGroup>? _groups;

    public SemanticZoomPage()
    {
        this.InitializeComponent();
    }

    public IEnumerable<ControlInfoDataGroup>? Groups
    {
        get { return this._groups; }
    }

    protected override void OnNavigatedTo(NavigationEventArgs e)
    {
        base.OnNavigatedTo(e);

        _groups = ControlInfoDataSource.Instance.Groups;
    }

    private void List_GotFocus(object sender, RoutedEventArgs e)
    {
        Control1.StartBringIntoView();
    }
}
`,E=c({__name:`SemanticZoomPage`,setup(e,{expose:t}){t();let{t:n}=o(),c=r(`currentPage`),{pageTheme:u,isFavoriteState:d,toggleTheme:E,toggleFavorite:D}=C(c?.value||`semanticzoom`),O={t:n,currentPage:c,pageTheme:u,isFavoriteState:d,toggleTheme:E,toggleFavorite:D,pageTitle:a(()=>n(`text.semanticzoom`)),pageDescription:a(()=>n(`text.semanticzoom-description`)),sampleHeader:a(()=>n(`sample.semanticzoom.simple`)),themeLabel:a(()=>n(`gallery.page-header.toggle-theme`)),favoriteLabel:a(()=>n(`gallery.page-header.favorite`)),favoriteGlyph:a(()=>d.value?``:``),Groups:a(()=>w.map(e=>({UniqueId:e.UniqueId,Title:n(e.TitleKey),Items:e.Items.map(e=>({UniqueId:e.UniqueId,Title:n(e.TitleKey),Subtitle:n(e.SubtitleKey)}))}))),sampleXaml:`--- header
A simple SemanticZoom
--- xaml
<SemanticZoom Height="500">
    <SemanticZoom.ZoomedInView>
        <GridView ItemsSource="{x:Bind cvsGroups.View}" SelectionMode="None"
                  ItemTemplate="{StaticResource ZoomedInTemplate}">
            <GridView.GroupStyle>
                <GroupStyle HeaderTemplate="{StaticResource ZoomedInGroupHeaderTemplate}" />
            </GridView.GroupStyle>
        </GridView>
    </SemanticZoom.ZoomedInView>

    <SemanticZoom.ZoomedOutView>
        <ListView ItemsSource="{x:Bind cvsGroups.View.CollectionGroups}" HorizontalAlignment="Stretch"
                  SelectionMode="None" ItemTemplate="{StaticResource ZoomedOutTemplate}" />
    </SemanticZoom.ZoomedOutView>
</SemanticZoom>`.split(`--- xaml`)[1]?.trim()??``,sampleCSharp:T,List_GotFocus:e=>e?.SemanticZoomOwner?.StartBringIntoView?.(),Button:m,get CollectionViewSource(){return h},ControlExample:g,FontIcon:i,GridView:_,ListView:v,Page:y,ScrollViewer:f,SemanticZoom:b,StackPanel:x,TextBlock:l,ToggleButton:S,get GroupStyle(){return s},get DataTemplate(){return p}};return Object.defineProperty(O,"__isScriptSetup",{enumerable:!1,value:!0}),O}});function D(n,r,i,a,o,s){return e(),d(a.Page,null,{default:t(()=>[u(a.Page.Resources,null,{default:t(()=>[u(a.CollectionViewSource,{"x:Name":`cvsGroups`,IsSourceGrouped:`True`,ItemsPath:`Items`,Source:`{x:Bind Groups, Mode=OneWay}`}),u(a.DataTemplate,{"x:Key":`ZoomedInTemplate`,"x:DataType":`models:ControlInfoDataItem`},{default:t(()=>[u(a.StackPanel,{MinWidth:`200`,Margin:`12,6,12,6`},{default:t(()=>[u(a.TextBlock,{Style:`{StaticResource BaseTextBlockStyle}`,Text:`{x:Bind Title}`}),u(a.TextBlock,{Width:`300`,HorizontalAlignment:`Left`,Style:`{StaticResource BodyTextBlockStyle}`,Text:`{x:Bind Subtitle}`,TextWrapping:`Wrap`})]),_:1})]),_:1}),u(a.DataTemplate,{"x:Key":`ZoomedInGroupHeaderTemplate`,"x:DataType":`models:ControlInfoDataGroup`},{default:t(()=>[u(a.TextBlock,{Foreground:`{ThemeResource ApplicationForegroundThemeBrush}`,Style:`{StaticResource SubtitleTextBlockStyle}`,Text:`{x:Bind Title}`})]),_:1}),u(a.DataTemplate,{"x:Key":`ZoomedOutTemplate`,"x:DataType":`wuxdata:ICollectionViewGroup`},{default:t(()=>[u(a.TextBlock,{Style:`{StaticResource SubtitleTextBlockStyle}`,Text:`{x:Bind ((models:ControlInfoDataGroup)Group).Title}`,TextWrapping:`Wrap`})]),_:1})]),_:1}),u(a.ScrollViewer,{class:`gallery-page-scroll`,VerticalScrollBarVisibility:`Auto`,VerticalScrollMode:`Auto`},{default:t(()=>[u(a.StackPanel,{class:`gallery-item-page`},{default:t(()=>[u(a.StackPanel,{class:`page-heading`},{default:t(()=>[u(a.TextBlock,{class:`page-header`,Text:`{x:Bind pageTitle, Mode=OneWay}`}),u(a.TextBlock,{class:`page-description`,Text:`{x:Bind pageDescription, Mode=OneWay}`,TextWrapping:`WrapWholeWords`}),u(a.StackPanel,{class:`page-header-actions`,Orientation:`Horizontal`},{default:t(()=>[u(a.Button,{class:`header-action`,Click:`toggleTheme`,"AutomationProperties.Name":`{x:Bind themeLabel, Mode=OneWay}`},{default:t(()=>[u(a.FontIcon,{Glyph:``})]),_:1}),u(a.ToggleButton,{class:`header-action`,IsChecked:`{x:Bind isFavoriteState, Mode=TwoWay}`,Click:`toggleFavorite`,"AutomationProperties.Name":`{x:Bind favoriteLabel, Mode=OneWay}`},{default:t(()=>[u(a.FontIcon,{Glyph:`{x:Bind favoriteGlyph, Mode=OneWay}`})]),_:1})]),_:1})]),_:1}),u(a.StackPanel,{class:`gallery-page-content`},{default:t(()=>[u(a.ControlExample,{"x:Name":`Example1`,HeaderText:`{x:Bind sampleHeader, Mode=OneWay}`,Theme:`{x:Bind pageTheme, Mode=OneWay}`,Xaml:`{x:Bind sampleXaml}`,CSharp:`{x:Bind sampleCSharp}`},{default:t(()=>[u(a.ControlExample.Example,null,{default:t(()=>[u(a.SemanticZoom,{"x:Name":`Control1`,Height:`500`},{default:t(()=>[u(a.SemanticZoom.ZoomedInView,null,{default:t(()=>[u(a.GridView,{GotFocus:`List_GotFocus`,ItemTemplate:`{StaticResource ZoomedInTemplate}`,ItemsSource:`{x:Bind cvsGroups.View, Mode=OneWay}`,"ScrollViewer.IsHorizontalScrollChainingEnabled":`False`,SelectionMode:`None`},{default:t(()=>[u(a.GridView.GroupStyle,null,{default:t(()=>[u(a.GroupStyle,{HeaderTemplate:`{StaticResource ZoomedInGroupHeaderTemplate}`})]),_:1})]),_:1})]),_:1}),u(a.SemanticZoom.ZoomedOutView,null,{default:t(()=>[u(a.ListView,{GotFocus:`List_GotFocus`,ItemTemplate:`{StaticResource ZoomedOutTemplate}`,ItemsSource:`{x:Bind cvsGroups.View.CollectionGroups, Mode=OneWay}`,SelectionMode:`None`})]),_:1})]),_:1})]),_:1}),u(a.ControlExample.Output),u(a.ControlExample.Options)]),_:1})]),_:1})]),_:1})]),_:1})]),_:1})}var O=n(E,[[`render`,D],[`__scopeId`,`data-v-00522a5c`],[`__file`,`SemanticZoomPage.vue`]]);export{O as default};