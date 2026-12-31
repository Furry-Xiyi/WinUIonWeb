<script setup>
import {ref,onMounted,nextTick} from 'vue'
const cal=ref(null),mode=ref('Month'),dayStyle=ref(undefined),alignment=ref('Left')
const rule={TargetType:'CalendarViewDayItem',Setters:{FontSize:19,FontStyle:'Oblique',Foreground:'#123456',Background:'#FFEEDD',BorderBrush:'#FF00FF',BorderThickness:3,CornerRadius:3,HorizontalContentAlignment:'Right',VerticalContentAlignment:'Bottom'}}
onMounted(()=>nextTick(()=>cal.value.SetDisplayDate(new Date(2026,11,1))))
</script>
<template><Page><StackPanel Spacing="4">
 <Button id="style" @Click="dayStyle=rule">Style</Button>
 <Button id="year" @Click="mode='Year'">Year</Button>
 <Button id="align" @Click="alignment='Right'">Alignment</Button>
 <CalendarView id="calendar" ref="cal" CalendarIdentifier="GregorianCalendar" IsGroupLabelVisible="True" :DisplayMode="mode" MinDate="2025-01-01" MaxDate="2027-12-31" DayItemFontStyle="Italic" MonthYearItemFontStyle="Italic" FirstOfMonthLabelFontStyle="Oblique" FirstOfYearDecadeLabelFontStyle="Italic" FocusBorderBrush="#008800" :HorizontalDayItemAlignment="alignment" VerticalDayItemAlignment="Top" HorizontalFirstOfMonthLabelAlignment="Right" VerticalFirstOfMonthLabelAlignment="Bottom" :CalendarViewDayItemStyle="dayStyle"/>
 <CalendarView id="markup" MinDate="2025-01-01" MaxDate="2027-12-31">
  <CalendarView.CalendarViewDayItemStyle><Style TargetType="CalendarViewDayItem"><Setter Property="FontSize" Value="17"/><Setter Property="FontWeight" Value="Bold"/></Style></CalendarView.CalendarViewDayItemStyle>
 </CalendarView>
</StackPanel></Page></template>
