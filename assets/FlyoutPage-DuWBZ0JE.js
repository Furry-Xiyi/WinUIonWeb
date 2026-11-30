import{Di as e,Ei as t,Ki as n,Li as r,Wt as i,_i as a,ai as o,et as s,o as c,oi as l,pi as u,si as d,sr as f,t as p}from"./ScrollViewer-BPcrIWal.js";import{t as m}from"./Button-eZjdWz9i.js";import{t as h}from"./ControlExample-B9iJR5ik.js";import{t as g}from"./Flyout-DB4MvpxN.js";import{t as _}from"./Page-Py1-8l6f.js";import{t as v}from"./StackPanel-BQAa1FiS.js";import{t as y}from"./ToggleButton-BS9pSveu.js";import{t as b}from"./pageState-B4m4LgGs.js";var x=`--- header
A button with a flyout
--- xaml
<Button Content="Empty cart">
    <Button.Flyout>
        <Flyout>
            <StackPanel>
                <TextBlock Style="{ThemeResource BaseTextBlockStyle}" Text="All items will be removed. Do you want to continue?" Margin="0,0,0,12" />
                <Button Click="DeleteConfirmation_Click" Content="Yes, empty my cart" />
            </StackPanel>
        </Flyout>
    </Button.Flyout>
</Button>`,S=`// Copyright (c) Microsoft Corporation. All rights reserved.
// Licensed under the MIT License.

using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;

namespace WinUIGallery.ControlPages;

public sealed partial class FlyoutPage : Page
{
    public FlyoutPage()
    {
        this.InitializeComponent();
    }

    private void DeleteConfirmation_Click(object sender, RoutedEventArgs e)
    {
        if (this.Control1.Flyout is Flyout f)
        {
            f.Hide();
        }
    }
}
`,C={__name:`FlyoutPage`,setup(t,{expose:r}){r();let{t:i}=s(),l=o(()=>({Title:i(`text.flyout`),Description:i(`text.a-flyout-displays-lightweight-ui-that-is-either`),ExampleHeader:i(`text.a-button-with-a-flyout`),EmptyCart:i(`sample.flyout.empty-cart`),RemoveAll:i(`sample.flyout.remove-all`),ConfirmEmpty:i(`sample.flyout.confirm-empty`),SharedFlyout:i(`sample.flyout.shared`),ChangeTheme:i(`sample.navigationview.change-theme`)})),u=n({});e(f,u);let d=a(`currentPage`),C=o(()=>d?.value||`flyout`),{isFavoriteState:w,pageTheme:T,toggleTheme:E,toggleFavorite:D}=b(C.value),O={t:i,Strings:l,controls:u,currentPage:d,pageKey:C,isFavoriteState:w,pageTheme:T,toggleTheme:E,toggleFavorite:D,favoriteGlyph:o(()=>w.value?``:``),FavoriteLabel:o(()=>i(w.value?`sample.navigationview.remove-favorite`:`sample.navigationview.add-favorite`)),DeleteConfirmation_Click:()=>{u.Control1?.Flyout?.Hide()},buttonFlyoutCode:x.split(`--- xaml`)[1].trim(),buttonFlyoutCSharp:S,computed:o,inject:a,provide:e,shallowReactive:n,Button:m,ControlExample:h,Flyout:g,Page:_,ScrollViewer:p,StackPanel:v,TextBlock:c,ToggleButton:y,get createPageState(){return b},get useI18n(){return s},get xamlNameScopeKey(){return f},get buttonFlyoutSample(){return x},get buttonFlyoutCSharpSample(){return S}};return Object.defineProperty(O,"__isScriptSetup",{enumerable:!1,value:!0}),O}},w={class:`gallery-item-page`},T={class:`page-heading`},E={class:`page-header-actions`};function D(e,n,i,a,o,s){return t(),d(a.Page,null,{default:r(()=>[u(a.Page.Resources,null,{default:r(()=>[u(a.Flyout,{"x:Key":`SharedFlyout`},{default:r(()=>[u(a.StackPanel,null,{default:r(()=>[u(a.TextBlock,{Text:`{x:Bind Strings.SharedFlyout, Mode=OneWay}`})]),_:1})]),_:1})]),_:1}),u(a.ScrollViewer,{class:`gallery-page-scroll`,VerticalScrollBarVisibility:`Auto`,VerticalScrollMode:`Auto`},{default:r(()=>[l(`div`,w,[l(`div`,T,[u(a.TextBlock,{class:`page-header`,Text:`{x:Bind Strings.Title, Mode=OneWay}`}),u(a.TextBlock,{class:`page-description`,Text:`{x:Bind Strings.Description, Mode=OneWay}`,TextWrapping:`WrapWholeWords`}),l(`div`,E,[u(a.Button,{class:`header-action`,Click:`toggleTheme`,"ToolTipService.ToolTip":`{x:Bind Strings.ChangeTheme, Mode=OneWay}`},{default:r(()=>[u(a.TextBlock,{class:`icon`,Text:``})]),_:1}),u(a.ToggleButton,{IsChecked:`{x:Bind isFavoriteState, Mode=OneWay}`,class:`header-action`,"ToolTipService.ToolTip":`{x:Bind FavoriteLabel, Mode=OneWay}`,Click:`toggleFavorite`},{default:r(()=>[u(a.TextBlock,{class:`icon`,Text:`{x:Bind favoriteGlyph, Mode=OneWay}`})]),_:1})])]),u(a.StackPanel,{class:`gallery-page-content`},{default:r(()=>[u(a.ControlExample,{HeaderText:`{x:Bind Strings.ExampleHeader, Mode=OneWay}`,SampleDefinition:`Flyout\\ButtonFlyout.txt`,Theme:`{x:Bind pageTheme, Mode=OneWay}`,Xaml:`{x:Bind buttonFlyoutCode, Mode=OneWay}`,CSharp:`{x:Bind buttonFlyoutCSharp, Mode=OneWay}`},{default:r(()=>[u(a.ControlExample.Example,null,{default:r(()=>[u(a.Button,{"x:Name":`Control1`,Content:`{x:Bind Strings.EmptyCart, Mode=OneWay}`},{default:r(()=>[u(a.Button.Flyout,null,{default:r(()=>[u(a.Flyout,null,{default:r(()=>[u(a.StackPanel,null,{default:r(()=>[u(a.TextBlock,{Margin:`0,0,0,12`,Style:`{ThemeResource BaseTextBlockStyle}`,Text:`{x:Bind Strings.RemoveAll, Mode=OneWay}`,TextWrapping:`WrapWholeWords`}),u(a.Button,{Click:`DeleteConfirmation_Click`,Content:`{x:Bind Strings.ConfirmEmpty, Mode=OneWay}`})]),_:1})]),_:1})]),_:1})]),_:1})]),_:1}),u(a.ControlExample.Output),u(a.ControlExample.Options)]),_:1})]),_:1})])]),_:1})]),_:1})}var O=i(C,[[`render`,D],[`__scopeId`,`data-v-5f52e00c`],[`__file`,`FlyoutPage.vue`]]);export{O as default};