
const OMDB_API_KEY = 'YOUR_OMDB_API_KEY'; 
const OMDB_BASE = 'https://www.omdbapi.com/';

const TOP_MOVIES = [
  'tt0111161','tt0068646','tt0468569','tt1375666','tt0137523','tt0109830',
  'tt0120737','tt0133093','tt0110912','tt0167260'
];


const RANDOM_KEYWORDS = ['adventure','love','war','space','detective','family','thriller','comedy'];


const searchForm = document.getElementById('searchForm');
const searchInput = document.getElementById('searchInput');
const searchMode = document.getElementById('searchMode');
const resultsEl = document.getElementById('results');
const topList = document.getElementById('topList');
const discoverBtn = document.getElementById('discoverBtn');
const imdbInput = document.getElementById('imdbInput');
const fetchImdbBtn = document.getElementById('fetchImdbBtn');
const detailsModal = document.getElementById('detailsModal');
const movieDetails = document.getElementById('movieDetails');
const closeModal = document.getElementById('closeModal');

let favorites = JSON.parse(localStorage.getItem('mv_favs') || '[]');


async function omdb(params){
  params.apikey = OMDB_API_KEY;
  const qs = new URLSearchParams(params).toString();
  const res = await fetch(`${OMDB_BASE}?${qs}`);
  if(!res.ok) throw new Error('Network error');
  const data = await res.json();
  return data;
}

function mkCard(movie, clickable=true){
  const div = document.createElement('div');
  div.className = 'movie-card';
  div.tabIndex = 0;
  div.innerHTML = `
    <img class="poster" src="${movie.Poster !== 'N/A' ? movie.Poster : 'https://via.placeholder.com/300x450?text=No+Poster'}" alt="${movie.Title} poster"/>
    <div class="meta">
      <div class="title">${movie.Title}</div>
      <div class="sub">${movie.Year} • ${movie.Type || ''}</div>
    </div>`;
  if(clickable){
    div.addEventListener('click',()=>openDetailsById(movie.imdbID || movie.imdbID));
    div.addEventListener('keypress',(e)=>{ if(e.key==='Enter') openDetailsById(movie.imdbID); });
  }
  return div;
}

async function openDetailsById(imdbID){
  try {
    const d = await omdb({i:imdbID, plot:'full'});
    if(d.Response === 'False') { alert(d.Error); return; }
    showDetails(d);
  } catch(err) { console.error(err); alert('Could not fetch details'); }
}

function showDetails(d){
  detailsModal.classList.remove('hidden');
  detailsModal.setAttribute('aria-hidden','false');
  const isFav = favorites.includes(d.imdbID);
  movieDetails.innerHTML = `
    <div class="details-grid">
      <div>
        <img class="details-poster" src="${d.Poster !== 'N/A' ? d.Poster : 'https://via.placeholder.com/300x450?text=No+Poster'}" alt="${d.Title} poster"/>
      </div>
      <div>
        <h2 class="detail-title">${d.Title} <span class="sub">(${d.Year})</span></h2>
        <div class="badges">
          <span class="badge">${d.Genre}</span>
          <span class="badge">IMDb: ${d.imdbRating} /10</span>
          <span class="badge">Runtime: ${d.Runtime}</span>
        </div>
        <p class="sub" style="margin-top:12px"><strong>Director:</strong> ${d.Director}</p>
        <p class="sub"><strong>Actors:</strong> ${d.Actors}</p>
        <p style="margin-top:12px">${d.Plot}</p>
        <div class="actions">
          <button id="favBtn" class="favorite">${isFav ? '★ Favorited' : '☆ Add to Favorites'}</button>
          <a class="btn" href="https://www.imdb.com/title/${d.imdbID}" target="_blank" rel="noopener">Open on IMDb</a>
        </div>
      </div>
    </div>
  `;
  document.getElementById('favBtn').onclick = ()=>{
    toggleFavorite(d.imdbID);
    showDetails(d); // refresh
  };
}

