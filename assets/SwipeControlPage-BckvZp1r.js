import{Ai as e,Di as t,Ei as n,Gi as r,Ki as i,Li as a,Pi as o,Wt as s,_i as c,a as l,ai as u,et as d,mi as f,o as p,pi as m,qi as h,si as g,sr as _,t as v}from"./ScrollViewer-BPcrIWal.js";import{n as y}from"./ContentPresenter-pfOSEoMS.js";import{t as b}from"./Button-eZjdWz9i.js";import{t as x}from"./ControlExample-B9iJR5ik.js";import{t as S}from"./ListView-sF9k08W_.js";import{t as C}from"./Page-Py1-8l6f.js";import{t as ee}from"./StackPanel-BQAa1FiS.js";import{t as te}from"./SwipeControl-D4ZWKr2Q.js";import{t as ne}from"./ToggleButton-BS9pSveu.js";import{t as re}from"./pageState-B4m4LgGs.js";var ie=`--- header
Swipe right to reveal actions
--- xaml
<Border>
    <Border.Resources>
        <FontIconSource x:Key="AcceptIcon" Glyph="&#xE8FB;"/>
        <FontIconSource x:Key="FlagIcon" Glyph="&#xE7C1;"/>

        <SwipeItems x:Key="left" Mode="Reveal">
            <SwipeItem Text="Accept" IconSource="{StaticResource AcceptIcon}" Invoked="Accept_ItemInvoked"/>
            <SwipeItem Text="Flag" IconSource="{StaticResource FlagIcon}" Invoked="Flag_ItemInvoked"/>
        </SwipeItems>
    </Border.Resources>
    <SwipeControl BorderThickness="1"
        LeftItems="{StaticResource left}" BorderBrush="{ThemeResource ButtonBackground}"
        Width="300" Margin="12" Height="68">
            <TextBlock Text="Swipe Right" Margin="12"
                       HorizontalAlignment="Center" VerticalAlignment="Center"/>
    </SwipeControl>
</Border>
`,ae=`--- header
Swipe left to invoke an execute
--- xaml
<Border>
    <Border.Resources>
        <FontIconSource x:Key="ArchiveIcon" Glyph="&#xE7B8;"/>
        <SwipeItems x:Key="right" Mode="Execute">
            <SwipeItem Text="Archive" IconSource="{StaticResource ArchiveIcon}"
                       BehaviorOnInvoked="Close" Invoked="DeleteOne_ItemInvoked"/>
        </SwipeItems>
    </Border.Resources>
    <SwipeControl BorderThickness="1" BorderBrush="{ThemeResource ButtonBackground}"
        RightItems="{StaticResource right}"
        Width="300" Margin="12" Height="68">
        <TextBlock Text="Swipe Left" Margin="12"
                   HorizontalAlignment="Center" VerticalAlignment="Center"/>
    </SwipeControl>
</Border>
`,oe=`--- header
Custom Swipe in a ListView
--- xaml
<ListView x:Name="lv" Width="400" Height="300" Margin="12">
    <ListView.Resources>
        <FontIconSource x:Key="ReplyAllIcon" Glyph="&#xE8C2;"/>
        <FontIconSource x:Key="ReadIcon" Glyph="&#xE8C3;"/>
        <FontIconSource x:Key="DeleteIcon" Glyph="&#xE74D;"/>

        <SwipeItems x:Key="left" Mode="Reveal">
            <SwipeItem Text="Reply All" IconSource="{StaticResource ReplyAllIcon}"
                       Background="#FF3e6fa7" Foreground="White"/>
            <SwipeItem Text="Open" IconSource="{StaticResource ReadIcon}"
                       Background="#FFff9501" Foreground="White"/>
        </SwipeItems>
        <SwipeItems x:Key="right" Mode="Execute">
            <SwipeItem Text="Delete" IconSource="{StaticResource DeleteIcon}"
                       Background="#FFF4B183" Invoked="DeleteItem_ItemInvoked"/>
        </SwipeItems>
    </ListView.Resources>

    <ListView.ItemTemplate>
        <DataTemplate>
            <SwipeControl BorderThickness="0,1,0,0" BorderBrush="{ThemeResource ButtonBackground}" Height="68"
                       Width="800" MinWidth="200" LeftItems="{StaticResource left}"
                          RightItems="{StaticResource right}">
                <TextBlock Text="{Binding}" FontSize="24" Margin="12"
                           HorizontalAlignment="Stretch" VerticalAlignment="Center"/>
            </SwipeControl>
        </DataTemplate>
    </ListView.ItemTemplate>
</ListView>
`,w=`--- header
Gradient Background
--- xaml
<Border>
    <Border.Resources>
        <FontIconSource x:Key="LockIcon" Glyph="&#xE72E;"/>
        <LinearGradientBrush x:Key="PurpleGradient" StartPoint="0,0.5" EndPoint="1,0.5">
            <GradientStop Color="#ff8990f9" Offset="0.0"/>
            <GradientStop Color="#ff5b66fb" Offset="0.5"/>
            <GradientStop Color="#ff5c1df4" Offset="1.0"/>
        </LinearGradientBrush>
        <SwipeItems x:Key="right" Mode="Execute">
            <SwipeItem Text="Lock" Background="{StaticResource PurpleGradient}"
                       BehaviorOnInvoked="Close" IconSource="{StaticResource LockIcon}"/>
        </SwipeItems>
    </Border.Resources>
    <SwipeControl BorderThickness="1" BorderBrush="{ThemeResource ButtonBackground}"
        RightItems="{StaticResource right}"
        Width="500" Margin="12" Height="68">
        <TextBlock Text="Swipe Left" Margin="12"
                   HorizontalAlignment="Center" VerticalAlignment="Center"/>
    </SwipeControl>
</Border>
`,T=`--- header
Custom icons
--- xaml
<Border>
    <Border.Resources>
        <SwipeItems x:Key="left" Mode="Reveal">
            <SwipeItem Text="Coffee">
                <SwipeItem.IconSource>
                    <BitmapIconSource UriSource="ms-appx:///Assets/SampleMedia/CoffeeCup.png"/>
                </SwipeItem.IconSource>
            </SwipeItem>
        </SwipeItems>
    </Border.Resources>
    <SwipeControl BorderThickness="1"
        LeftItems="{StaticResource left}" BorderBrush="{ThemeResource ButtonBackground}"
        Width="300" Margin="12" Height="68">
            <TextBlock Text="Swipe Right" Margin="12"
                       HorizontalAlignment="Center" VerticalAlignment="Center"/>
    </SwipeControl>
</Border>
`,E=f({__name:`SwipeControlPage`,setup(e,{expose:n}){n();let{t:a}=d(),s=c(`currentPage`),{isFavoriteState:f,pageTheme:m,toggleTheme:g,toggleFavorite:E}=re(s?.value||`swipecontrol`);t(_,i({}));let D=u(()=>({PageTitle:a(`text.swipecontrol`),Description:a(`text.swipecontrol-subtitle`),ToggleTheme:a(`gallery.page-header.toggle-theme`),RevealHeader:a(`sample.swipecontrol.reveal-actions`),ExecuteHeader:a(`sample.swipecontrol.execute`),ListHeader:a(`sample.swipecontrol.custom-list`),GradientHeader:a(`sample.swipecontrol.gradient`),IconsHeader:a(`sample.swipecontrol.custom-icons`),SwipeRight:a(`sample.swipecontrol.swipe-right`),SwipeLeft:a(`sample.swipecontrol.swipe-left`),Archive:a(`sample.swipecontrol.archive`),ReplyAll:a(`sample.swipecontrol.reply-all`),Open:a(`sample.swipecontrol.open`),Delete:a(`sample.swipecontrol.delete`),Lock:a(`sample.swipecontrol.lock`),Coffee:a(`sample.swipecontrol.coffee`)})),O=u(()=>a(f.value?`gallery.remove-favorite`:`gallery.add-favorite`)),k=u(()=>f.value?``:``),A=r(!1),j=r(!1),M=r(!1),N=r(!1),P=r(!1),F=r([1,2,3,4]),I=u(()=>F.value.map(e=>a(`sample.swipecontrol.list-item`,{index:e}))),L=u(()=>a(j.value?`sample.swipecontrol.cancel`:`sample.swipecontrol.accept`)),R=u(()=>a(M.value?`sample.swipecontrol.unmark`:`sample.swipecontrol.flag`)),z=u(()=>j.value?``:N.value?``:``),B=u(()=>M.value?``:P.value?``:``),V=u(()=>a(j.value?M.value?`sample.swipecontrol.accepted-flagged`:`sample.swipecontrol.accepted`:M.value?`sample.swipecontrol.flagged`:`sample.swipecontrol.swipe-right`)),H=u(()=>a(A.value?`sample.swipecontrol.archived`:`sample.swipecontrol.swipe-left`)),U=h(),W=h(),G=h(),K=h();o(V,e=>{U.value&&(U.value.Content.Text=e)}),o(H,e=>{W.value&&(W.value.Content.Text=e)}),o(L,e=>{G.value&&(G.value.Text=e)}),o(R,e=>{K.value&&(K.value.Text=e)});function se(e,t){U.value=t.SwipeControl,G.value=e,j.value=!j.value,N.value=!0,t.SwipeControl.Content.Text=V.value,e.IconSource={Glyph:z.value},e.Text=L.value}function ce(e,t){U.value=t.SwipeControl,K.value=e,M.value=!M.value,P.value=!0,t.SwipeControl.Content.Text=V.value,e.IconSource={Glyph:B.value},e.Text=R.value}function le(e,t){W.value=t.SwipeControl,A.value=!A.value,t.SwipeControl.Content.Text=H.value}let q=r(null);function J(e,t){let n=I.value.indexOf(t.SwipeControl.DataContext);n<0||(q.value={action:e,index:F.value[n]},e===`delete`&&F.value.splice(n,1))}function ue(e,t){J(`delete`,t)}function Y(e,t){J(`reply-all`,t)}function de(e,t){J(`open`,t)}let fe=u(()=>q.value?a(`sample.swipecontrol.item-action-output`,{action:a(`sample.swipecontrol.${q.value.action}`),item:a(`sample.swipecontrol.list-item`,{index:q.value.index}),count:I.value.length}):a(`sample.swipecontrol.remaining-items`,{count:I.value.length})),X=r(!1),Z=r(!1);function pe(){X.value=!0}function me(){Z.value=!0}let he=u(()=>X.value?a(`sample.swipecontrol.lock-invoked`):``),ge=u(()=>Z.value?a(`sample.swipecontrol.coffee-invoked`):``),Q=e=>e.split(`--- xaml`)[1]?.split(/\r?\n--- /)[0]?.trim()??``,$={t:a,currentPage:s,isFavoriteState:f,pageTheme:m,toggleTheme:g,toggleFavorite:E,Labels:D,FavoriteLabel:O,FavoriteGlyph:k,isArchived:A,isAccepted:j,isFlagged:M,hasAccepted:N,hasFlagged:P,itemNumbers:F,items:I,AcceptText:L,FlagText:R,AcceptGlyph:z,FlagGlyph:B,RevealText:V,ArchiveText:H,revealControl:U,archiveControl:W,invokedAcceptItem:G,invokedFlagItem:K,Accept_ItemInvoked:se,Flag_ItemInvoked:ce,DeleteOne_ItemInvoked:le,lastListAction:q,listItemInvoked:J,DeleteItem_ItemInvoked:ue,ReplyAll_ItemInvoked:Y,Open_ItemInvoked:de,ListOutput:fe,lockInvoked:X,coffeeInvoked:Z,Lock_ItemInvoked:pe,Coffee_ItemInvoked:me,LockOutput:he,CoffeeOutput:ge,codePart:Q,RevealXaml:Q(ie),ExecuteXaml:Q(ae),ListXaml:Q(oe),GradientXaml:Q(w),IconsXaml:Q(T),Border:y,Button:b,ControlExample:x,FontIcon:l,ListView:S,Page:C,ScrollViewer:v,StackPanel:ee,SwipeControl:te,TextBlock:p,ToggleButton:ne};return Object.defineProperty($,"__isScriptSetup",{enumerable:!1,value:!0}),$}});function D(t,r,i,o,s,c){let l=e(`Setter`),u=e(`Style`),d=e(`FontIconSource`),f=e(`SwipeItem`),p=e(`SwipeItems`),h=e(`DataTemplate`),_=e(`GradientStop`),v=e(`LinearGradientBrush`),y=e(`BitmapIconSource`),b=e(`SwipeItem.IconSource`);return n(),g(o.Page,null,{default:a(()=>[m(o.ScrollViewer,{class:`gallery-page-scroll`,VerticalScrollBarVisibility:`Auto`,VerticalScrollMode:`Auto`},{default:a(()=>[m(o.StackPanel,{class:`gallery-item-page`},{default:a(()=>[m(o.StackPanel,{class:`page-heading`},{default:a(()=>[m(o.TextBlock,{class:`page-header`,Text:`{x:Bind Labels.PageTitle, Mode=OneWay}`,FontSize:`28`,FontWeight:`SemiBold`,LineHeight:`32`,Margin:`0,0,72,8`,TextWrapping:`Wrap`}),m(o.TextBlock,{class:`page-description`,Text:`{x:Bind Labels.Description, Mode=OneWay}`,TextWrapping:`WrapWholeWords`}),m(o.StackPanel,{class:`page-header-actions`,Orientation:`Horizontal`,Spacing:`4`,HorizontalAlignment:`Right`},{default:a(()=>[m(o.Button,{class:`header-action`,Click:`toggleTheme`,"ToolTipService.ToolTip":`{x:Bind Labels.ToggleTheme, Mode=OneWay}`,"AutomationProperties.Name":`{x:Bind Labels.ToggleTheme, Mode=OneWay}`},{default:a(()=>[m(o.FontIcon,{Glyph:``,FontSize:`16`})]),_:1}),m(o.ToggleButton,{class:`header-action`,IsChecked:`{x:Bind isFavoriteState, Mode=OneWay}`,Click:`toggleFavorite`,"ToolTipService.ToolTip":`{x:Bind FavoriteLabel, Mode=OneWay}`,"AutomationProperties.Name":`{x:Bind FavoriteLabel, Mode=OneWay}`},{default:a(()=>[m(o.FontIcon,{Glyph:`{x:Bind FavoriteGlyph, Mode=OneWay}`,FontSize:`16`})]),_:1})]),_:1})]),_:1}),m(o.StackPanel,{class:`gallery-page-content`},{default:a(()=>[m(o.StackPanel.Resources,null,{default:a(()=>[m(u,{TargetType:`ListViewItem`},{default:a(()=>[m(l,{Property:`Padding`,Value:`0`})]),_:1})]),_:1}),m(o.StackPanel,null,{default:a(()=>[m(o.ControlExample,{"x:Name":`Example1`,class:`swipe-example`,SampleDefinition:`SwipeControl\\SwipeControlSwipeRightRevealActions.txt`,HeaderText:`{x:Bind Labels.RevealHeader, Mode=OneWay}`,Theme:`{x:Bind pageTheme, Mode=OneWay}`,Xaml:`{x:Bind RevealXaml}`,CSharp:`{x:Bind SwipeControlCSharp}`},{default:a(()=>[m(o.ControlExample.Example,null,{default:a(()=>[m(o.ScrollViewer,{class:`swipe-example-host`,HorizontalScrollBarVisibility:`Auto`,HorizontalScrollMode:`Auto`,VerticalScrollBarVisibility:`Disabled`,VerticalScrollMode:`Disabled`,Padding:`0`},{default:a(()=>[m(o.Border,null,{default:a(()=>[m(o.Border.Resources,null,{default:a(()=>[m(d,{"x:Key":`AcceptIcon`,Glyph:`{x:Bind AcceptGlyph, Mode=OneWay}`}),m(d,{"x:Key":`FlagIcon`,Glyph:`{x:Bind FlagGlyph, Mode=OneWay}`}),m(p,{"x:Key":`left`,Mode:`Reveal`},{default:a(()=>[m(f,{Background:`{ThemeResource ButtonBackgroundThemeBrush}`,Foreground:`{ThemeResource AppBarItemForegroundThemeBrush}`,IconSource:`{StaticResource AcceptIcon}`,Invoked:`Accept_ItemInvoked`,Text:`{x:Bind AcceptText, Mode=OneWay}`}),m(f,{Background:`{ThemeResource ButtonBackgroundThemeBrush}`,Foreground:`{ThemeResource AppBarItemForegroundThemeBrush}`,IconSource:`{StaticResource FlagIcon}`,Invoked:`Flag_ItemInvoked`,Text:`{x:Bind FlagText, Mode=OneWay}`})]),_:1})]),_:1}),m(o.SwipeControl,{Width:`500`,Height:`68`,Margin:`12`,BorderBrush:`{ThemeResource ButtonBackground}`,BorderThickness:`1`,LeftItems:`{StaticResource left}`},{default:a(()=>[m(o.TextBlock,{Margin:`12`,HorizontalAlignment:`Center`,VerticalAlignment:`Center`,Text:`{x:Bind RevealText, Mode=OneWay}`,TextWrapping:`Wrap`})]),_:1})]),_:1})]),_:1})]),_:1}),m(o.ControlExample.Output,null,{default:a(()=>[m(o.TextBlock,{Text:`{x:Bind RevealText, Mode=OneWay}`,TextWrapping:`Wrap`,"AutomationProperties.LiveSetting":`Polite`})]),_:1}),m(o.ControlExample.Options)]),_:1}),m(o.ControlExample,{"x:Name":`Example2`,class:`swipe-example`,SampleDefinition:`SwipeControl\\SwipeControlSwipeLeftInvokeExecute.txt`,HeaderText:`{x:Bind Labels.ExecuteHeader, Mode=OneWay}`,Theme:`{x:Bind pageTheme, Mode=OneWay}`,Xaml:`{x:Bind ExecuteXaml}`,CSharp:`{x:Bind SwipeControlCSharp}`},{default:a(()=>[m(o.ControlExample.Example,null,{default:a(()=>[m(o.ScrollViewer,{class:`swipe-example-host`,HorizontalScrollBarVisibility:`Auto`,HorizontalScrollMode:`Auto`,VerticalScrollBarVisibility:`Disabled`,VerticalScrollMode:`Disabled`,Padding:`0`},{default:a(()=>[m(o.Border,null,{default:a(()=>[m(o.Border.Resources,null,{default:a(()=>[m(d,{"x:Key":`ArchiveIcon`,Glyph:``}),m(p,{"x:Key":`right`,Mode:`Execute`},{default:a(()=>[m(f,{BehaviorOnInvoked:`Close`,IconSource:`{StaticResource ArchiveIcon}`,Invoked:`DeleteOne_ItemInvoked`,Text:`{x:Bind Labels.Archive, Mode=OneWay}`})]),_:1})]),_:1}),m(o.SwipeControl,{Width:`500`,Height:`68`,Margin:`12`,BorderBrush:`{ThemeResource ButtonBackground}`,BorderThickness:`1`,RightItems:`{StaticResource right}`},{default:a(()=>[m(o.TextBlock,{Margin:`12`,HorizontalAlignment:`Center`,VerticalAlignment:`Center`,Text:`{x:Bind ArchiveText, Mode=OneWay}`,TextWrapping:`Wrap`})]),_:1})]),_:1})]),_:1})]),_:1}),m(o.ControlExample.Output,null,{default:a(()=>[m(o.TextBlock,{Text:`{x:Bind ArchiveText, Mode=OneWay}`,TextWrapping:`Wrap`,"AutomationProperties.LiveSetting":`Polite`})]),_:1}),m(o.ControlExample.Options)]),_:1}),m(o.ControlExample,{"x:Name":`Example3`,class:`swipe-example`,SampleDefinition:`SwipeControl\\SwipeControlCustomSwipeListview.txt`,HeaderText:`{x:Bind Labels.ListHeader, Mode=OneWay}`,Theme:`{x:Bind pageTheme, Mode=OneWay}`,Xaml:`{x:Bind ListXaml}`,CSharp:`{x:Bind SwipeControlCSharp}`},{default:a(()=>[m(o.ControlExample.Example,null,{default:a(()=>[m(o.ScrollViewer,{class:`swipe-example-host`,HorizontalScrollBarVisibility:`Auto`,HorizontalScrollMode:`Auto`,VerticalScrollBarVisibility:`Disabled`,VerticalScrollMode:`Disabled`,Padding:`0`},{default:a(()=>[m(o.ListView,{"x:Name":`lv`,class:`swipe-list`,Width:`800`,Height:`300`,MinWidth:`200`,Margin:`12`,ItemsSource:`{x:Bind items, Mode=OneWay}`},{default:a(()=>[m(o.ListView.Resources,null,{default:a(()=>[m(d,{"x:Key":`ReplyAllIcon`,Glyph:``}),m(d,{"x:Key":`ReadIcon`,Glyph:``}),m(d,{"x:Key":`DeleteIcon`,Glyph:``}),m(p,{"x:Key":`left`,Mode:`Reveal`},{default:a(()=>[m(f,{Background:`#FF3e6fa7`,Foreground:`White`,IconSource:`{StaticResource ReplyAllIcon}`,Invoked:`ReplyAll_ItemInvoked`,Text:`{x:Bind Labels.ReplyAll, Mode=OneWay}`}),m(f,{Background:`#FFff9501`,Foreground:`White`,IconSource:`{StaticResource ReadIcon}`,Invoked:`Open_ItemInvoked`,Text:`{x:Bind Labels.Open, Mode=OneWay}`})]),_:1}),m(p,{"x:Key":`right`,Mode:`Execute`},{default:a(()=>[m(f,{Background:`Red`,IconSource:`{StaticResource DeleteIcon}`,Invoked:`DeleteItem_ItemInvoked`,Text:`{x:Bind Labels.Delete, Mode=OneWay}`})]),_:1})]),_:1}),m(o.ListView.ItemTemplate,null,{default:a(()=>[m(h,null,{default:a(()=>[m(o.SwipeControl,{Height:`68`,MinWidth:`200`,BorderBrush:`{ThemeResource ButtonBackground}`,BorderThickness:`0,1,0,0`,LeftItems:`{StaticResource left}`,RightItems:`{StaticResource right}`},{default:a(()=>[m(o.TextBlock,{Margin:`12`,HorizontalAlignment:`Stretch`,VerticalAlignment:`Center`,FontSize:`24`,Text:`{Binding}`,TextTrimming:`CharacterEllipsis`})]),_:1})]),_:1})]),_:1})]),_:1})]),_:1})]),_:1}),m(o.ControlExample.Output,null,{default:a(()=>[m(o.TextBlock,{Text:`{x:Bind ListOutput, Mode=OneWay}`,TextWrapping:`Wrap`,"AutomationProperties.LiveSetting":`Polite`})]),_:1}),m(o.ControlExample.Options)]),_:1}),m(o.ControlExample,{"x:Name":`Example4`,class:`swipe-example`,SampleDefinition:`SwipeControl\\SwipeControlGradientBackground.txt`,HeaderText:`{x:Bind Labels.GradientHeader, Mode=OneWay}`,Theme:`{x:Bind pageTheme, Mode=OneWay}`,Xaml:`{x:Bind GradientXaml}`,CSharp:`{x:Bind SwipeControlCSharp}`},{default:a(()=>[m(o.ControlExample.Example,null,{default:a(()=>[m(o.ScrollViewer,{class:`swipe-example-host`,HorizontalScrollBarVisibility:`Auto`,HorizontalScrollMode:`Auto`,VerticalScrollBarVisibility:`Disabled`,VerticalScrollMode:`Disabled`,Padding:`0`},{default:a(()=>[m(o.Border,null,{default:a(()=>[m(o.Border.Resources,null,{default:a(()=>[m(d,{"x:Key":`LockIcon`,Glyph:``}),m(v,{"x:Key":`PurpleGradient`,StartPoint:`0,0.5`,EndPoint:`1,0.5`},{default:a(()=>[m(_,{Offset:`0.0`,Color:`#ff8990f9`}),m(_,{Offset:`0.5`,Color:`#ff5b66fb`}),m(_,{Offset:`1.0`,Color:`#ff5c1df4`})]),_:1}),m(p,{"x:Key":`right`,Mode:`Execute`},{default:a(()=>[m(f,{Background:`{StaticResource PurpleGradient}`,BehaviorOnInvoked:`Close`,IconSource:`{StaticResource LockIcon}`,Invoked:`Lock_ItemInvoked`,Text:`{x:Bind Labels.Lock, Mode=OneWay}`})]),_:1})]),_:1}),m(o.SwipeControl,{Width:`500`,Height:`68`,Margin:`12`,BorderBrush:`{ThemeResource ButtonBackground}`,BorderThickness:`1`,RightItems:`{StaticResource right}`},{default:a(()=>[m(o.TextBlock,{Margin:`12`,HorizontalAlignment:`Center`,VerticalAlignment:`Center`,Text:`{x:Bind Labels.SwipeLeft, Mode=OneWay}`,TextWrapping:`Wrap`})]),_:1})]),_:1})]),_:1})]),_:1}),m(o.ControlExample.Output,null,{default:a(()=>[m(o.TextBlock,{Text:`{x:Bind LockOutput, Mode=OneWay}`,TextWrapping:`Wrap`,"AutomationProperties.LiveSetting":`Polite`})]),_:1}),m(o.ControlExample.Options)]),_:1}),m(o.ControlExample,{"x:Name":`Example5`,class:`swipe-example`,SampleDefinition:`SwipeControl\\SwipeControlCustomIcons.txt`,HeaderText:`{x:Bind Labels.IconsHeader, Mode=OneWay}`,Theme:`{x:Bind pageTheme, Mode=OneWay}`,Xaml:`{x:Bind IconsXaml}`,CSharp:`{x:Bind SwipeControlCSharp}`},{default:a(()=>[m(o.ControlExample.Example,null,{default:a(()=>[m(o.ScrollViewer,{class:`swipe-example-host`,HorizontalScrollBarVisibility:`Auto`,HorizontalScrollMode:`Auto`,VerticalScrollBarVisibility:`Disabled`,VerticalScrollMode:`Disabled`,Padding:`0`},{default:a(()=>[m(o.Border,null,{default:a(()=>[m(o.Border.Resources,null,{default:a(()=>[m(p,{"x:Key":`left`,Mode:`Reveal`},{default:a(()=>[m(f,{Background:`{ThemeResource ButtonBackgroundThemeBrush}`,Foreground:`{ThemeResource AppBarItemForegroundThemeBrush}`,Invoked:`Coffee_ItemInvoked`,Text:`{x:Bind Labels.Coffee, Mode=OneWay}`},{default:a(()=>[m(b,null,{default:a(()=>[m(y,{UriSource:`https://raw.githubusercontent.com/microsoft/WinUI-Gallery/main/WinUIGallery/Assets/SampleMedia/CoffeeCup.png`})]),_:1})]),_:1})]),_:1})]),_:1}),m(o.SwipeControl,{Width:`500`,Height:`68`,Margin:`12`,BorderBrush:`{ThemeResource ButtonBackground}`,BorderThickness:`1`,LeftItems:`{StaticResource left}`},{default:a(()=>[m(o.TextBlock,{Margin:`12`,HorizontalAlignment:`Center`,VerticalAlignment:`Center`,Text:`{x:Bind Labels.SwipeRight, Mode=OneWay}`,TextWrapping:`Wrap`})]),_:1})]),_:1})]),_:1})]),_:1}),m(o.ControlExample.Output,null,{default:a(()=>[m(o.TextBlock,{Text:`{x:Bind CoffeeOutput, Mode=OneWay}`,TextWrapping:`Wrap`,"AutomationProperties.LiveSetting":`Polite`})]),_:1}),m(o.ControlExample.Options)]),_:1})]),_:1})]),_:1})]),_:1})]),_:1})]),_:1})}var O=s(E,[[`render`,D],[`__scopeId`,`data-v-fef6bec6`],[`__file`,`SwipeControlPage.vue`]]);export{O as default};