import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { randomUUID } from 'node:crypto';
import ListDetail from '../../src/pages/ListDetail.jsx';
import NewList from '../../src/pages/NewList.jsx';
import Lists from '../../src/pages/Lists.jsx';
import { createGuestStore } from '../../src/data/memory/guest.js';

vi.mock('../../src/services/weather.js',()=>({getForecast:vi.fn(async()=>({available:false,reason:'Choose manual weather for this test.'}))}));

test('dashboard renders localized calendar dates while preserving machine-readable date values',async()=>{
  const repository={read:vi.fn(async()=>[{id:'trip',title:'Locale trip',destination:{name:'City'},durationDays:3,startDate:'2026-12-06',endDate:'2026-12-08',items:[]}])};
  const {container}=render(<MemoryRouter><Lists repository={repository} controller={controller()} /></MemoryRouter>);
  await screen.findByText('Locale trip');
  const times=container.querySelectorAll('time');
  expect(times[0]).toHaveAttribute('dateTime','2026-12-06');
  expect(times[0]).toHaveTextContent(new Intl.DateTimeFormat(undefined,{year:'numeric',month:'short',day:'numeric',timeZone:'UTC'}).format(new Date('2026-12-06T00:00:00Z')));
});
const date=offset=>new Date(Date.now()+offset*86400000).toISOString().slice(0,10);
const details=()=>({destination:{id:1,name:'Test city',country:'Test country',latitude:0,longitude:0,timezone:'UTC'},startDate:date(0),endDate:date(2),durationDays:3,tripType:null,weather:{source:'manual',category:'Mild',forecast:null},laundry:{enabled:false,interval:null}});
function controller(recovered=null){
  let draft=recovered;
  return {getSnapshot:()=>({account:{id:'test-owner',email:'owner@example.test'},draft}),setDraft(value){draft=value;}};
}
function setup(){
  const trip=details();let saved={id:randomUUID(),ownerId:randomUUID(),title:'Summer escape',revision:1,...trip,lifecycle:'dated',season:null,
    tripInputs:{tripType:null,weather:trip.weather,laundry:trip.laundry},generatedFor:{durationDays:3,tripType:null,weather:trip.weather},
    items:[{id:randomUUID(),name:'Book',category:'Accessories',quantity:2,isPacked:false,source:'custom',recommendationKey:null}]};
  const repository={ownerId:saved.ownerId,read:vi.fn(async()=>structuredClone(saved)),write:vi.fn(async(action,payload)=>{
    if(action==='set_packed')saved.items[0].isPacked=payload.isPacked;
    if(action==='save_details'){saved.title=payload.title;saved.tripInputs={...saved.tripInputs,weather:payload.details.weather,laundry:payload.details.laundry};}
    if(action==='remove_item')saved.items=[];
    saved.revision++;return structuredClone(saved);
  })};
  render(<MemoryRouter initialEntries={[`/lists/${saved.id}`]}><Routes><Route path="/lists/:id" element={<ListDetail repository={repository} controller={controller()} />} /><Route path="/lists/:id/copy" element={<p>Copy form opened</p>} /></Routes></MemoryRouter>);
  return {repository,saved:()=>structuredClone(saved)};
}

test('saved checklist shows entry-based progress and checkbox saves cannot submit unsaved title/details',async()=>{
  const f=setup();await screen.findByRole('checkbox',{name:/Book/});
  fireEvent.change(screen.getByLabelText('List title'),{target:{value:'Unsaved title'}});
  fireEvent.click(screen.getByRole('checkbox',{name:/Book/}));
  await waitFor(()=>expect(f.repository.write).toHaveBeenCalledTimes(1));
  expect(f.repository.write.mock.calls[0][0]).toBe('set_packed');expect(f.repository.write.mock.calls[0][1].details).toBeUndefined();
  expect(f.saved().title).toBe('Summer escape');expect(screen.getByLabelText('List title')).toHaveValue('Unsaved title');
  await waitFor(()=>expect(screen.getByRole('progressbar')).toHaveAttribute('value','100'));
  fireEvent.click(screen.getByRole('button',{name:'Save trip details'}));
  await waitFor(()=>expect(f.saved().title).toBe('Unsaved title'));
  expect(f.saved().items[0].quantity).toBe(2);expect(f.saved().items[0].isPacked).toBe(true);
});

test('removing the last saved entry restores focus to custom entry and leaves progress zero',async()=>{
  const f=setup();await screen.findByRole('button',{name:'Remove Book'});
  fireEvent.click(screen.getByRole('button',{name:'Remove Book'}));
  await waitFor(()=>expect(screen.getByLabelText('Item name')).toHaveFocus());
  expect(screen.getByRole('progressbar')).toHaveAttribute('value','0');
  await waitFor(()=>expect(f.saved().items).toHaveLength(0));
});

