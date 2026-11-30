import{Ai as e,Ci as t,Di as n,Ei as r,Gi as i,Ki as a,Li as o,Lt as s,Wt as c,_i as l,a as u,ai as d,bi as f,cr as p,et as m,fi as h,o as g,oi as _,pi as v,si as y,sr as b,t as x}from"./ScrollViewer-BPcrIWal.js";import{n as S}from"./ContentPresenter-pfOSEoMS.js";import{t as C}from"./Button-eZjdWz9i.js";import{t as w}from"./ControlExample-B9iJR5ik.js";import{t as T}from"./Flyout-DB4MvpxN.js";import{t as E}from"./GridView-Be1YOAgJ.js";import{t as D}from"./Page-Py1-8l6f.js";import{t as O}from"./Rectangle-DfS_zt9x.js";import{t as k}from"./RichEditBox-CxAXmYwj.js";import{t as A}from"./SplitButton-Baf3Vk68.js";import{t as j}from"./StackPanel-BQAa1FiS.js";import{t as M}from"./ToggleButton-BS9pSveu.js";import{t as N}from"./VariableSizedWrapGrid-CNiqWni5.js";import{t as P}from"./pageState-B4m4LgGs.js";var F=`--- header
A SplitButton controlling text color in a RichEditBox
--- xaml
<SplitButton x:Name="myColorButton" Click="myColorButton_Click">
    <Border x:Name="CurrentColor" Width="32" Height="32" Background="Green" CornerRadius="4,0,0,4"/>
    <SplitButton.Flyout>
        <Flyout Placement="Bottom">
            <!-- flyout content -->
        </Flyout>
    </SplitButton.Flyout>
</SplitButton>`,I=`--- header
A SplitButton with text
--- xaml
<SplitButton x:Name="myColorButton">
    Choose color
    <SplitButton.Flyout>
        <Flyout Placement="Bottom">
            <!-- flyout content -->
        </Flyout>
    </SplitButton.Flyout>
</SplitButton>`,L=`// Copyright (c) Microsoft Corporation. All rights reserved.
// Licensed under the MIT License.

using Microsoft.UI;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Media;
using Microsoft.UI.Xaml.Shapes;
using System.Threading.Tasks;

namespace WinUIGallery.ControlPages;

public sealed partial class SplitButtonPage : Page
{
    private Windows.UI.Color currentColor = Colors.Green;

    public SplitButtonPage()
    {
        this.InitializeComponent();

        myRichEditBox.Document.Selection.CharacterFormat.ForegroundColor = currentColor;
        myRichEditBox.Document.Selection.SetText(Microsoft.UI.Text.TextSetOptions.None,
            "Lorem ipsum dolor sit amet, consectetur adipiscing elit, " +
            "sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Tempor commodo ullamcorper a lacus.");
    }

    private void GridView_ItemClick(object sender, ItemClickEventArgs e)
    {
        var rect = (Rectangle)e.ClickedItem;
        var color = ((SolidColorBrush)rect.Fill).Color;
        myRichEditBox.Document.Selection.CharacterFormat.ForegroundColor = color;
        CurrentColor.Background = new SolidColorBrush(color);

        myRichEditBox.Focus(Microsoft.UI.Xaml.FocusState.Keyboard);
        currentColor = color;

        // Delay required to circumvent GridView bug: https://github.com/microsoft/microsoft-ui-xaml/issues/6350
        Task.Delay(10).ContinueWith(_ => myColorButton.Flyout.Hide(), TaskScheduler.FromCurrentSynchronizationContext());
    }

    private void RevealColorButton_Click(object sender, RoutedEventArgs e)
    {
        myColorButtonReveal.Flyout.Hide();
    }

    private void myColorButton_Click(Microsoft.UI.Xaml.Controls.SplitButton sender, Microsoft.UI.Xaml.Controls.SplitButtonClickEventArgs args)
    {
        var border = (Border)sender.Content;
        var color = ((Microsoft.UI.Xaml.Media.SolidColorBrush)border.Background).Color;

        myRichEditBox.Document.Selection.CharacterFormat.ForegroundColor = color;
        currentColor = color;
    }

    private void MyRichEditBox_TextChanged(object sender, RoutedEventArgs e)
    {
        if (myRichEditBox.Document.Selection.CharacterFormat.ForegroundColor != currentColor)
        {
            myRichEditBox.Document.Selection.CharacterFormat.ForegroundColor = currentColor;
        }
    }
}
`,R={__name:`SplitButtonPage`,setup(e,{expose:r}){r();let{t:o}=m(),c=l(`currentPage`),{isFavoriteState:h,pageTheme:_,toggleTheme:v,toggleFavorite:y}=P(c?.value||`splitbutton`),R=a({});n(b,R);let z=d(()=>({PageTitle:o(`text.splitbutton`),Description:o(`text.the-splitbutton-is-a-dropdown-button-but-with-an`),ToggleTheme:o(`gallery.page-header.toggle-theme`),ColorHeader:o(`sample.splitbutton.color-picker`),TextHeader:o(`sample.splitbutton.text`),FontColor:o(`sample.splitbutton.font-color`),FontColorWithText:o(`sample.splitbutton.font-color-with-text`),ChooseColor:o(`sample.choose-color`),Placeholder:o(`sample.type-something-here`),Red:o(`text.red`),Orange:o(`sample.orange`),Yellow:o(`text.yellow`),Green:o(`text.green`),Blue:o(`text.blue`),Indigo:o(`sample.indigo`),Violet:o(`sample.violet`),Gray:o(`sample.gray`),Black:o(`sample.black`)})),B=d(()=>o(h.value?`gallery.remove-favorite`:`gallery.add-favorite`)),V=d(()=>h.value?``:``),H=i(`Green`),U=i(o(`sample.splitbutton.rich-text`)),W=!1,G=(e=!1)=>{if(!W){W=!0;try{let t=R.myRichEditBox;if(!t)return;e&&t.Document.Selection.StartPosition===t.Document.Selection.EndPosition&&t.Document.Selection.SetRange(0,2**53-1),t.Document.Selection.CharacterFormat.ForegroundColor=H.value}finally{W=!1}}},K=async(e,t)=>{let n=t?.ClickedItem,r=n?.Fill??n?.props?.Fill;typeof r==`string`&&(H.value=r,G(),await f(),R.myColorButton?.Flyout?.Hide?.(),R.myRichEditBox?.Focus(`Keyboard`))},q=(e,t)=>{R.myColorButtonReveal?.Flyout?.Hide?.()},J=(e,t)=>G(),Y=(e,t)=>G(!1);t(async()=>{await f(),W=!0;try{let e=R.myRichEditBox;e&&(e.Document.SetText(`None`,U.value),e.Document.GetRange(0,2**53-1).CharacterFormat.ForegroundColor=H.value)}finally{W=!1}});let X=e=>e.split(`--- xaml`)[1]?.split(/\r?\n--- /)[0].trim()??``,Z=X(F),Q=X(I);n(p,{Labels:z,FavoriteLabel:B,FavoriteGlyph:V,isFavoriteState:h,pageTheme:_,toggleTheme:v,toggleFavorite:y,CurrentColorValue:H,EditorText:U,GridView_ItemClick:K,RevealColorButton_Click:q,myColorButton_Click:J,MyRichEditBox_TextChanged:Y,ColorXaml:Z,TextXaml:Q,SplitCSharp:L});let $={t:o,currentPage:c,isFavoriteState:h,pageTheme:_,toggleTheme:v,toggleFavorite:y,Names:R,Labels:z,FavoriteLabel:B,FavoriteGlyph:V,CurrentColorValue:H,EditorText:U,get applyingColor(){return W},set applyingColor(e){W=e},applyColor:G,GridView_ItemClick:K,RevealColorButton_Click:q,myColorButton_Click:J,MyRichEditBox_TextChanged:Y,codePart:X,ColorXaml:Z,TextXaml:Q,computed:d,inject:l,nextTick:f,onMounted:t,provide:n,ref:i,shallowReactive:a,Border:S,Button:C,ControlExample:w,Flyout:T,FontIcon:u,Grid:s,GridView:E,Page:D,Rectangle:O,RichEditBox:k,ScrollViewer:x,SplitButton:A,StackPanel:j,TextBlock:g,ToggleButton:M,VariableSizedWrapGrid:N,get useI18n(){return m},get xamlNameScopeKey(){return b},get xamlScopeKey(){return p},get createPageState(){return P},get colorDefinition(){return F},get textDefinition(){return I},get SplitCSharp(){return L}};return Object.defineProperty($,"__isScriptSetup",{enumerable:!1,value:!0}),$}},z={class:`gallery-item-page`},B={class:`page-heading`},V={class:`page-header-actions`};function H(t,n,i,a,s,c){let l=e(`x:Double`),u=e(`ItemsWrapGrid`),d=e(`ItemsPanelTemplate`),f=e(`Setter`),p=e(`Style`);return r(),y(a.Page,null,{default:o(()=>[v(a.Page.Resources,null,{default:o(()=>[v(l,{"x:Key":`SwatchSize`},{default:o(()=>[...n[0]||=[h(`32`,-1)]]),_:1})]),_:1}),v(a.ScrollViewer,{class:`gallery-page-scroll`,VerticalScrollBarVisibility:`Auto`,VerticalScrollMode:`Auto`},{default:o(()=>[_(`div`,z,[_(`div`,B,[v(a.TextBlock,{class:`page-header`,Text:`{x:Bind Labels.PageTitle, Mode=OneWay}`,FontSize:`28`,FontWeight:`SemiBold`,LineHeight:`32`,Margin:`0,0,72,8`,TextWrapping:`Wrap`}),v(a.TextBlock,{class:`page-description`,Text:`{x:Bind Labels.Description, Mode=OneWay}`,TextWrapping:`WrapWholeWords`}),_(`div`,V,[v(a.Button,{class:`header-action`,Click:`toggleTheme`,"ToolTipService.ToolTip":`{x:Bind Labels.ToggleTheme, Mode=OneWay}`,"AutomationProperties.Name":`{x:Bind Labels.ToggleTheme, Mode=OneWay}`},{default:o(()=>[v(a.FontIcon,{Glyph:``,FontSize:`16`})]),_:1}),v(a.ToggleButton,{class:`header-action`,IsChecked:`{x:Bind isFavoriteState, Mode=OneWay}`,Click:`toggleFavorite`,"ToolTipService.ToolTip":`{x:Bind FavoriteLabel, Mode=OneWay}`,"AutomationProperties.Name":`{x:Bind FavoriteLabel, Mode=OneWay}`},{default:o(()=>[v(a.FontIcon,{Glyph:`{x:Bind FavoriteGlyph, Mode=OneWay}`,FontSize:`16`})]),_:1})])]),v(a.StackPanel,{class:`gallery-page-content`},{default:o(()=>[v(a.ControlExample,{"x:Name":`Example1`,class:`split-example`,SampleDefinition:`SplitButton\\SplitButtonColorPicker.txt`,WebViewHeight:`150`,HeaderText:`{x:Bind Labels.ColorHeader, Mode=OneWay}`,Theme:`{x:Bind pageTheme, Mode=OneWay}`,Xaml:`{x:Bind ColorXaml}`,CSharp:`{x:Bind SplitCSharp}`},{default:o(()=>[v(a.ControlExample.Example,null,{default:o(()=>[v(a.Grid,{"x:Name":`Control1`,ColumnSpacing:`24`},{default:o(()=>[v(a.SplitButton,{"x:Name":`myColorButton`,MinWidth:`0`,MinHeight:`0`,Padding:`0`,VerticalAlignment:`Top`,"AutomationProperties.Name":`{x:Bind Labels.FontColor, Mode=OneWay}`,Click:`myColorButton_Click`},{default:o(()=>[v(a.Border,{"x:Name":`CurrentColor`,Width:`{StaticResource SwatchSize}`,Height:`{StaticResource SwatchSize}`,Margin:`0`,Background:`{x:Bind CurrentColorValue, Mode=OneWay}`,CornerRadius:`4,0,0,4`}),v(a.SplitButton.Flyout,null,{default:o(()=>[v(a.Flyout,{Placement:`Bottom`},{default:o(()=>[v(a.GridView,{IsItemClickEnabled:`True`,ItemClick:`GridView_ItemClick`},{default:o(()=>[v(a.GridView.ItemsPanel,null,{default:o(()=>[v(d,null,{default:o(()=>[v(u,{MaximumRowsOrColumns:`3`,Orientation:`Horizontal`})]),_:1})]),_:1}),v(a.GridView.Resources,null,{default:o(()=>[v(p,{TargetType:`Rectangle`},{default:o(()=>[v(f,{Property:`Width`,Value:`{StaticResource SwatchSize}`}),v(f,{Property:`Height`,Value:`{StaticResource SwatchSize}`}),v(f,{Property:`RadiusX`,Value:`4`}),v(f,{Property:`RadiusY`,Value:`4`})]),_:1})]),_:1}),v(a.GridView.Items,null,{default:o(()=>[v(a.Rectangle,{"AutomationProperties.Name":`{x:Bind Labels.Red, Mode=OneWay}`,Fill:`Red`}),v(a.Rectangle,{"AutomationProperties.Name":`{x:Bind Labels.Orange, Mode=OneWay}`,Fill:`Orange`}),v(a.Rectangle,{"AutomationProperties.Name":`{x:Bind Labels.Yellow, Mode=OneWay}`,Fill:`Yellow`}),v(a.Rectangle,{"AutomationProperties.Name":`{x:Bind Labels.Green, Mode=OneWay}`,Fill:`Green`}),v(a.Rectangle,{"AutomationProperties.Name":`{x:Bind Labels.Blue, Mode=OneWay}`,Fill:`Blue`}),v(a.Rectangle,{"AutomationProperties.Name":`{x:Bind Labels.Indigo, Mode=OneWay}`,Fill:`Indigo`}),v(a.Rectangle,{"AutomationProperties.Name":`{x:Bind Labels.Violet, Mode=OneWay}`,Fill:`Violet`}),v(a.Rectangle,{"AutomationProperties.Name":`{x:Bind Labels.Gray, Mode=OneWay}`,Fill:`Gray`})]),_:1})]),_:1})]),_:1})]),_:1})]),_:1})]),_:1})]),_:1}),v(a.ControlExample.Output),v(a.ControlExample.Options,null,{default:o(()=>[v(a.RichEditBox,{"x:Name":`myRichEditBox`,class:`sample-editor`,Width:`240`,MinHeight:`96`,PlaceholderText:`{x:Bind Labels.Placeholder, Mode=OneWay}`,TextChanged:`MyRichEditBox_TextChanged`})]),_:1})]),_:1}),v(a.ControlExample,{class:`split-example`,SampleDefinition:`SplitButton\\SplitButtonText.txt`,HeaderText:`{x:Bind Labels.TextHeader, Mode=OneWay}`,Theme:`{x:Bind pageTheme, Mode=OneWay}`,Xaml:`{x:Bind TextXaml}`,CSharp:`{x:Bind SplitCSharp}`},{default:o(()=>[v(a.ControlExample.Example,null,{default:o(()=>[v(a.SplitButton,{"x:Name":`myColorButtonReveal`,MinWidth:`0`,MinHeight:`0`,Padding:`5`,VerticalAlignment:`Top`,"AutomationProperties.Name":`{x:Bind Labels.FontColorWithText, Mode=OneWay}`,Content:`{x:Bind Labels.ChooseColor, Mode=OneWay}`},{default:o(()=>[v(a.SplitButton.Flyout,null,{default:o(()=>[v(a.Flyout,{Placement:`Bottom`},{default:o(()=>[v(a.VariableSizedWrapGrid,{MaximumRowsOrColumns:`3`,Orientation:`Horizontal`},{default:o(()=>[v(a.VariableSizedWrapGrid.Resources,null,{default:o(()=>[v(p,{TargetType:`Rectangle`},{default:o(()=>[v(f,{Property:`Width`,Value:`{StaticResource SwatchSize}`}),v(f,{Property:`Height`,Value:`{StaticResource SwatchSize}`}),v(f,{Property:`RadiusX`,Value:`4`}),v(f,{Property:`RadiusY`,Value:`4`})]),_:1}),v(p,{TargetType:`Button`},{default:o(()=>[v(f,{Property:`Padding`,Value:`0`}),v(f,{Property:`MinWidth`,Value:`0`}),v(f,{Property:`MinHeight`,Value:`0`}),v(f,{Property:`Margin`,Value:`6`}),v(f,{Property:`CornerRadius`,Value:`{StaticResource ControlCornerRadius}`})]),_:1})]),_:1}),v(a.Button,{"AutomationProperties.Name":`{x:Bind Labels.Red, Mode=OneWay}`,Click:`RevealColorButton_Click`},{default:o(()=>[v(a.Button.Content,null,{default:o(()=>[v(a.Rectangle,{Fill:`Red`})]),_:1})]),_:1}),v(a.Button,{"AutomationProperties.Name":`{x:Bind Labels.Orange, Mode=OneWay}`,Click:`RevealColorButton_Click`},{default:o(()=>[v(a.Button.Content,null,{default:o(()=>[v(a.Rectangle,{Fill:`Orange`})]),_:1})]),_:1}),v(a.Button,{"AutomationProperties.Name":`{x:Bind Labels.Yellow, Mode=OneWay}`,Click:`RevealColorButton_Click`},{default:o(()=>[v(a.Button.Content,null,{default:o(()=>[v(a.Rectangle,{Fill:`Yellow`})]),_:1})]),_:1}),v(a.Button,{"AutomationProperties.Name":`{x:Bind Labels.Green, Mode=OneWay}`,Click:`RevealColorButton_Click`},{default:o(()=>[v(a.Button.Content,null,{default:o(()=>[v(a.Rectangle,{Fill:`Green`})]),_:1})]),_:1}),v(a.Button,{"AutomationProperties.Name":`{x:Bind Labels.Blue, Mode=OneWay}`,Click:`RevealColorButton_Click`},{default:o(()=>[v(a.Button.Content,null,{default:o(()=>[v(a.Rectangle,{Fill:`Blue`})]),_:1})]),_:1}),v(a.Button,{"AutomationProperties.Name":`{x:Bind Labels.Indigo, Mode=OneWay}`,Click:`RevealColorButton_Click`},{default:o(()=>[v(a.Button.Content,null,{default:o(()=>[v(a.Rectangle,{Fill:`Indigo`})]),_:1})]),_:1}),v(a.Button,{"AutomationProperties.Name":`{x:Bind Labels.Violet, Mode=OneWay}`,Click:`RevealColorButton_Click`},{default:o(()=>[v(a.Button.Content,null,{default:o(()=>[v(a.Rectangle,{Fill:`Violet`})]),_:1})]),_:1}),v(a.Button,{"AutomationProperties.Name":`{x:Bind Labels.Gray, Mode=OneWay}`,Click:`RevealColorButton_Click`},{default:o(()=>[v(a.Button.Content,null,{default:o(()=>[v(a.Rectangle,{Fill:`Gray`})]),_:1})]),_:1}),v(a.Button,{"AutomationProperties.Name":`{x:Bind Labels.Black, Mode=OneWay}`,Click:`RevealColorButton_Click`},{default:o(()=>[v(a.Button.Content,null,{default:o(()=>[v(a.Rectangle,{Fill:`Black`})]),_:1})]),_:1})]),_:1})]),_:1})]),_:1})]),_:1})]),_:1}),v(a.ControlExample.Output),v(a.ControlExample.Options)]),_:1})]),_:1})])]),_:1})]),_:1})}var U=c(R,[[`render`,H],[`__scopeId`,`data-v-518ab18c`],[`__file`,`SplitButtonPage.vue`]]);export{U as default};