closeModal?.addEventListener('click',()=>closeDetails());
detailsModal?.addEventListener('click',(e)=>{ if(e.target===detailsModal) closeDetails(); });
function closeDetails(){
  detailsModal.classList.add('hidden');
  detailsModal.setAttribute('aria-hidden','true');
}


async function searchByTitle(title){

  try{
    const res = await omdb({t: title, plot:'short'});
    if(res.Response === 'True') return [res];
    else throw new Error(res.Error || 'No result');
  } catch(e){ throw e; }
}

async function searchByKeyword(keyword){

  try{
    const res = await omdb({s:keyword});
    if(res.Response === 'True') return res.Search || [];
    else return [];
  } catch(e){ console.error(e); return []; }
}

async function renderSearchResults(query, mode){
  resultsEl.innerHTML = `<p class="sub">Searching for "${query}"...</p>`;
  try {
    let items = [];
    if(mode === 'title'){
      items = await searchByTitle(query);
    } else {
      items = await searchByKeyword(query);
    }
    if(items.length === 0){
      resultsEl.innerHTML = `<p class="sub">No results for "${query}". Try another keyword.</p>`;
      return;
    }
    resultsEl.innerHTML = '';
    for(const m of items){
     
      resultsEl.appendChild(mkCard(m, true));
    }
  } catch(err){
    resultsEl.innerHTML = `<p class="sub">Error: ${err.message}</p>`;
  }
}


async function renderTopRated(){
  topList.innerHTML = '';
  for(const id of TOP_MOVIES){
    try{
      const m = await omdb({i:id});
      if(m.Response==='True') topList.appendChild(mkCard(m, true));
    } catch(e){ console.warn('top fetch failed',e) }
  }
}


async function discoverMovie(){
  const kw = RANDOM_KEYWORDS[Math.floor(Math.random()*RANDOM_KEYWORDS.length)];
  const results = await searchByKeyword(kw);
  if(results.length===0){ alert('No discovery this time—try again'); return; }
  const pick = results[Math.floor(Math.random()*results.length)];
  openDetailsById(pick.imdbID);
}


function toggleFavorite(imdbID){
  if(!favorites.includes(imdbID)) favorites.push(imdbID);
  else favorites = favorites.filter(x=>x!==imdbID);
  localStorage.setItem('mv_favs', JSON.stringify(favorites));
  alert(favorites.includes(imdbID) ? 'Added to favorites' : 'Removed from favorites');
  renderFavoritesBanner();
}
function renderFavoritesBanner(){

  const favs = favorites;
  const node = document.createElement('div');
  node.style.width = '100%';
  node.style.padding = '8px';
  node.style.marginTop = '6px';
  node.style.borderTop = '1px dashed rgba(255,255,255,0.03)';
  node.innerHTML = `<strong>Favorites:</strong> ${favs.length ? favs.slice(0,6).join(', ') : '<span class="sub">No favorites yet</span>'}`;

  const existing = document.getElementById('favSummary');
  if(existing) existing.replaceWith(node);
  else node.id = 'favSummary', topList.parentElement.appendChild(node);
}


searchForm.addEventListener('submit', e=>{
  e.preventDefault();
  const query = searchInput.value.trim();
  const mode = searchMode.value;
  if(!query) return alert('Type a title or keyword');
  renderSearchResults(query, mode);
});

discoverBtn.addEventListener('click', ()=> discoverMovie());
fetchImdbBtn.addEventListener('click', ()=>{
  const id = imdbInput.value.trim();
  if(!id) return alert('Enter an IMDb ID like tt1375666');
  openDetailsById(id);
});


(async function init(){
  if(OMDB_API_KEY === 'YOUR_OMDB_API_KEY'){
    resultsEl.innerHTML = `<p class="sub">Put your OMDb API key into <code>app.js</code> (replace YOUR_OMDB_API_KEY) to enable fetches.</p>`;
  }
  await renderTopRated();
  renderFavoritesBanner();
})();
