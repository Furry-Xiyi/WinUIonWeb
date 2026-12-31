<script setup>
import {ref} from 'vue'
import {createRatingItemFontInfo,createRatingItemImageInfo} from '../src/index.ts'
const rating=ref(null),resourceRating=ref(null),value=ref(2.5),placeholder=ref(-1),disabled=ref(false)
const red='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20"><rect width="20" height="20" fill="red"/></svg>')
const blue=red.replace('red','blue')
const replacement=createRatingItemFontInfo({Glyph:'B',UnsetGlyph:'U'})
</script>
<template><Page><Page.Resources><RatingItemFontInfo x:Key="ratingResource" Glyph="R" UnsetGlyph="u"/></Page.Resources><StackPanel Spacing="10">
 <Button id="member" @Click="rating.ItemInfo.Glyph='T';resourceRating.ItemInfo.Glyph='K'">Members</Button><Button id="api" @Click="rating.ItemInfo=replacement">Set API</Button><Button id="reset" @Click="value=-1;placeholder=2.5">Placeholder</Button><Button id="disable" @Click="disabled=true">Disable</Button><Button id="enable" @Click="disabled=false;value=2.5">Enable</Button>
 <RatingControl id="literal" ref="rating" v-model:Value="value" :PlaceholderValue="placeholder" :IsEnabled="!disabled" FontFamily="Arial"><RatingControl.ItemInfo><RatingItemFontInfo Glyph="S" UnsetGlyph="U" PlaceholderGlyph="P" PointerOverGlyph="H" PointerOverPlaceholderGlyph="Q" DisabledGlyph="D"/></RatingControl.ItemInfo></RatingControl>
 <RatingControl id="resource" ref="resourceRating" Value="2" FontFamily="Arial" ItemInfo="{StaticResource ratingResource}"/>
 <RatingControl id="resource2" Value="2" FontFamily="Arial" ItemInfo="{StaticResource ratingResource}"/>
 <RatingControl id="image" Value="2.5"><RatingControl.ItemInfo><RatingItemImageInfo :UnsetImage="blue"><RatingItemImageInfo.Image><BitmapImage :UriSource="red"/></RatingItemImageInfo.Image></RatingItemImageInfo></RatingControl.ItemInfo></RatingControl>
 <RatingControl id="default" Value="2"/>
</StackPanel></Page></template>
