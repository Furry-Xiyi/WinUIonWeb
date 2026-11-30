import{Di as e,Ei as t,Ki as n,Li as r,Wt as i,_i as a,a as o,ai as s,cr as c,et as l,o as u,pi as d,si as f,sr as p,t as m}from"./ScrollViewer-BPcrIWal.js";import{t as h}from"./Button-eZjdWz9i.js";import{t as g}from"./ControlExample-B9iJR5ik.js";import{n as _,t as v}from"./MenuBarItem-Bnv1-Cp4.js";import{c as y,d as b,l as x,n as S,t as C}from"./MenuFlyoutItems-JuGFibhN.js";import{t as w}from"./Page-Py1-8l6f.js";import{t as T}from"./StackPanel-BQAa1FiS.js";import{t as E}from"./ToggleButton-BS9pSveu.js";import{t as D}from"./pageState-B4m4LgGs.js";var O=`--- header
A simple MenuBar
--- xaml
<MenuBar>
    <MenuBarItem Title="File">
        <MenuFlyoutItem Text="New"/>
        <MenuFlyoutItem Text="Open..."/>
        <MenuFlyoutItem Text="Save"/>
        <MenuFlyoutItem Text="Exit"/>
    </MenuBarItem>

    <MenuBarItem Title="Edit">
        <MenuFlyoutItem Text="Undo"/>
        <MenuFlyoutItem Text="Cut"/>
        <MenuFlyoutItem Text="Copy"/>
        <MenuFlyoutItem Text="Paste"/>
    </MenuBarItem>

    <MenuBarItem Title="Help">
        <MenuFlyoutItem Text="About"/>
    </MenuBarItem>
</MenuBar>
`,k=`--- header
MenuBar with keyboard accelerators
--- xaml
<MenuBar>
  <MenuBarItem Title="File">
    <MenuFlyoutItem Text="New">
      <MenuFlyoutItem.KeyboardAccelerators>
        <KeyboardAccelerator Modifiers="Control" Key="N"/>
      </MenuFlyoutItem.KeyboardAccelerators>
    </MenuFlyoutItem>
    <MenuFlyoutItem Text="Open...">
      <MenuFlyoutItem.KeyboardAccelerators>
        <KeyboardAccelerator Modifiers="Control" Key="O"/>
      </MenuFlyoutItem.KeyboardAccelerators>
    </MenuFlyoutItem>
    <MenuFlyoutItem Text="Save">
      <MenuFlyoutItem.KeyboardAccelerators>
        <KeyboardAccelerator Modifiers="Control" Key="S"/>
      </MenuFlyoutItem.KeyboardAccelerators>
    </MenuFlyoutItem>
    <MenuFlyoutItem Text="Exit">
      <MenuFlyoutItem.KeyboardAccelerators>
        <KeyboardAccelerator Modifiers="Control" Key="E"/>
      </MenuFlyoutItem.KeyboardAccelerators>
    </MenuFlyoutItem>
  </MenuBarItem>

  <MenuBarItem Title="Edit">
    <MenuFlyoutItem Text="Undo">
      <MenuFlyoutItem.KeyboardAccelerators>
        <KeyboardAccelerator Modifiers="Control" Key="Z"/>
      </MenuFlyoutItem.KeyboardAccelerators>
    </MenuFlyoutItem>
    <MenuFlyoutItem Text="Cut">
      <MenuFlyoutItem.KeyboardAccelerators>
        <KeyboardAccelerator Modifiers="Control" Key="X"/>
      </MenuFlyoutItem.KeyboardAccelerators>
    </MenuFlyoutItem>
    <MenuFlyoutItem Text="Copy">
      <MenuFlyoutItem.KeyboardAccelerators>
        <KeyboardAccelerator Modifiers="Control" Key="C"/>
      </MenuFlyoutItem.KeyboardAccelerators>
    </MenuFlyoutItem>
    <MenuFlyoutItem Text="Paste">
      <MenuFlyoutItem.KeyboardAccelerators>
        <KeyboardAccelerator Modifiers="Control" Key="V"/>
      </MenuFlyoutItem.KeyboardAccelerators>
    </MenuFlyoutItem>
  </MenuBarItem>

  <MenuBarItem Title="Help">
    <MenuFlyoutItem Text="About">
      <MenuFlyoutItem.KeyboardAccelerators>
        <KeyboardAccelerator Modifiers="Control" Key="I"/>
      </MenuFlyoutItem.KeyboardAccelerators>
    </MenuFlyoutItem>
  </MenuBarItem>
</MenuBar>
`,A=`--- header
MenuBar with submenus, separators, and radio items
--- xaml
<MenuBar>
    <MenuBarItem Title="File">
        <MenuFlyoutSubItem Text="New">
            <MenuFlyoutItem Text="Plain Text Document"/>
            <MenuFlyoutItem Text="Rich Text Document"/>
            <MenuFlyoutItem Text="Other Formats..."/>
        </MenuFlyoutSubItem>
        <MenuFlyoutItem Text="Open..."/>
        <MenuFlyoutItem Text="Save"/>
        <MenuFlyoutSeparator />
        <MenuFlyoutItem Text="Exit"/>
    </MenuBarItem>

    <MenuBarItem Title="Edit">
        <MenuFlyoutItem Text="Undo"/>
        <MenuFlyoutItem Text="Cut"/>
        <MenuFlyoutItem Text="Copy"/>
        <MenuFlyoutItem Text="Paste"/>
    </MenuBarItem>

    <MenuBarItem Title="View">
        <MenuFlyoutItem Text="Output"/>
        <MenuFlyoutSeparator/>
        <RadioMenuFlyoutItem Text="Landscape" GroupName="OrientationGroup"/>
        <RadioMenuFlyoutItem Text="Portrait" GroupName="OrientationGroup" IsChecked="True"/>
        <MenuFlyoutSeparator/>
        <RadioMenuFlyoutItem Text="Small icons" GroupName="SizeGroup"/>
        <RadioMenuFlyoutItem Text="Medium icons" IsChecked="True" GroupName="SizeGroup"/>
        <RadioMenuFlyoutItem Text="Large icons" GroupName="SizeGroup"/>
    </MenuBarItem>

    <MenuBarItem Title="Help">
        <MenuFlyoutItem Text="About"/>
    </MenuBarItem>
</MenuBar>
`,j={__name:`MenuBarPage`,setup(t,{expose:r}){r();let{t:i}=l(),d=a(`currentPage`),{isFavoriteState:f,pageTheme:j,toggleTheme:M,toggleFavorite:N}=D(d?.value||`menubar`),P=n({});e(p,P);let F=s(()=>({Title:i(`text.menubar`),Description:i(`text.the-menubar-simplifies-the-creation-of-basic-men`),ToggleTheme:i(`gallery.page-header.toggle-theme`),SimpleHeader:i(`text.a-simple-menubar`),KeyboardHeader:i(`sample.menubar.keyboard`),SubmenusHeader:i(`sample.menubar.submenus`),File:i(`MenuBarSample_File.Title`),Edit:i(`MenuBarSample_Edit.Title`),View:i(`MenuBarSample_View.Title`),Help:i(`MenuBarSample_Help.Title`),New:i(`MenuBarSample_New.Text`),Open:i(`MenuBarSample_Open.Text`),Save:i(`MenuBarSample_Save.Text`),Exit:i(`MenuBarSample_Exit.Text`),Undo:i(`MenuBarSample_Undo.Text`),Cut:i(`MenuBarSample_Cut.Text`),Copy:i(`MenuBarSample_Copy.Text`),Paste:i(`MenuBarSample_Paste.Text`),About:i(`MenuBarSample_About.Text`),PlainText:i(`MenuBarSample_PlainText.Text`),RichText:i(`MenuBarSample_RichText.Text`),OtherFormats:i(`MenuBarSample_OtherFormats.Text`),Output:i(`MenuBarSample_Output.Text`),Landscape:i(`MenuBarSample_Landscape.Text`),Portrait:i(`MenuBarSample_Portrait.Text`),SmallIcons:i(`MenuBarSample_SmallIcons.Text`),MediumIcons:i(`MenuBarSample_MediumIcons.Text`),LargeIcons:i(`MenuBarSample_LargeIcons.Text`)})),I=s(()=>i(f.value?`gallery.remove-favorite`:`gallery.add-favorite`)),L=s(()=>f.value?``:``),R=n({o:null,t:null,z:null}),z=e=>e?i(`sample.menubar.clicked-output`,{value:e.Text}):``,B=s(()=>({Simple:z(R.o),Keyboard:z(R.t),Submenus:z(R.z)})),V=e=>{let t=String(e?.Name??``).slice(0,1);Object.prototype.hasOwnProperty.call(R,t)&&(R[t]=e)},H=e=>e.split(/^--- xaml\s*\r?\n/m)[1]?.trim()??``,U=H(O),W=H(k),G=H(A);e(c,{Labels:F,FavoriteLabel:I,FavoriteGlyph:L,isFavoriteState:f,pageTheme:j,toggleTheme:M,toggleFavorite:N,Outputs:B,OnElementClicked:V,SimpleXaml:U,KeyboardXaml:W,SubmenusXaml:G});let K={t:i,currentPage:d,isFavoriteState:f,pageTheme:j,toggleTheme:M,toggleFavorite:N,Names:P,Labels:F,FavoriteLabel:I,FavoriteGlyph:L,SelectedItems:R,selectedOutput:z,Outputs:B,OnElementClicked:V,sampleXaml:H,SimpleXaml:U,KeyboardXaml:W,SubmenusXaml:G,computed:s,inject:a,provide:e,shallowReactive:n,Button:h,ControlExample:g,FontIcon:o,MenuBar:_,MenuBarItem:v,get KeyboardAccelerator(){return C},get MenuFlyoutItem(){return S},get MenuFlyoutSeparator(){return y},get MenuFlyoutSubItem(){return x},get RadioMenuFlyoutItem(){return b},Page:w,ScrollViewer:m,StackPanel:T,TextBlock:u,ToggleButton:E,get useI18n(){return l},get xamlNameScopeKey(){return p},get xamlScopeKey(){return c},get createPageState(){return D},get simpleSample(){return O},get keyboardSample(){return k},get submenusSample(){return A}};return Object.defineProperty(K,"__isScriptSetup",{enumerable:!1,value:!0}),K}};function M(e,n,i,a,o,s){return t(),f(a.Page,null,{default:r(()=>[d(a.ScrollViewer,{class:`gallery-page-scroll`,VerticalScrollBarVisibility:`Auto`,VerticalScrollMode:`Auto`},{default:r(()=>[d(a.StackPanel,{class:`gallery-item-page`},{default:r(()=>[d(a.StackPanel,{class:`page-heading`},{default:r(()=>[d(a.TextBlock,{class:`page-header`,Text:`{x:Bind Labels.Title, Mode=OneWay}`,FontSize:`28`,FontWeight:`SemiBold`,TextWrapping:`Wrap`}),d(a.TextBlock,{class:`page-description`,Text:`{x:Bind Labels.Description, Mode=OneWay}`,TextWrapping:`WrapWholeWords`}),d(a.StackPanel,{class:`page-header-actions`,Orientation:`Horizontal`,Spacing:`4`},{default:r(()=>[d(a.Button,{class:`header-action`,Click:`toggleTheme`,"AutomationProperties.Name":`{x:Bind Labels.ToggleTheme, Mode=OneWay}`,"ToolTipService.ToolTip":`{x:Bind Labels.ToggleTheme, Mode=OneWay}`},{default:r(()=>[d(a.FontIcon,{Glyph:``,FontSize:`16`})]),_:1}),d(a.ToggleButton,{class:`header-action`,IsChecked:`{x:Bind isFavoriteState, Mode=OneWay}`,Click:`toggleFavorite`,"AutomationProperties.Name":`{x:Bind FavoriteLabel, Mode=OneWay}`,"ToolTipService.ToolTip":`{x:Bind FavoriteLabel, Mode=OneWay}`},{default:r(()=>[d(a.FontIcon,{Glyph:`{x:Bind FavoriteGlyph, Mode=OneWay}`,FontSize:`16`})]),_:1})]),_:1})]),_:1}),d(a.StackPanel,{class:`gallery-page-content`},{default:r(()=>[d(a.ControlExample,{SampleDefinition:`MenuBar\\SimpleMenubar.txt`,HeaderText:`{x:Bind Labels.SimpleHeader, Mode=OneWay}`,Theme:`{x:Bind pageTheme, Mode=OneWay}`,Xaml:`{x:Bind SimpleXaml}`},{default:r(()=>[d(a.ControlExample.Example,null,{default:r(()=>[d(a.StackPanel,{class:`menubar-example-stack`},{default:r(()=>[d(a.TextBlock,{"x:Name":`SelectedOptionText`,class:`menubar-output`,Text:`{x:Bind Outputs.Simple, Mode=OneWay}`,TextWrapping:`Wrap`}),d(a.MenuBar,{"x:Name":`Example1`},{default:r(()=>[d(a.MenuBarItem,{"x:Uid":`MenuBarSample_File`,Title:`{x:Bind Labels.File, Mode=OneWay}`},{default:r(()=>[d(a.MenuFlyoutItem,{"x:Name":`o1`,"x:Uid":`MenuBarSample_New`,Text:`{x:Bind Labels.New, Mode=OneWay}`,Click:`OnElementClicked`}),d(a.MenuFlyoutItem,{"x:Name":`o2`,"x:Uid":`MenuBarSample_Open`,Text:`{x:Bind Labels.Open, Mode=OneWay}`,Click:`OnElementClicked`}),d(a.MenuFlyoutItem,{"x:Name":`o3`,"x:Uid":`MenuBarSample_Save`,Text:`{x:Bind Labels.Save, Mode=OneWay}`,Click:`OnElementClicked`}),d(a.MenuFlyoutItem,{"x:Name":`o4`,"x:Uid":`MenuBarSample_Exit`,Text:`{x:Bind Labels.Exit, Mode=OneWay}`,Click:`OnElementClicked`})]),_:1}),d(a.MenuBarItem,{"x:Uid":`MenuBarSample_Edit`,Title:`{x:Bind Labels.Edit, Mode=OneWay}`},{default:r(()=>[d(a.MenuFlyoutItem,{"x:Name":`o5`,"x:Uid":`MenuBarSample_Undo`,Text:`{x:Bind Labels.Undo, Mode=OneWay}`,Click:`OnElementClicked`}),d(a.MenuFlyoutItem,{"x:Name":`o6`,"x:Uid":`MenuBarSample_Cut`,Text:`{x:Bind Labels.Cut, Mode=OneWay}`,Click:`OnElementClicked`}),d(a.MenuFlyoutItem,{"x:Name":`o7`,"x:Uid":`MenuBarSample_Copy`,Text:`{x:Bind Labels.Copy, Mode=OneWay}`,Click:`OnElementClicked`}),d(a.MenuFlyoutItem,{"x:Name":`o8`,"x:Uid":`MenuBarSample_Paste`,Text:`{x:Bind Labels.Paste, Mode=OneWay}`,Click:`OnElementClicked`})]),_:1}),d(a.MenuBarItem,{"x:Uid":`MenuBarSample_Help`,Title:`{x:Bind Labels.Help, Mode=OneWay}`},{default:r(()=>[d(a.MenuFlyoutItem,{"x:Name":`o9`,"x:Uid":`MenuBarSample_About`,Text:`{x:Bind Labels.About, Mode=OneWay}`,Click:`OnElementClicked`})]),_:1})]),_:1})]),_:1})]),_:1})]),_:1}),d(a.ControlExample,{SampleDefinition:`MenuBar\\MenubarKeyboardAccelerators.txt`,HeaderText:`{x:Bind Labels.KeyboardHeader, Mode=OneWay}`,Theme:`{x:Bind pageTheme, Mode=OneWay}`,Xaml:`{x:Bind KeyboardXaml}`},{default:r(()=>[d(a.ControlExample.Example,null,{default:r(()=>[d(a.StackPanel,{class:`menubar-example-stack`},{default:r(()=>[d(a.TextBlock,{"x:Name":`SelectedOptionText1`,class:`menubar-output`,Text:`{x:Bind Outputs.Keyboard, Mode=OneWay}`,TextWrapping:`Wrap`}),d(a.MenuBar,{"x:Name":`Example2`},{default:r(()=>[d(a.MenuBarItem,{"x:Uid":`MenuBarSample_File`,Title:`{x:Bind Labels.File, Mode=OneWay}`},{default:r(()=>[d(a.MenuFlyoutItem,{"x:Name":`t2`,"x:Uid":`MenuBarSample_New`,Text:`{x:Bind Labels.New, Mode=OneWay}`,Click:`OnElementClicked`},{default:r(()=>[d(a.MenuFlyoutItem.KeyboardAccelerators,null,{default:r(()=>[d(a.KeyboardAccelerator,{Key:`N`,Modifiers:`Control`})]),_:1})]),_:1}),d(a.MenuFlyoutItem,{"x:Name":`t1`,"x:Uid":`MenuBarSample_Open`,Text:`{x:Bind Labels.Open, Mode=OneWay}`,Click:`OnElementClicked`},{default:r(()=>[d(a.MenuFlyoutItem.KeyboardAccelerators,null,{default:r(()=>[d(a.KeyboardAccelerator,{Key:`O`,Modifiers:`Control`})]),_:1})]),_:1}),d(a.MenuFlyoutItem,{"x:Name":`t3`,"x:Uid":`MenuBarSample_Save`,Text:`{x:Bind Labels.Save, Mode=OneWay}`,Click:`OnElementClicked`},{default:r(()=>[d(a.MenuFlyoutItem.KeyboardAccelerators,null,{default:r(()=>[d(a.KeyboardAccelerator,{Key:`S`,Modifiers:`Control`})]),_:1})]),_:1}),d(a.MenuFlyoutItem,{"x:Name":`t4`,"x:Uid":`MenuBarSample_Exit`,Text:`{x:Bind Labels.Exit, Mode=OneWay}`,Click:`OnElementClicked`},{default:r(()=>[d(a.MenuFlyoutItem.KeyboardAccelerators,null,{default:r(()=>[d(a.KeyboardAccelerator,{Key:`E`,Modifiers:`Control`})]),_:1})]),_:1})]),_:1}),d(a.MenuBarItem,{"x:Uid":`MenuBarSample_Edit`,Title:`{x:Bind Labels.Edit, Mode=OneWay}`},{default:r(()=>[d(a.MenuFlyoutItem,{"x:Name":`t5`,"x:Uid":`MenuBarSample_Undo`,Text:`{x:Bind Labels.Undo, Mode=OneWay}`,Click:`OnElementClicked`},{default:r(()=>[d(a.MenuFlyoutItem.KeyboardAccelerators,null,{default:r(()=>[d(a.KeyboardAccelerator,{Key:`Z`,Modifiers:`Control`})]),_:1})]),_:1}),d(a.MenuFlyoutItem,{"x:Name":`t6`,"x:Uid":`MenuBarSample_Cut`,Text:`{x:Bind Labels.Cut, Mode=OneWay}`,Click:`OnElementClicked`},{default:r(()=>[d(a.MenuFlyoutItem.KeyboardAccelerators,null,{default:r(()=>[d(a.KeyboardAccelerator,{Key:`X`,Modifiers:`Control`})]),_:1})]),_:1}),d(a.MenuFlyoutItem,{"x:Name":`t7`,"x:Uid":`MenuBarSample_Copy`,Text:`{x:Bind Labels.Copy, Mode=OneWay}`,Click:`OnElementClicked`},{default:r(()=>[d(a.MenuFlyoutItem.KeyboardAccelerators,null,{default:r(()=>[d(a.KeyboardAccelerator,{Key:`C`,Modifiers:`Control`})]),_:1})]),_:1}),d(a.MenuFlyoutItem,{"x:Name":`t8`,"x:Uid":`MenuBarSample_Paste`,Text:`{x:Bind Labels.Paste, Mode=OneWay}`,Click:`OnElementClicked`},{default:r(()=>[d(a.MenuFlyoutItem.KeyboardAccelerators,null,{default:r(()=>[d(a.KeyboardAccelerator,{Key:`V`,Modifiers:`Control`})]),_:1})]),_:1})]),_:1}),d(a.MenuBarItem,{"x:Uid":`MenuBarSample_Help`,Title:`{x:Bind Labels.Help, Mode=OneWay}`},{default:r(()=>[d(a.MenuFlyoutItem,{"x:Name":`t9`,"x:Uid":`MenuBarSample_About`,Text:`{x:Bind Labels.About, Mode=OneWay}`,Click:`OnElementClicked`},{default:r(()=>[d(a.MenuFlyoutItem.KeyboardAccelerators,null,{default:r(()=>[d(a.KeyboardAccelerator,{Key:`I`,Modifiers:`Control`})]),_:1})]),_:1})]),_:1})]),_:1})]),_:1})]),_:1})]),_:1}),d(a.ControlExample,{SampleDefinition:`MenuBar\\MenubarSubmenusSeparatorsRadio.txt`,HeaderText:`{x:Bind Labels.SubmenusHeader, Mode=OneWay}`,Theme:`{x:Bind pageTheme, Mode=OneWay}`,Xaml:`{x:Bind SubmenusXaml}`},{default:r(()=>[d(a.ControlExample.Example,null,{default:r(()=>[d(a.StackPanel,{class:`menubar-example-stack`},{default:r(()=>[d(a.TextBlock,{"x:Name":`SelectedOptionText2`,class:`menubar-output`,Text:`{x:Bind Outputs.Submenus, Mode=OneWay}`,TextWrapping:`Wrap`}),d(a.MenuBar,{"x:Name":`Example3`},{default:r(()=>[d(a.MenuBarItem,{"x:Uid":`MenuBarSample_File`,Title:`{x:Bind Labels.File, Mode=OneWay}`},{default:r(()=>[d(a.MenuFlyoutSubItem,{"x:Uid":`MenuBarSample_New`,Text:`{x:Bind Labels.New, Mode=OneWay}`},{default:r(()=>[d(a.MenuFlyoutItem,{"x:Name":`z1`,"x:Uid":`MenuBarSample_PlainText`,Text:`{x:Bind Labels.PlainText, Mode=OneWay}`,Click:`OnElementClicked`}),d(a.MenuFlyoutItem,{"x:Name":`z2`,"x:Uid":`MenuBarSample_RichText`,Text:`{x:Bind Labels.RichText, Mode=OneWay}`,Click:`OnElementClicked`}),d(a.MenuFlyoutItem,{"x:Name":`z3`,"x:Uid":`MenuBarSample_OtherFormats`,Text:`{x:Bind Labels.OtherFormats, Mode=OneWay}`,Click:`OnElementClicked`})]),_:1}),d(a.MenuFlyoutItem,{"x:Name":`z4`,"x:Uid":`MenuBarSample_Open`,Text:`{x:Bind Labels.Open, Mode=OneWay}`,Click:`OnElementClicked`}),d(a.MenuFlyoutItem,{"x:Name":`z5`,"x:Uid":`MenuBarSample_Save`,Text:`{x:Bind Labels.Save, Mode=OneWay}`,Click:`OnElementClicked`}),d(a.MenuFlyoutSeparator),d(a.MenuFlyoutItem,{"x:Name":`z6`,"x:Uid":`MenuBarSample_Exit`,Text:`{x:Bind Labels.Exit, Mode=OneWay}`,Click:`OnElementClicked`})]),_:1}),d(a.MenuBarItem,{"x:Uid":`MenuBarSample_Edit`,Title:`{x:Bind Labels.Edit, Mode=OneWay}`},{default:r(()=>[d(a.MenuFlyoutItem,{"x:Name":`z7`,"x:Uid":`MenuBarSample_Undo`,Text:`{x:Bind Labels.Undo, Mode=OneWay}`,Click:`OnElementClicked`}),d(a.MenuFlyoutItem,{"x:Name":`z8`,"x:Uid":`MenuBarSample_Cut`,Text:`{x:Bind Labels.Cut, Mode=OneWay}`,Click:`OnElementClicked`}),d(a.MenuFlyoutItem,{"x:Name":`z9`,"x:Uid":`MenuBarSample_Copy`,Text:`{x:Bind Labels.Copy, Mode=OneWay}`,Click:`OnElementClicked`}),d(a.MenuFlyoutItem,{"x:Name":`z11`,"x:Uid":`MenuBarSample_Paste`,Text:`{x:Bind Labels.Paste, Mode=OneWay}`,Click:`OnElementClicked`})]),_:1}),d(a.MenuBarItem,{"x:Uid":`MenuBarSample_View`,Title:`{x:Bind Labels.View, Mode=OneWay}`},{default:r(()=>[d(a.MenuFlyoutItem,{"x:Name":`z12`,"x:Uid":`MenuBarSample_Output`,Text:`{x:Bind Labels.Output, Mode=OneWay}`,Click:`OnElementClicked`}),d(a.MenuFlyoutSeparator),d(a.RadioMenuFlyoutItem,{"x:Name":`z13`,"x:Uid":`MenuBarSample_Landscape`,Text:`{x:Bind Labels.Landscape, Mode=OneWay}`,Click:`OnElementClicked`,GroupName:`OrientationGroup`}),d(a.RadioMenuFlyoutItem,{"x:Name":`z14`,"x:Uid":`MenuBarSample_Portrait`,Text:`{x:Bind Labels.Portrait, Mode=OneWay}`,Click:`OnElementClicked`,GroupName:`OrientationGroup`,IsChecked:`True`}),d(a.MenuFlyoutSeparator),d(a.RadioMenuFlyoutItem,{"x:Name":`z15`,"x:Uid":`MenuBarSample_SmallIcons`,Text:`{x:Bind Labels.SmallIcons, Mode=OneWay}`,Click:`OnElementClicked`,GroupName:`SizeGroup`}),d(a.RadioMenuFlyoutItem,{"x:Name":`z16`,"x:Uid":`MenuBarSample_MediumIcons`,Text:`{x:Bind Labels.MediumIcons, Mode=OneWay}`,Click:`OnElementClicked`,GroupName:`SizeGroup`,IsChecked:`True`}),d(a.RadioMenuFlyoutItem,{"x:Name":`z17`,"x:Uid":`MenuBarSample_LargeIcons`,Text:`{x:Bind Labels.LargeIcons, Mode=OneWay}`,Click:`OnElementClicked`,GroupName:`SizeGroup`})]),_:1}),d(a.MenuBarItem,{"x:Uid":`MenuBarSample_Help`,Title:`{x:Bind Labels.Help, Mode=OneWay}`},{default:r(()=>[d(a.MenuFlyoutItem,{"x:Name":`z18`,"x:Uid":`MenuBarSample_About`,Text:`{x:Bind Labels.About, Mode=OneWay}`,Click:`OnElementClicked`})]),_:1})]),_:1})]),_:1})]),_:1})]),_:1})]),_:1})]),_:1})]),_:1})]),_:1})}var N=i(j,[[`render`,M],[`__scopeId`,`data-v-91ff16f4`],[`__file`,`MenuBarPage.vue`]]);export{N as default};