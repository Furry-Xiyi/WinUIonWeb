import{Ci as e,Di as t,Ei as n,Ki as r,Li as i,O as a,Wt as o,_i as s,ai as c,bi as l,et as u,mi as d,o as f,pi as p,si as m,sr as h,t as g,x as _}from"./ScrollViewer-BPcrIWal.js";import{t as v}from"./Button-eZjdWz9i.js";import{t as y}from"./ControlExample-B9iJR5ik.js";import{t as b}from"./Frame-Czghd3S8.js";import{t as x}from"./ItemContainer-CscD9uxJ.js";import{t as S}from"./ItemsView-CiF-DAaK.js";import{t as C}from"./Page-Py1-8l6f.js";import{n as w,t as T}from"./SelectorBar-BjWYD5tC.js";import{t as E}from"./StackPanel-BQAa1FiS.js";import{t as D}from"./ToggleButton-BS9pSveu.js";import{t as O}from"./pageState-B4m4LgGs.js";import{s as k}from"./navigationTransitionInfo-urBlCpyK.js";import{n as A,t as j}from"./SamplePage2-tOwrdGa4.js";import{n as M,r as N,t as P}from"./SamplePage5-Gc4pghVx.js";var F=`--- header
A Basic SelectorBar
--- xaml
<SelectorBar x:Name="SelectorBar1">
    <SelectorBarItem x:Name="SelectorBarItemRecent" Text="Recent" Icon="Clock" />
    <SelectorBarItem x:Name="SelectorBarItemShared" Text="Shared" Icon="Share" />
    <SelectorBarItem x:Name="SelectorBarItemFavorites" Text="Favorites" Icon="Favorite" />
</SelectorBar>`,I=`--- header
SelectorBar with Frame Slide Transitions
--- xaml
<SelectorBar x:Name="SelectorBar2" SelectionChanged="SelectorBar2_SelectionChanged">
    <SelectorBarItem x:Name="SelectorBarItemPage1" Text="Page1" IsSelected="True" />
    <SelectorBarItem x:Name="SelectorBarItemPage2" Text="Page2" />
    <SelectorBarItem x:Name="SelectorBarItemPage3" Text="Page3" />
    <SelectorBarItem x:Name="SelectorBarItemPage4" Text="Page4" />
    <SelectorBarItem x:Name="SelectorBarItemPage5" Text="Page5" />
</SelectorBar>

<Frame x:Name="ContentFrame" IsNavigationStackEnabled="False" />
--- c#
private void SelectorBar2_SelectionChanged(SelectorBar sender, SelectorBarSelectionChangedEventArgs args)
        {
            SelectorBarItem selectedItem = sender.SelectedItem;
            int currentSelectedIndex = sender.Items.IndexOf(selectedItem);
            System.Type pageType;

            switch (currentSelectedIndex)
            {
                case 0:
                    pageType = typeof(SamplePage1);
                    break;
                case 1:
                    pageType = typeof(SamplePage2);
                    break;
                case 2:
                    pageType = typeof(SamplePage3);
                    break;
                case 3:
                    pageType = typeof(SamplePage4);
                    break;
                default:
                    pageType = typeof(SamplePage5);
                    break;
            }

            var slideNavigationTransitionEffect = currentSelectedIndex - previousSelectedIndex > 0 ? SlideNavigationTransitionEffect.FromRight : SlideNavigationTransitionEffect.FromLeft;

            ContentFrame.Navigate(pageType, null, new SlideNavigationTransitionInfo() { Effect = slideNavigationTransitionEffect });

            previousSelectedIndex = currentSelectedIndex;
        }`,L=`--- header
SelectorBar Displaying Different Collections Using ItemsView
--- xaml
<SelectorBar x:Name="SelectorBar3" SelectionChanged="SelectorBar3_SelectionChanged" >
    <SelectorBarItem x:Name="SelectorBarItemPink" Text="Pink" IsSelected="True" />
    <SelectorBarItem x:Name="SelectorBarItemPlum" Text="Plum" />
    <SelectorBarItem x:Name="SelectorBarItemPowderBlue" Text="PowderBlue" />
</SelectorBar>

<ItemsView x:Name="ItemsView3" ItemTemplate="{StaticResource ColorsTemplate}">
    <ItemsView.Layout>
        <StackLayout Orientation="Horizontal" />
    </ItemsView.Layout>
</ItemsView>
--- c#
private void SelectorBar3_SelectionChanged(SelectorBar sender, SelectorBarSelectionChangedEventArgs args)
{
    if (sender.SelectedItem == SelectorBarItemPink)
    {
        ItemsView3.ItemsSource = PinkColorCollection;
    }
    else if (sender.SelectedItem == SelectorBarItemPlum)
    {
        ItemsView3.ItemsSource = PlumColorCollection;
    }
    else
    {
        ItemsView3.ItemsSource = PowderBlueColorCollection;
    }
}
`,R=d({name:`SelectorBarPage`,__name:`SelectorBarPage`,setup(n,{expose:i}){i();let{t:o}=u(),d=s(`currentPage`,null),{isFavoriteState:p,pageTheme:m,toggleTheme:R,toggleFavorite:z}=O(d?.value||`selectorbar`),B=r({});t(h,B);let V=c(()=>({Title:o(`text.selectorbar`),Description:o(`text.selectorbar-description`),ToggleTheme:o(`gallery.page-header.toggle-theme`),Favorite:o(`gallery.page-header.favorite`),BasicHeader:o(`sample.selectorbar.basic`),FrameHeader:o(`sample.selectorbar.frame-slide-transitions`),CollectionsHeader:o(`sample.selectorbar.collections`),Recent:o(`text.recent`),Shared:o(`text.shared`),Favorites:o(`text.favorites`),Page1:o(`sample.selectorbar.page-1`),Page2:o(`sample.selectorbar.page-2`),Page3:o(`sample.selectorbar.page-3`),Page4:o(`sample.selectorbar.page-4`),Page5:o(`sample.selectorbar.page-5`),Pink:o(`sample.selectorbar.pink`),Plum:o(`sample.selectorbar.plum`),PowderBlue:o(`sample.selectorbar.powder-blue`)})),H=c(()=>p.value?``:``),U=Array.from({length:5},()=>`Pink`),W=Array.from({length:7},()=>`Plum`),G=Array.from({length:4},()=>`PowderBlue`),K=[A,j,N,M,P],q=0,J=0,Y=0,X=e=>{let t=e.Items.indexOf(e.SelectedItem);if(t<0)return;let n=K[t];if(!n)return;let r=t-q>0?`FromRight`:`FromLeft`,i=++J,a=()=>{i===J&&B.ContentFrame?.Navigate(n,null,k(r))&&(q=t)};B.ContentFrame?a():l(a)},Z=e=>{if(!e.SelectedItem)return;let t=e.SelectedItem,n=++Y,r=()=>{if(n!==Y)return;let e=B.ItemsView3;e&&(e.ItemsSource=t===B.SelectorBarItemPink?U:t===B.SelectorBarItemPlum?W:G)};B.ItemsView3?r():l(r)};e(()=>{let e=B.ContentFrame,t=B.SelectorBar2;t&&e&&!e.CurrentSourcePageType&&X(t);let n=B.SelectorBar3;n&&Z(n)});let Q=(e,t)=>e.match(RegExp(`(?:^|\\r?\\n)--- `+t+`\\r?\\n([\\s\\S]*?)(?=\\r?\\n--- |$)`))?.[1].trim()??``,$={t:o,currentPage:d,isFavoriteState:p,pageTheme:m,toggleTheme:R,toggleFavorite:z,namescope:B,Labels:V,FavoriteGlyph:H,PinkColorCollection:U,PlumColorCollection:W,PowderBlueColorCollection:G,SamplePages:K,get previousSelectedIndex(){return q},set previousSelectedIndex(e){q=e},get navigationRequest(){return J},set navigationRequest(e){J=e},get collectionRequest(){return Y},set collectionRequest(e){Y=e},SelectorBar2_SelectionChanged:X,SelectorBar3_SelectionChanged:Z,sampleSection:Q,BasicXaml:Q(F,`xaml`),FrameXaml:Q(I,`xaml`),FrameCSharp:Q(I,`c#`),CollectionsXaml:Q(L,`xaml`),CollectionsCSharp:Q(L,`c#`),Button:v,ControlExample:y,Frame:b,ItemContainer:x,ItemsView:S,Page:C,ScrollViewer:g,SelectorBar:T,SelectorBarItem:w,StackPanel:E,TextBlock:f,ToggleButton:D,get DataTemplate(){return _},get StackLayout(){return a}};return Object.defineProperty($,"__isScriptSetup",{enumerable:!1,value:!0}),$}});function z(e,t,r,a,o,s){return n(),m(a.Page,null,{default:i(()=>[p(a.Page.Resources,null,{default:i(()=>[p(a.DataTemplate,{"x:Key":`ColorsTemplate`,"x:DataType":`media:SolidColorBrush`},{default:i(()=>[p(a.ItemContainer,{Width:`112`,Height:`82`,Margin:`4`,Background:`{x:Bind}`})]),_:1})]),_:1}),p(a.ScrollViewer,{class:`gallery-page-scroll`,VerticalScrollBarVisibility:`Auto`,VerticalScrollMode:`Auto`},{default:i(()=>[p(a.StackPanel,{class:`gallery-item-page`},{default:i(()=>[p(a.StackPanel,{class:`page-heading`},{default:i(()=>[p(a.TextBlock,{class:`page-header`,Text:`{x:Bind Labels.Title, Mode=OneWay}`}),p(a.TextBlock,{class:`page-description`,Text:`{x:Bind Labels.Description, Mode=OneWay}`,TextWrapping:`WrapWholeWords`}),p(a.StackPanel,{class:`page-header-actions`,Orientation:`Horizontal`},{default:i(()=>[p(a.Button,{class:`header-action`,"AutomationProperties.Name":`{x:Bind Labels.ToggleTheme, Mode=OneWay}`,"ToolTipService.ToolTip":`{x:Bind Labels.ToggleTheme, Mode=OneWay}`,Click:`toggleTheme`},{default:i(()=>[p(a.TextBlock,{class:`icon`,Text:``,FontFamily:`{ThemeResource SymbolThemeFontFamily}`})]),_:1}),p(a.ToggleButton,{class:`header-action`,"AutomationProperties.Name":`{x:Bind Labels.Favorite, Mode=OneWay}`,"ToolTipService.ToolTip":`{x:Bind Labels.Favorite, Mode=OneWay}`,IsChecked:`{x:Bind isFavoriteState, Mode=OneWay}`,Click:`toggleFavorite`},{default:i(()=>[p(a.TextBlock,{class:`icon`,Text:`{x:Bind FavoriteGlyph, Mode=OneWay}`,FontFamily:`{ThemeResource SymbolThemeFontFamily}`})]),_:1})]),_:1})]),_:1}),p(a.StackPanel,{class:`gallery-page-content`},{default:i(()=>[p(a.ControlExample,{"x:Name":`Example1`,SampleDefinition:`SelectorBar\\BasicSelectorbar.txt`,HeaderText:`{x:Bind Labels.BasicHeader, Mode=OneWay}`,Theme:`{x:Bind pageTheme, Mode=OneWay}`,Xaml:`{x:Bind BasicXaml, Mode=OneWay}`},{default:i(()=>[p(a.ControlExample.Example,null,{default:i(()=>[p(a.SelectorBar,{"x:Name":`SelectorBar1`},{default:i(()=>[p(a.SelectorBarItem,{"x:Name":`SelectorBarItemRecent`,Icon:`Clock`,Text:`{x:Bind Labels.Recent, Mode=OneWay}`}),p(a.SelectorBarItem,{"x:Name":`SelectorBarItemShared`,Icon:`Share`,Text:`{x:Bind Labels.Shared, Mode=OneWay}`}),p(a.SelectorBarItem,{"x:Name":`SelectorBarItemFavorites`,Icon:`Favorite`,Text:`{x:Bind Labels.Favorites, Mode=OneWay}`})]),_:1})]),_:1}),p(a.ControlExample.Output),p(a.ControlExample.Options)]),_:1}),p(a.ControlExample,{"x:Name":`Example2`,SampleDefinition:`SelectorBar\\SelectorbarFrameSlideTransitions.txt`,HeaderText:`{x:Bind Labels.FrameHeader, Mode=OneWay}`,Theme:`{x:Bind pageTheme, Mode=OneWay}`,Xaml:`{x:Bind FrameXaml, Mode=OneWay}`,CSharp:`{x:Bind FrameCSharp, Mode=OneWay}`},{default:i(()=>[p(a.ControlExample.Example,null,{default:i(()=>[p(a.StackPanel,{class:`selectorbar-sample-stack`},{default:i(()=>[p(a.SelectorBar,{"x:Name":`SelectorBar2`,SelectionChanged:`SelectorBar2_SelectionChanged`},{default:i(()=>[p(a.SelectorBarItem,{"x:Name":`SelectorBarItemPage1`,IsSelected:`True`,Text:`{x:Bind Labels.Page1, Mode=OneWay}`}),p(a.SelectorBarItem,{"x:Name":`SelectorBarItemPage2`,Text:`{x:Bind Labels.Page2, Mode=OneWay}`}),p(a.SelectorBarItem,{"x:Name":`SelectorBarItemPage3`,Text:`{x:Bind Labels.Page3, Mode=OneWay}`}),p(a.SelectorBarItem,{"x:Name":`SelectorBarItemPage4`,Text:`{x:Bind Labels.Page4, Mode=OneWay}`}),p(a.SelectorBarItem,{"x:Name":`SelectorBarItemPage5`,Text:`{x:Bind Labels.Page5, Mode=OneWay}`})]),_:1}),p(a.Frame,{"x:Name":`ContentFrame`,class:`selectorbar-content-frame`,IsNavigationStackEnabled:`False`})]),_:1})]),_:1}),p(a.ControlExample.Output),p(a.ControlExample.Options)]),_:1}),p(a.ControlExample,{"x:Name":`Example3`,SampleDefinition:`SelectorBar\\SelectorbarDisplayingDifferentCollections.txt`,HeaderText:`{x:Bind Labels.CollectionsHeader, Mode=OneWay}`,Theme:`{x:Bind pageTheme, Mode=OneWay}`,Xaml:`{x:Bind CollectionsXaml, Mode=OneWay}`,CSharp:`{x:Bind CollectionsCSharp, Mode=OneWay}`},{default:i(()=>[p(a.ControlExample.Example,null,{default:i(()=>[p(a.StackPanel,{class:`selectorbar-sample-stack`},{default:i(()=>[p(a.SelectorBar,{"x:Name":`SelectorBar3`,SelectionChanged:`SelectorBar3_SelectionChanged`},{default:i(()=>[p(a.SelectorBarItem,{"x:Name":`SelectorBarItemPink`,IsSelected:`True`,Text:`{x:Bind Labels.Pink, Mode=OneWay}`}),p(a.SelectorBarItem,{"x:Name":`SelectorBarItemPlum`,Text:`{x:Bind Labels.Plum, Mode=OneWay}`}),p(a.SelectorBarItem,{"x:Name":`SelectorBarItemPowderBlue`,Text:`{x:Bind Labels.PowderBlue, Mode=OneWay}`})]),_:1}),p(a.ItemsView,{"x:Name":`ItemsView3`,class:`selectorbar-colors-view`,ItemTemplate:`{StaticResource ColorsTemplate}`},{default:i(()=>[p(a.ItemsView.Layout,null,{default:i(()=>[p(a.StackLayout,{Orientation:`Horizontal`})]),_:1})]),_:1})]),_:1})]),_:1}),p(a.ControlExample.Output),p(a.ControlExample.Options)]),_:1})]),_:1})]),_:1})]),_:1})]),_:1})}var B=o(R,[[`render`,z],[`__scopeId`,`data-v-d3479e82`],[`__file`,`SelectorBarPage.vue`]]);export{B as default};