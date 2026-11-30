import{Di as e,Ei as t,Gi as n,Ki as r,Li as i,Wt as a,_i as o,a as s,ai as c,cr as l,et as u,o as ee,pi as d,qi as f,si as p,sr as m,t as te,xt as ne}from"./ScrollViewer-BPcrIWal.js";import{t as re}from"./Button-eZjdWz9i.js";import{a as ie,t as h}from"./ControlExample-B9iJR5ik.js";import{t as ae}from"./MenuFlyout-CNtxAexK.js";import{c as oe,d as se,f as ce,l as le,n as ue,p as de,t as g}from"./MenuFlyoutItems-JuGFibhN.js";import{t as _}from"./Page-Py1-8l6f.js";import{t as fe}from"./StackPanel-BQAa1FiS.js";import{t as pe}from"./ToggleButton-BS9pSveu.js";import{t as v}from"./pageState-B4m4LgGs.js";var y=`--- header
An AppBarButton with a MenuFlyout.
--- xaml
<AppBarButton Icon="Sort" IsCompact="True" ToolTipService.ToolTip="Sort" AutomationProperties.Name="Sort">
    <AppBarButton.Flyout>
        <MenuFlyout>
            <MenuFlyoutItem Text="By rating" Click="MenuFlyoutItem_Click" Tag="rating"/>
            <MenuFlyoutItem Text="By match" Click="MenuFlyoutItem_Click" Tag="match"/>
            <MenuFlyoutItem Text="By distance" Click="MenuFlyoutItem_Click" Tag="distance"/>
        </MenuFlyout>
    </AppBarButton.Flyout>
</AppBarButton>`,b=`--- header
A MenuFlyout with ToggleMenuFlyoutItems and MenuFlyoutSeparator.
--- xaml
<Button Content="Options">
    <Button.Flyout>
        <MenuFlyout>
            <MenuFlyoutItem Text="Reset"/>
            <MenuFlyoutSeparator/>
            <ToggleMenuFlyoutItem Text="Repeat" IsChecked="$(RepeatToggle)"/>
            <ToggleMenuFlyoutItem Text="Shuffle" IsChecked="$(ShuffleToggle)"/>
        </MenuFlyout>
    </Button.Flyout>
</Button>`,x=`--- header
A MenuFlyout with cascading menus.
--- xaml
<Button Content="File Options">
    <Button.Flyout>
        <MenuFlyout>
            <MenuFlyoutItem Text="Open"/>
            <MenuFlyoutSubItem Text="Send to">
                <MenuFlyoutItem Text="Bluetooth" />
                <MenuFlyoutItem Text="Desktop (shortcut)" />
                <MenuFlyoutSubItem Text="Compressed file">
                    <MenuFlyoutItem Text="Compress and email" />
                    <MenuFlyoutItem Text="Compress to .7z" />
                    <MenuFlyoutItem Text="Compress to .zip" />
                </MenuFlyoutSubItem>
            </MenuFlyoutSubItem>
        </MenuFlyout>
    </Button.Flyout>
</Button>`,S=`--- header
A MenuFlyout with SplitMenuFlyoutItems.
--- xaml
<Button Content="File Options">
    <Button.Flyout>
        <MenuFlyout>
            <SplitMenuFlyoutItem Text="Save" Click="SplitMenuFlyoutItem_Click">
                <SplitMenuFlyoutItem.Icon>
                    <FontIcon Glyph="&#xE74E;"/>
                </SplitMenuFlyoutItem.Icon>
                <MenuFlyoutItem Text="Save as .docx" Click="SplitMenuFlyoutItem_Click"/>
                <MenuFlyoutItem Text="Save as .pdf" Click="SplitMenuFlyoutItem_Click"/>
                <MenuFlyoutItem Text="Save as .txt" Click="SplitMenuFlyoutItem_Click"/>
            </SplitMenuFlyoutItem>
            <SplitMenuFlyoutItem Text="Share" Icon="Share" Click="SplitMenuFlyoutItem_Click">
                <MenuFlyoutItem Text="Share via email" Click="SplitMenuFlyoutItem_Click"/>
                <MenuFlyoutItem Text="Share via link" Click="SplitMenuFlyoutItem_Click"/>
            </SplitMenuFlyoutItem>
        </MenuFlyout>
    </Button.Flyout>
</Button>`,C=`--- header
A MenuFlyout with icons.
--- xaml
<Button Content="Edit Options">
    <Button.Flyout>
        <MenuFlyout>
            <MenuFlyoutItem Text="Share">
                <MenuFlyoutItem.Icon>
                    <FontIcon Glyph="&#xE72D;"/>
                </MenuFlyoutItem.Icon>
            </MenuFlyoutItem>
            <MenuFlyoutItem Text="Copy" Icon="Copy"/>
            <MenuFlyoutItem Text="Delete" Icon="Delete"/>
            <MenuFlyoutSeparator/>
            <MenuFlyoutItem Text="Rename"/>
            <MenuFlyoutItem Text="Select"/>
        </MenuFlyout>
    </Button.Flyout>
</Button>`,w=`--- header
A MenuFlyout with icons and Keyboard Accelerators.
--- xaml
<Button Content="Edit Options">
    <Button.Flyout>
        <MenuFlyout>
            <MenuFlyoutItem Text="Share">
                <MenuFlyoutItem.Icon>
                    <FontIcon Glyph="&#xE72D;"/>
                </MenuFlyoutItem.Icon>
                <MenuFlyoutItem.KeyboardAccelerators>
                    <KeyboardAccelerator Key="S" Modifiers="Control"/>
                </MenuFlyoutItem.KeyboardAccelerators>
            </MenuFlyoutItem>
            <MenuFlyoutItem Text="Copy" Icon="Copy">
                <MenuFlyoutItem.KeyboardAccelerators>
                    <KeyboardAccelerator Key="C" Modifiers="Control"/>
                </MenuFlyoutItem.KeyboardAccelerators>
            </MenuFlyoutItem>
            <MenuFlyoutItem Text="Delete" Icon="Delete">
                <MenuFlyoutItem.KeyboardAccelerators>
                    <KeyboardAccelerator Key="Delete" />
                </MenuFlyoutItem.KeyboardAccelerators>
            </MenuFlyoutItem>
            <MenuFlyoutSeparator/>
            <MenuFlyoutItem Text="Rename"/>
            <MenuFlyoutItem Text="Select"/>
        </MenuFlyout>
    </Button.Flyout>
</Button>`,T=`--- header
A MenuFlyout with RadioMenuFlyoutItems
--- xaml
<Button Content="Options">
    <Button.Flyout>
        <MenuFlyout>
            <RadioMenuFlyoutItem Text="Landscape" GroupName="OrientationGroup"/>
            <RadioMenuFlyoutItem Text="Portrait" GroupName="OrientationGroup" IsChecked="True"/>
            <MenuFlyoutSeparator/>
            <RadioMenuFlyoutItem Text="Small icons" GroupName="SizeGroup"/>
            <RadioMenuFlyoutItem Text="Medium icons" IsChecked="True" GroupName="SizeGroup"/>
            <RadioMenuFlyoutItem Text="Large icons" GroupName="SizeGroup"/>
        </MenuFlyout>
    </Button.Flyout>
</Button>`,E=`// Copyright (c) Microsoft Corporation. All rights reserved.
// Licensed under the MIT License.

using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;

namespace WinUIGallery.ControlPages;

public sealed partial class MenuFlyoutPage : Page
{
    public MenuFlyoutPage()
    {
        this.InitializeComponent();
    }

    private void MenuFlyoutItem_Click(object sender, RoutedEventArgs e)
    {
        if (sender is MenuFlyoutItem selectedItem)
        {
            string? sortOption = selectedItem.Tag.ToString();
            switch (sortOption)
            {
                case "rating":
                    //SortByRating();
                    break;
                case "match":
                    //SortByMatch();
                    break;
                case "distance":
                    //SortByDistance();
                    break;
            }
            Control1Output.Text = "Sort by: " + sortOption;
        }
    }

    private void Example5_Loaded(object sender, RoutedEventArgs e)
    {

    }

    private void SplitMenuFlyoutItem_Click(object sender, RoutedEventArgs e)
    {
        if (sender is MenuFlyoutItem selectedItem)
        {
            Control3bOutput.Text = "Clicked: " + selectedItem.Text;
        }
    }
}
`,D={__name:`MenuFlyoutPage`,setup(t,{expose:i}){i();let{t:a}=u(),d=o(`currentPage`),{isFavoriteState:p,pageTheme:D,toggleTheme:O,toggleFavorite:k}=v(d?.value||`menuflyout`),A=r({});e(m,A);let j=c(()=>({Title:a(`text.menuflyout`),Description:a(`text.a-menuflyout-displays-a-lightweight-menu-of-comm`),ToggleTheme:a(`gallery.page-header.toggle-theme`),AppBarHeader:a(`text.a-menuflyout-attached-to-an-appbarbutton`),ToggleHeader:a(`sample.menuflyout.toggle-items`),CascadingHeader:a(`sample.menuflyout.cascading`),SplitHeader:a(`sample.menuflyout.split-items`),IconsHeader:a(`sample.menuflyout.icons`),KeyboardHeader:a(`sample.menuflyout.keyboard`),RadioHeader:a(`sample.menuflyout.radio`),Sort:a(`sample.menuflyout.sort`),ByRating:a(`sample.menuflyout.by-rating`),ByMatch:a(`sample.menuflyout.by-match`),ByDistance:a(`sample.menuflyout.by-distance`),Options:a(`sample.menuflyout.options`),Reset:a(`sample.menuflyout.reset`),Repeat:a(`sample.menuflyout.repeat`),Shuffle:a(`sample.menuflyout.shuffle`),FileOptions:a(`sample.menuflyout.file-options`),Open:a(`sample.menuflyout.open`),SendTo:a(`sample.menuflyout.send-to`),Bluetooth:a(`sample.menuflyout.bluetooth`),DesktopShortcut:a(`sample.menuflyout.desktop-shortcut`),CompressedFile:a(`sample.menuflyout.compressed-file`),CompressEmail:a(`sample.menuflyout.compress-email`),Compress7z:a(`sample.menuflyout.compress-7z`),CompressZip:a(`sample.menuflyout.compress-zip`),Save:a(`sample.menuflyout.save`),SaveDocx:a(`sample.menuflyout.save-docx`),SavePdf:a(`sample.menuflyout.save-pdf`),SaveTxt:a(`sample.menuflyout.save-txt`),Share:a(`sample.menuflyout.share`),ShareEmail:a(`sample.menuflyout.share-email`),ShareLink:a(`sample.menuflyout.share-link`),EditOptions:a(`sample.menuflyout.edit-options`),Copy:a(`sample.menuflyout.copy`),Delete:a(`sample.menuflyout.delete`),Rename:a(`sample.menuflyout.rename`),Select:a(`sample.menuflyout.select`),Landscape:a(`sample.menuflyout.landscape`),Portrait:a(`sample.menuflyout.portrait`),SmallIcons:a(`sample.menuflyout.small-icons`),MediumIcons:a(`sample.menuflyout.medium-icons`),LargeIcons:a(`sample.menuflyout.large-icons`)})),M=c(()=>a(p.value?`gallery.remove-favorite`:`gallery.add-favorite`)),N=c(()=>p.value?``:``),P=n(``),F=f(null),I={rating:`sample.menuflyout.rating`,match:`sample.menuflyout.match`,distance:`sample.menuflyout.distance`},L=c(()=>P.value?a(`sample.menuflyout.sort-output`,{value:a(I[P.value])}):``),R=c(()=>F.value?a(`sample.menuflyout.clicked-output`,{value:F.value.Text}):``),z=e=>{Object.prototype.hasOwnProperty.call(I,e?.Tag)&&(P.value=e.Tag)},B=e=>{e?.Text&&(F.value=e)},V=()=>{},H=(e,t)=>e.split(/^--- /m).find(e=>e.startsWith(`${t}\n`)||e.startsWith(`${t}\r\n`))?.slice(t.length).trim()??``,U=e=>{let t=E.indexOf(`    private void ${e}(`);if(t<0)return``;let n=E.indexOf(`{`,t),r=0;for(let e=n;e<E.length;e+=1)if(`// Copyright (c) Microsoft Corporation. All rights reserved.
// Licensed under the MIT License.

using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;

namespace WinUIGallery.ControlPages;

public sealed partial class MenuFlyoutPage : Page
{
    public MenuFlyoutPage()
    {
        this.InitializeComponent();
    }

    private void MenuFlyoutItem_Click(object sender, RoutedEventArgs e)
    {
        if (sender is MenuFlyoutItem selectedItem)
        {
            string? sortOption = selectedItem.Tag.ToString();
            switch (sortOption)
            {
                case "rating":
                    //SortByRating();
                    break;
                case "match":
                    //SortByMatch();
                    break;
                case "distance":
                    //SortByDistance();
                    break;
            }
            Control1Output.Text = "Sort by: " + sortOption;
        }
    }

    private void Example5_Loaded(object sender, RoutedEventArgs e)
    {

    }

    private void SplitMenuFlyoutItem_Click(object sender, RoutedEventArgs e)
    {
        if (sender is MenuFlyoutItem selectedItem)
        {
            Control3bOutput.Text = "Clicked: " + selectedItem.Text;
        }
    }
}
`[e]===`{`)r+=1;else if(`// Copyright (c) Microsoft Corporation. All rights reserved.
// Licensed under the MIT License.

using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;

namespace WinUIGallery.ControlPages;

public sealed partial class MenuFlyoutPage : Page
{
    public MenuFlyoutPage()
    {
        this.InitializeComponent();
    }

    private void MenuFlyoutItem_Click(object sender, RoutedEventArgs e)
    {
        if (sender is MenuFlyoutItem selectedItem)
        {
            string? sortOption = selectedItem.Tag.ToString();
            switch (sortOption)
            {
                case "rating":
                    //SortByRating();
                    break;
                case "match":
                    //SortByMatch();
                    break;
                case "distance":
                    //SortByDistance();
                    break;
            }
            Control1Output.Text = "Sort by: " + sortOption;
        }
    }

    private void Example5_Loaded(object sender, RoutedEventArgs e)
    {

    }

    private void SplitMenuFlyoutItem_Click(object sender, RoutedEventArgs e)
    {
        if (sender is MenuFlyoutItem selectedItem)
        {
            Control3bOutput.Text = "Clicked: " + selectedItem.Text;
        }
    }
}
`[e]===`}`&&(--r,r===0))return E.slice(t,e+1).replace(/^ {4}/gm,``).trim();return``},W=H(y,`xaml`),G=H(b,`xaml`),K=H(x,`xaml`),q=H(S,`xaml`),J=H(C,`xaml`),Y=H(w,`xaml`),X=H(T,`xaml`),Z=U(`MenuFlyoutItem_Click`),Q=U(`SplitMenuFlyoutItem_Click`);e(l,{Labels:j,FavoriteLabel:M,FavoriteGlyph:N,isFavoriteState:p,pageTheme:D,toggleTheme:O,toggleFavorite:k,SortOutput:L,SplitOutput:R,MenuFlyoutItem_Click:z,SplitMenuFlyoutItem_Click:B,Example5_Loaded:V,AppBarXaml:W,ToggleXaml:G,CascadingXaml:K,SplitXaml:q,IconsXaml:J,KeyboardXaml:Y,RadioXaml:X,SortCSharp:Z,SplitCSharp:Q});let $={t:a,currentPage:d,isFavoriteState:p,pageTheme:D,toggleTheme:O,toggleFavorite:k,Names:A,Labels:j,FavoriteLabel:M,FavoriteGlyph:N,SelectedSort:P,SelectedSplitItem:F,sortResourceKeys:I,SortOutput:L,SplitOutput:R,MenuFlyoutItem_Click:z,SplitMenuFlyoutItem_Click:B,Example5_Loaded:V,sampleSection:H,officialHandler:U,AppBarXaml:W,ToggleXaml:G,CascadingXaml:K,SplitXaml:q,IconsXaml:J,KeyboardXaml:Y,RadioXaml:X,SortCSharp:Z,SplitCSharp:Q,computed:c,inject:o,provide:e,ref:n,shallowReactive:r,shallowRef:f,AppBarButton:ne,Button:re,ControlExample:h,get ControlExampleSubstitution(){return ie},FontIcon:s,MenuFlyout:ae,get KeyboardAccelerator(){return g},get MenuFlyoutItem(){return ue},get MenuFlyoutSeparator(){return oe},get MenuFlyoutSubItem(){return le},get RadioMenuFlyoutItem(){return se},get SplitMenuFlyoutItem(){return ce},get ToggleMenuFlyoutItem(){return de},Page:_,ScrollViewer:te,StackPanel:fe,TextBlock:ee,ToggleButton:pe,get useI18n(){return u},get xamlNameScopeKey(){return m},get xamlScopeKey(){return l},get createPageState(){return v},get appBarSample(){return y},get toggleSample(){return b},get cascadingSample(){return x},get splitSample(){return S},get iconsSample(){return C},get keyboardSample(){return w},get radioSample(){return T},get officialCodeBehind(){return E}};return Object.defineProperty($,"__isScriptSetup",{enumerable:!1,value:!0}),$}};function O(e,n,r,a,o,s){return t(),p(a.Page,null,{default:i(()=>[d(a.ScrollViewer,{class:`gallery-page-scroll`,VerticalScrollBarVisibility:`Auto`,VerticalScrollMode:`Auto`},{default:i(()=>[d(a.StackPanel,{class:`gallery-item-page`},{default:i(()=>[d(a.StackPanel,{class:`page-heading`},{default:i(()=>[d(a.TextBlock,{class:`page-header`,Text:`{x:Bind Labels.Title, Mode=OneWay}`,FontSize:`28`,FontWeight:`SemiBold`,TextWrapping:`Wrap`}),d(a.TextBlock,{class:`page-description`,Text:`{x:Bind Labels.Description, Mode=OneWay}`,TextWrapping:`WrapWholeWords`}),d(a.StackPanel,{class:`page-header-actions`,Orientation:`Horizontal`,Spacing:`4`},{default:i(()=>[d(a.Button,{class:`header-action`,Click:`toggleTheme`,"AutomationProperties.Name":`{x:Bind Labels.ToggleTheme, Mode=OneWay}`,"ToolTipService.ToolTip":`{x:Bind Labels.ToggleTheme, Mode=OneWay}`},{default:i(()=>[d(a.FontIcon,{Glyph:``,FontSize:`16`})]),_:1}),d(a.ToggleButton,{class:`header-action`,IsChecked:`{x:Bind isFavoriteState, Mode=OneWay}`,Click:`toggleFavorite`,"AutomationProperties.Name":`{x:Bind FavoriteLabel, Mode=OneWay}`,"ToolTipService.ToolTip":`{x:Bind FavoriteLabel, Mode=OneWay}`},{default:i(()=>[d(a.FontIcon,{Glyph:`{x:Bind FavoriteGlyph, Mode=OneWay}`,FontSize:`16`})]),_:1})]),_:1})]),_:1}),d(a.StackPanel,{class:`gallery-page-content`},{default:i(()=>[d(a.ControlExample,{"x:Name":`Example1`,SampleDefinition:`MenuFlyout\\AppbarbuttonMenuflyout.txt`,HeaderText:`{x:Bind Labels.AppBarHeader, Mode=OneWay}`,Theme:`{x:Bind pageTheme, Mode=OneWay}`,Xaml:`{x:Bind AppBarXaml}`,CSharp:`{x:Bind SortCSharp}`},{default:i(()=>[d(a.ControlExample.Example,null,{default:i(()=>[d(a.StackPanel,{"x:Name":`Control1`,class:`menu-example-row`,Orientation:`Horizontal`},{default:i(()=>[d(a.AppBarButton,{"AutomationProperties.Name":`{x:Bind Labels.Sort, Mode=OneWay}`,Icon:`Sort`,IsCompact:`True`,"ToolTipService.ToolTip":`{x:Bind Labels.Sort, Mode=OneWay}`},{default:i(()=>[d(a.Button.Flyout,null,{default:i(()=>[d(a.MenuFlyout,null,{default:i(()=>[d(a.MenuFlyoutItem,{Click:`MenuFlyoutItem_Click`,Tag:`rating`,Text:`{x:Bind Labels.ByRating, Mode=OneWay}`}),d(a.MenuFlyoutItem,{Click:`MenuFlyoutItem_Click`,Tag:`match`,Text:`{x:Bind Labels.ByMatch, Mode=OneWay}`}),d(a.MenuFlyoutItem,{Click:`MenuFlyoutItem_Click`,Tag:`distance`,Text:`{x:Bind Labels.ByDistance, Mode=OneWay}`})]),_:1})]),_:1})]),_:1}),d(a.TextBlock,{"x:Name":`Control1Output`,class:`menu-output`,Style:`{StaticResource OutputTextBlockStyle}`,Text:`{x:Bind SortOutput, Mode=OneWay}`,TextWrapping:`Wrap`})]),_:1})]),_:1}),d(a.ControlExample.Output),d(a.ControlExample.Options)]),_:1}),d(a.ControlExample,{"x:Name":`Example2`,SampleDefinition:`MenuFlyout\\MenuflyoutTogglemenuflyoutitemsMenuflyoutseparator.txt`,HeaderText:`{x:Bind Labels.ToggleHeader, Mode=OneWay}`,Theme:`{x:Bind pageTheme, Mode=OneWay}`,Xaml:`{x:Bind ToggleXaml}`},{default:i(()=>[d(a.ControlExample.Example,null,{default:i(()=>[d(a.Button,{"x:Name":`Control2`,Content:`{x:Bind Labels.Options, Mode=OneWay}`},{default:i(()=>[d(a.Button.Flyout,null,{default:i(()=>[d(a.MenuFlyout,null,{default:i(()=>[d(a.MenuFlyoutItem,{Text:`{x:Bind Labels.Reset, Mode=OneWay}`}),d(a.MenuFlyoutSeparator),d(a.ToggleMenuFlyoutItem,{"x:Name":`RepeatToggleMenuFlyoutItem`,IsChecked:`True`,Text:`{x:Bind Labels.Repeat, Mode=OneWay}`}),d(a.ToggleMenuFlyoutItem,{"x:Name":`ShuffleToggleMenuFlyoutItem`,IsChecked:`True`,Text:`{x:Bind Labels.Shuffle, Mode=OneWay}`})]),_:1})]),_:1})]),_:1})]),_:1}),d(a.ControlExample.Output),d(a.ControlExample.Options),d(a.ControlExample.Substitutions,null,{default:i(()=>[d(a.ControlExampleSubstitution,{Key:`RepeatToggle`,Value:`{x:Bind RepeatToggleMenuFlyoutItem.IsChecked, Mode=OneWay}`}),d(a.ControlExampleSubstitution,{Key:`ShuffleToggle`,Value:`{x:Bind ShuffleToggleMenuFlyoutItem.IsChecked, Mode=OneWay}`})]),_:1})]),_:1}),d(a.ControlExample,{"x:Name":`Example3`,SampleDefinition:`MenuFlyout\\MenuflyoutCascadingMenus.txt`,HeaderText:`{x:Bind Labels.CascadingHeader, Mode=OneWay}`,Theme:`{x:Bind pageTheme, Mode=OneWay}`,Xaml:`{x:Bind CascadingXaml}`},{default:i(()=>[d(a.ControlExample.Example,null,{default:i(()=>[d(a.Button,{"x:Name":`Control3`,Content:`{x:Bind Labels.FileOptions, Mode=OneWay}`},{default:i(()=>[d(a.Button.Flyout,null,{default:i(()=>[d(a.MenuFlyout,null,{default:i(()=>[d(a.MenuFlyoutItem,{Text:`{x:Bind Labels.Open, Mode=OneWay}`}),d(a.MenuFlyoutSubItem,{Text:`{x:Bind Labels.SendTo, Mode=OneWay}`},{default:i(()=>[d(a.MenuFlyoutItem,{Text:`{x:Bind Labels.Bluetooth, Mode=OneWay}`}),d(a.MenuFlyoutItem,{Text:`{x:Bind Labels.DesktopShortcut, Mode=OneWay}`}),d(a.MenuFlyoutSubItem,{Text:`{x:Bind Labels.CompressedFile, Mode=OneWay}`},{default:i(()=>[d(a.MenuFlyoutItem,{Text:`{x:Bind Labels.CompressEmail, Mode=OneWay}`}),d(a.MenuFlyoutItem,{Text:`{x:Bind Labels.Compress7z, Mode=OneWay}`}),d(a.MenuFlyoutItem,{Text:`{x:Bind Labels.CompressZip, Mode=OneWay}`})]),_:1})]),_:1})]),_:1})]),_:1})]),_:1})]),_:1}),d(a.ControlExample.Output),d(a.ControlExample.Options)]),_:1}),d(a.ControlExample,{"x:Name":`Example3b`,SampleDefinition:`MenuFlyout\\MenuflyoutSplitmenuflyoutitems.txt`,HeaderText:`{x:Bind Labels.SplitHeader, Mode=OneWay}`,Theme:`{x:Bind pageTheme, Mode=OneWay}`,Xaml:`{x:Bind SplitXaml}`,CSharp:`{x:Bind SplitCSharp}`},{default:i(()=>[d(a.ControlExample.Example,null,{default:i(()=>[d(a.StackPanel,{"x:Name":`Control3b`,class:`menu-example-row`,Orientation:`Horizontal`},{default:i(()=>[d(a.Button,{Content:`{x:Bind Labels.FileOptions, Mode=OneWay}`},{default:i(()=>[d(a.Button.Flyout,null,{default:i(()=>[d(a.MenuFlyout,null,{default:i(()=>[d(a.SplitMenuFlyoutItem,{"x:Name":`SaveSplitItem`,Click:`SplitMenuFlyoutItem_Click`,Text:`{x:Bind Labels.Save, Mode=OneWay}`},{default:i(()=>[d(a.SplitMenuFlyoutItem.Icon,null,{default:i(()=>[d(a.FontIcon,{Glyph:``})]),_:1}),d(a.MenuFlyoutItem,{Click:`SplitMenuFlyoutItem_Click`,Text:`{x:Bind Labels.SaveDocx, Mode=OneWay}`}),d(a.MenuFlyoutItem,{Click:`SplitMenuFlyoutItem_Click`,Text:`{x:Bind Labels.SavePdf, Mode=OneWay}`}),d(a.MenuFlyoutItem,{Click:`SplitMenuFlyoutItem_Click`,Text:`{x:Bind Labels.SaveTxt, Mode=OneWay}`})]),_:1}),d(a.SplitMenuFlyoutItem,{Click:`SplitMenuFlyoutItem_Click`,Icon:`Share`,Text:`{x:Bind Labels.Share, Mode=OneWay}`},{default:i(()=>[d(a.MenuFlyoutItem,{Click:`SplitMenuFlyoutItem_Click`,Text:`{x:Bind Labels.ShareEmail, Mode=OneWay}`}),d(a.MenuFlyoutItem,{Click:`SplitMenuFlyoutItem_Click`,Text:`{x:Bind Labels.ShareLink, Mode=OneWay}`})]),_:1})]),_:1})]),_:1})]),_:1}),d(a.TextBlock,{"x:Name":`Control3bOutput`,class:`menu-output`,Style:`{StaticResource OutputTextBlockStyle}`,Text:`{x:Bind SplitOutput, Mode=OneWay}`,TextWrapping:`Wrap`})]),_:1})]),_:1}),d(a.ControlExample.Output),d(a.ControlExample.Options)]),_:1}),d(a.ControlExample,{"x:Name":`Example4`,SampleDefinition:`MenuFlyout\\MenuflyoutIcons.txt`,HeaderText:`{x:Bind Labels.IconsHeader, Mode=OneWay}`,Theme:`{x:Bind pageTheme, Mode=OneWay}`,Xaml:`{x:Bind IconsXaml}`},{default:i(()=>[d(a.ControlExample.Example,null,{default:i(()=>[d(a.Button,{"x:Name":`Control4`,Content:`{x:Bind Labels.EditOptions, Mode=OneWay}`},{default:i(()=>[d(a.Button.Flyout,null,{default:i(()=>[d(a.MenuFlyout,null,{default:i(()=>[d(a.MenuFlyoutItem,{Text:`{x:Bind Labels.Share, Mode=OneWay}`},{default:i(()=>[d(a.MenuFlyoutItem.Icon,null,{default:i(()=>[d(a.FontIcon,{Glyph:``})]),_:1})]),_:1}),d(a.MenuFlyoutItem,{Icon:`Copy`,Text:`{x:Bind Labels.Copy, Mode=OneWay}`}),d(a.MenuFlyoutItem,{Icon:`Delete`,Text:`{x:Bind Labels.Delete, Mode=OneWay}`}),d(a.MenuFlyoutSeparator),d(a.MenuFlyoutItem,{Text:`{x:Bind Labels.Rename, Mode=OneWay}`}),d(a.MenuFlyoutItem,{Text:`{x:Bind Labels.Select, Mode=OneWay}`})]),_:1})]),_:1})]),_:1})]),_:1}),d(a.ControlExample.Output),d(a.ControlExample.Options)]),_:1}),d(a.ControlExample,{"x:Name":`Example5`,FontFamily:`Segoe UI`,SampleDefinition:`MenuFlyout\\MenuflyoutIconsKeyboardAccelerators.txt`,Loaded:`Example5_Loaded`,HeaderText:`{x:Bind Labels.KeyboardHeader, Mode=OneWay}`,Theme:`{x:Bind pageTheme, Mode=OneWay}`,Xaml:`{x:Bind KeyboardXaml}`},{default:i(()=>[d(a.ControlExample.Example,null,{default:i(()=>[d(a.Button,{"x:Name":`Control5`,Content:`{x:Bind Labels.EditOptions, Mode=OneWay}`},{default:i(()=>[d(a.Button.Flyout,null,{default:i(()=>[d(a.MenuFlyout,null,{default:i(()=>[d(a.MenuFlyoutItem,{Text:`{x:Bind Labels.Share, Mode=OneWay}`},{default:i(()=>[d(a.MenuFlyoutItem.Icon,null,{default:i(()=>[d(a.FontIcon,{Glyph:``})]),_:1}),d(a.MenuFlyoutItem.KeyboardAccelerators,null,{default:i(()=>[d(a.KeyboardAccelerator,{Key:`S`,Modifiers:`Control`})]),_:1})]),_:1}),d(a.MenuFlyoutItem,{FontFamily:`Consolas`,Icon:`Copy`,Text:`{x:Bind Labels.Copy, Mode=OneWay}`},{default:i(()=>[d(a.MenuFlyoutItem.KeyboardAccelerators,null,{default:i(()=>[d(a.KeyboardAccelerator,{Key:`C`,Modifiers:`Control`})]),_:1})]),_:1}),d(a.MenuFlyoutItem,{FontFamily:`Segoe UI`,Icon:`Delete`,Text:`{x:Bind Labels.Delete, Mode=OneWay}`},{default:i(()=>[d(a.MenuFlyoutItem.KeyboardAccelerators,null,{default:i(()=>[d(a.KeyboardAccelerator,{Key:`Delete`})]),_:1})]),_:1}),d(a.MenuFlyoutSeparator),d(a.MenuFlyoutItem,{Text:`{x:Bind Labels.Rename, Mode=OneWay}`}),d(a.MenuFlyoutItem,{Text:`{x:Bind Labels.Select, Mode=OneWay}`})]),_:1})]),_:1})]),_:1})]),_:1}),d(a.ControlExample.Output),d(a.ControlExample.Options)]),_:1}),d(a.ControlExample,{"x:Name":`Example6`,SampleDefinition:`MenuFlyout\\MenuflyoutRadiomenuflyoutitems.txt`,HeaderText:`{x:Bind Labels.RadioHeader, Mode=OneWay}`,Theme:`{x:Bind pageTheme, Mode=OneWay}`,Xaml:`{x:Bind RadioXaml}`},{default:i(()=>[d(a.ControlExample.Example,null,{default:i(()=>[d(a.Button,{"x:Name":`Control6`,Content:`{x:Bind Labels.Options, Mode=OneWay}`},{default:i(()=>[d(a.Button.Flyout,null,{default:i(()=>[d(a.MenuFlyout,null,{default:i(()=>[d(a.RadioMenuFlyoutItem,{GroupName:`OrientationGroup`,Text:`{x:Bind Labels.Landscape, Mode=OneWay}`}),d(a.RadioMenuFlyoutItem,{GroupName:`OrientationGroup`,IsChecked:`True`,Text:`{x:Bind Labels.Portrait, Mode=OneWay}`}),d(a.MenuFlyoutSeparator),d(a.RadioMenuFlyoutItem,{GroupName:`SizeGroup`,Text:`{x:Bind Labels.SmallIcons, Mode=OneWay}`}),d(a.RadioMenuFlyoutItem,{GroupName:`SizeGroup`,IsChecked:`True`,Text:`{x:Bind Labels.MediumIcons, Mode=OneWay}`}),d(a.RadioMenuFlyoutItem,{GroupName:`SizeGroup`,Text:`{x:Bind Labels.LargeIcons, Mode=OneWay}`})]),_:1})]),_:1})]),_:1})]),_:1}),d(a.ControlExample.Output),d(a.ControlExample.Options)]),_:1})]),_:1})]),_:1})]),_:1})]),_:1})}var k=a(D,[[`render`,O],[`__scopeId`,`data-v-a73fd4c1`],[`__file`,`MenuFlyoutPage.vue`]]);export{k as default};