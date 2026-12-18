const $=id=>document.getElementById(id), ui=Object.fromEntries([...document.querySelectorAll('[id]')].map(e=>[e.id,e]))
let fav=new Set,category='All',only=false,shown=[],pos=0
try{fav=new Set(JSON.parse(localStorage.getItem('dinners')||'[]'))}catch{}
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
function photo(r,card=false){
 let j=r.tile
 return '<span class="photo">'+(r.credit?'<img loading="lazy" alt="" src="'+r.id+'.jpg">':'<i style="background-image:url(grid'+Math.floor(j/16)+'.jpg);background-position:'+(j%4*100/3)+'% '+(Math.floor(j%16/4)*100/3)+'%"></i>')+(card&&fav.has(r.id)?'<span class="heart">♥</span>':'')+'</span>'
}
for(let c of ['All',...new Set(data.map(r=>r.group))]){
 let b=document.createElement('button');b.textContent=c;b.onclick=()=>{category=c;render()};ui.chips.append(b)
}
function render(){
 for(let b of ui.chips.children)b.setAttribute('aria-pressed',category===b.textContent)
 ui.saved.setAttribute('aria-pressed',only)
 let words=ui.search.value.toLowerCase().trim().split(/\s+/)
 shown=data.filter(r=>(!only||fav.has(r.id))&&(category==='All'||r.group===category)&&r.time<=+ui.time.value&&words.every(w=>[r.name,r.ing,r.cuisine,r.level].join(' ').toLowerCase().includes(w)))
 ui.count.textContent=shown.length+(shown.length===1?' dinner':' dinners')
 ui.empty.hidden=!!shown.length;ui.pick.disabled=!shown.length
 ui.grid.innerHTML=shown.map(r=>'<button class="card" data-id="'+r.id+'">'+photo(r,true)+'<strong>'+esc(r.name)+'</strong><span class="meta">'+r.time+' min · '+r.level+'</span></button>').join('')
}
ui.search.oninput=()=>{render();if(scrollY>130)scrollTo(0,125)}
ui.time.onchange=render;ui.saved.onclick=()=>{only=!only;render()}
ui.reset.onclick=()=>{only=false;category='All';ui.time.value=999;ui.search.value='';render();ui.chips.scrollLeft=0}
function openDish(id){pos=scrollY;history.pushState({dish:true},'','#dish-'+id);route()}
ui.grid.onclick=e=>{let b=e.target.closest('button');if(b)openDish(b.dataset.id)}
ui.pick.onclick=()=>openDish(shown[Math.floor(Math.random()*shown.length)].id)
function route(){
 let r=data.find(x=>'#dish-'+x.id===location.hash)
 ui.home.hidden=!!r;ui.recipe.hidden=!r
 if(!r){document.title='Dinner tonight';render();scrollTo(0,pos);return}
 document.title=r.name+' • Dinner tonight'
 let [who,lic,url,src,file]=r.credit||[]
 let credit=who?'<a href="'+esc(src)+'">Photo by '+esc(who)+'</a> · '+(url?'<a href="'+esc(url)+'">'+esc(lic)+'</a>':esc(lic))+' · cropped for display':'AI illustration'
 ui.recipe.innerHTML='<nav><button id="back">‹ Dinners</button><button id="save"></button><button class="green" id="share">Share</button></nav>'+photo(r)+'<div id="credit">'+credit+'</div><small>'+esc(r.cuisine)+'</small><h2>'+esc(r.name)+'</h2><div class="meta">'+r.time+' min · '+r.level+' · Serves 4</div><h3>Ingredients</h3>'+r.ing.replace(/\.$/,'').split(', ').map(x=>'<label><input type="checkbox"><span>'+esc(x)+'</span></label>').join('')+'<h3>Directions</h3><ol>'+r.method.split(/(?<=\.) (?=[A-Z])/).map(x=>'<li>'+esc(x)+'</li>').join('')+'</ol><aside><b>Try this</b><br>'+esc(r.tip)+'</aside><p class="meta">Season to taste. Check doneness with a thermometer. Rest whole cuts of pork, lamb and beef for at least 3 minutes.</p>'
 $('back').onclick=()=>{if(history.state?.dish)history.back();else{history.replaceState(null,'',location.pathname);route()}}
 function heart(){$('save').textContent=fav.has(r.id)?'♥ Saved':'♡ Save'}
 heart();$('save').onclick=()=>{if(fav.has(r.id))fav.delete(r.id);else fav.add(r.id);heart();try{localStorage.setItem('dinners',JSON.stringify([...fav]))}catch{}}
 $('share').onclick=async()=>{try{if(navigator.share)await navigator.share({title:r.name,url:location.href});else{await navigator.clipboard.writeText(location.href);$('share').textContent='Copied'}}catch(e){if(e.name!=='AbortError')prompt('Recipe link',location.href)}}
 scrollTo(0,0)
}
history.scrollRestoration='manual';onpopstate=route;route()
