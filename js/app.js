/**
 * app.js — Dragon Ball Z · Archivo (V3)
 * Lógica 100% conservada de la versión anterior.
 * Solo se adapta la plantilla de card al nuevo estilo editorial.
 */

/* ============================================================
   CONSTANTES Y ESTADO GLOBAL
   ============================================================ */
const API_BASE  = 'https://dragonball-api.com/api/characters';
const PAGE_SIZE = 12;

const state = {
  allCharacters:      [],
  filteredCharacters: [],
  currentPage:        1,
  totalPages:         1,
};

/* ============================================================
   REFERENCIAS AL DOM
   ============================================================ */
const $grid        = document.getElementById('charactersGrid');
const $loader      = document.getElementById('loader');
const $errorMsg    = document.getElementById('errorMsg');
const $errorText   = document.getElementById('errorText');
const $retryBtn    = document.getElementById('retryBtn');
const $pagination  = document.getElementById('pagination');
const $search      = document.getElementById('searchInput');
const $race        = document.getElementById('raceFilter');
const $resultCount = document.getElementById('resultCount');

/* ============================================================
   INICIALIZACIÓN
   ============================================================ */
document.addEventListener('DOMContentLoaded', () => {
  cargarPersonajes();

  // Buscador en tiempo real
  $search.addEventListener('input', aplicarFiltros);

  // Filtro por raza
  $race.addEventListener('change', aplicarFiltros);

  // Botón reintentar
  $retryBtn.addEventListener('click', () => {
    mostrarLoader();
    ocultarError();
    cargarPersonajes();
  });
});

/* ============================================================
   CARGA DE PERSONAJES
   ============================================================ */
async function cargarPersonajes() {
  mostrarLoader();

  try {
    let pagina = 1;
    let todos  = [];
    let hayMas = true;

    while (hayMas) {
      const url       = `${API_BASE}?page=${pagina}&limit=50`;
      const respuesta = await fetch(url);

      if (!respuesta.ok) throw new Error(`Error HTTP ${respuesta.status}`);

      const datos      = await respuesta.json();
      const items      = datos.items || datos;
      const totalPages = datos.meta?.totalPages ?? 1;

      todos  = todos.concat(items);
      hayMas = pagina < totalPages;
      pagina++;

      if (pagina > 20) break;
    }

    state.allCharacters      = todos;
    state.filteredCharacters = todos;

    poblarFiltroRazas(todos);

    state.currentPage = 1;
    renderizarPagina();

  } catch (error) {
    console.error('Error al cargar personajes:', error);
    mostrarError(`No se pudo conectar con la API. (${error.message})`);
  } finally {
    ocultarLoader();
  }
}

/* ============================================================
   POBLAR SELECT DE RAZAS
   ============================================================ */
function poblarFiltroRazas(personajes) {
  const razas = [...new Set(personajes.map(p => p.race).filter(Boolean))].sort();

  razas.forEach(raza => {
    const opt       = document.createElement('option');
    opt.value       = raza;
    opt.textContent = raza;
    $race.appendChild(opt);
  });
}

/* ============================================================
   APLICAR FILTROS
   ============================================================ */
function aplicarFiltros() {
  const termino = $search.value.trim().toLowerCase();
  const raza    = $race.value;

  state.filteredCharacters = state.allCharacters.filter(p => {
    const coincideNombre = p.name.toLowerCase().includes(termino);
    const coincideRaza   = raza ? p.race === raza : true;
    return coincideNombre && coincideRaza;
  });

  state.currentPage = 1;
  renderizarPagina();
}

/* ============================================================
   RENDERIZAR PÁGINA
   ============================================================ */
function renderizarPagina() {
  const total      = state.filteredCharacters.length;
  state.totalPages = Math.ceil(total / PAGE_SIZE) || 1;

  const inicio = (state.currentPage - 1) * PAGE_SIZE;
  const slice  = state.filteredCharacters.slice(inicio, inicio + PAGE_SIZE);

  $grid.innerHTML = '';

  // Actualizar contador de resultados
  if ($resultCount) {
    $resultCount.textContent = `${total} entrada${total !== 1 ? 's' : ''}`;
  }

  if (slice.length === 0) {
    $grid.innerHTML = `
      <div style="
        grid-column: 1/-1;
        padding: 4rem 1rem;
        text-align: center;
        color: var(--ink-mid);
        font-family: var(--font-serif);
        font-style: italic;
        border-right: 2px solid var(--ink-black);
        border-bottom: 2px solid var(--ink-black);
      ">
        — Sin resultados para los criterios ingresados —
      </div>`;
    $pagination.innerHTML = '';
    return;
  }

  // Índice global para numerar las cards
  const offsetGlobal = (state.currentPage - 1) * PAGE_SIZE;

  slice.forEach((personaje, idx) => {
    const card = crearCardPersonaje(personaje, offsetGlobal + idx + 1);
    $grid.appendChild(card);
  });

  renderizarPaginacion();
}

