import{Di as e,Ei as t,Ki as n,Li as r,Wt as i,_i as a,a as o,ai as s,cr as c,et as l,o as u,pi as d,si as f,sr as p,t as m}from"./ScrollViewer-BPcrIWal.js";import{t as h}from"./Button-eZjdWz9i.js";import{t as g}from"./ControlExample-B9iJR5ik.js";import{t as _}from"./DropDownButton-DOSlRu0o.js";import{t as v}from"./MenuFlyout-CNtxAexK.js";import{n as y}from"./MenuFlyoutItems-JuGFibhN.js";import{t as b}from"./Page-Py1-8l6f.js";import{t as x}from"./StackPanel-BQAa1FiS.js";import{t as S}from"./ToggleButton-BS9pSveu.js";import{t as C}from"./pageState-B4m4LgGs.js";var w=`--- header
Simple DropDownButton
--- xaml
<DropDownButton Content="Email">
    <DropDownButton.Flyout>
        <MenuFlyout Placement="Bottom">
            <MenuFlyoutItem Text="Send"/>
            <MenuFlyoutItem Text="Reply"/>
            <MenuFlyoutItem Text="Reply All"/>
        </MenuFlyout>
    </DropDownButton.Flyout>
</DropDownButton>`,T=`--- header
DropDownButton with Icons
--- xaml
<DropDownButton AutomationProperties.Name="Email">
    <DropDownButton.Content>
        <FontIcon Glyph="&#xE715;"/>
    </DropDownButton.Content>
    <DropDownButton.Flyout>
        <MenuFlyout Placement="Bottom">
            <MenuFlyoutItem Text="Send">
                <MenuFlyoutItem.Icon>
                    <FontIcon Glyph="&#xE725;"/>
                </MenuFlyoutItem.Icon>
            </MenuFlyoutItem>
            <MenuFlyoutItem Text="Reply">
                <MenuFlyoutItem.Icon>
                    <FontIcon Glyph="&#xE8CA;"/>
                </MenuFlyoutItem.Icon>
            </MenuFlyoutItem>
            <MenuFlyoutItem Text="Reply All">
                <MenuFlyoutItem.Icon>
                    <FontIcon Glyph="&#xE8C2;"/>
                </MenuFlyoutItem.Icon>
            </MenuFlyoutItem>
        </MenuFlyout>
    </DropDownButton.Flyout>
</DropDownButton>`,E=`// Copyright (c) Microsoft Corporation. All rights reserved.
// Licensed under the MIT License.

using Microsoft.UI.Xaml.Controls;

namespace WinUIGallery.ControlPages;

public sealed partial class DropDownButtonPage : Page
{
    public DropDownButtonPage()
    {
        this.InitializeComponent();
    }
}
`,D={__name:`DropDownButtonPage`,setup(t,{expose:r}){r();let{t:i}=l(),d=a(`currentPage`),{isFavoriteState:f,pageTheme:D,toggleTheme:O,toggleFavorite:k}=C(d?.value||`dropdownbutton`),A=n({});e(p,A);let j=s(()=>({PageTitle:i(`text.dropdownbutton`),Description:i(`text.a-dropdownbutton-is-a-button-that-displays-a-che`),ToggleTheme:i(`gallery.page-header.toggle-theme`),SimpleHeader:i(`sample.dropdownbutton.simple`),IconHeader:i(`sample.dropdownbutton.icons`),Email:i(`text.email`),Send:i(`text.send`),Reply:i(`text.reply`),ReplyAll:i(`text.reply-all`)})),M=s(()=>i(f.value?`gallery.remove-favorite`:`gallery.add-favorite`)),N=s(()=>f.value?``:``),P=e=>e.split(`--- xaml`)[1]?.split(/\r?\n--- /)[0].trim()??``,F=P(w),I=P(T);e(c,{Labels:j,FavoriteLabel:M,FavoriteGlyph:N,isFavoriteState:f,pageTheme:D,toggleTheme:O,toggleFavorite:k,SimpleXaml:F,IconXaml:I,DropDownCSharp:E});let L={t:i,currentPage:d,isFavoriteState:f,pageTheme:D,toggleTheme:O,toggleFavorite:k,Names:A,Labels:j,FavoriteLabel:M,FavoriteGlyph:N,sampleXaml:P,SimpleXaml:F,IconXaml:I,computed:s,inject:a,provide:e,shallowReactive:n,Button:h,ControlExample:g,DropDownButton:_,FontIcon:o,MenuFlyout:v,get MenuFlyoutItem(){return y},Page:b,ScrollViewer:m,StackPanel:x,TextBlock:u,ToggleButton:S,get useI18n(){return l},get xamlNameScopeKey(){return p},get xamlScopeKey(){return c},get createPageState(){return C},get simpleDefinition(){return w},get iconDefinition(){return T},get DropDownCSharp(){return E}};return Object.defineProperty(L,"__isScriptSetup",{enumerable:!1,value:!0}),L}};function O(e,n,i,a,o,s){return t(),f(a.Page,null,{default:r(()=>[d(a.ScrollViewer,{class:`gallery-page-scroll`,VerticalScrollBarVisibility:`Auto`,VerticalScrollMode:`Auto`},{default:r(()=>[d(a.StackPanel,{class:`gallery-item-page`},{default:r(()=>[d(a.StackPanel,{class:`page-heading`},{default:r(()=>[d(a.TextBlock,{class:`page-header`,Text:`{x:Bind Labels.PageTitle, Mode=OneWay}`,FontSize:`28`,FontWeight:`SemiBold`,LineHeight:`32`,Margin:`0,0,72,8`,TextWrapping:`Wrap`}),d(a.TextBlock,{class:`page-description`,Text:`{x:Bind Labels.Description, Mode=OneWay}`,TextWrapping:`WrapWholeWords`}),d(a.StackPanel,{class:`page-header-actions`,Orientation:`Horizontal`},{default:r(()=>[d(a.Button,{class:`header-action`,Click:`toggleTheme`,"ToolTipService.ToolTip":`{x:Bind Labels.ToggleTheme, Mode=OneWay}`,"AutomationProperties.Name":`{x:Bind Labels.ToggleTheme, Mode=OneWay}`},{default:r(()=>[d(a.FontIcon,{Glyph:``,FontSize:`16`})]),_:1}),d(a.ToggleButton,{class:`header-action`,IsChecked:`{x:Bind isFavoriteState, Mode=OneWay}`,Click:`toggleFavorite`,"ToolTipService.ToolTip":`{x:Bind FavoriteLabel, Mode=OneWay}`,"AutomationProperties.Name":`{x:Bind FavoriteLabel, Mode=OneWay}`},{default:r(()=>[d(a.FontIcon,{Glyph:`{x:Bind FavoriteGlyph, Mode=OneWay}`,FontSize:`16`})]),_:1})]),_:1})]),_:1}),d(a.StackPanel,{class:`gallery-page-content`},{default:r(()=>[d(a.ControlExample,{SampleDefinition:`DropDownButton\\DropDownButtonSimple.txt`,HeaderText:`{x:Bind Labels.SimpleHeader, Mode=OneWay}`,Theme:`{x:Bind pageTheme, Mode=OneWay}`,Xaml:`{x:Bind SimpleXaml, Mode=OneWay}`,CSharp:`{x:Bind DropDownCSharp}`},{default:r(()=>[d(a.ControlExample.Example,null,{default:r(()=>[d(a.StackPanel,{"x:Name":`Control1`,Orientation:`Horizontal`},{default:r(()=>[d(a.DropDownButton,{Content:`{x:Bind Labels.Email, Mode=OneWay}`},{default:r(()=>[d(a.DropDownButton.Flyout,null,{default:r(()=>[d(a.MenuFlyout,{Placement:`BottomEdgeAlignedLeft`},{default:r(()=>[d(a.MenuFlyoutItem,{Text:`{x:Bind Labels.Send, Mode=OneWay}`}),d(a.MenuFlyoutItem,{Text:`{x:Bind Labels.Reply, Mode=OneWay}`}),d(a.MenuFlyoutItem,{Text:`{x:Bind Labels.ReplyAll, Mode=OneWay}`})]),_:1})]),_:1})]),_:1})]),_:1})]),_:1}),d(a.ControlExample.Output),d(a.ControlExample.Options)]),_:1}),d(a.ControlExample,{SampleDefinition:`DropDownButton\\DropDownButtonIcon.txt`,HeaderText:`{x:Bind Labels.IconHeader, Mode=OneWay}`,Theme:`{x:Bind pageTheme, Mode=OneWay}`,Xaml:`{x:Bind IconXaml, Mode=OneWay}`,CSharp:`{x:Bind DropDownCSharp}`},{default:r(()=>[d(a.ControlExample.Example,null,{default:r(()=>[d(a.StackPanel,{"x:Name":`Control2`,Orientation:`Horizontal`},{default:r(()=>[d(a.DropDownButton,{"AutomationProperties.Name":`{x:Bind Labels.Email, Mode=OneWay}`},{default:r(()=>[d(a.DropDownButton.Content,null,{default:r(()=>[d(a.FontIcon,{Glyph:``})]),_:1}),d(a.DropDownButton.Flyout,null,{default:r(()=>[d(a.MenuFlyout,{Placement:`BottomEdgeAlignedLeft`},{default:r(()=>[d(a.MenuFlyoutItem,{Text:`{x:Bind Labels.Send, Mode=OneWay}`},{default:r(()=>[d(a.MenuFlyoutItem.Icon,null,{default:r(()=>[d(a.FontIcon,{Glyph:``})]),_:1})]),_:1}),d(a.MenuFlyoutItem,{Text:`{x:Bind Labels.Reply, Mode=OneWay}`},{default:r(()=>[d(a.MenuFlyoutItem.Icon,null,{default:r(()=>[d(a.FontIcon,{Glyph:``})]),_:1})]),_:1}),d(a.MenuFlyoutItem,{Text:`{x:Bind Labels.ReplyAll, Mode=OneWay}`},{default:r(()=>[d(a.MenuFlyoutItem.Icon,null,{default:r(()=>[d(a.FontIcon,{Glyph:``})]),_:1})]),_:1})]),_:1})]),_:1})]),_:1})]),_:1})]),_:1}),d(a.ControlExample.Output),d(a.ControlExample.Options)]),_:1})]),_:1})]),_:1})]),_:1})]),_:1})}var k=i(D,[[`render`,O],[`__scopeId`,`data-v-01dcef31`],[`__file`,`DropDownButtonPage.vue`]]);export{k as default};