export function headlessEnvironment(){
  const noop=()=>{},elements={},context=new Proxy({},{get:()=>noop,set:()=>true});
  const el=id=>elements[id]??={value:'500',hidden:true,textContent:'',style:{},classList:{toggle:noop,add:noop,remove:noop},getContext:()=>context,getBoundingClientRect:()=>({width:390,height:844}),addEventListener:noop,replaceChildren:noop,appendChild:noop,focus:noop,setAttribute:noop};
  return {document:{getElementById:el,querySelector:()=>el('shell'),querySelectorAll:()=>[],createElement:()=>({...el('scratch'),append:noop})},Image:class{},localStorage:{getItem:()=>null,setItem:noop},setTimeout:noop,requestAnimationFrame:noop,addEventListener:noop,devicePixelRatio:1};
}