test('new cloud list validates missing fields and focuses title without calling the service',async()=>{
  const repository={write:vi.fn(),read:vi.fn(async()=>[])}, guestStore=createGuestStore();
  render(<MemoryRouter><NewList repository={repository} controller={controller()} guestStore={guestStore} /></MemoryRouter>);
  fireEvent.click(screen.getByRole('button',{name:'Create packing list'}));
  await waitFor(()=>expect(screen.getByLabelText('List title')).toHaveFocus());
  expect(screen.getByText('Choose a city from search results.')).toBeVisible();expect(repository.write).not.toHaveBeenCalled();
});

test('guest transfer requires named-account consent and preserves actual packed contents on cancel and success',async()=>{
  const guestStore=createGuestStore();guestStore.generate({durationDays:3,tripType:'City',weather:'Mild'});
  guestStore.setPacked(guestStore.getSnapshot().items[0].id,true);
  const original=structuredClone(guestStore.getSnapshot());
  const recovered={kind:'new-list',guest:true,requestId:randomUUID(),form:{title:'Guest trip',details:details()}};
  const auth=controller(recovered),repository={write:vi.fn(async()=>({id:randomUUID()}))};
  const confirmation=vi.spyOn(window,'confirm').mockReturnValue(false);
  try{
    render(<MemoryRouter><Routes><Route path="/" element={<NewList repository={repository} controller={auth} guestStore={guestStore} guest />} /><Route path="/lists/:id" element={<p>Opened saved result</p>} /></Routes></MemoryRouter>);
    fireEvent.click(screen.getByRole('button',{name:'Save this list'}));
    expect(confirmation).toHaveBeenCalledWith(expect.stringContaining('owner@example.test'));expect(repository.write).not.toHaveBeenCalled();
    expect(guestStore.getSnapshot()).toEqual(original);
    confirmation.mockReturnValue(true);fireEvent.click(screen.getByRole('button',{name:'Save this list'}));
    await screen.findByText('Opened saved result');
    expect(repository.write.mock.calls[0][1].guestState).toEqual(original);expect(repository.write.mock.calls[0][1].id).toBe(recovered.requestId);
    expect(guestStore.getSnapshot()).toEqual(original);
  }finally{confirmation.mockRestore();}
});

test('duplication source resolution supports cancel and explicit discard without saving source edits',async()=>{
  const f=setup();await screen.findByLabelText('List title');
  fireEvent.change(screen.getByLabelText('List title'),{target:{value:'Unsaved copy source'}});
  fireEvent.click(screen.getByRole('button',{name:'Duplicate list',exact:true}));await screen.findByRole('button',{name:'Cancel copy'});
  fireEvent.click(screen.getByRole('button',{name:'Cancel copy'}));expect(screen.getByLabelText('List title')).toHaveValue('Unsaved copy source');expect(f.repository.write).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button',{name:'Duplicate list',exact:true}));await screen.findByRole('button',{name:'Discard source edits'});
  const confirm=vi.spyOn(window,'confirm').mockReturnValue(true);
  try{fireEvent.click(screen.getByRole('button',{name:'Discard source edits'}));await screen.findByText('Copy form opened');expect(f.saved().title).toBe('Summer escape');expect(f.repository.write).not.toHaveBeenCalled();}
  finally{confirm.mockRestore();}
});

test('duplication can explicitly save source edits before opening the copy form',async()=>{
  const f=setup();await screen.findByLabelText('List title');fireEvent.change(screen.getByLabelText('List title'),{target:{value:'Save before copy'}});
  fireEvent.click(screen.getByRole('button',{name:'Duplicate list',exact:true}));await screen.findByRole('button',{name:'Save source first'});
  fireEvent.click(screen.getByRole('button',{name:'Save source first'}));await screen.findByText('Copy form opened');expect(f.saved().title).toBe('Save before copy');expect(f.repository.write.mock.calls[0][0]).toBe('save_details');
});

test('duplicate title suggestions are not truncated and an overlong suggestion cannot save',async()=>{
  const trip=details(),source={id:randomUUID(),title:'😀'.repeat(100),revision:1,...trip,tripInputs:{tripType:null,weather:trip.weather,laundry:trip.laundry}};
  const repository={write:vi.fn()};
  render(<MemoryRouter><NewList repository={repository} controller={controller()} copySource={source} /></MemoryRouter>);
  expect(screen.getByLabelText('List title')).toHaveValue(`Copy of ${source.title}`);
  fireEvent.click(screen.getByRole('button',{name:'Save duplicate'}));await screen.findByText('Enter a title from 1 to 100 characters.');expect(repository.write).not.toHaveBeenCalled();
});
