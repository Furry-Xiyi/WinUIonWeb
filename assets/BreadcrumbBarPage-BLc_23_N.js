import{Di as e,Ei as t,Gi as n,Ki as r,Li as i,Wt as a,_i as o,a as s,ai as c,bi as l,cr as u,et as d,o as f,pi as p,si as m,sr as h,t as g,x as _}from"./ScrollViewer-BPcrIWal.js";import{n as v,t as y}from"./BreadcrumbBar-G2hx4bP1.js";import{t as b}from"./Button-eZjdWz9i.js";import{t as x}from"./ControlExample-B9iJR5ik.js";import{t as S}from"./Page-Py1-8l6f.js";import{t as C}from"./StackPanel-BQAa1FiS.js";import{t as w}from"./ToggleButton-BS9pSveu.js";import{t as T}from"./pageState-B4m4LgGs.js";var E=`--- header
A BreadcrumbBar control
--- xaml
<BreadcrumbBar x:Name="BreadcrumbBar1"/>
--- c#
BreadcrumbBar1.ItemsSource = new string[] { "Home", "Documents", "Design", "Northwind", "Images", "Folder1", "Folder2", "Folder3" };`,D=`--- header
BreadCrumbBar Control with Custom DataTemplate
--- xaml
<BreadcrumbBar x:Name="BreadcrumbBar2">
    <BreadcrumbBar.ItemTemplate>
        <DataTemplate x:DataType="l:Folder">
            <BreadcrumbBarItem Content="{Binding}" AutomationProperties.Name="{Binding Name}">
                <BreadcrumbBarItem.ContentTemplate>
                    <DataTemplate>
                        <TextBlock Text="{Binding Name}" />
                    </DataTemplate>
                </BreadcrumbBarItem.ContentTemplate>
            </BreadcrumbBarItem>
        </DataTemplate>
    </BreadcrumbBar.ItemTemplate>
</BreadcrumbBar>
--- c#
public class Folder
{
    public string Name { get; set; }
}

BreadcrumbBar2.ItemsSource = new ObservableCollection<Folder>{
        new Folder { Name = "Home"},
        new Folder { Name = "Folder1" },
        new Folder { Name = "Folder2" },
        new Folder { Name = "Folder3" },
};
BreadcrumbBar2.ItemClicked += BreadcrumbBar2_ItemClicked;

private void BreadcrumbBar2_ItemClicked(BreadcrumbBar sender, BreadcrumbBarItemClickedEventArgs args)
{
    var items = BreadcrumbBar2.ItemsSource as ObservableCollection<Folder>;
    for (int i = items.Count - 1; i >= args.Index + 1; i--)
    {
        items.RemoveAt(i);
    }
}`,O={__name:`BreadcrumbBarPage`,setup(t,{expose:i}){i();let{t:a}=d(),p=o(`currentPage`),{isFavoriteState:m,pageTheme:O,toggleTheme:k,toggleFavorite:A}=T(p?.value||`breadcrumbbar`),j=r({});e(h,j);let M=c(()=>({Title:a(`text.breadcrumbbar`),Description:a(`text.breadcrumbbar-description`),ToggleTheme:a(`gallery.page-header.toggle-theme`),BasicHeader:a(`sample.breadcrumbbar.control`),CustomHeader:a(`sample.breadcrumbbar.custom-data-template`),ResetSample:a(`sample.breadcrumbbar.reset-sample`)})),N=c(()=>a(m.value?`gallery.remove-favorite`:`gallery.add-favorite`)),P=c(()=>m.value?``:``),F=n(``),I=[`sample.breadcrumbbar.home`,`sample.breadcrumbbar.folder-1`,`sample.breadcrumbbar.folder-2`,`sample.breadcrumbbar.folder-3`],L=I.map(e=>({get Name(){return a(e)}})),R=n([...L]),z=c(()=>[a(`sample.breadcrumbbar.home`),a(`sample.breadcrumbbar.documents`),a(`sample.breadcrumbbar.design`),a(`sample.breadcrumbbar.northwind`),a(`sample.breadcrumbbar.images`),a(`sample.breadcrumbbar.folder-1`),a(`sample.breadcrumbbar.folder-2`),a(`sample.breadcrumbbar.folder-3`)]),B=(e,t)=>{let n=e?.ItemsSource;if(Array.isArray(n))for(let e=n.length-1;e>=t.Index+1;--e)n.splice(e,1)},V=()=>{let e=j.BreadcrumbBar2?.ItemsSource;if(Array.isArray(e)){for(let t of L)e.includes(t)||e.push(t);F.value=``,l(()=>{F.value=a(`sample.breadcrumbbar.reset-success`)})}},H=(e,t)=>e.split(/^--- /m).find(e=>e.startsWith(`${t}\n`)||e.startsWith(`${t}\r\n`))?.slice(t.length).trim()??``,U=H(E,`xaml`),W=H(E,`c#`),G=H(D,`xaml`),K=H(D,`c#`);e(u,{Labels:M,FavoriteLabel:N,FavoriteGlyph:P,isFavoriteState:m,pageTheme:O,toggleTheme:k,toggleFavorite:A,FoldersString:z,Folders:R,ResetAnnouncement:F,BreadcrumbBar2_ItemClicked:B,ResetSampleButton_Click:V,BasicXaml:U,BasicCSharp:W,CustomXaml:G,CustomCSharp:K});let q={t:a,currentPage:p,isFavoriteState:m,pageTheme:O,toggleTheme:k,toggleFavorite:A,Names:j,Labels:M,FavoriteLabel:N,FavoriteGlyph:P,ResetAnnouncement:F,folderKeys:I,_defaultFolders:L,Folders:R,FoldersString:z,BreadcrumbBar2_ItemClicked:B,ResetSampleButton_Click:V,sampleSection:H,BasicXaml:U,BasicCSharp:W,CustomXaml:G,CustomCSharp:K,computed:c,inject:o,nextTick:l,provide:e,ref:n,shallowReactive:r,BreadcrumbBar:y,BreadcrumbBarItem:v,Button:b,get DataTemplate(){return _},ControlExample:x,FontIcon:s,Page:S,ScrollViewer:g,StackPanel:C,TextBlock:f,ToggleButton:w,get useI18n(){return d},get xamlNameScopeKey(){return h},get xamlScopeKey(){return u},get createPageState(){return T},get basicSample(){return E},get customSample(){return D}};return Object.defineProperty(q,"__isScriptSetup",{enumerable:!1,value:!0}),q}};function k(e,n,r,a,o,s){return t(),m(a.Page,null,{default:i(()=>[p(a.ScrollViewer,{class:`gallery-page-scroll`,VerticalScrollBarVisibility:`Auto`,VerticalScrollMode:`Auto`},{default:i(()=>[p(a.StackPanel,{class:`gallery-item-page`},{default:i(()=>[p(a.StackPanel,{class:`page-heading`},{default:i(()=>[p(a.TextBlock,{class:`page-header`,Text:`{x:Bind Labels.Title, Mode=OneWay}`,FontSize:`28`,FontWeight:`SemiBold`,TextWrapping:`Wrap`}),p(a.TextBlock,{class:`page-description`,Text:`{x:Bind Labels.Description, Mode=OneWay}`,TextWrapping:`WrapWholeWords`}),p(a.StackPanel,{class:`page-header-actions`,Orientation:`Horizontal`,Spacing:`4`},{default:i(()=>[p(a.Button,{class:`header-action`,Click:`toggleTheme`,"AutomationProperties.Name":`{x:Bind Labels.ToggleTheme, Mode=OneWay}`,"ToolTipService.ToolTip":`{x:Bind Labels.ToggleTheme, Mode=OneWay}`},{default:i(()=>[p(a.FontIcon,{Glyph:``,FontSize:`16`})]),_:1}),p(a.ToggleButton,{class:`header-action`,IsChecked:`{x:Bind isFavoriteState, Mode=OneWay}`,Click:`toggleFavorite`,"AutomationProperties.Name":`{x:Bind FavoriteLabel, Mode=OneWay}`,"ToolTipService.ToolTip":`{x:Bind FavoriteLabel, Mode=OneWay}`},{default:i(()=>[p(a.FontIcon,{Glyph:`{x:Bind FavoriteGlyph, Mode=OneWay}`,FontSize:`16`})]),_:1})]),_:1})]),_:1}),p(a.StackPanel,{class:`gallery-page-content`},{default:i(()=>[p(a.ControlExample,{"x:Name":`Example1`,SampleDefinition:`BreadcrumbBar\\BreadcrumbbarControl.txt`,HeaderText:`{x:Bind Labels.BasicHeader, Mode=OneWay}`,Theme:`{x:Bind pageTheme, Mode=OneWay}`,Xaml:`{x:Bind BasicXaml}`,CSharp:`{x:Bind BasicCSharp}`},{default:i(()=>[p(a.ControlExample.Example,null,{default:i(()=>[p(a.BreadcrumbBar,{"x:Name":`BreadcrumbBar1`,ItemsSource:`{x:Bind FoldersString}`})]),_:1}),p(a.ControlExample.Output),p(a.ControlExample.Options)]),_:1}),p(a.ControlExample,{"x:Name":`Example2`,SampleDefinition:`BreadcrumbBar\\BreadcrumbbarControlCustomDatatemplate.txt`,HeaderText:`{x:Bind Labels.CustomHeader, Mode=OneWay}`,Theme:`{x:Bind pageTheme, Mode=OneWay}`,Xaml:`{x:Bind CustomXaml}`,CSharp:`{x:Bind CustomCSharp}`},{default:i(()=>[p(a.ControlExample.Example,null,{default:i(()=>[p(a.BreadcrumbBar,{"x:Name":`BreadcrumbBar2`,ItemsSource:`{x:Bind Folders, Mode=OneWay}`,ItemClicked:`BreadcrumbBar2_ItemClicked`},{default:i(()=>[p(a.BreadcrumbBar.ItemTemplate,null,{default:i(()=>[p(a.DataTemplate,{"x:DataType":`l:Folder`},{default:i(()=>[p(a.BreadcrumbBarItem,null,{default:i(()=>[p(a.BreadcrumbBarItem.ContentTemplate,null,{default:i(()=>[p(a.DataTemplate,{"x:DataType":`l:Folder`},{default:i(()=>[p(a.TextBlock,{Text:`{x:Bind Name}`,"AutomationProperties.Name":`{x:Bind Name}`})]),_:1})]),_:1})]),_:1})]),_:1})]),_:1})]),_:1})]),_:1}),p(a.ControlExample.Output),p(a.ControlExample.Options,null,{default:i(()=>[p(a.Button,{"x:Name":`ResetSampleBtn`,Click:`ResetSampleButton_Click`,Content:`{x:Bind Labels.ResetSample, Mode=OneWay}`})]),_:1})]),_:1})]),_:1}),p(a.TextBlock,{class:`accessibility-announcement`,Text:`{x:Bind ResetAnnouncement, Mode=OneWay}`,"AutomationProperties.LiveSetting":`Polite`,"aria-live":`polite`})]),_:1})]),_:1})]),_:1})}var A=a(O,[[`render`,k],[`__scopeId`,`data-v-8f773ded`],[`__file`,`BreadcrumbBarPage.vue`]]);export{A as default};