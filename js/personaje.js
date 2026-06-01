/**
 * personaje.js — Dragon Ball Z · Archivo (V3)
 * Lógica original 100% conservada.
 * Se adapta para llenar la tabla de stats y los nuevos IDs del HTML V3.
 */

/* ============================================================
   CONSTANTES
   ============================================================ */
const API_CHARACTER = 'https://dragonball-api.com/api/characters';

/* ============================================================
   REFERENCIAS AL DOM
   ============================================================ */
const $loader        = document.getElementById('loader');
const $errorMsg      = document.getElementById('errorMsg');
const $errorText     = document.getElementById('errorText');
const $content       = document.getElementById('personajeContent');
const $btnPlaneta    = document.getElementById('btnVerPlaneta');

// Campos de la ficha
const $img           = document.getElementById('pj-img');
const $nombre        = document.getElementById('pj-nombre');
const $nombreCaption = document.getElementById('pj-nombre-caption');
const $subtitulo     = document.getElementById('pj-subtitulo');
const $idBadge       = document.getElementById('pj-id');
const $raza          = document.getElementById('pj-raza');
const $genero        = document.getElementById('pj-genero');
const $afiliacion    = document.getElementById('pj-afiliacion');
const $ki            = document.getElementById('pj-ki');
const $maxki         = document.getElementById('pj-maxki');
const $descripcion   = document.getElementById('pj-descripcion');
const $planetaNombre = document.getElementById('pj-planeta-nombre');

// Transformaciones
const $transfSection = document.getElementById('transformacionesSection');
const $transfGrid    = document.getElementById('transformacionesGrid');

/* ============================================================
   INICIALIZACIÓN
   ============================================================ */
document.addEventListener('DOMContentLoaded', () => {
  const params = new URLSearchParams(window.location.search);
  const id     = params.get('id');

  if (!id || isNaN(id)) {
    mostrarError('ID de personaje inválido. Vuelve al archivo y selecciona un guerrero.');
    return;
  }

  cargarPersonaje(id);
});

/* ============================================================
   CARGAR PERSONAJE (RF2)
   ============================================================ */
async function cargarPersonaje(id) {
  mostrarLoader();

  try {
    const url       = `${API_CHARACTER}/${id}`;
    const respuesta = await fetch(url);

    if (!respuesta.ok) {
      throw new Error(`Error HTTP ${respuesta.status} – personaje no encontrado.`);
    }

    const p = await respuesta.json();

    pintarPersonaje(p);

    ocultarLoader();
    $content.classList.remove('hidden');

  } catch (error) {
    console.error('Error al cargar personaje:', error);
    mostrarError(`No se pudo cargar el personaje. (${error.message})`);
  }
}

/* ============================================================
   PINTAR PERSONAJE EN EL DOM
   ============================================================ */
function pintarPersonaje(p) {
  // Imagen
  $img.src     = p.image || '';
  $img.alt     = p.name  || 'Personaje';
  $img.onerror = () => {
    $img.src = 'https://dragonball-api.com/characters/goku_normal.webp';
  };

  // Nombre
  $nombre.textContent = p.name || 'Sin nombre';

  // Caption debajo de la imagen
  if ($nombreCaption) {
    $nombreCaption.textContent = (p.name || '').toUpperCase();
  }

  // Subtítulo (oculto, solo para compatibilidad)
  const partes = [p.race, p.gender, p.affiliation].filter(Boolean);
  if ($subtitulo) $subtitulo.textContent = partes.join(' · ') || '–';

  // ID badge
  if ($idBadge) $idBadge.textContent = `#${p.id || '–'}`;

  // Tabla de stats
  if ($raza)       $raza.textContent       = p.race        || '–';
  if ($genero)     $genero.textContent     = p.gender      || '–';
  if ($afiliacion) $afiliacion.textContent = p.affiliation || '–';
  if ($ki)         $ki.textContent         = p.ki          || '–';
  if ($maxki)      $maxki.textContent      = p.maxKi       || '–';

  // Descripción
  $descripcion.textContent = p.description || 'Sin descripción disponible.';

  // Botón planeta (RF3)
  configurarBotonPlaneta(p);

  // Transformaciones
  pintarTransformaciones(p.transformations);

  // Título de pestaña
  document.title = `DBZ Archivo — ${p.name}`;
}

/* ============================================================
   BOTÓN VER PLANETA (RF3)
   ============================================================ */
function configurarBotonPlaneta(p) {
  const planeta = p.originPlanet || p.planet;

  if (!planeta) {
    $btnPlaneta.classList.add('hidden');
    return;
  }

  const nombrePlaneta      = planeta.name || 'Planeta';
  $planetaNombre.textContent = nombrePlaneta;

  $btnPlaneta.addEventListener('click', () => {
    const planetaId = planeta.id;
    if (planetaId) {
      window.location.href = `planeta.html?id=${planetaId}`;
    } else {
      window.location.href = `planeta.html?nombre=${encodeURIComponent(nombrePlaneta)}`;
    }
  });
}

/* ============================================================
   TRANSFORMACIONES
   ============================================================ */
function pintarTransformaciones(transformaciones) {
  if (!transformaciones || transformaciones.length === 0) {
    $transfSection.classList.add('hidden');
    return;
  }

  $transfSection.classList.remove('hidden');
  $transfGrid.innerHTML = '';

  transformaciones.forEach((t) => {
    const card = document.createElement('article');
    card.className = 'transf-card';

    const imgSrc = t.image || '';
    const ki     = t.ki    || '–';

    card.innerHTML = `
      <div class="transf-card__img-wrap">
        <img
          class="transf-card__img"
          src="${imgSrc}"
          alt="${t.name || 'Transformación'}"
          loading="lazy"
          onerror="this.style.display='none'"
        />
      </div>
      <div class="transf-card__body">
        <p class="transf-card__name">${t.name || 'Sin nombre'}</p>
        <p class="transf-card__ki">Ki: ${ki}</p>
      </div>
    `;

    $transfGrid.appendChild(card);
  });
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
