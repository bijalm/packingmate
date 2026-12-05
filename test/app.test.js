import test from 'node:test';
import assert from 'node:assert/strict';
import { STORAGE_KEY } from '../public/storage.js';
import { emptyState, replaceChecklist } from '../public/domain.js';

// A small DOM double exercises the real app controller, not browser layout or
// native dialog behavior. Those still need browser acceptance checks.
class Element {
  constructor(tag = 'div') {
    this.tagName = tag;
    this.children = [];
    this.listeners = {};
    this.dataset = {};
    this.attributes = {};
    this.value = '';
    this.hidden = false;
    this.textContent = '';
    this.returnValue = '';
  }
  append(...children) { for (const child of children) { child.parent = this; this.children.push(child); } }
  replaceChildren(...children) { this.children = []; this.append(...children); }
  setAttribute(key, value) { this.attributes[key] = value; }
  focus() { document.activeElement = this; }
  addEventListener(type, callback) { (this.listeners[type] ??= []).push(callback); }
  dispatch(type, target = this) { for (const callback of this.listeners[type] || []) callback({ target, preventDefault() {} }); }
  querySelectorAll(tag) { return this.children.flatMap(child => [...(child.tagName === tag ? [child] : []), ...child.querySelectorAll(tag)]); }
  querySelector(tag) { return this.querySelectorAll(tag)[0] || null; }
  closest(selector) { return selector === 'button[data-remove-id]' && this.tagName === 'button' && this.dataset.removeId ? this : this.parent?.closest(selector) || null; }
  showModal() { this.open = true; }
  reset() { if (this.id === 'custom-form') { document.getElementById('item-name').value = ''; document.getElementById('item-category').value = ''; document.getElementById('item-quantity').value = '1'; } }
}
let instance = 0;
async function setup({ saved, unavailable = false, quota = false } = {}) {
  const ids = ['duration', 'trip-type', 'weather', 'item-name', 'item-category', 'item-quantity', 'duration-error', 'trip-type-error', 'weather-error', 'item-name-error', 'item-category-error', 'item-quantity-error', 'announcement', 'storage-warning', 'item-count', 'packed-count', 'progress-text', 'progress', 'trip-summary', 'empty-state', 'custom-section', 'checklist', 'trip-form', 'custom-form', 'replace-dialog'];
  const elements = Object.fromEntries(ids.map(id => { const element = new Element(); element.id = id; return [id, element]; }));
  elements['empty-state'].append(new Element('h3'), new Element('p'));
  elements['item-quantity'].value = '1';
  const data = new Map(saved === undefined ? [] : [[STORAGE_KEY, typeof saved === 'string' ? saved : JSON.stringify(saved)]]);
  let writes = 0;
  const storage = { getItem: key => data.get(key) ?? null, setItem: (key, value) => { if (quota) throw new Error('Quota exceeded'); writes++; data.set(key, value); } };
  globalThis.document = { getElementById: id => elements[id], createElement: tag => new Element(tag), activeElement: null };
  globalThis.window = { get localStorage() { if (unavailable) throw new Error('Storage blocked'); return storage; } };
  await import(`../public/app.js?test=${++instance}`);
  const setTrip = (duration = '3', tripType = 'Beach', weather = 'Hot') => {
    elements.duration.value = duration;
    elements['trip-type'].value = tripType;
    elements.weather.value = weather;
  };
  return { elements, setTrip, saved: () => JSON.parse(data.get(STORAGE_KEY) || 'null'), writes: () => writes };
}

test('AC-01: invalid submit exposes field errors without changing saved list', async () => {
  const original = replaceChecklist(emptyState(), { durationDays: 3, tripType: 'City', weather: 'Cold' });
  const { elements: e, setTrip, saved, writes } = await setup({ saved: original });
  setTrip('1.5', '', '');
  e['trip-form'].dispatch('submit');
  for (const id of ['duration-error', 'trip-type-error', 'weather-error']) { assert.equal(e[id].hidden, false); assert.ok(e[id].textContent); }
  assert.equal(document.activeElement, e.duration);
  assert.deepEqual(saved(), original);
  assert.equal(writes(), 0);
});

