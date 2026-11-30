import{Ei as e,Gi as t,Li as n,Lt as r,Nt as i,Wt as a,_i as o,a as s,ai as c,et as l,mi as u,o as d,pi as f,si as p,t as m,xi as ee}from"./ScrollViewer-BPcrIWal.js";import{t as te}from"./Button-eZjdWz9i.js";import{t as ne}from"./ControlExample-B9iJR5ik.js";import{t as h}from"./ListView-sF9k08W_.js";import{t as g}from"./Page-Py1-8l6f.js";import{n as _,t as v}from"./RefreshContainer-oROQj88S.js";import{o as y}from"./ItemsView-CiF-DAaK.js";import{t as b}from"./StackPanel-BQAa1FiS.js";import{t as x}from"./ToggleButton-BS9pSveu.js";import{t as S}from"./pageState-B4m4LgGs.js";var C=`--- header
Basic PullToRefresh
--- xaml
<RefreshContainer x:Name="rc" RefreshRequested="rc_RefreshRequested">
    <ListView x:Name="lv" Width="300" Height="300" BorderThickness="1" BorderBrush="Black"/>
</RefreshContainer>
--- c#
ObservableCollection<string> items = new ObservableCollection<string>();
listview.ItemsSource = items;

private void rc_RefreshRequested(RefreshContainer sender, RefreshRequestedEventArgs args)
{
    //Do some work to show new Content! Once the work is done, call RefreshCompletionDeferral.Complete()
    this.RefreshCompletionDeferral = args.GetDeferral();
    this.DoWork();
}

private void WorkCompleted()
{
    items.Insert(0, "NewControl");
    if (this.RefreshCompletionDeferral != null)
    {
        this.RefreshCompletionDeferral.Complete();
        this.RefreshCompletionDeferral.Dispose();
        this.RefreshCompletionDeferral = null;
    }
}`,w=`--- header
Custom Icon PullToRefresh
--- xaml
<RefreshContainer x:Name="rc" RefreshRequested="rc_RefreshRequested">
    <RefreshContainer.Visualizer>
        <RefreshVisualizer>
            <RefreshVisualizer.Content>
                <SymbolIcon Symbol="AddFriend"/>
            </RefreshVisualizer.Content>
        </RefreshVisualizer>
    </RefreshContainer.Visualizer>
    <ListView x:Name="lv" Width="300" Height="300" BorderThickness="1" BorderBrush="Black"/>
</RefreshContainer>
--- c#
ObservableCollection<string> items = new ObservableCollection<string>();
listview.ItemsSource = items;

private void rc_RefreshRequested(RefreshContainer sender, RefreshRequestedEventArgs args)
{
    //Do some work to show new Content! Once the work is done, call RefreshCompletionDeferral.Complete()
    this.RefreshCompletionDeferral = args.GetDeferral();
    this.DoWork();
}

private void WorkCompleted()
{
    items.Insert(0, "NewControl");
    if (this.RefreshCompletionDeferral != null)
    {
        this.RefreshCompletionDeferral.Complete();
        this.RefreshCompletionDeferral.Dispose();
        this.RefreshCompletionDeferral = null;
    }
}
`,T=u({__name:`PullToRefreshPage`,setup(e,{expose:n}){n();let{t:a}=l(),u=o(`currentPage`,null),{isFavoriteState:f,pageTheme:p,toggleTheme:T,toggleFavorite:E}=S(u?.value||`pulltorefresh`),D=c(()=>a(`text.pulltorefresh`)),re=c(()=>a(`text.a-container-that-allows-users-to-refresh-content`)),O=c(()=>a(`sample.pulltorefresh.basic`)),k=c(()=>a(`sample.pulltorefresh.custom-icon`)),A=c(()=>a(`gallery.page-header.toggle-theme`)),j=c(()=>a(`gallery.page-header.favorite`)),M=c(()=>f.value?``:``),N=c(()=>a(`sample.pulltorefresh.gesture-description`)),P=c(()=>a(`sample.pulltorefresh.request-refresh`)),F=[`acrylicbrush`,`colorpicker`,`navigationview`,`parallaxview`,`personpicture`,`pulltorefreshpage`,`ratingscontrol`,`revealbrush`,`treeview`],I=[`mike`,`ben`,`barbra`,`claire`,`justin`,`shawn`,`drew`,`lili`],L=t(F.map(e=>a(`sample.pulltorefresh.control.${e}`))),R=t(I.map(e=>a(`sample.pulltorefresh.friend.${e}`))),z=t(0),B=t(0),V=t(!1),H=t(!1),U=t(`Idle`),W=c(()=>!V.value),G=c(()=>!H.value),K=c(()=>a(`sample.pulltorefresh.refresh-count`,{count:z.value})),q=c(()=>a(`sample.pulltorefresh.sync-count`,{count:B.value})),J=c(()=>a(V.value?`sample.pulltorefresh.refreshing`:`sample.pulltorefresh.ready`)),Y=c(()=>a(H.value?`sample.pulltorefresh.refreshing`:`sample.pulltorefresh.ready`)),ie=c(()=>a(`sample.pulltorefresh.state-value`,{state:a(`sample.pulltorefresh.state.${U.value.toLowerCase()}`)})),X=new Map,Z=(e,t,n,r,i,o)=>{let s=e.GetDeferral();r.value=!0;let c=window.setTimeout(()=>{X.delete(c);try{t.value.unshift(a(i,{count:n.value})),n.value+=1}finally{r.value=!1,s.Complete()}},o);X.set(c,s)},ae=(e,t)=>Z(t,L,z,V,`sample.pulltorefresh.new-control`,500),oe=(e,t)=>Z(t,R,B,H,`sample.pulltorefresh.new-friend`,800),se=(e,t)=>{U.value=t.NewState};ee(()=>{for(let[e,t]of X)window.clearTimeout(e),t.Complete();X.clear()});let Q=(e,t)=>e.split(`--- ${t}`)[1]?.split(/\r?\n--- /)[0]?.trim()??``,$={t:a,currentPage:u,isFavoriteState:f,pageTheme:p,toggleTheme:T,toggleFavorite:E,pageTitle:D,pageDescription:re,basicHeader:O,customHeader:k,themeButtonLabel:A,favoriteButtonLabel:j,favoriteGlyph:M,gestureDescription:N,refreshButtonLabel:P,controlKeys:F,friendKeys:I,items1:L,items2:R,completed1:z,completed2:B,refreshing1:V,refreshing2:H,visualizerState:U,canRefreshBasic:W,canRefreshCustom:G,refreshCountText:K,syncCountText:q,basicStatus:J,customStatus:Y,visualizerStateText:ie,pending:X,runRefresh:Z,rc_RefreshRequested:ae,rc2_RefreshRequested:oe,rv2_RefreshStateChanged:se,sourcePart:Q,basicXaml:Q(C,`xaml`),basicCSharp:Q(C,`c#`),customXaml:Q(w,`xaml`),customCSharp:Q(w,`c#`),Button:te,ControlExample:ne,FontIcon:s,Grid:r,ListView:h,Page:g,RefreshContainer:v,RefreshVisualizer:_,RowDefinition:y,ScrollViewer:m,StackPanel:b,SymbolIcon:i,TextBlock:d,ToggleButton:x};return Object.defineProperty($,"__isScriptSetup",{enumerable:!1,value:!0}),$}});function E(t,r,i,a,o,s){return e(),p(a.Page,null,{default:n(()=>[f(a.ScrollViewer,{class:`gallery-page-scroll`,VerticalScrollBarVisibility:`Auto`,VerticalScrollMode:`Auto`},{default:n(()=>[f(a.StackPanel,{class:`gallery-item-page`},{default:n(()=>[f(a.StackPanel,{class:`page-heading`},{default:n(()=>[f(a.TextBlock,{class:`page-header`,Text:`{x:Bind pageTitle, Mode=OneWay}`}),f(a.TextBlock,{class:`page-description`,Text:`{x:Bind pageDescription, Mode=OneWay}`,TextWrapping:`WrapWholeWords`}),f(a.StackPanel,{class:`page-header-actions`,Orientation:`Horizontal`},{default:n(()=>[f(a.Button,{class:`header-action`,Click:`toggleTheme`,"AutomationProperties.Name":`{x:Bind themeButtonLabel, Mode=OneWay}`},{default:n(()=>[f(a.FontIcon,{Glyph:``})]),_:1}),f(a.ToggleButton,{class:`header-action`,IsChecked:`{x:Bind isFavoriteState, Mode=TwoWay}`,Click:`toggleFavorite`,"AutomationProperties.Name":`{x:Bind favoriteButtonLabel, Mode=OneWay}`},{default:n(()=>[f(a.FontIcon,{Glyph:`{x:Bind favoriteGlyph, Mode=OneWay}`})]),_:1})]),_:1})]),_:1}),f(a.StackPanel,{class:`gallery-page-content`},{default:n(()=>[f(a.ControlExample,{"x:Name":`Example1`,HeaderText:`{x:Bind basicHeader, Mode=OneWay}`,Theme:`{x:Bind pageTheme, Mode=OneWay}`,Xaml:`{x:Bind basicXaml}`,CSharp:`{x:Bind basicCSharp}`},{default:n(()=>[f(a.ControlExample.Example,null,{default:n(()=>[f(a.Grid,null,{default:n(()=>[f(a.RefreshContainer,{"x:Name":`rc`,HorizontalAlignment:`Center`,VerticalAlignment:`Center`,RefreshRequested:`rc_RefreshRequested`},{default:n(()=>[f(a.ListView,{"x:Name":`lv`,Height:`200`,MinWidth:`200`,ItemsSource:`{x:Bind items1, Mode=OneWay}`,BorderBrush:`{ThemeResource TextControlBorderBrush}`,BorderThickness:`1`})]),_:1})]),_:1})]),_:1}),f(a.ControlExample.Output,null,{default:n(()=>[f(a.StackPanel,{Spacing:`8`},{default:n(()=>[f(a.TextBlock,{Text:`{x:Bind basicStatus, Mode=OneWay}`,TextWrapping:`WrapWholeWords`}),f(a.TextBlock,{Text:`{x:Bind refreshCountText, Mode=OneWay}`,TextWrapping:`WrapWholeWords`})]),_:1})]),_:1}),f(a.ControlExample.Options,null,{default:n(()=>[f(a.StackPanel,{Spacing:`12`},{default:n(()=>[f(a.TextBlock,{Text:`{x:Bind gestureDescription, Mode=OneWay}`,TextWrapping:`WrapWholeWords`}),f(a.Button,{Content:`{x:Bind refreshButtonLabel, Mode=OneWay}`,Click:`rc.RequestRefresh`,IsEnabled:`{x:Bind canRefreshBasic, Mode=OneWay}`})]),_:1})]),_:1})]),_:1}),f(a.ControlExample,{"x:Name":`Example2`,HeaderText:`{x:Bind customHeader, Mode=OneWay}`,Theme:`{x:Bind pageTheme, Mode=OneWay}`,Xaml:`{x:Bind customXaml}`,CSharp:`{x:Bind customCSharp}`},{default:n(()=>[f(a.ControlExample.Example,null,{default:n(()=>[f(a.Grid,{"x:Name":`Ex2Grid`},{default:n(()=>[f(a.Grid.RowDefinitions,null,{default:n(()=>[f(a.RowDefinition,{Height:`Auto`}),f(a.RowDefinition)]),_:1}),f(a.RefreshContainer,{"x:Name":`rc2`,"Grid.Row":`1`,RefreshRequested:`rc2_RefreshRequested`},{default:n(()=>[f(a.RefreshContainer.Visualizer,null,{default:n(()=>[f(a.RefreshVisualizer,{"x:Name":`rv2`,RefreshStateChanged:`rv2_RefreshStateChanged`},{default:n(()=>[f(a.RefreshVisualizer.Content,null,{default:n(()=>[f(a.SymbolIcon,{Symbol:`AddFriend`})]),_:1})]),_:1})]),_:1}),f(a.ListView,{"x:Name":`lv2`,"Grid.Row":`1`,Width:`200`,Height:`200`,HorizontalAlignment:`Center`,ItemsSource:`{x:Bind items2, Mode=OneWay}`,BorderBrush:`{ThemeResource TextControlBorderBrush}`,BorderThickness:`1`})]),_:1})]),_:1})]),_:1}),f(a.ControlExample.Output,null,{default:n(()=>[f(a.StackPanel,{Spacing:`8`},{default:n(()=>[f(a.TextBlock,{Text:`{x:Bind customStatus, Mode=OneWay}`,TextWrapping:`WrapWholeWords`}),f(a.TextBlock,{Text:`{x:Bind syncCountText, Mode=OneWay}`,TextWrapping:`WrapWholeWords`}),f(a.TextBlock,{Text:`{x:Bind visualizerStateText, Mode=OneWay}`,TextWrapping:`WrapWholeWords`})]),_:1})]),_:1}),f(a.ControlExample.Options,null,{default:n(()=>[f(a.StackPanel,{Spacing:`12`},{default:n(()=>[f(a.TextBlock,{Text:`{x:Bind gestureDescription, Mode=OneWay}`,TextWrapping:`WrapWholeWords`}),f(a.Button,{Content:`{x:Bind refreshButtonLabel, Mode=OneWay}`,Click:`rc2.RequestRefresh`,IsEnabled:`{x:Bind canRefreshCustom, Mode=OneWay}`})]),_:1})]),_:1})]),_:1})]),_:1})]),_:1})]),_:1})]),_:1})}var D=a(T,[[`render`,E],[`__scopeId`,`data-v-8d5e77cc`],[`__file`,`PullToRefreshPage.vue`]]);export{D as default};