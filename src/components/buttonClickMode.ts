export function normalizeClickMode(value:unknown):'Release'|'Press'|'Hover'{
 const names=['Release','Press','Hover'] as const
 return names[Number(value)]??names.find(n=>n.toLowerCase()===String(value).toLowerCase())??'Release'
}