test('AC-06/07/08/09: controller adds, packs, unpacks, removes and restores entries', async () => {
  const { elements: e, setTrip, saved } = await setup();
  assert.equal(e['custom-section'].hidden, true);
  setTrip(); e['trip-form'].dispatch('submit');
  assert.equal(e['custom-section'].hidden, false);
  assert.equal(saved().items.length, 9);
  const item = () => e.checklist.querySelectorAll('input')[0];
  item().checked = true; e.checklist.dispatch('change', item());
  assert.equal(e['progress-text'].textContent, '11%');
  assert.equal(saved().items[0].isPacked, true);
  item().checked = false; e.checklist.dispatch('change', item());
  assert.equal(e['progress-text'].textContent, '0%');
  e['item-name'].value = '  Book  '; e['item-category'].value = 'Accessories'; e['item-quantity'].value = '2';
  e['custom-form'].dispatch('submit');
  const custom = saved().items.at(-1);
  assert.equal(custom.name, 'Book'); assert.equal(custom.category, 'Accessories'); assert.equal(custom.quantity, 2); assert.equal(custom.isPacked, false);
  assert.equal(e['item-quantity'].value, '1');
  e['item-name'].value = ' BOOK '; e['item-category'].value = 'Documents';
  e['custom-form'].dispatch('submit');
  assert.equal(e['item-name-error'].hidden, false);
  assert.equal(saved().items.length, 10);
  e.checklist.dispatch('click', e.checklist.querySelectorAll('button')[0]);
  assert.ok(!saved().items.some(item => item.recommendationKey === 'shirts'));
  const snapshot = saved();
  const restored = await setup({ saved: snapshot });
  assert.equal(restored.elements.duration.value, 3);
  assert.equal(restored.elements.checklist.querySelectorAll('input').length, 9);
  assert.ok(restored.elements.checklist.querySelectorAll('span').some(element => element.textContent === 'Book'));
  assert.equal(restored.elements['progress-text'].textContent, '0%');
});

test('AC-11: input edits, cancellation, confirmation and repeated Escape are safe', async () => {
  const { elements: e, setTrip, saved } = await setup();
  setTrip(); e['trip-form'].dispatch('submit');
  const initial = saved().items;
  const box = e.checklist.querySelectorAll('input')[0]; box.checked = true; e.checklist.dispatch('change', box);
  setTrip('5', 'Hiking', 'Cold'); e['trip-form'].dispatch('input');
  assert.equal(saved().generatedFor.tripType, 'Beach');
  assert.ok(e['trip-summary'].textContent.includes('Beach'));
  assert.deepEqual(saved().items.map(i => i.name), initial.map(i => i.name));
  e['trip-form'].dispatch('submit');
  const dialog = e['replace-dialog']; assert.equal(dialog.open, true);
  dialog.returnValue = 'cancel'; dialog.dispatch('close');
  assert.equal(saved().items[0].isPacked, true);
  assert.equal(e.duration.value, '5');
  e['trip-form'].dispatch('submit'); dialog.returnValue = 'replace'; dialog.dispatch('close');
  assert.equal(saved().generatedFor.tripType, 'Hiking');
  assert.equal(saved().items.some(i => i.isPacked), false);
  const snapshot = saved();
  e['trip-form'].dispatch('submit');
  assert.equal(dialog.returnValue, '');
  dialog.dispatch('cancel'); dialog.dispatch('close');
  assert.deepEqual(saved(), snapshot);
});

test('empty generated list allows custom items and still requires replacement confirmation', async () => {
  const { elements: e, setTrip, saved } = await setup();
  setTrip(); e['trip-form'].dispatch('submit');
  while (e.checklist.querySelectorAll('button').length) e.checklist.dispatch('click', e.checklist.querySelectorAll('button')[0]);
  assert.equal(saved().items.length, 0); assert.equal(e['progress-text'].textContent, '0%');
  assert.equal(e['custom-section'].hidden, false);
  assert.equal(e['empty-state'].hidden, false);
  e['trip-form'].dispatch('submit'); assert.equal(e['replace-dialog'].open, true);
  e['replace-dialog'].returnValue = 'cancel'; e['replace-dialog'].dispatch('close');
  e['item-name'].value = 'Book'; e['item-category'].value = 'Accessories';
  e['custom-form'].dispatch('submit');
  assert.equal(saved().items.length, 1);
  assert.equal(saved().items[0].name, 'Book');
});

test('AC-12: corrupt data and blocked/quota-limited storage leave the app usable', async () => {
  const corrupt = await setup({ saved: '{' });
  assert.equal(corrupt.elements['progress-text'].textContent, '0%');
  assert.equal(corrupt.elements.duration.value, '');
  for (const options of [{ unavailable: true }, { quota: true }]) {
    const { elements: e, setTrip } = await setup(options);
    if (options.unavailable) assert.equal(e['storage-warning'].hidden, false);
    setTrip(); e['trip-form'].dispatch('submit');
    assert.equal(e['storage-warning'].hidden, false);
    assert.equal(e.checklist.querySelectorAll('input').length, 9);
    const checkbox = e.checklist.querySelectorAll('input')[0]; checkbox.checked = true; e.checklist.dispatch('change', checkbox);
    assert.equal(e['progress-text'].textContent, '11%');
    e['item-name'].value = 'Book'; e['item-category'].value = 'Accessories'; e['custom-form'].dispatch('submit');
    assert.equal(e.checklist.querySelectorAll('input').length, 10);
    e.checklist.dispatch('click', e.checklist.querySelectorAll('button')[0]);
    assert.equal(e.checklist.querySelectorAll('input').length, 9);
  }
});
