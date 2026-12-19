export const industryAccent: Record<string,string> = {
  fashion:"#A87959","bags-accessories":"#96745C",bridal:"#B68A86","modest-fashion":"#8D746B","fashion-rental":"#9C816C",
  footwear:"#6F806F","jewelry":"#B18A43","jewellery":"#B18A43","watches":"#66717E",
  beauty:"#C47D83","hair-wigs":"#8E5C69",makeup:"#B96E68",salon:"#A77C79","nail-studio":"#C17F91","spa-wellness":"#8A9A83",
  restaurant:"#B65D3E",restaurants:"#B65D3E",food:"#B65D3E",bakery:"#C58B58",catering:"#9A694C",grocery:"#6C8A56",supermarket:"#6C8A56",drinks:"#648B8A",
  electronics:"#527FA5","phones-computers":"#527FA5",gadgets:"#527FA5","home-appliances":"#6C8795",furniture:"#9A785F","home-decor":"#A58A6B",
  "real-estate":"#607D9A",property:"#607D9A",hotel:"#B08B55",hotels:"#B08B55",hospitality:"#B08B55",
  logistics:"#64818B",delivery:"#64818B",courier:"#64818B",automotive:"#6B7885",cars:"#6B7885",
  photography:"#8978A7","creative-services":"#8978A7",education:"#587D9B",training:"#587D9B",
  consulting:"#607D80",legal:"#596C83",accounting:"#627B83","digital-agency":"#8173A5",
  agriculture:"#6F8954",livestock:"#8B754F",wholesale:"#6C8184",florists:"#78936A",gifts:"#B17A68",
  fitness:"#6C8C70",sports:"#6687A0",cleaning:"#5F9A9A",laundry:"#6F9BA7",construction:"#A17B53",
  printing:"#6F7596",interior:"#9B806B",nonprofit:"#6C8A78",religious:"#8B795E",pharmacy:"#5D927D",
};
const groupAccent: Record<string,string> = {
  "Commerce":"#668B7C","Food & hospitality":"#B87554","Services":"#668A86",
  "Property & mobility":"#71869A","Creative & professional":"#8878A2",
};
export function getIndustryAccent(slug:string, group:string, fallback="#71877A") {
  return industryAccent[slug] || groupAccent[group] || fallback;
}
