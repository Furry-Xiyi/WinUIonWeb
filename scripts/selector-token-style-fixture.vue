<template><Page><Page.Resources><Style x:Key="DerivedToken" TargetType="SelectorBarItem" BasedOn="{StaticResource TokenViewSelectorBarItemStyle}"><Setter Property="CornerRadius" Value="12" /></Style></Page.Resources><StackPanel Spacing="16">
  <SelectorBar id="token" Style="{StaticResource TokenViewSelectorBarStyle}">
    <SelectorBarItem Icon="Clock" IsSelected="True" Text="Recent" Style="{StaticResource TokenViewSelectorBarItemStyle}" />
    <SelectorBarItem Icon="Favorite" Text="Favorites" Style="{StaticResource TokenViewSelectorBarItemStyle}" />
  </SelectorBar>
  <SelectorBar id="ordinary">
    <SelectorBarItem Icon="Clock" IsSelected="True" Text="Recent" />
    <SelectorBarItem Icon="Favorite" Text="Favorites" />
  </SelectorBar>
  <SelectorBar id="derived" Style="{StaticResource TokenViewSelectorBarStyle}">
    <SelectorBarItem IsSelected="True" Text="Derived" Style="{StaticResource DerivedToken}" />
  </SelectorBar>
</StackPanel></Page></template>
