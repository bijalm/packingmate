import { useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { CATEGORIES, TRIP_TYPES, WEATHER, progress, validateTrip } from '../domain/packing.js';
import Field from '../components/Field.jsx';

const emptyCustom = { name: '', category: '', quantity: '1' };

export default function GuestPacking({ store, tripDraft, setTripDraft, customDraft, setCustomDraft }) {
  const state = useSyncExternalStore(store.subscribe, store.getSnapshot);
  const [tripErrors, setTripErrors] = useState({});
  const [customErrors, setCustomErrors] = useState({});
  const [announcement, setAnnouncement] = useState('');
  const tripRefs = useRef({});
  const customRefs = useRef({});
  const dialog = useRef(null);
  const generateButton = useRef(null);
  const checklist = useRef(null);
  const pendingTrip = useRef(null);
  const removeFocusIndex = useRef(null);
  const percent = progress(state.items);
  const packedCount = state.items.filter(item => item.isPacked).length;

  useLayoutEffect(() => {
    if (removeFocusIndex.current === null) return;
    const buttons = checklist.current.querySelectorAll('[data-remove-id]');
    const button = buttons[Math.min(removeFocusIndex.current, buttons.length - 1)];
    (button || customRefs.current.name)?.focus();
    removeFocusIndex.current = null;
  }, [state.items]);

  function changeTrip(event) {
    const next = { ...tripDraft, [event.target.name]: event.target.value };
    setTripDraft(next);
    store.setInputs(next);
  }
  function generate(inputs) {
    store.generate(inputs);
    setCustomDraft({ ...emptyCustom });
    setCustomErrors({});
    setAnnouncement(`Packing list generated. ${store.getSnapshot().items.length} entries, all unpacked.`);
  }
  function submitTrip(event) {
    event.preventDefault();
    const { errors, value } = validateTrip(tripDraft);
    setTripErrors(errors);
    if (Object.keys(errors).length) {
      tripRefs.current[Object.keys(errors)[0]]?.focus();
      return;
    }
    if (state.generatedFor) {
      pendingTrip.current = value;
      dialog.current.returnValue = '';
      dialog.current.showModal();
    } else generate(value);
  }
  function closeReplacement() {
    const replacement = pendingTrip.current;
    pendingTrip.current = null;
    if (dialog.current.returnValue === 'replace' && replacement) generate(replacement);
    generateButton.current.focus();
  }
  function addCustom(event) {
    event.preventDefault();
    const errors = store.addCustom(customDraft);
    setCustomErrors(errors);
    if (Object.keys(errors).length) {
      customRefs.current[Object.keys(errors)[0]]?.focus();
      return;
    }
    setAnnouncement(`${customDraft.name.trim()} added. ${progress(store.getSnapshot().items)}% packed.`);
    setCustomDraft({ ...emptyCustom });
    customRefs.current.name.focus();
  }
  function removeItem(event, item) {
    const buttons = [...checklist.current.querySelectorAll('[data-remove-id]')];
    removeFocusIndex.current = buttons.indexOf(event.currentTarget);
    store.remove(item.id);
    setAnnouncement(`${item.name} removed. ${progress(store.getSnapshot().items)}% packed.`);
  }
  const generated = state.generatedFor;

  return <>
    <section className="hero" aria-labelledby="page-title">
      <div className="hero-copy">
        <p className="eyebrow">YOUR NEXT ADVENTURE, ORGANIZED</p>
        <h1 id="page-title">Big plans.<br />One <em>little list.</em></h1>
        <p className="intro">From city breaks to mountain trails, take what you need.<br />Tell us about your trip. We’ll help with the packing.</p>
        <p className="hero-caption">Made for wherever you’re headed.</p>
      </div>
      <div className="travel-art" aria-hidden="true"><img src="/travel.svg" alt="" width="430" height="300" /><span className="art-label">THE WORLD IS CALLING</span></div>
    </section>

    <p className="notice"><strong>Temporary guest list.</strong> Refreshing or closing this page clears your list. Only signed-in users can save lists.</p>
    <div className="workspace">
      <section className="trip-card panel" aria-labelledby="trip-heading">
        <p className="section-kicker">01 / THE PLAN</p><h2 id="trip-heading">Where to next?</h2>
        <p className="muted">A few details. A list that fits your trip.</p>
        <form onSubmit={submitTrip} noValidate>
          <Field id="duration" label="How many days?" error={tripErrors.durationDays} hint="Anywhere from 1 to 30 days.">
            <input id="duration" name="durationDays" type="text" inputMode="numeric" autoComplete="off" placeholder="e.g. 5" value={tripDraft.durationDays} onChange={changeTrip} required aria-invalid={Boolean(tripErrors.durationDays)} aria-describedby="duration-hint duration-error" ref={node => { tripRefs.current.durationDays = node; }} />
          </Field>
          <Field id="trip-type" label="What’s the occasion?" error={tripErrors.tripType}>
            <select id="trip-type" name="tripType" value={tripDraft.tripType} onChange={changeTrip} required aria-invalid={Boolean(tripErrors.tripType)} aria-describedby="trip-type-error" ref={node => { tripRefs.current.tripType = node; }}>
              <option value="">Choose your trip type</option>{TRIP_TYPES.map(value => <option key={value}>{value}</option>)}
            </select>
          </Field>
          <Field id="weather" label="What’s the expected weather?" error={tripErrors.weather}>
            <select id="weather" name="weather" value={tripDraft.weather} onChange={changeTrip} required aria-invalid={Boolean(tripErrors.weather)} aria-describedby="weather-error" ref={node => { tripRefs.current.weather = node; }}>
              <option value="">Choose expected weather</option>{WEATHER.map(value => <option key={value}>{value}</option>)}
            </select>
          </Field>
          <button className="button primary generate" type="submit" ref={generateButton}>Generate my list <span aria-hidden="true">↗</span></button>
        </form>
      </section>

      <section className="list-card panel" aria-labelledby="list-heading">
        <div className="list-header"><div><p className="section-kicker">02 / THE ESSENTIALS</p><h2 id="list-heading">Your packing list</h2></div><span className="count-badge">{state.items.length} {state.items.length === 1 ? 'item' : 'items'}</span></div>
        <p className="muted trip-summary">{generated ? `${generated.durationDays} ${generated.durationDays === 1 ? 'day' : 'days'} · ${generated.tripType} trip · ${generated.weather} weather` : 'A fresh start for your next getaway.'}</p>
        <div className="progress-block"><div className="progress-label"><span>{packedCount} of {state.items.length} packed</span><strong data-testid="percentage">{percent}%</strong></div><progress max="100" value={percent} aria-label="Packing progress">{percent}%</progress></div>
        {!state.items.length && <div className="empty-state"><span aria-hidden="true" className="empty-icon">✧</span><h3>{generated ? 'A little room for possibility.' : 'A little preparation. A lot of possibility.'}</h3><p>{generated ? 'Your list is empty. Add an item below or generate a fresh list.' : 'Add your trip details and generate a list. Your next adventure starts here.'}</p></div>}
        <div ref={checklist}>
          {CATEGORIES.map(category => {
            const items = state.items.filter(item => item.category === category);
            return items.length > 0 && <section key={category} className="category" aria-label={category}>
              <h3 className="category-heading">{category}<span> / {items.length}</span></h3>
              <ul className="items">{items.map(item => <li key={item.id} className={`item${item.isPacked ? ' packed' : ''}`}>
                <label className="item-label"><input type="checkbox" checked={item.isPacked} aria-describedby={`quantity-${item.id}`} onChange={event => {
                  event.currentTarget.focus();
                  store.setPacked(item.id, event.target.checked);
                  setAnnouncement(`${progress(store.getSnapshot().items)}% packed.`);
                }} /><span>{item.name}</span></label>
                <span className="quantity" id={`quantity-${item.id}`}>×{item.quantity}</span>
                <button type="button" className="remove" data-remove-id={item.id} aria-label={`Remove ${item.name}`} onClick={event => removeItem(event, item)}>×</button>
              </li>)}</ul>
            </section>;
          })}
        </div>
        {generated && <section className="custom-section" aria-labelledby="custom-heading"><h3 id="custom-heading">Something else coming along?</h3><p className="muted">Make room for your own essentials.</p>
          <form onSubmit={addCustom} noValidate>
            <div className="custom-fields">
              <Field id="item-name" label="Item name" error={customErrors.name}>
                <input id="item-name" name="name" placeholder="e.g. A good book" required value={customDraft.name} onChange={event => setCustomDraft({ ...customDraft, name: event.target.value })} aria-invalid={Boolean(customErrors.name)} aria-describedby="item-name-error" ref={node => { customRefs.current.name = node; }} />
              </Field>
              <Field id="item-category" label="Category" error={customErrors.category}>
                <select id="item-category" required value={customDraft.category} onChange={event => setCustomDraft({ ...customDraft, category: event.target.value })} aria-invalid={Boolean(customErrors.category)} aria-describedby="item-category-error" ref={node => { customRefs.current.category = node; }}><option value="">Choose category</option>{CATEGORIES.map(value => <option key={value}>{value}</option>)}</select>
              </Field>
              <Field id="item-quantity" label="Quantity" error={customErrors.quantity}>
                <input id="item-quantity" type="text" inputMode="numeric" required value={customDraft.quantity} onChange={event => setCustomDraft({ ...customDraft, quantity: event.target.value })} aria-invalid={Boolean(customErrors.quantity)} aria-describedby="item-quantity-error" ref={node => { customRefs.current.quantity = node; }} />
              </Field>
            </div>
            <button className="button secondary" type="submit">+ Add item</button>
          </form>
        </section>}
      </section>
    </div>
    <p className="sr-only" role="status" aria-live="polite">{announcement}</p>
    <dialog ref={dialog} aria-labelledby="dialog-heading" aria-describedby="dialog-description" onClose={closeReplacement} onCancel={() => { pendingTrip.current = null; }}>
      <form method="dialog"><p className="section-kicker">A NEW ADVENTURE</p><h2 id="dialog-heading">Start a fresh list?</h2><p id="dialog-description">This replaces your current checklist. Custom items, removals, template contributions and packed states will be discarded.</p><div className="dialog-actions"><button className="button secondary" value="cancel" autoFocus>Keep current list</button><button className="button primary" value="replace">Replace list</button></div></form>
    </dialog>
  </>;
}
