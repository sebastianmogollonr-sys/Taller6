/**
 * planeta.js — Dragon Ball Z · Archivo (V3)
 * Lógica original 100% conservada.
 */

/* ============================================================
   CONSTANTES
   ============================================================ */
const API_PLANETS    = 'https://dragonball-api.com/api/planets';
const API_CHARACTERS = 'https://dragonball-api.com/api/characters';

/* ============================================================
   REFERENCIAS AL DOM
   ============================================================ */
const $loader        = document.getElementById('loader');
const $errorMsg      = document.getElementById('errorMsg');
const $errorText     = document.getElementById('errorText');
const $content       = document.getElementById('planetaContent');

const $plImg         = document.getElementById('pl-img');
const $plNombre      = document.getElementById('pl-nombre');
const $plDestruido   = document.getElementById('pl-destruido');
const $plDescripcion = document.getElementById('pl-descripcion');

const $persSection   = document.getElementById('personajesPlanetaSection');
const $persGrid      = document.getElementById('personajesPlanetaGrid');

/* ============================================================
   INICIALIZACIÓN
   ============================================================ */
document.addEventListener('DOMContentLoaded', () => {
  const params = new URLSearchParams(window.location.search);
  const id     = params.get('id');
  const nombre = params.get('nombre');

  if (id && !isNaN(id)) {
    cargarPlanetaPorId(id);
  } else if (nombre) {
    cargarPlanetaPorNombre(nombre);
  } else {
    mostrarError('No se especificó un planeta. Vuelve al archivo.');
  }
});

/* ============================================================
   CARGAR PLANETA POR ID
   ============================================================ */
async function cargarPlanetaPorId(id) {
  mostrarLoader();

  try {
    const url       = `${API_PLANETS}/${id}`;
    const respuesta = await fetch(url);

    if (!respuesta.ok) throw new Error(`Error HTTP ${respuesta.status}`);

    const planeta = await respuesta.json();
    pintarPlaneta(planeta);

    await cargarPersonajesDePlaneta(planeta.name);

    ocultarLoader();
    $content.classList.remove('hidden');

  } catch (error) {
    console.error('Error al cargar planeta por ID:', error);
    mostrarError(`No se pudo cargar el planeta. (${error.message})`);
  }
}

/* ============================================================
   CARGAR PLANETA POR NOMBRE (fallback)
   ============================================================ */
async function cargarPlanetaPorNombre(nombre) {
  mostrarLoader();

  try {
    const url       = `${API_PLANETS}?limit=100`;
    const respuesta = await fetch(url);

    if (!respuesta.ok) throw new Error(`Error HTTP ${respuesta.status}`);

    const datos   = await respuesta.json();
    const lista   = datos.items || datos;
    const planeta = lista.find(p => p.name.toLowerCase() === nombre.toLowerCase());

    if (!planeta) {
      pintarPlanetaMinimo(nombre);
      ocultarLoader();
      $content.classList.remove('hidden');
      return;
    }

    pintarPlaneta(planeta);
    await cargarPersonajesDePlaneta(planeta.name);

    ocultarLoader();
    $content.classList.remove('hidden');

  } catch (error) {
    console.error('Error al cargar planeta por nombre:', error);
    mostrarError(`No se pudo cargar el planeta "${nombre}". (${error.message})`);
  }
}

/* ============================================================
   PINTAR PLANETA
   ============================================================ */
function pintarPlaneta(planeta) {
  if (planeta.image) {
    $plImg.src = planeta.image;
    $plImg.alt = planeta.name || 'Planeta';
    $plImg.onerror = () => {
      $plImg.parentElement.innerHTML =
        '<div class="planeta-img-placeholder">🪐</div>';
    };
  } else {
    $plImg.parentElement.innerHTML =
      '<div class="planeta-img-placeholder">🪐</div>';
  }

  $plNombre.textContent = planeta.name || 'Planeta desconocido';
  document.title        = `DBZ Archivo — Planeta ${planeta.name}`;

  if (planeta.isDestroyed) {
    $plDestruido.classList.remove('hidden');
  }

  $plDescripcion.textContent = planeta.description || 'Sin descripción disponible.';
}

/* ============================================================
   PINTAR PLANETA MÍNIMO
   ============================================================ */
function pintarPlanetaMinimo(nombre) {
  $plImg.parentElement.innerHTML =
    '<div class="planeta-img-placeholder">🪐</div>';
  $plNombre.textContent      = nombre;
  $plDescripcion.textContent = 'Información del planeta no disponible en la API.';
  document.title             = `DBZ Archivo — Planeta ${nombre}`;
}

/* ============================================================
   CARGAR PERSONAJES DEL PLANETA
   ============================================================ */
async function cargarPersonajesDePlaneta(nombrePlaneta) {
  try {
    let pagina = 1, todos = [], hayMas = true;

    while (hayMas) {
      const url       = `${API_CHARACTERS}?page=${pagina}&limit=50`;
      const respuesta = await fetch(url);
      if (!respuesta.ok) break;

      const datos      = await respuesta.json();
      const items      = datos.items || datos;
      const totalPages = datos.meta?.totalPages ?? 1;

      todos  = todos.concat(items);
      hayMas = pagina < totalPages;
      pagina++;
      if (pagina > 20) break;
    }

    const del_planeta = todos.filter(p => {
      const planeta = p.originPlanet || p.planet;
      return planeta?.name?.toLowerCase() === nombrePlaneta.toLowerCase();
    });

    if (del_planeta.length === 0) {
      $persSection.classList.add('hidden');
      return;
    }

    $persSection.classList.remove('hidden');
    $persGrid.innerHTML = '';

    del_planeta.forEach((p, idx) => {
      $persGrid.appendChild(crearCardPersonaje(p, idx + 1));
    });

  } catch (error) {
    console.warn('No se pudieron cargar personajes del planeta:', error);
    $persSection.classList.add('hidden');
  }
}

/* ============================================================
   CARD DE PERSONAJE — estilo V3
   ============================================================ */
function crearCardPersonaje(p, numero) {
  const card = document.createElement('article');
  card.className = 'character-card';

  const imgSrc = p.image || '';
  const ki     = p.ki    || '–';
  const raza   = p.race  || '–';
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
      <p class="character-card__meta">Ki: <span>${ki}</span></p>
      <button class="btn btn--card character-card__btn" data-id="${p.id}">
        Ver ficha →
      </button>
    </div>
  `;

  card.querySelector('.character-card__btn')
    .addEventListener('click', () => {
      window.location.href = `personaje.html?id=${p.id}`;
    });

  return card;
}

/* ============================================================
   HELPERS: LOADER / ERROR
   ============================================================ */
function mostrarLoader() {
  $loader.classList.remove('hidden');
  $content.classList.add('hidden');
  $errorMsg.classList.add('hidden');
}

function ocultarLoader() {
  $loader.classList.add('hidden');
}

function mostrarError(msg) {
  $errorText.textContent = msg || 'Error desconocido.';
  $errorMsg.classList.remove('hidden');
  ocultarLoader();
  $content.classList.add('hidden');
}
