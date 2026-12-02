'use strict';

const filters = document.querySelector('#filters');
const cards = [...document.querySelectorAll('.archive-list [data-year]')];
const results = document.querySelector('#results');
const empty = document.querySelector('#empty');

function restoreFilters() {
  const params = new URLSearchParams(location.search);
  for (const field of filters.querySelectorAll('select')) {
    const value = params.get(field.name);
    field.value = [...field.options].some(option => option.value === value) ? value : '';
  }
  filterArchive(false);
}

function filterArchive(updateUrl) {
  const { anio, tema } = filters.elements;
  let count = 0;
  for (const card of cards) {
    card.hidden = Boolean((anio.value && card.dataset.year !== anio.value) ||
                          (tema.value && card.dataset.topic !== tema.value));
    if (!card.hidden) count++;
  }
  results.textContent = count === 1 ? '1 artículo' : `${count} artículos`;
  empty.hidden = count !== 0;
  if (updateUrl) {
    const url = new URL(location.href);
    for (const field of [anio, tema]) {
      if (field.value) url.searchParams.set(field.name, field.value);
      else url.searchParams.delete(field.name);
    }
    history.replaceState(null, '', url);
  }
}

filters.addEventListener('submit', event => event.preventDefault());
filters.addEventListener('change', () => filterArchive(true));
window.addEventListener('pageshow', restoreFilters);
restoreFilters();
filters.hidden = false;
