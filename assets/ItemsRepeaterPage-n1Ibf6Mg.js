import{A as e,Ei as t,Gi as n,Li as r,Lt as ee,O as i,Wt as a,_i as o,ai as s,et as c,k as te,mi as l,o as ne,pi as u,s as re,si as d,t as ie,x as ae,xi as f}from"./ScrollViewer-BPcrIWal.js";import{n as oe}from"./ContentPresenter-pfOSEoMS.js";import{t as se}from"./Ellipse-DejGzpD-.js";import{t as ce}from"./Button-eZjdWz9i.js";import{s as le}from"./ItemsView-CiF-DAaK.js";import{t as ue}from"./ControlExample-B9iJR5ik.js";import{t as de}from"./ItemsRepeater-DW6KkelW.js";import{t as fe}from"./ItemsRepeaterScrollHost-CxGSiyJL.js";import{t as pe}from"./Page-Py1-8l6f.js";import{t as me}from"./RadioButtons-DY79Ro5d.js";import{t as he}from"./RadioButton-C_y3UF3v.js";import{t as ge}from"./Rectangle-DfS_zt9x.js";import{t as _e}from"./StackPanel-BQAa1FiS.js";import{t as ve}from"./TextBox-Bk7ZjDXj.js";import{t as ye}from"./ToggleButton-BS9pSveu.js";import{t as be}from"./pageState-B4m4LgGs.js";var xe=String.raw`public sealed partial class ItemsRepeaterPage : ItemsPageBase
{
    private Random random = new Random();
    private int MaxLength = 425;
    public ObservableCollection<Bar>? BarItems;

    public ItemsRepeaterPage()
    {
        InitializeComponent();
        InitializeData();
    }

    private void InitializeData()
    {
        BarItems = new ObservableCollection<Bar>();
        BarItems.Add(new Bar(300, MaxLength));
        BarItems.Add(new Bar(25, MaxLength));
        BarItems.Add(new Bar(175, MaxLength));
        repeater.ItemsSource = BarItems;
    }

    private void AddBtn_Click(object sender, RoutedEventArgs e)
    {
        BarItems?.Add(new Bar(random.Next(MaxLength), MaxLength));
        DeleteBtn.IsEnabled = true;
    }

    private void DeleteBtn_Click(object sender, RoutedEventArgs e)
    {
        if (BarItems?.Count > 0)
        {
            BarItems.RemoveAt(0);
            DeleteBtn.IsEnabled = BarItems.Count > 0;
        }
    }

    private void RadioBtn_Click(object sender, SelectionChangedEventArgs e)
    {
        if (((sender as RadioButtons)?.SelectedItem as FrameworkElement)?.Tag is not string layoutKey)
        {
            return;
        }

        string itemTemplateKey;
        if (layoutKey == nameof(VerticalStackLayout))
        {
            itemTemplateKey = "HorizontalBarTemplate";
            repeater.MaxWidth = MaxLength + 12;
        }
        else if (layoutKey == nameof(HorizontalStackLayout))
        {
            itemTemplateKey = "VerticalBarTemplate";
            repeater.MaxWidth = 6000;
        }
        else
        {
            itemTemplateKey = "CircularTemplate";
            repeater.MaxWidth = 540;
        }

        repeater.Layout = Resources[layoutKey] as VirtualizingLayout;
        repeater.ItemTemplate = Resources[itemTemplateKey] as DataTemplate;
        repeater.ItemsSource = BarItems;
    }
}

public class Bar
{
    public Bar(double length, int max)
    {
        Length = length;
        MaxLength = max;

        Height = length / 4;
        MaxHeight = max / 4;

        Diameter = length / 6;
        MaxDiameter = max / 6;
    }
    public double Length { get; set; }
    public int MaxLength { get; set; }

    public double Height { get; set; }
    public double MaxHeight { get; set; }

    public double Diameter { get; set; }
    public double MaxDiameter { get; set; }
}`,Se=String.raw`public partial class MyDataTemplateSelector : DataTemplateSelector
{
    public DataTemplate? Normal { get; set; }
    public DataTemplate? Accent { get; set; }

    protected override DataTemplate? SelectTemplateCore(object item)
    {
        if ((int)item % 2 == 0)
        {
            return Normal;
        }
        else
        {
            return Accent;
        }
    }
}`,Ce=String.raw`<!-- XAML Code -->

<!-- This is the ItemsRepeater used in this example: -->
<ItemsRepeater x:Name="MixedTypeRepeater"
               Margin="0,0,12,0"
               HorizontalAlignment="Stretch"
               ItemTemplate="{StaticResource StringOrIntTemplateSelector}">

    <ItemsRepeater.Layout>
        <UniformGridLayout MinItemWidth="200" MinItemHeight="200"/>
    </ItemsRepeater.Layout>
</ItemsRepeater>

<!-- The ItemsSource is bound in the C# code-behind to an ObservableCollection called
StringsAndInts. StringsAndInts has both string objects and integer objects. The ItemTemplate
is a DataTemplateSelector called StringOrIntTemplateSelector, and is defined in the
code-behind and shown in the C# code-behind section below. The layout is a simple
UniformGridLayout where each item is a 200x200 square. -->

<!-- StringOrIntTemplateSelector assesses the type of an item, and returns StringDataTemplate if
the item is a string, and IntDataTemplate if the item is an integer.
The XAML code directly below binds the DataTemplateSelector to those two data templates, and
defines each of them: -->

<StringOrIntTemplateSelector x:Key="StringOrIntTemplateSelector"
                             StringTemplate="{StaticResource StringDataTemplate}"
                             IntTemplate="{StaticResource IntDataTemplate}"/>

<DataTemplate x:Key="StringDataTemplate" x:DataType="x:String">
    <Grid Background="{ThemeResource SystemControlBackgroundAccentBrush}" Margin="10">
        <TextBlock Padding="10" Text="{x:Bind}"
                   Foreground="{ThemeResource SystemControlForegroundChromeWhiteBrush}"
                   HorizontalAlignment="Center" TextWrapping="Wrap"
                   VerticalAlignment="Center"/>
     </Grid>
</DataTemplate>

<DataTemplate x:Key="IntDataTemplate" x:DataType="x:Int32">
    <Grid Background="{ThemeResource SystemControlBackgroundChromeMediumBrush}" Margin="10">
        <TextBlock Padding="10" Text="{x:Bind}"
                   Style="{StaticResource HeaderTextBlockStyle}"
                   HorizontalAlignment="Center" VerticalAlignment="Center"/>
    </Grid>
</DataTemplate>`,we=String.raw`// C# code-behind

public class StringOrIntTemplateSelector : DataTemplateSelector
{
    // Define the (currently empty) data templates to return
    // These will be "filled-in" in the XAML code.
    public DataTemplate? StringTemplate { get; set; }

    public DataTemplate? IntTemplate { get; set; }

    protected override DataTemplate? SelectTemplateCore(object item)
    {
        // Return the correct data template based on the item's type.
        if (item.GetType() == typeof(String))
        {
            return StringTemplate;
        }
        else if (item.GetType() == typeof(int))
        {
            return IntTemplate;
        }
        else
        {
            return null;
        }
    }
}`,Te=String.raw`<!-- The nested ItemsRepeater experience is achieved by creating one ItemsRepeater (outerRepeater below)
and creating another ItemsRepeater (innerRepeater below) inside the outer one's DataTemplate. Below is
the outer ItemsRepeater definition and the DataTemplate it uses. -->

<ScrollViewer HorizontalScrollMode="Auto" HorizontalScrollBarVisibility="Auto">
    <ItemsRepeater
        x:Name="outerRepeater"
        VerticalAlignment="Top"
        ItemTemplate ="{StaticResource CategoryTemplate}">
        <ItemsRepeater.Layout>
           <StackLayout Orientation="Vertical" />
        </ItemsRepeater.Layout>
    </ItemsRepeater>
</ScrollViewer>

<DataTemplate x:Key="CategoryTemplate" x:DataType="l:NestedCategory">
    <StackPanel>
        <TextBlock Text="{x:Bind CategoryName}" Padding="8" Style="{StaticResource TitleTextBlockStyle}"/>
        <ItemsRepeater x:Name="innerRepeater"
                            ItemsSource="{x:Bind CategoryItems}"
                            ItemTemplate="{StaticResource StringDataTemplate}">
            <ItemsRepeater.Layout>
                <StackLayout Orientation="Horizontal" />
            </ItemsRepeater.Layout>
        </ItemsRepeater>
    </StackPanel>
</DataTemplate>

<!-- The DataTemplate shown above is bound to a custom-class type called NestedCategory,
which is defined in the code-behind. NestedCategory objects have the following two attributes:
a CategoryName (string), and a collection of strings called CategoryItems. -->

<!-- The inner ItemsRepeater is bound to its own, separate DataTemplate called StringDataTemplate: -->

<DataTemplate x:Key="StringDataTemplate" x:DataType="x:String">
    <Grid Background="{ThemeResource SystemControlBackgroundAccentBrush}" Margin="10">
        <TextBlock Padding="10" Text="{x:Bind}"
                   Foreground="{ThemeResource SystemControlForegroundChromeWhiteBrush}"
                   HorizontalAlignment="Center" TextWrapping="Wrap" VerticalAlignment="Center"/>
    </Grid>
</DataTemplate>`,Ee=String.raw`public class NestedCategory
{
    public string CategoryName { get; set; }
    public ObservableCollection<string> CategoryItems { get; set; }
    public NestedCategory(string catName, ObservableCollection<string> catItems)
    {
        CategoryName = catName;
        CategoryItems = catItems;
    }
}`,De=String.raw`<Grid>
    <Grid.ColumnDefinitions>
        <ColumnDefinition Width="1*" />
        <ColumnDefinition Width="1*" />
    </Grid.ColumnDefinitions>
     <ScrollViewer
        x:Name="Animated_ScrollViewer"
        Grid.Column="0"
        Width="250"
        Height="175">
        <ItemsRepeater
            x:Name="animatedScrollRepeater"
            GettingFocus="OnAnimatedScrollRepeaterGettingFocus"
            KeyDown="OnAnimatedScrollRepeaterKeyDown">
            <DataTemplate x:DataType="x:String">
                <Button
                    HorizontalAlignment="Stretch"
                    Background="{x:Bind}"
                    Click="OnAnimatedItemClicked"
                    Content="{x:Bind}"
                    Foreground="{ThemeResource TextFillColorInverseBrush}"
                    GotFocus="OnAnimatedItemGotFocus" />
            </DataTemplate>
        </ItemsRepeater>
    </ScrollViewer>
     <Rectangle
        x:Name="colorRectangle"
        Grid.Column="1"
        Width="150"
        Height="150"
        Margin="10,0,0,0"
        AutomationProperties.Name="ColorRectangle"
        Stroke="{ThemeResource SystemControlForegroundBaseHighBrush}" />
</Grid>`,Oe=String.raw`private void OnAnimatedItemGotFocus(object sender, RoutedEventArgs e)
    {
        if (sender is not FrameworkElement item)
        {
            return;
        }

        // Store the last focused Index so we can land back on it when focus leaves
        // and comes back to the repeater.
        PreviouslyFocusedAnimatedScrollRepeaterIndex = animatedScrollRepeater.GetElementIndex(sender as UIElement);

        item.StartBringIntoView(new BringIntoViewOptions()
        {
            VerticalAlignmentRatio = 0.5,
            AnimationDesired = true,
        });
    }
    private void OnAnimatedScrollRepeaterGettingFocus(UIElement sender, GettingFocusEventArgs args)
    {
        // If we have a previously focused index and focus moving from outside the repeater to inside,
        // then we can pick the previously focused index and land on that item again.
        var lastFocus = args.OldFocusedElement as UIElement;
        if (PreviouslyFocusedAnimatedScrollRepeaterIndex != -1 &&
            lastFocus != null && animatedScrollRepeater.GetElementIndex(lastFocus) == -1)
        {
            var item = animatedScrollRepeater.TryGetElement(PreviouslyFocusedAnimatedScrollRepeaterIndex);
            args.NewFocusedElement = item;
        }
    }

    private void OnAnimatedItemClicked(object sender, RoutedEventArgs e)
    {
        if (sender is not Button senderBtn)
        {
            return;
        }

        // Update corresponding rectangle with selected color
        colorRectangle.Fill = senderBtn.Background;
        // announce visual change to automation
        UIHelper.AnnounceActionForAccessibility(senderBtn, $"Rectangle color set to {senderBtn.Content}", "RectangleChangedNotificationActivityId");
        SetUIANamesForSelectedEntry(senderBtn);
    }


    /* This function occurs each time an element is made ready for use.
     * This is necessary for virtualization. */
    private void OnElementPrepared(Microsoft.UI.Xaml.Controls.ItemsRepeater sender, Microsoft.UI.Xaml.Controls.ItemsRepeaterElementPreparedEventArgs args)
    {
        var item = ElementCompositionPreview.GetElementVisual(args.Element);
        var svVisual = ElementCompositionPreview.GetElementVisual(Animated_ScrollViewer);
        var scrollProperties = ElementCompositionPreview.GetScrollViewerManipulationPropertySet(Animated_ScrollViewer);

        var scaleExpresion = scrollProperties.Compositor.CreateExpressionAnimation();
        scaleExpresion.SetReferenceParameter("svVisual", svVisual);
        scaleExpresion.SetReferenceParameter("scrollProperties", scrollProperties);
        scaleExpresion.SetReferenceParameter("item", item);

        // Scale the item based on the distance of the item relative to the center of the viewport.
        scaleExpresion.Expression = "1 - abs((svVisual.Size.Y/2 - scrollProperties.Translation.Y) - (item.Offset.Y + item.Size.Y/2))*(.25/(svVisual.Size.Y/2))";

        // Animate the item to change size based on distance from center of viewpoint
        item.StartAnimation("Scale.X", scaleExpresion);
        item.StartAnimation("Scale.Y", scaleExpresion);
        var centerPointExpression = scrollProperties.Compositor.CreateExpressionAnimation();
        centerPointExpression.SetReferenceParameter("item", item);
        centerPointExpression.Expression = "Vector3(item.Size.X/2, item.Size.Y/2, 0)";
        item.StartAnimation("CenterPoint", centerPointExpression);
    }

    private void SetUIANamesForSelectedEntry(Button selectedItem)
    {
        if (LastSelectedColorButton != null && LastSelectedColorButton.Content is string content)
        {
            AutomationProperties.SetName(LastSelectedColorButton, content);
        }

        AutomationProperties.SetName(selectedItem, (string)selectedItem.Content + " , selected");
        LastSelectedColorButton = selectedItem;
    }

private void OnAnimatedScrollRepeaterKeyDown(object sender, KeyRoutedEventArgs e)
    {
        if (e.Handled != true)
        {
            var targetIndex = -1;
            if (e.Key == Windows.System.VirtualKey.Home)
            {
                targetIndex = PreviouslyFocusedAnimatedScrollRepeaterIndex != 0 ? 0 : -1;
            }
            else if (e.Key == Windows.System.VirtualKey.End)
            {
                targetIndex = PreviouslyFocusedAnimatedScrollRepeaterIndex != animatedScrollRepeater.ItemsSourceView.Count - 1 ?
                    animatedScrollRepeater.ItemsSourceView.Count - 1 : -1;
            }

            if (targetIndex != -1)
            {
                var element = animatedScrollRepeater.GetOrCreateElement(targetIndex);
                element.StartBringIntoView();
                (element as Control)?.Focus(FocusState.Programmatic);
                e.Handled = true;
            }
        }
    }`,ke=String.raw`<Grid Height="600">
                <Grid.ColumnDefinitions>
                    <ColumnDefinition Width="1*" />
                    <ColumnDefinition Width="1*" />
                </Grid.ColumnDefinitions>
                <ItemsRepeaterScrollHost x:Name="tracker" Grid.Column="0">
                    <ScrollViewer>
                        <ItemsRepeater x:Name="VariedImageSizeRepeater" ItemTemplate="{StaticResource RecipeTemplate}">
                            <ItemsRepeater.Layout>
                                <layouts:VariedImageSizeLayout Width="200" />
                            </ItemsRepeater.Layout>
                        </ItemsRepeater>
                    </ScrollViewer>
                </ItemsRepeaterScrollHost>

                <StackPanel Grid.Column="1" Margin="10,0,0,0">
                    <TextBox
                        x:Name="FilterRecipes"
                        Width="200"
                        Margin="0,0,0,20"
                        HorizontalAlignment="Left"
                        VerticalAlignment="Top"
                        Header="Filter by ingredient..."
                        TextChanged="FilterRecipes_FilterChanged" />
                    <TextBlock Margin="0,0,0,10" Text="Sort by number of ingredients" />
                    <Button
                        Margin="0,0,0,5"
                        Click="OnSortAscClick"
                        Content="Least to most" />
                    <Button Click="OnSortDesClick" Content="Most to least" />
                </StackPanel>
            </Grid>

<DataTemplate x:Key="RecipeTemplate" x:DataType="local:Recipe">
            <StackPanel
                Margin="5"
                Background="{ThemeResource SystemControlBackgroundBaseLowBrush}"
                BorderThickness="1">
                <StackPanel
                    Height="75"
                    Margin="8"
                    Background="{x:Bind Color}"
                    Opacity=".8">
                    <TextBlock
                        Padding="12"
                        FontSize="35"
                        Foreground="{ThemeResource SystemControlForegroundAltHighBrush}"
                        Text="{x:Bind Num.ToString()}"
                        TextAlignment="Center" />
                </StackPanel>
                <TextBlock
                    x:Name="recipeName"
                    Margin="15,0,10,0"
                    Style="{StaticResource TitleTextBlockStyle}"
                    Text="{x:Bind Name}"
                    TextWrapping="Wrap" />
                <TextBlock
                    Margin="15,0,15,15"
                    Style="{StaticResource BodyTextBlockStyle}"
                    Text="{x:Bind Ingredients}" />
            </StackPanel>
        </DataTemplate>`,Ae=String.raw`// C# Code

// ==========================  Recipe class used for items ==========================
public class Recipe
{
    public int Num { get; set; }
    public string Ingredients { get; set; } = string.Empty;
    public List<string> IngList { get; set; } = [];
    public string Name { get; set; } = string.Empty;
    public string Color { get; set; } = string.Empty;
    public int NumIngredients
    {
        get
        {
            return IngList.Count();
        }
    }

    public void RandomizeIngredients()
    {
        // To give the items different heights for visual variety, give recipes
        // random numbers of random "extra" ingredients
        Random rndNum = new Random();
        Random rndIng = new Random();

        ObservableCollection<string> extras = new ObservableCollection<string>{
                                                        "Garlic",
                                                        "Lemon",
                                                        "Butter",
                                                        "Lime",
                                                        "Feta Cheese",
                                                        "Parmesan Cheese",
                                                        "Breadcrumbs"};
        for (int i =0; i < rndNum.Next(0,4); i++)
        {
            string newIng = extras[rndIng.Next(0, 6)];
            // If the ingredient is not already present in the recipe, add it
            if (!IngList.Contains(newIng))
            {
                Ingredients += "\n" + newIng;
                IngList.Add(newIng);
            }
        }

    }
}

// ==========================  Data source class ==========================
/* To hold the recipe items, a data source class was created called MyItemsSource. The class
   inherits from IList and IKeyIndexMapping interfaces, basically creating a collection class
   that can easily filter and sort its items. Important methods are shown below, but full source
   code can be found in WinUI Gallery repo. See the linked ItemsRepeater guidance documentation as
   well for a full tutorial on how to implement this type of class. */

public class MyItemsSource : IList,
                             Microsoft.UI.Xaml.Controls.IKeyIndexMapping,
                             INotifyCollectionChanged
{
    private List<Recipe> inner = new List<Recipe>();

    public MyItemsSource(IEnumerable<Recipe> collection)
    {
        InitializeCollection(collection);
    }

    public void InitializeCollection(IEnumerable<Recipe> collection)
    {
        inner.Clear();
        if (collection != null)
        {
            inner.AddRange(collection);
        }

        if (CollectionChanged != null)
        {
            CollectionChanged?.Invoke(
                this,
                new NotifyCollectionChangedEventArgs(NotifyCollectionChangedAction.Reset));
        }
    }

    //...

    public string KeyFromIndex(int index)
    {
        return inner[index].Num.ToString();
    }

    public int IndexFromKey(string key)
    {
        foreach (Recipe item in inner)
        {
            if (item.Num.ToString() == key)
            {
                return inner.IndexOf(item);
            }
        }
        return -1;
    }
    // ...

}

// ========================== Initialization code ==========================

public MyItemsSource filteredRecipeData = new MyItemsSource(null);
public List<Recipe> staticRecipeData;

private void InitializeData()
{
    // ...
    // Create a list of Recipe objects, initializing each of them with a random number,
    // correlating name, and random color to associate with it.
    var rnd = new Random();
    List<Recipe> tempList = new List<Recipe>(
                              Enumerable.Range(0, 1000).Select(k =>
                                new Recipe
                                  {
                                    Num = k,
                                    Name = "Recipe " + k.ToString(),
                                    Color = colors[k % 15 + 1]
                                }));

    // The lists fruits, vegetables, grains, and proteins were all populated with strings.
    // This loop goes through each Recipe item and populates its ingredients list with one
    // string from each list/category, then randomizes the ingredients list by adding extras.
    foreach (Recipe rec in tempList)
    {
        string fruitOption = fruits[rnd.Next(0, 6)];
        string vegOption = vegetables[rnd.Next(0, 6)];
        string grainOption = grains[rnd.Next(0, 6)];
        string proteinOption = proteins[rnd.Next(0, 6)];
        rec.Ingredients = "\n" + fruitOption + "\n" + vegOption + "\n" +
        grainOption + "\n" + proteinOption;
        rec.IngList = new List<string>() { fruitOption, vegOption, grainOption, proteinOption };
        rec.RandomizeIngredients();
    }

    // The custom MyItemsSource object, filteredRecipeData, is initialized.
    filteredRecipeData.InitializeCollection(tempList);
    // A static list of the original recipe data is saved to use for filtering.
    staticRecipeData = new List<Recipe>(tempList);
    // The ItemsSource is set for the ItemsRepeater created in the XAML file.
    VariedImageSizeRepeater.ItemsSource = filteredRecipeData;

    // ...
}

// ========================== Filtering, sorting, animating ==========================
public void FilterRecipes_FilterChanged(object sender, RoutedEventArgs e)
{
    UpdateSortAndFilter();
}

private void OnSortAscClick(object sender, RoutedEventArgs e)
{
    if (IsSortDescending == true)
    {
        IsSortDescending = false;
        UpdateSortAndFilter();
    }
}

private void OnSortDesClick(object sender, RoutedEventArgs e)
{
    if (!IsSortDescending == true)
    {
        IsSortDescending = true;
        UpdateSortAndFilter();
    }
}

private void UpdateSortAndFilter()
{
    // This is a Linq query that fetches all Recipes containing the ingredient
    // typed into the filter text box.
    var filteredTypes = staticRecipeData
        .Where(i => i.Ingredients.Contains(
            FilterRecipes.Text,
            StringComparison.InvariantCultureIgnoreCase));
    // After filtering, sort the collection
    var sortedFilteredTypes = IsSortDescending ?
        filteredTypes.OrderByDescending(i => i.NumIngredients) :
        filteredTypes.OrderBy(i => i.NumIngredients);
    // Re-initialize the collection with this newly filtered data
    filteredRecipeData.InitializeCollection(sortedFilteredTypes);
}`,p=425,je=`{StaticResource MyDataTemplateSelector}`,m=`MyDataTemplateSelector`,h={__name:`ItemsRepeaterPage`,setup(t,{expose:r}){r();let{t:a}=c(),u=o(`currentPage`),d=s(()=>u?.value||`itemsrepeater`),{isFavoriteState:h,pageTheme:g,toggleTheme:_,toggleFavorite:Me}=be(d.value),Ne=s(()=>h.value?``:``),Pe=a(`text.itemsrepeater`),Fe=a(`text.itemsrepeater-description`),Ie=a(`sample.itemsrepeater.basic-non-interactive`),Le=a(`sample.itemsrepeater.virtualizing-scrollable-list-items`),Re=a(`sample.itemsrepeater.mixed-type-collection`),ze=a(`sample.itemsrepeater.nested`),Be=a(`sample.itemsrepeater.animated-scrolling-content-display`),Ve=a(`sample.itemsrepeater.virtualized-content-heavy-layout`),He=a(`sample.itemsrepeater.mixed-note`),Ue=a(`sample.add-item`),We=a(`sample.remove-item`),Ge=a(`sample.layout`),v=a(`sample.itemsrepeater.stack-layout-vertical`),y=a(`sample.itemsrepeater.stack-layout-horizontal`),b=a(`sample.uniform-grid`),x=a(`sample.itemsrepeater.uniform-grid-option`),S=a(`sample.itemsrepeater.custom-virtualizing-layout`),Ke=a(`sample.filter-by-ingredient`),qe=a(`sample.sort-by-number-of-ingredients`),Je=a(`sample.least-to-most`),Ye=a(`sample.most-to-least`),C=e=>({Length:e,MaxLength:p,Height:e/4,MaxHeight:p/4,Diameter:e/6,MaxDiameter:p/6}),w=n([C(300),C(25),C(175)]),Xe=s(()=>w.value.length>0),Ze=()=>{w.value.push(C(Math.floor(Math.random()*p)))},Qe=()=>{w.value.length&&w.value.shift()},T=n(`VerticalStackLayout`),$e=s(()=>T.value===`HorizontalStackLayout`?6e3:T.value===`UniformGridLayout`?540:437),et=s(()=>`{StaticResource ${T.value}}`),E=s(()=>T.value===`HorizontalStackLayout`?`VerticalBarTemplate`:T.value===`UniformGridLayout`?`CircularTemplate`:`HorizontalBarTemplate`),tt=s(()=>`{StaticResource ${E.value}}`),D=s(()=>({VerticalStackLayout:v,HorizontalStackLayout:y,UniformGridLayout:b})[T.value]),nt=s(()=>a(`sample.itemsrepeater.items-layout-output`,{count:w.value.length,layout:D.value})),rt=e=>{let t=e?.SelectedItem?.Tag;typeof t==`string`&&t in Q&&(T.value=t)},O=n(Array.from({length:500},(e,t)=>t)),it=l({name:`MyDataTemplateSelector`,SelectTemplateCore:e=>Number(e)%2==0?`Normal`:`Accent`,setup:()=>()=>null}),k=n(`MyFeedLayout`),at=s(()=>`{StaticResource ${k.value}}`),ot=s(()=>a(`sample.itemsrepeater.items-layout-output`,{count:O.value.length,layout:k.value===`MyFeedLayout`?S:x})),A=n(`<common:ActivityFeedLayout x:Key="MyFeedLayout" ColumnSpacing="12"
                          RowSpacing="12" MinItemSize="80, 108"/>`),st=e=>{let t=e?.SelectedItem?.Tag;typeof t==`string`&&(k.value=t,A.value=t===`UniformGridLayout2`?`<UniformGridLayout x:Key="UniformGridLayout2" MinItemWidth="108" MinItemHeight="108"
                       MinRowSpacing="12" MinColumnSpacing="12"/>`:`<common:ActivityFeedLayout x:Key="MyFeedLayout" ColumnSpacing="12"
                          RowSpacing="12" MinItemSize="80, 108"/>`)},j=[64,a(`sample.itemsrepeater.mixed-text-1`),128,a(`sample.itemsrepeater.mixed-text-2`),256,a(`sample.itemsrepeater.mixed-text-3`),512,a(`sample.itemsrepeater.mixed-text-4`),1024],ct=l({name:`StringOrIntTemplateSelector`,SelectTemplateCore:e=>typeof e==`string`?`StringTemplate`:`IntTemplate`,setup:()=>()=>null}),lt=s(()=>a(`sample.itemsrepeater.mixed-output`,{integers:j.filter(e=>typeof e==`number`).length,strings:j.filter(e=>typeof e==`string`).length})),M={fruits:[`apricots`,`bananas`,`grapes`,`strawberries`,`watermelon`,`plums`,`blueberries`],vegetables:[`broccoli`,`spinach`,`sweet-potato`,`cauliflower`,`onion`,`brussels-sprouts`,`carrots`],grains:[`rice`,`quinoa`,`pasta`,`bread`,`farro`,`oats`,`barley`],proteins:[`steak`,`chicken`,`tofu`,`salmon`,`pork`,`chickpeas`,`eggs`]},N=Object.fromEntries(Object.entries(M).map(([e,t])=>[e,t.map(e=>a(`sample.itemsrepeater.food.${e}`))])),P=Object.entries(N).map(([e,t])=>({CategoryName:a(`sample.itemsrepeater.category.${e}`),CategoryItems:t})),ut=s(()=>a(`sample.itemsrepeater.nested-output`,{categories:P.length,items:P.reduce((e,t)=>e+t.CategoryItems.length,0)})),F=[`Blue`,`BlueViolet`,`Crimson`,`DarkCyan`,`DarkGoldenrod`,`DarkMagenta`,`DarkOliveGreen`,`DarkRed`,`DarkSlateBlue`,`DeepPink`,`IndianRed`,`MediumSlateBlue`,`Maroon`,`MidnightBlue`,`Peru`,`SaddleBrown`,`SteelBlue`,`OrangeRed`,`Firebrick`,`DarkKhaki`],I=n(``),L=n(``),R=F.map(e=>({Color:e,Name:a(`sample.itemsrepeater.color.${e}`)})),dt=a(`sample.itemsrepeater.color-rectangle`),ft=s(()=>L.value?a(`sample.itemsrepeater.selected-color-output`,{color:L.value}):a(`sample.itemsrepeater.no-color-selected`)),z=new Set,B=-1,V=e=>e?.closest(`.win-scroll-viewer-viewport`),H=e=>{let t=V(e),n=e.parentElement;if(!t||!t.clientHeight)return;let r=1-Math.abs(t.clientHeight/2+t.scrollTop-(n.offsetTop+e.offsetHeight/2))*(.25/(t.clientHeight/2));e.style.transformOrigin=`center`,e.style.scale=String(r)},pt=e=>{z.add(e.Element),H(e.Element)},mt=e=>{z.delete(e.Element),e.Element.style.removeProperty(`scale`)},ht=()=>{for(let e of z)H(e)},gt=(e,t)=>{let n=e?.Element??t?.OriginalEvent?.target?.closest?.(`.win-btn`);if(!n?.parentElement)return;B=Number(n.parentElement.dataset.index);let r=V(n);r?.scrollTo({top:n.parentElement.offsetTop+n.offsetHeight/2-r.clientHeight/2,behavior:`smooth`})},_t=e=>{let t=e.NewFocusedElement?.closest(`.win-items-repeater`);B>=0&&e.OldFocusedElement&&!t?.contains(e.OldFocusedElement)&&(e.NewFocusedElement=t?.querySelector(`:scope > [data-index="${B}"] button`)??e.NewFocusedElement)},vt=e=>{let t=e.Key===`Home`?0:e.Key===`End`?R.length-1:-1;t<0||t===B||(e.OriginalSource.closest(`.win-items-repeater`)?.querySelector(`:scope > [data-index="${t}"] button`)?.focus({preventScroll:!0}),e.Handled=!0)};f(()=>z.clear());let yt=(e,t)=>{let n=e?.Element??t?.OriginalEvent?.target?.closest?.(`.win-btn`),r=Number(n?.parentElement?.dataset.index);if(R[r]){I.value=R[r].Color,L.value=R[r].Name;for(let e of z)e.removeAttribute(`aria-current`);n.setAttribute(`aria-current`,`true`)}},U=Object.values(N),W=[`garlic`,`lemon`,`butter`,`lime`,`feta-cheese`,`parmesan-cheese`,`breadcrumbs`].map(e=>a(`sample.itemsrepeater.food.${e}`)),G=e=>e[Math.floor(Math.random()*(e.length-1))],K=e=>Array.from({length:e},(e,t)=>{let n=U.map(e=>G(e)),r=Math.floor(Math.random()*4);for(let e=0;e<r;e+=1){let e=G(W);n.includes(e)||n.push(e)}return{Num:t,Name:a(`sample.itemsrepeater.recipe-name`,{number:t}),Color:G(F),IngList:n,Ingredients:`\n${n.join(`
`)}`}}),q=K(1e3),J=n(``),Y=n(!1),X=n(!1),Z=s(()=>{let e=J.value.toLowerCase(),t=e?q.filter(t=>t.Ingredients.toLowerCase().includes(e)):q;return X.value?[...t].sort((e,t)=>Y.value?t.IngList.length-e.IngList.length:e.IngList.length-t.IngList.length):t}),bt=s(()=>a(`sample.itemsrepeater.filtered-recipes-output`,{count:Z.value.length})),xt=()=>{X.value=!0},St=()=>{Y.value&&(Y.value=!1,X.value=!0)},Ct=()=>{Y.value||(Y.value=!0,X.value=!0)},Q={VerticalStackLayout:`<StackLayout x:Name="VerticalStackLayout" Orientation="Vertical" Spacing="8"/>`,HorizontalStackLayout:`<StackLayout x:Name="HorizontalStackLayout" Orientation="Horizontal" Spacing="8"/>`,UniformGridLayout:`<UniformGridLayout x:Name="UniformGridLayout" MinRowSpacing="8" MinColumnSpacing="8"/>`},wt={VerticalStackLayout:`<DataTemplate x:Key="HorizontalBarTemplate" x:DataType="l:Bar">
    <Border Background="{ThemeResource SystemChromeLowColor}" Width="{x:Bind MaxLength}" >
        <Rectangle Fill="{ThemeResource SystemAccentColor}" Width="{x:Bind Length}"
                   Height="24" HorizontalAlignment="Left"/>
    </Border>
</DataTemplate>`,HorizontalStackLayout:`<DataTemplate x:Key="VerticalBarTemplate" x:DataType="l:Bar">
    <Border Background="{ThemeResource SystemChromeLowColor}" Height="{x:Bind MaxHeight}">
        <Rectangle Fill="{ThemeResource SystemAccentColor}" Height="{x:Bind Height}"
                   Width="48" VerticalAlignment="Top"/>
    </Border>
</DataTemplate>`,UniformGridLayout:`<DataTemplate x:Key="CircularTemplate" x:DataType="l:Bar">
    <Grid>
        <Ellipse Fill="{ThemeResource SystemChromeLowColor}" Height="{x:Bind MaxDiameter}"
                 Width="{x:Bind MaxDiameter}" VerticalAlignment="Center" HorizontalAlignment="Center"/>
        <Ellipse Fill="{ThemeResource SystemAccentColor}" Height="{x:Bind Diameter}"
                 Width="{x:Bind Diameter}" VerticalAlignment="Center" HorizontalAlignment="Center"/>
    </Grid>
</DataTemplate>`},$={t:a,currentPage:u,pageKey:d,isFavoriteState:h,pageTheme:g,toggleTheme:_,toggleFavorite:Me,favoriteGlyph:Ne,pageTitle:Pe,pageDescription:Fe,basicHeader:Ie,virtualizingHeader:Le,mixedHeader:Re,nestedHeader:ze,animatedHeader:Be,heavyHeader:Ve,mixedNote:He,addItemLabel:Ue,removeItemLabel:We,layoutLabel:Ge,stackLayoutVerticalLabel:v,stackLayoutHorizontalLabel:y,uniformGridLayoutLabel:b,uniformGridOptionLabel:x,customVirtualizingLayoutLabel:S,filterLabel:Ke,sortLabel:qe,leastToMostLabel:Je,mostToLeastLabel:Ye,maxLength:p,makeBar:C,barItems:w,canDeleteBar:Xe,AddBtn_Click:Ze,DeleteBtn_Click:Qe,basicLayoutKey:T,basicRepeaterMaxWidth:$e,basicLayout:et,basicTemplateKey:E,basicTemplate:tt,basicLayoutLabel:D,basicOutput:nt,RadioBtn_Click:rt,numbers:O,MyDataTemplateSelector:it,virtualizingLayoutKey:k,virtualizingLayout:at,virtualizingOutput:ot,virtualizingTemplate:je,virtualizingTemplateSubstitution:m,sampleCodeLayout2:A,LayoutBtn_SelectionChanged:st,mixedItems:j,StringOrIntTemplateSelector:ct,mixedOutput:lt,foodGroups:M,nestedItems:N,categories:P,nestedOutput:ut,colors:F,selectedColor:I,selectedColorName:L,colorItems:R,colorRectangleLabel:dt,selectedColorOutput:ft,animatedElements:z,get previouslyFocusedIndex(){return B},set previouslyFocusedIndex(e){B=e},animatedViewport:V,updateAnimatedScale:H,OnElementPrepared:pt,OnElementClearing:mt,Animated_ScrollViewer_ViewChanged:ht,OnAnimatedItemGotFocus:gt,OnAnimatedScrollRepeaterGettingFocus:_t,OnAnimatedScrollRepeaterKeyDown:vt,OnAnimatedItemClicked:yt,ingredientsByCategory:U,extras:W,pick:G,buildRecipes:K,staticRecipes:q,recipeFilter:J,isSortDescending:Y,sortRequested:X,visibleRecipes:Z,filteredRecipesOutput:bt,FilterRecipes_FilterChanged:xt,OnSortAscClick:St,OnSortDesClick:Ct,sampleCodeLayouts:Q,sampleCodeTemplates:wt,basicXaml:s(()=>`<!-- The ItemsRepeater and ScrollViewer used: -->
<ScrollViewer HorizontalScrollBarVisibility="Auto"
              HorizontalScrollMode="Auto"
              IsVerticalScrollChainingEnabled="False"
              MaxHeight="500">
    <ItemsRepeater x:Name="repeater"
               ItemsSource="{x:Bind BarItems}"
               Layout="{StaticResource ${T.value}}"
               ItemTemplate="{StaticResource ${E.value}}" />
</ScrollViewer>

<!-- The Layout specifications used: -->

${Q[T.value]}

<!-- The DataTemplate used: ${E.value}-->

${wt[T.value]}`),virtualizingXaml:s(()=>`<!-- The ItemsRepeater and ScrollViewer used: -->
<ScrollViewer x:Name="scrollViewer"
                Height="400"
                IsVerticalScrollChainingEnabled="False"
                Padding="0,0,16,0">
    <ItemsRepeater
            ItemsSource="{x:Bind Numbers}"
            Layout="{StaticResource ${k.value}}"
            ItemTemplate="{StaticResource ${m}}" />
</ScrollViewer>

<!-- The Layout specifications used: -->

${A.value}

<!-- The ItemTemplate is bound to a DataTemplateSelector called MyDataTemplateSelector.
MyDataTemplateSelector is defined in the code-behind to return the Accent DataTemplate
for odd-numbered-items, and returns the Normal DataTemplate for even-numbered-items
(shown in C# code-behind section below). The two data templates and the XAML declaration
of MyDataTemplateSelector are below: -->

<MyDataTemplateSelector x:Key="MyDataTemplateSelector"
                            Normal="{StaticResource NormalItemTemplate}"
                            Accent="{StaticResource AccentItemTemplate}"/>

<DataTemplate x:Key="NormalItemTemplate" x:DataType="x:Int32">
    <Border Background="{ThemeResource SystemControlBackgroundChromeMediumBrush}">
        <TextBlock Text="{x:Bind}" HorizontalAlignment="Center" VerticalAlignment="Center" />
    </Border>
</DataTemplate>

<DataTemplate x:Key="AccentItemTemplate" x:DataType="x:Int32">
    <Border Background="{ThemeResource SystemControlBackgroundAccentBrush}">
        <TextBlock Text="{x:Bind}" HorizontalAlignment="Center" VerticalAlignment="Center"
                   Foreground="{ThemeResource SystemControlForegroundChromeWhiteBrush}" />
    </Border>
</DataTemplate>

<!-- The ItemsSource for this ItemsRepeater is the Numbers collection. -->

<!-- ActivityFeedLayout is a custom designed virtualizing layout that loads images only as you come
accross them, defined in the code-behind. View the WinUI Gallery source code to see more
details about this custom layout. -->`),computed:s,defineComponent:l,inject:o,onBeforeUnmount:f,ref:n,get basicCSharp(){return xe},get virtualizingCSharp(){return Se},get mixedXaml(){return Ce},get mixedCSharp(){return we},get nestedXaml(){return Te},get nestedCSharp(){return Ee},get animatedXaml(){return De},get animatedCSharp(){return Oe},get heavyXaml(){return ke},get heavyCSharp(){return Ae},Border:oe,Ellipse:se,get ActivityFeedLayout(){return re},get DataTemplate(){return ae},get StackLayout(){return i},get UniformGridLayout(){return te},get VariedImageSizeLayout(){return e},Button:ce,ColumnDefinition:le,ControlExample:ue,Grid:ee,ItemsRepeater:de,ItemsRepeaterScrollHost:fe,Page:pe,RadioButtons:me,RadioButton:he,Rectangle:ge,ScrollViewer:ie,StackPanel:_e,TextBlock:ne,TextBox:ve,ToggleButton:ye,get useI18n(){return c},get createPageState(){return be}};return Object.defineProperty($,"__isScriptSetup",{enumerable:!1,value:!0}),$}};function g(e,n,ee,i,a,o){return t(),d(i.Page,null,{default:r(()=>[u(i.Page.Resources,null,{default:r(()=>[u(i.DataTemplate,{"x:Key":`HorizontalBarTemplate`,"x:DataType":`local:Bar`},{default:r(()=>[u(i.Border,{Width:`{x:Bind MaxLength}`,Background:`{ThemeResource SystemChromeLowColor}`},{default:r(()=>[u(i.Rectangle,{Width:`{x:Bind Length}`,Height:`24`,HorizontalAlignment:`Left`,Fill:`{ThemeResource SystemAccentColor}`})]),_:1})]),_:1}),u(i.DataTemplate,{"x:Key":`VerticalBarTemplate`,"x:DataType":`local:Bar`},{default:r(()=>[u(i.Border,{Height:`{x:Bind MaxHeight}`,Background:`{ThemeResource SystemChromeLowColor}`},{default:r(()=>[u(i.Rectangle,{Width:`48`,Height:`{x:Bind Height}`,VerticalAlignment:`Top`,Fill:`{ThemeResource SystemAccentColor}`})]),_:1})]),_:1}),u(i.DataTemplate,{"x:Key":`CircularTemplate`,"x:DataType":`local:Bar`},{default:r(()=>[u(i.Grid,null,{default:r(()=>[u(i.Ellipse,{Width:`{x:Bind MaxDiameter}`,Height:`{x:Bind MaxDiameter}`,HorizontalAlignment:`Center`,VerticalAlignment:`Center`,Fill:`{ThemeResource SystemChromeLowColor}`}),u(i.Ellipse,{Width:`{x:Bind Diameter}`,Height:`{x:Bind Diameter}`,HorizontalAlignment:`Center`,VerticalAlignment:`Center`,Fill:`{ThemeResource SystemAccentColor}`})]),_:1})]),_:1}),u(i.StackLayout,{"x:Name":`VerticalStackLayout`,Orientation:`Vertical`,Spacing:`8`}),u(i.StackLayout,{"x:Name":`HorizontalStackLayout`,Orientation:`Horizontal`,Spacing:`8`}),u(i.UniformGridLayout,{"x:Name":`UniformGridLayout`,MinRowSpacing:`8`,MinColumnSpacing:`8`}),u(i.DataTemplate,{"x:Key":`NormalItemTemplate`,"x:DataType":`x:Int32`},{default:r(()=>[u(i.Border,{Background:`{ThemeResource SystemControlBackgroundChromeMediumBrush}`},{default:r(()=>[u(i.TextBlock,{HorizontalAlignment:`Center`,VerticalAlignment:`Center`,Text:`{x:Bind}`})]),_:1})]),_:1}),u(i.DataTemplate,{"x:Key":`AccentItemTemplate`,"x:DataType":`x:Int32`},{default:r(()=>[u(i.Border,{Background:`{ThemeResource SystemControlBackgroundAccentBrush}`},{default:r(()=>[u(i.TextBlock,{HorizontalAlignment:`Center`,VerticalAlignment:`Center`,Foreground:`{ThemeResource SystemControlForegroundChromeWhiteBrush}`,Text:`{x:Bind}`})]),_:1})]),_:1}),u(i.UniformGridLayout,{"x:Key":`UniformGridLayout2`,MinItemWidth:`108`,MinItemHeight:`108`,MinRowSpacing:`12`,MinColumnSpacing:`12`}),u(i.ActivityFeedLayout,{"x:Key":`MyFeedLayout`,ColumnSpacing:`12`,RowSpacing:`12`,MinItemSize:`80, 108`}),u(i.MyDataTemplateSelector,{"x:Key":`MyDataTemplateSelector`,Normal:`{StaticResource NormalItemTemplate}`,Accent:`{StaticResource AccentItemTemplate}`}),u(i.StringOrIntTemplateSelector,{"x:Key":`StringOrIntTemplateSelector`,StringTemplate:`{StaticResource StringDataTemplate}`,IntTemplate:`{StaticResource IntDataTemplate}`}),u(i.DataTemplate,{"x:Key":`StringDataTemplate`,"x:DataType":`x:String`},{default:r(()=>[u(i.Grid,{Margin:`10`,Background:`{ThemeResource SystemControlBackgroundAccentBrush}`},{default:r(()=>[u(i.TextBlock,{Padding:`10`,Text:`{x:Bind}`,Foreground:`{ThemeResource SystemControlForegroundChromeWhiteBrush}`,HorizontalAlignment:`Center`,VerticalAlignment:`Center`,TextWrapping:`Wrap`})]),_:1})]),_:1}),u(i.DataTemplate,{"x:Key":`IntDataTemplate`,"x:DataType":`x:Int32`},{default:r(()=>[u(i.Grid,{Margin:`10`,Background:`{ThemeResource SystemControlBackgroundChromeMediumBrush}`},{default:r(()=>[u(i.TextBlock,{Padding:`10`,Text:`{x:Bind}`,Style:`{StaticResource HeaderTextBlockStyle}`,HorizontalAlignment:`Center`,VerticalAlignment:`Center`})]),_:1})]),_:1}),u(i.DataTemplate,{"x:Key":`CategoryTemplate`,"x:DataType":`local:NestedCategory`},{default:r(()=>[u(i.StackPanel,null,{default:r(()=>[u(i.TextBlock,{Padding:`8`,Text:`{x:Bind CategoryName}`,Style:`{StaticResource TitleTextBlockStyle}`}),u(i.ItemsRepeater,{"x:Name":`innerRepeater`,ItemsSource:`{x:Bind CategoryItems}`,ItemTemplate:`{StaticResource StringDataTemplate}`},{default:r(()=>[u(i.ItemsRepeater.Layout,null,{default:r(()=>[u(i.StackLayout,{Orientation:`Horizontal`})]),_:1})]),_:1})]),_:1})]),_:1}),u(i.DataTemplate,{"x:Key":`RecipeTemplate`,"x:DataType":`local:Recipe`},{default:r(()=>[u(i.StackPanel,{Margin:`5`,Background:`{ThemeResource SystemControlBackgroundBaseLowBrush}`,BorderThickness:`1`},{default:r(()=>[u(i.StackPanel,{Height:`75`,Margin:`8`,Opacity:`.8`,Background:`{x:Bind Color}`},{default:r(()=>[u(i.TextBlock,{Padding:`12`,Text:`{x:Bind Num.ToString()}`,FontSize:`35`,TextAlignment:`Center`,Foreground:`{ThemeResource SystemControlForegroundAltHighBrush}`})]),_:1}),u(i.TextBlock,{Margin:`15,0,10,0`,Text:`{x:Bind Name}`,Style:`{StaticResource TitleTextBlockStyle}`,TextWrapping:`Wrap`}),u(i.TextBlock,{Margin:`15,0,15,15`,Text:`{x:Bind Ingredients}`,Style:`{StaticResource BodyTextBlockStyle}`})]),_:1})]),_:1})]),_:1}),u(i.ScrollViewer,{class:`gallery-page-scroll`,VerticalScrollBarVisibility:`Auto`,VerticalScrollMode:`Auto`},{default:r(()=>[u(i.StackPanel,{class:`gallery-item-page`},{default:r(()=>[u(i.StackPanel,{class:`page-heading`},{default:r(()=>[u(i.TextBlock,{class:`page-header`,Text:`{x:Bind pageTitle, Mode=OneWay}`}),u(i.TextBlock,{class:`page-description`,Text:`{x:Bind pageDescription, Mode=OneWay}`,TextWrapping:`WrapWholeWords`}),u(i.StackPanel,{class:`page-header-actions`,Orientation:`Horizontal`},{default:r(()=>[u(i.Button,{class:`header-action`,Click:`toggleTheme`},{default:r(()=>[u(i.TextBlock,{class:`icon`,Text:``})]),_:1}),u(i.ToggleButton,{class:`header-action`,IsChecked:`{x:Bind isFavoriteState, Mode=TwoWay}`,Click:`toggleFavorite`},{default:r(()=>[u(i.TextBlock,{class:`icon`,Text:`{x:Bind favoriteGlyph, Mode=OneWay}`})]),_:1})]),_:1})]),_:1}),u(i.StackPanel,{class:`gallery-page-content`},{default:r(()=>[u(i.ControlExample,{HeaderText:`{x:Bind basicHeader, Mode=OneWay}`,Theme:`{x:Bind pageTheme, Mode=OneWay}`,Xaml:`{x:Bind basicXaml, Mode=OneWay}`,CSharp:`{x:Bind basicCSharp, Mode=OneWay}`},{default:r(()=>[u(i.ControlExample.Example,null,{default:r(()=>[u(i.ScrollViewer,{MaxHeight:`500`,HorizontalScrollBarVisibility:`Auto`,HorizontalScrollMode:`Auto`,IsVerticalScrollChainingEnabled:`False`,VerticalScrollBarVisibility:`Auto`,VerticalScrollMode:`Auto`},{default:r(()=>[u(i.ItemsRepeater,{MaxWidth:`{x:Bind basicRepeaterMaxWidth, Mode=OneWay}`,ItemsSource:`{x:Bind barItems, Mode=OneWay}`,ItemTemplate:`{x:Bind basicTemplate, Mode=OneWay}`,Layout:`{x:Bind basicLayout, Mode=OneWay}`})]),_:1})]),_:1}),u(i.ControlExample.Options,null,{default:r(()=>[u(i.StackPanel,{Spacing:`12`},{default:r(()=>[u(i.Button,{MinWidth:`150`,Click:`AddBtn_Click`,Content:`{x:Bind addItemLabel, Mode=OneWay}`}),u(i.Button,{MinWidth:`150`,Click:`DeleteBtn_Click`,IsEnabled:`{x:Bind canDeleteBar, Mode=OneWay}`,Content:`{x:Bind removeItemLabel, Mode=OneWay}`}),u(i.RadioButtons,{Header:`{x:Bind layoutLabel, Mode=OneWay}`,SelectionChanged:`RadioBtn_Click`},{default:r(()=>[u(i.RadioButton,{Content:`{x:Bind stackLayoutVerticalLabel, Mode=OneWay}`,IsChecked:`True`,Tag:`VerticalStackLayout`}),u(i.RadioButton,{Content:`{x:Bind stackLayoutHorizontalLabel, Mode=OneWay}`,Tag:`HorizontalStackLayout`}),u(i.RadioButton,{Content:`{x:Bind uniformGridLayoutLabel, Mode=OneWay}`,Tag:`UniformGridLayout`})]),_:1})]),_:1})]),_:1}),u(i.ControlExample.Output,null,{default:r(()=>[u(i.TextBlock,{Text:`{x:Bind basicOutput, Mode=OneWay}`,TextWrapping:`Wrap`})]),_:1})]),_:1}),u(i.ControlExample,{HorizontalContentAlignment:`Stretch`,HeaderText:`{x:Bind virtualizingHeader, Mode=OneWay}`,Theme:`{x:Bind pageTheme, Mode=OneWay}`,Xaml:`{x:Bind virtualizingXaml, Mode=OneWay}`,CSharp:`{x:Bind virtualizingCSharp, Mode=OneWay}`},{default:r(()=>[u(i.ControlExample.Example,null,{default:r(()=>[u(i.ItemsRepeaterScrollHost,null,{default:r(()=>[u(i.ScrollViewer,{Height:`400`,Padding:`0,0,16,0`,IsVerticalScrollChainingEnabled:`False`,VerticalScrollBarVisibility:`Auto`,VerticalScrollMode:`Auto`},{default:r(()=>[u(i.ItemsRepeater,{Margin:`0,0,12,0`,HorizontalAlignment:`Stretch`,ItemsSource:`{x:Bind numbers, Mode=OneWay}`,ItemTemplate:`{x:Bind virtualizingTemplate, Mode=OneWay}`,Layout:`{x:Bind virtualizingLayout, Mode=OneWay}`})]),_:1})]),_:1})]),_:1}),u(i.ControlExample.Options,null,{default:r(()=>[u(i.StackPanel,{Spacing:`12`},{default:r(()=>[u(i.RadioButtons,{SelectedIndex:`1`,SelectionChanged:`LayoutBtn_SelectionChanged`},{default:r(()=>[u(i.RadioButton,{Content:`{x:Bind uniformGridOptionLabel, Mode=OneWay}`,Tag:`UniformGridLayout2`}),u(i.RadioButton,{Content:`{x:Bind customVirtualizingLayoutLabel, Mode=OneWay}`,Tag:`MyFeedLayout`})]),_:1})]),_:1})]),_:1}),u(i.ControlExample.Output,null,{default:r(()=>[u(i.TextBlock,{Text:`{x:Bind virtualizingOutput, Mode=OneWay}`,TextWrapping:`Wrap`})]),_:1})]),_:1}),u(i.ControlExample,{HeaderText:`{x:Bind mixedHeader, Mode=OneWay}`,Theme:`{x:Bind pageTheme, Mode=OneWay}`,Xaml:`{x:Bind mixedXaml, Mode=OneWay}`,CSharp:`{x:Bind mixedCSharp, Mode=OneWay}`},{default:r(()=>[u(i.ControlExample.Example,null,{default:r(()=>[u(i.StackPanel,null,{default:r(()=>[u(i.TextBlock,{Text:`{x:Bind mixedNote, Mode=OneWay}`,TextWrapping:`WrapWholeWords`}),u(i.ItemsRepeater,{"x:Name":`MixedTypeRepeater`,Margin:`0,0,12,0`,HorizontalAlignment:`Stretch`,ItemsSource:`{x:Bind mixedItems, Mode=OneWay}`,ItemTemplate:`{StaticResource StringOrIntTemplateSelector}`},{default:r(()=>[u(i.ItemsRepeater.Layout,null,{default:r(()=>[u(i.UniformGridLayout,{MinItemHeight:`200`,MinItemWidth:`200`})]),_:1})]),_:1})]),_:1})]),_:1}),u(i.ControlExample.Output,null,{default:r(()=>[u(i.TextBlock,{Text:`{x:Bind mixedOutput, Mode=OneWay}`,TextWrapping:`Wrap`})]),_:1}),u(i.ControlExample.Options)]),_:1}),u(i.ControlExample,{HeaderText:`{x:Bind nestedHeader, Mode=OneWay}`,Theme:`{x:Bind pageTheme, Mode=OneWay}`,Xaml:`{x:Bind nestedXaml, Mode=OneWay}`,CSharp:`{x:Bind nestedCSharp, Mode=OneWay}`},{default:r(()=>[u(i.ControlExample.Example,null,{default:r(()=>[u(i.ScrollViewer,{HorizontalScrollBarVisibility:`Auto`,HorizontalScrollMode:`Auto`,VerticalScrollBarVisibility:`Auto`,VerticalScrollMode:`Auto`},{default:r(()=>[u(i.ItemsRepeater,{VerticalAlignment:`Top`,ItemsSource:`{x:Bind categories, Mode=OneWay}`,ItemTemplate:`{StaticResource CategoryTemplate}`},{default:r(()=>[u(i.ItemsRepeater.Layout,null,{default:r(()=>[u(i.StackLayout,{Orientation:`Vertical`})]),_:1})]),_:1})]),_:1})]),_:1}),u(i.ControlExample.Output,null,{default:r(()=>[u(i.TextBlock,{Text:`{x:Bind nestedOutput, Mode=OneWay}`,TextWrapping:`Wrap`})]),_:1}),u(i.ControlExample.Options)]),_:1}),u(i.ControlExample,{HeaderText:`{x:Bind animatedHeader, Mode=OneWay}`,Theme:`{x:Bind pageTheme, Mode=OneWay}`,Xaml:`{x:Bind animatedXaml, Mode=OneWay}`,CSharp:`{x:Bind animatedCSharp, Mode=OneWay}`},{default:r(()=>[u(i.ControlExample.Example,null,{default:r(()=>[u(i.Grid,{class:`animated-example`},{default:r(()=>[u(i.Grid.ColumnDefinitions,null,{default:r(()=>[u(i.ColumnDefinition,{Width:`1*`}),u(i.ColumnDefinition,{Width:`1*`})]),_:1}),u(i.ScrollViewer,{"x:Name":`Animated_ScrollViewer`,"Grid.Column":`0`,Width:`250`,Height:`175`,VerticalScrollBarVisibility:`Auto`,VerticalScrollMode:`Auto`,ViewChanged:`Animated_ScrollViewer_ViewChanged`},{default:r(()=>[u(i.ItemsRepeater,{"x:Name":`animatedScrollRepeater`,ItemsSource:`{x:Bind colorItems, Mode=OneWay}`,ElementPrepared:`OnElementPrepared`,ElementClearing:`OnElementClearing`,GettingFocus:`OnAnimatedScrollRepeaterGettingFocus`,KeyDown:`OnAnimatedScrollRepeaterKeyDown`},{default:r(()=>[u(i.ItemsRepeater.ItemTemplate,null,{default:r(()=>[u(i.DataTemplate,null,{default:r(()=>[u(i.Button,{HorizontalAlignment:`Stretch`,Background:`{x:Bind Color}`,Foreground:`{ThemeResource TextFillColorInverseBrush}`,Content:`{x:Bind Name}`,Click:`OnAnimatedItemClicked`,GotFocus:`OnAnimatedItemGotFocus`})]),_:1})]),_:1})]),_:1})]),_:1}),u(i.Rectangle,{"x:Name":`colorRectangle`,"Grid.Column":`1`,Width:`150`,Height:`150`,Margin:`10,0,0,0`,"AutomationProperties.Name":`{x:Bind colorRectangleLabel}`,Stroke:`{ThemeResource SystemControlForegroundBaseHighBrush}`,Fill:`{x:Bind selectedColor, Mode=OneWay}`})]),_:1})]),_:1}),u(i.ControlExample.Output,null,{default:r(()=>[u(i.TextBlock,{Text:`{x:Bind selectedColorOutput, Mode=OneWay}`,TextWrapping:`Wrap`})]),_:1}),u(i.ControlExample.Options)]),_:1}),u(i.ControlExample,{HeaderText:`{x:Bind heavyHeader, Mode=OneWay}`,Theme:`{x:Bind pageTheme, Mode=OneWay}`,Xaml:`{x:Bind heavyXaml, Mode=OneWay}`,CSharp:`{x:Bind heavyCSharp, Mode=OneWay}`},{default:r(()=>[u(i.ControlExample.Example,null,{default:r(()=>[u(i.Grid,{class:`recipes-example`,Height:`600`},{default:r(()=>[u(i.Grid.ColumnDefinitions,null,{default:r(()=>[u(i.ColumnDefinition,{Width:`1*`}),u(i.ColumnDefinition,{Width:`1*`})]),_:1}),u(i.ItemsRepeaterScrollHost,{"Grid.Column":`0`},{default:r(()=>[u(i.ScrollViewer,{VerticalScrollBarVisibility:`Auto`,VerticalScrollMode:`Auto`},{default:r(()=>[u(i.ItemsRepeater,{"x:Name":`VariedImageSizeRepeater`,ItemsSource:`{x:Bind visibleRecipes, Mode=OneWay}`,ItemTemplate:`{StaticResource RecipeTemplate}`},{default:r(()=>[u(i.ItemsRepeater.Layout,null,{default:r(()=>[u(i.VariedImageSizeLayout,{Width:`200`})]),_:1})]),_:1})]),_:1})]),_:1}),u(i.StackPanel,{"Grid.Column":`1`,Margin:`10,0,0,0`},{default:r(()=>[u(i.TextBox,{"x:Name":`FilterRecipes`,Width:`200`,Margin:`0,0,0,20`,HorizontalAlignment:`Left`,VerticalAlignment:`Top`,Header:`{x:Bind filterLabel, Mode=OneWay}`,Text:`{x:Bind recipeFilter, Mode=TwoWay}`,TextChanged:`FilterRecipes_FilterChanged`}),u(i.TextBlock,{Margin:`0,0,0,10`,Text:`{x:Bind sortLabel, Mode=OneWay}`}),u(i.Button,{Margin:`0,0,0,5`,Click:`OnSortAscClick`,Content:`{x:Bind leastToMostLabel, Mode=OneWay}`}),u(i.Button,{Click:`OnSortDesClick`,Content:`{x:Bind mostToLeastLabel, Mode=OneWay}`})]),_:1})]),_:1})]),_:1}),u(i.ControlExample.Output,null,{default:r(()=>[u(i.TextBlock,{Text:`{x:Bind filteredRecipesOutput, Mode=OneWay}`,TextWrapping:`Wrap`})]),_:1}),u(i.ControlExample.Options)]),_:1})]),_:1})]),_:1})]),_:1})]),_:1})}var _=a(h,[[`render`,g],[`__scopeId`,`data-v-9fd6efb7`],[`__file`,`ItemsRepeaterPage.vue`]]);export{_ as default};