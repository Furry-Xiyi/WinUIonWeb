import{Di as e,Ei as t,Gi as n,Ki as r,Li as i,Wt as a,Y as o,_i as s,a as c,ai as l,et as u,o as d,oi as f,pi as p,si as m,sr as h,t as g,xt as _}from"./ScrollViewer-BPcrIWal.js";import{t as v}from"./Button-eZjdWz9i.js";import{t as y}from"./ControlExample-B9iJR5ik.js";import{t as b}from"./Image-gQnJKkPB.js";import{t as x}from"./Page-Py1-8l6f.js";import{t as S}from"./StackPanel-BQAa1FiS.js";import{t as C}from"./ToggleButton-BS9pSveu.js";import{t as w}from"./pageState-B4m4LgGs.js";var T=`--- header
CommandBarFlyout for commands on an in-app object
--- xaml
<Page.Resources>
    <CommandBarFlyout Placement="Right" x:Name="CommandBarFlyout1">
        <AppBarButton Label="Share" Icon="Share" ToolTipService.ToolTip="Share" Click="OnElementClicked" />
        <AppBarButton Label="Save" Icon="Save" ToolTipService.ToolTip="Save" Click="OnElementClicked" />
        <AppBarButton Label="Delete" Icon="Delete" ToolTipService.ToolTip="Delete" Click="OnElementClicked" />
        <CommandBarFlyout.SecondaryCommands>
            <AppBarButton x:Name="ResizeButton1" Label="Resize" Click="OnElementClicked" />
            <AppBarButton x:Name="MoveButton1" Label="Move" Click="OnElementClicked" />
        </CommandBarFlyout.SecondaryCommands>
    </CommandBarFlyout>
</Page.Resources>

<Button x:Name="myImageButton" AutomationProperties.Name="mountain" Padding="0"
    Click="MyImageButton_Click" ContextRequested="MyImageButton_ContextRequested" >
    <Image x:Name="Image1" Height="300" Source="/Assets/SampleMedia/rainier.jpg"/>
</Button>
--- c#
private void ShowMenu(bool isTransient)
{
    FlyoutShowOptions myOption = new FlyoutShowOptions();
    myOption.ShowMode = isTransient ? FlyoutShowMode.Transient : FlyoutShowMode.Standard;
    CommandBarFlyout1.ShowAt(Image1, myOption);
}

private void MyImageButton_ContextRequested(Microsoft.UI.Xaml.UIElement sender, ContextRequestedEventArgs args)
{
    // Show a context menu in standard mode
    // Focus will move to the menu
    ShowMenu(false);
}

private void MyImageButton_Click(object sender, Microsoft.UI.Xaml.RoutedEventArgs e)
{
    // Show a context menu in transient mode
    // Focus will not move to the menu
    ShowMenu(true);
}
`,E={__name:`CommandBarFlyoutPage`,setup(t,{expose:i}){i();let{t:a}=u(),f=s(`currentPage`),{isFavoriteState:p,pageTheme:m,toggleTheme:E,toggleFavorite:D}=w(f?.value||`commandbarflyout`),O=r({});e(h,O);let k=l(()=>({PageTitle:a(`text.commandbarflyout`),Description:a(`text.the-commandbarflyout-lets-you-provide-users-with`),ToggleTheme:a(`gallery.page-header.toggle-theme`),Header:a(`sample.commandbarflyout.object`),Share:a(`text.share`),Save:a(`text.save`),Delete:a(`text.delete`),Resize:a(`sample.commandbarflyout.resize`),Move:a(`sample.commandbarflyout.move`),ImageHint:a(`sample.commandbarflyout.open-hint`),Mountain:a(`sample.commandbarflyout.mountain`)})),A=l(()=>a(p.value?`gallery.remove-favorite`:`gallery.add-favorite`)),j=l(()=>p.value?``:``),M=n(``),N=e=>{M.value=e?.Label||``},P=l(()=>M.value?a(`sample.you-clicked`,{name:M.value}):``),F=e=>O.CommandBarFlyout1?.ShowAt(O.Image1,{ShowMode:e?`Transient`:`Standard`,Placement:`RightEdgeAlignedTop`}),I={t:a,currentPage:f,isFavoriteState:p,pageTheme:m,toggleTheme:E,toggleFavorite:D,Names:O,Labels:k,FavoriteLabel:A,FavoriteGlyph:j,clickedLabel:M,OnElementClicked:N,SelectedOptionOutput:P,ShowMenu:F,MyImageButton_Click:()=>F(!0),MyImageButton_ContextRequested:(e,t)=>{F(!1),t&&(t.Handled=!0)},CommandBarFlyoutXaml:`--- header
CommandBarFlyout for commands on an in-app object
--- xaml
<Page.Resources>
    <CommandBarFlyout Placement="Right" x:Name="CommandBarFlyout1">
        <AppBarButton Label="Share" Icon="Share" ToolTipService.ToolTip="Share" Click="OnElementClicked" />
        <AppBarButton Label="Save" Icon="Save" ToolTipService.ToolTip="Save" Click="OnElementClicked" />
        <AppBarButton Label="Delete" Icon="Delete" ToolTipService.ToolTip="Delete" Click="OnElementClicked" />
        <CommandBarFlyout.SecondaryCommands>
            <AppBarButton x:Name="ResizeButton1" Label="Resize" Click="OnElementClicked" />
            <AppBarButton x:Name="MoveButton1" Label="Move" Click="OnElementClicked" />
        </CommandBarFlyout.SecondaryCommands>
    </CommandBarFlyout>
</Page.Resources>

<Button x:Name="myImageButton" AutomationProperties.Name="mountain" Padding="0"
    Click="MyImageButton_Click" ContextRequested="MyImageButton_ContextRequested" >
    <Image x:Name="Image1" Height="300" Source="/Assets/SampleMedia/rainier.jpg"/>
</Button>
--- c#
private void ShowMenu(bool isTransient)
{
    FlyoutShowOptions myOption = new FlyoutShowOptions();
    myOption.ShowMode = isTransient ? FlyoutShowMode.Transient : FlyoutShowMode.Standard;
    CommandBarFlyout1.ShowAt(Image1, myOption);
}

private void MyImageButton_ContextRequested(Microsoft.UI.Xaml.UIElement sender, ContextRequestedEventArgs args)
{
    // Show a context menu in standard mode
    // Focus will move to the menu
    ShowMenu(false);
}

private void MyImageButton_Click(object sender, Microsoft.UI.Xaml.RoutedEventArgs e)
{
    // Show a context menu in transient mode
    // Focus will not move to the menu
    ShowMenu(true);
}
`.split(`--- xaml`)[1]?.split(/\r?\n--- /)[0].trim()??``,CommandBarFlyoutCSharp:`--- header
CommandBarFlyout for commands on an in-app object
--- xaml
<Page.Resources>
    <CommandBarFlyout Placement="Right" x:Name="CommandBarFlyout1">
        <AppBarButton Label="Share" Icon="Share" ToolTipService.ToolTip="Share" Click="OnElementClicked" />
        <AppBarButton Label="Save" Icon="Save" ToolTipService.ToolTip="Save" Click="OnElementClicked" />
        <AppBarButton Label="Delete" Icon="Delete" ToolTipService.ToolTip="Delete" Click="OnElementClicked" />
        <CommandBarFlyout.SecondaryCommands>
            <AppBarButton x:Name="ResizeButton1" Label="Resize" Click="OnElementClicked" />
            <AppBarButton x:Name="MoveButton1" Label="Move" Click="OnElementClicked" />
        </CommandBarFlyout.SecondaryCommands>
    </CommandBarFlyout>
</Page.Resources>

<Button x:Name="myImageButton" AutomationProperties.Name="mountain" Padding="0"
    Click="MyImageButton_Click" ContextRequested="MyImageButton_ContextRequested" >
    <Image x:Name="Image1" Height="300" Source="/Assets/SampleMedia/rainier.jpg"/>
</Button>
--- c#
private void ShowMenu(bool isTransient)
{
    FlyoutShowOptions myOption = new FlyoutShowOptions();
    myOption.ShowMode = isTransient ? FlyoutShowMode.Transient : FlyoutShowMode.Standard;
    CommandBarFlyout1.ShowAt(Image1, myOption);
}

private void MyImageButton_ContextRequested(Microsoft.UI.Xaml.UIElement sender, ContextRequestedEventArgs args)
{
    // Show a context menu in standard mode
    // Focus will move to the menu
    ShowMenu(false);
}

private void MyImageButton_Click(object sender, Microsoft.UI.Xaml.RoutedEventArgs e)
{
    // Show a context menu in transient mode
    // Focus will not move to the menu
    ShowMenu(true);
}
`.split(`--- c#`)[1]?.split(/\r?\n--- /)[0].trim()??``,computed:l,inject:s,provide:e,ref:n,shallowReactive:r,AppBarButton:_,Button:v,CommandBarFlyout:o,ControlExample:y,FontIcon:c,Image:b,Page:x,ScrollViewer:g,StackPanel:S,TextBlock:d,ToggleButton:C,get useI18n(){return u},get xamlNameScopeKey(){return h},get createPageState(){return w},get commandBarFlyoutDefinition(){return T}};return Object.defineProperty(I,"__isScriptSetup",{enumerable:!1,value:!0}),I}},D={class:`gallery-item-page`},O={class:`page-heading`},k={class:`page-header-actions`};function A(e,n,r,a,o,s){return t(),m(a.Page,null,{default:i(()=>[p(a.Page.Resources,null,{default:i(()=>[p(a.CommandBarFlyout,{"x:Name":`CommandBarFlyout1`,Placement:`Right`},{default:i(()=>[p(a.CommandBarFlyout.PrimaryCommands,null,{default:i(()=>[p(a.AppBarButton,{Click:`OnElementClicked`,Icon:`Share`,Label:`{x:Bind Labels.Share, Mode=OneWay}`,"ToolTipService.ToolTip":`{x:Bind Labels.Share, Mode=OneWay}`}),p(a.AppBarButton,{Click:`OnElementClicked`,Icon:`Save`,Label:`{x:Bind Labels.Save, Mode=OneWay}`,"ToolTipService.ToolTip":`{x:Bind Labels.Save, Mode=OneWay}`}),p(a.AppBarButton,{Click:`OnElementClicked`,Icon:`Delete`,Label:`{x:Bind Labels.Delete, Mode=OneWay}`,"ToolTipService.ToolTip":`{x:Bind Labels.Delete, Mode=OneWay}`})]),_:1}),p(a.CommandBarFlyout.SecondaryCommands,null,{default:i(()=>[p(a.AppBarButton,{Click:`OnElementClicked`,Label:`{x:Bind Labels.Resize, Mode=OneWay}`}),p(a.AppBarButton,{Click:`OnElementClicked`,Label:`{x:Bind Labels.Move, Mode=OneWay}`})]),_:1})]),_:1})]),_:1}),p(a.ScrollViewer,{class:`gallery-page-scroll`,VerticalScrollBarVisibility:`Auto`,VerticalScrollMode:`Auto`},{default:i(()=>[f(`div`,D,[f(`div`,O,[p(a.TextBlock,{class:`page-header`,Text:`{x:Bind Labels.PageTitle, Mode=OneWay}`,FontSize:`28`,FontWeight:`SemiBold`,LineHeight:`32`,Margin:`0,0,72,8`,TextWrapping:`Wrap`}),p(a.TextBlock,{class:`page-description`,Text:`{x:Bind Labels.Description, Mode=OneWay}`,TextWrapping:`WrapWholeWords`}),f(`div`,k,[p(a.Button,{class:`header-action`,Click:`toggleTheme`,"ToolTipService.ToolTip":`{x:Bind Labels.ToggleTheme, Mode=OneWay}`,"AutomationProperties.Name":`{x:Bind Labels.ToggleTheme, Mode=OneWay}`},{default:i(()=>[p(a.FontIcon,{Glyph:``,FontSize:`16`})]),_:1}),p(a.ToggleButton,{class:`header-action`,IsChecked:`{x:Bind isFavoriteState, Mode=OneWay}`,Click:`toggleFavorite`,"ToolTipService.ToolTip":`{x:Bind FavoriteLabel, Mode=OneWay}`,"AutomationProperties.Name":`{x:Bind FavoriteLabel, Mode=OneWay}`},{default:i(()=>[p(a.FontIcon,{Glyph:`{x:Bind FavoriteGlyph, Mode=OneWay}`,FontSize:`16`})]),_:1})])]),p(a.StackPanel,{class:`gallery-page-content`},{default:i(()=>[p(a.ControlExample,{class:`commandbar-flyout-example`,SampleDefinition:`CommandBarFlyout\\CommandbarflyoutCommandsAppObject.txt`,HeaderText:`{x:Bind Labels.Header, Mode=OneWay}`,Theme:`{x:Bind pageTheme, Mode=OneWay}`,Xaml:`{x:Bind CommandBarFlyoutXaml}`,CSharp:`{x:Bind CommandBarFlyoutCSharp}`},{default:i(()=>[p(a.ControlExample.Example,null,{default:i(()=>[p(a.StackPanel,null,{default:i(()=>[p(a.TextBlock,{Text:`{x:Bind Labels.ImageHint, Mode=OneWay}`,TextWrapping:`Wrap`}),p(a.Button,{"x:Name":`myImageButton`,Margin:`0,12`,Padding:`0`,"AutomationProperties.Name":`{x:Bind Labels.Mountain, Mode=OneWay}`,Click:`MyImageButton_Click`,ContextRequested:`MyImageButton_ContextRequested`},{default:i(()=>[p(a.Image,{"x:Name":`Image1`,Height:`300`,Source:`https://raw.githubusercontent.com/microsoft/WinUI-Gallery/main/WinUIGallery/Assets/SampleMedia/rainier.jpg`})]),_:1})]),_:1})]),_:1}),p(a.ControlExample.Output,null,{default:i(()=>[p(a.TextBlock,{"x:Name":`SelectedOptionText`,Text:`{x:Bind SelectedOptionOutput, Mode=OneWay}`,TextWrapping:`Wrap`,"AutomationProperties.LiveSetting":`Polite`})]),_:1}),p(a.ControlExample.Options)]),_:1})]),_:1})])]),_:1})]),_:1})}var j=a(E,[[`render`,A],[`__scopeId`,`data-v-6f056a2a`],[`__file`,`CommandBarFlyoutPage.vue`]]);export{j as default};