/* ============================================================
   CREAR CARD DE PERSONAJE — ESTILO EDITORIAL V3
   ============================================================ */
function crearCardPersonaje(p, numero) {
  const card = document.createElement('article');
  card.className = 'character-card';

  const imgSrc = p.image  || '';
  const ki     = p.ki     || '–';
  const raza   = p.race   || '–';
  const genero = p.gender || '–';
  const num    = String(numero).padStart(3, '0');

  card.innerHTML = `
    <div class="character-card__img-wrap" data-num="${num}">
      <img
        class="character-card__img"
        src="${imgSrc}"
        alt="${p.name}"
        loading="lazy"
        onerror="this.src='https://dragonball-api.com/characters/goku_normal.webp'"
      />
    </div>
    <div class="character-card__body">
      <div class="race-badge">${raza}</div>
      <h2 class="character-card__name">${p.name}</h2>
      <p class="character-card__meta">
        Género: <span>${genero}</span><br/>
        Base Ki: <span>${ki}</span>
      </p>
      <button class="btn btn--card character-card__btn" data-id="${p.id}">
        Ver ficha →
      </button>
    </div>
  `;

  // Evento: navegar al detalle (RF2)
  card.querySelector('.character-card__btn')
    .addEventListener('click', () => navegarADetalle(p.id));

  card.addEventListener('click', (e) => {
    if (!e.target.closest('.character-card__btn')) navegarADetalle(p.id);
  });

  return card;
}

/* ============================================================
   NAVEGACIÓN A DETALLE (RF2)
   ============================================================ */
function navegarADetalle(id) {
  window.location.href = `pages/personaje.html?id=${id}`;
}

/* ============================================================
   PAGINACIÓN
   ============================================================ */
function renderizarPaginacion() {
  $pagination.innerHTML = '';

  if (state.totalPages <= 1) return;

  // Botón Anterior
  const btnAnterior = crearBtnPaginacion('← Anterior', state.currentPage === 1);
  btnAnterior.addEventListener('click', () => {
    if (state.currentPage > 1) {
      state.currentPage--;
      renderizarPagina();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  });
  $pagination.appendChild(btnAnterior);

  // Números de página
  const rango = calcularRangoPaginas(state.currentPage, state.totalPages);

  rango.forEach(num => {
    if (num === '…') {
      const sep       = document.createElement('span');
      sep.className   = 'pagination__info';
      sep.textContent = '…';
      $pagination.appendChild(sep);
    } else {
      const btn = crearBtnPaginacion(String(num), false);
      if (num === state.currentPage) btn.classList.add('active');
      btn.addEventListener('click', () => {
        state.currentPage = num;
        renderizarPagina();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
      $pagination.appendChild(btn);
    }
  });

  // Botón Siguiente
  const btnSiguiente = crearBtnPaginacion('Siguiente →', state.currentPage === state.totalPages);
  btnSiguiente.addEventListener('click', () => {
    if (state.currentPage < state.totalPages) {
      state.currentPage++;
      renderizarPagina();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  });
  $pagination.appendChild(btnSiguiente);

  // Info
  const info       = document.createElement('span');
  info.className   = 'pagination__info';
  info.textContent = `pág. ${state.currentPage} de ${state.totalPages}`;
  $pagination.appendChild(info);
}

function crearBtnPaginacion(texto, disabled) {
  const btn       = document.createElement('button');
  btn.className   = 'pagination__btn';
  btn.textContent = texto;
  btn.disabled    = disabled;
  return btn;
}

function calcularRangoPaginas(actual, total) {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);

  const rango = [];
  if (actual <= 4) {
    for (let i = 1; i <= 5; i++) rango.push(i);
    rango.push('…');
    rango.push(total);
  } else if (actual >= total - 3) {
    rango.push(1);
    rango.push('…');
    for (let i = total - 4; i <= total; i++) rango.push(i);
  } else {
    rango.push(1);
    rango.push('…');
    for (let i = actual - 1; i <= actual + 1; i++) rango.push(i);
    rango.push('…');
    rango.push(total);
  }
  return rango;
}

/* ============================================================
   HELPERS: LOADER / ERROR
   ============================================================ */
function mostrarLoader() {
  $loader.classList.remove('hidden');
  $grid.innerHTML       = '';
  $pagination.innerHTML = '';
}

function ocultarLoader() {
  $loader.classList.add('hidden');
}

function mostrarError(msg) {
  $errorText.textContent = msg || 'Error desconocido.';
  $errorMsg.classList.remove('hidden');
  ocultarLoader();
}

function ocultarError() {
  $errorMsg.classList.add('hidden');
}
