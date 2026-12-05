import { CATEGORIES, validateTrip, validateCustom, progress, replaceChecklist, updateFormInputs } from './domain.js';
import { loadState, saveState } from './storage.js';

const $ = id => document.getElementById(id);
const provider = () => window.localStorage;
const loaded = loadState(provider);
let state = loaded.state;
let pendingTrip = null;
const tripFields = { durationDays: $('duration'), tripType: $('trip-type'), weather: $('weather') };
const customFields = { name: $('item-name'), category: $('item-category'), quantity: $('item-quantity') };
const tripErrors = { durationDays: $('duration-error'), tripType: $('trip-type-error'), weather: $('weather-error') };
const customErrors = { name: $('item-name-error'), category: $('item-category-error'), quantity: $('item-quantity-error') };
const draft = fields => Object.fromEntries(Object.entries(fields).map(([key, element]) => [key, element.value]));
function announce(message) { $('announcement').textContent = message; }
function persist() {
  $('storage-warning').hidden = saveState(provider, state);
}
function showErrors(fields, elements, errors, focus = true) {
  for (const [key, field] of Object.entries(fields)) {
    elements[key].textContent = errors[key] || '';
    elements[key].hidden = !errors[key];
    field.setAttribute('aria-invalid', String(Boolean(errors[key])));
  }
  if (focus) fields[Object.keys(errors)[0]]?.focus();
}

function render() {
  const percent = progress(state.items);
  const packed = state.items.filter(item => item.isPacked).length;
  $('item-count').textContent = `${state.items.length} ${state.items.length === 1 ? 'item' : 'items'}`;
  $('packed-count').textContent = `${packed} of ${state.items.length} packed`;
  $('progress-text').textContent = `${percent}%`;
  $('progress').value = percent;
  $('progress').textContent = `${percent}%`;
  $('trip-summary').textContent = state.generatedFor
    ? `${state.generatedFor.durationDays} ${state.generatedFor.durationDays === 1 ? 'day' : 'days'} · ${state.generatedFor.tripType} trip · ${state.generatedFor.weather} weather`
    : 'A fresh start for your next getaway.';
  $('empty-state').hidden = state.items.length > 0;
  const empty = $('empty-state');
  empty.querySelector('h3').textContent = state.generatedFor ? 'A little room for possibility.' : 'A little preparation. A lot of possibility.';
  empty.querySelector('p').textContent = state.generatedFor ? 'Your list is empty. Add an item below or generate a fresh list.' : 'Add your trip details and generate a list. Your next adventure starts here.';
  $('custom-section').hidden = !state.generatedFor;
  const list = $('checklist');
  list.replaceChildren();
  for (const category of CATEGORIES) {
    const items = state.items.filter(item => item.category === category);
    if (!items.length) continue;
    const section = document.createElement('section');
    section.className = 'category';
    const heading = document.createElement('h3');
    heading.className = 'category-heading';
    heading.textContent = category;
    const count = document.createElement('span');
    count.textContent = ` / ${items.length}`;
    heading.append(count);
    const ul = document.createElement('ul');
    ul.className = 'items';
    for (const item of items) {
      const li = document.createElement('li');
      li.className = `item${item.isPacked ? ' packed' : ''}`;
      const label = document.createElement('label');
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.checked = item.isPacked;
      checkbox.dataset.itemId = item.id;
      const name = document.createElement('span');
      name.className = 'item-name';
      name.textContent = item.name;
      label.append(checkbox, name);
      const quantity = document.createElement('span');
      quantity.className = 'quantity';
      quantity.textContent = `×${item.quantity}`;
      quantity.id = `quantity-${item.id}`;
      checkbox.setAttribute('aria-describedby', quantity.id);
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'remove';
      remove.textContent = '×';
      remove.setAttribute('aria-label', `Remove ${item.name}`);
      remove.dataset.removeId = item.id;
      li.append(label, quantity, remove);
      ul.append(li);
    }
    section.append(heading, ul);
    list.append(section);
  }
}

for (const [key, element] of Object.entries(tripFields)) element.value = state.formInputs[key] ?? '';
$('storage-warning').hidden = !loaded.unavailable;
render();

$('trip-form').addEventListener('input', () => {
  const next = updateFormInputs(state, draft(tripFields));
  if (JSON.stringify(next.formInputs) !== JSON.stringify(state.formInputs)) { state = next; persist(); }
});
$('trip-form').addEventListener('submit', event => {
  event.preventDefault();
  const { errors, value } = validateTrip(draft(tripFields));
  showErrors(tripFields, tripErrors, errors);
  if (Object.keys(errors).length) return;
  if (state.generatedFor) {
    pendingTrip = value;
    // A dialog retains its previous returnValue, including after an Escape cancel.
    $('replace-dialog').returnValue = '';
    $('replace-dialog').showModal();
  } else generate(value);
});
function generate(trip) {
  state = replaceChecklist(state, trip);
  showErrors(customFields, customErrors, {}, false);
  $('custom-form').reset();
  persist(); render();
  announce(`Packing list generated. ${state.items.length} items, all unpacked.`);
}
$('replace-dialog').addEventListener('close', () => {
  if ($('replace-dialog').returnValue === 'replace' && pendingTrip) generate(pendingTrip);
  pendingTrip = null;
});
$('replace-dialog').addEventListener('cancel', () => { pendingTrip = null; });
$('custom-form').addEventListener('submit', event => {
  event.preventDefault();
  if (!state.generatedFor) return;
  const { errors, value } = validateCustom(draft(customFields), state.items);
  showErrors(customFields, customErrors, errors);
  if (Object.keys(errors).length) return;
  state = { ...state, items: [...state.items, { ...value, id: crypto.randomUUID(), isPacked: false, source: 'custom', recommendationKey: null }] };
  persist(); render();
  $('custom-form').reset();
  customFields.name.focus();
  announce(`${value.name} added. ${progress(state.items)}% packed.`);
});
$('checklist').addEventListener('change', event => {
  const id = event.target.dataset.itemId;
  if (!id) return;
  const checked = event.target.checked;
  state = { ...state, items: state.items.map(item => item.id === id ? { ...item, isPacked: checked } : item) };
  persist(); render();
  Array.from($('checklist').querySelectorAll('input')).find(input => input.dataset.itemId === id)?.focus();
  announce(`${progress(state.items)}% packed.`);
});
$('checklist').addEventListener('click', event => {
  const button = event.target.closest('button[data-remove-id]');
  if (!button) return;
  const buttons = Array.from($('checklist').querySelectorAll('button'));
  const index = buttons.indexOf(button);
  const removed = state.items.find(item => item.id === button.dataset.removeId);
  state = { ...state, items: state.items.filter(item => item.id !== removed.id) };
  persist(); render();
  const remaining = $('checklist').querySelectorAll('button');
  (remaining[Math.min(index, remaining.length - 1)] || customFields.name).focus();
  announce(`${removed.name} removed. ${progress(state.items)}% packed.`);
});
