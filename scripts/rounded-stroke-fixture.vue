<template>
  <Page>
    <StackPanel Width="450" Spacing="12" Padding="20">
      <TextBox id="pill" Width="400" Height="44" CornerRadius="22" PlaceholderText="Search apps" />
      <TextBox id="asymmetric" Width="400" Height="44" CornerRadius="8,12,20,16" PlaceholderText="Asymmetric" BorderThickness="1,2,3,1" />
      <TextBox id="custom" Width="400" Height="44" CornerRadius="22" BorderBrush="#00B34A" PlaceholderText="Custom brush" />
      <TextBox id="disabled" Width="400" Height="44" CornerRadius="22" IsEnabled="False" PlaceholderText="Disabled" />
      <AutoSuggestBox id="suggest" Width="400" CornerRadius="16" PlaceholderText="Suggestions" />
      <PasswordBox id="password" Width="400" CornerRadius="16" PlaceholderText="Password" />
      <NumberBox id="number" Width="400" CornerRadius="16" Value="12" />
      <RichEditBox id="rich" Width="400" Height="54" CornerRadius="16" PlaceholderText="Rich text" />
      <ComboBox id="combo" Width="400" CornerRadius="16" PlaceholderText="Choose" :ItemsSource="['One','Two']" />
      <ComboBox id="editable" Width="400" CornerRadius="16" IsEditable="True" PlaceholderText="Editable" :ItemsSource="['One','Two']" />
      <Button id="round-button" Width="400" Height="36" CornerRadius="18" Content="Button" />
      <Button id="asymmetric-button" Width="400" Height="36" CornerRadius="8,12,16,20" Content="Button" />
      <SplitButton id="split" Width="400" Height="36" CornerRadius="18" Content="Split button" />
    </StackPanel>
  </Page>
</template>
