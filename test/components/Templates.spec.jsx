import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { useState } from 'react';
import { randomUUID } from 'node:crypto';
import TemplateDetail from '../../src/pages/TemplateDetail.jsx';
import TemplateSelection from '../../src/components/TemplateSelection.jsx';

const auth=()=>({getSnapshot:()=>({draft:null}),setDraft:vi.fn()});
test('template creation rejects empty/duplicate/fractional definitions without a save',async()=>{
  const repository={write:vi.fn()};
  render(<MemoryRouter><TemplateDetail repository={repository} controller={auth()} creating /></MemoryRouter>);
  await screen.findByLabelText('Template title');fireEvent.change(screen.getByLabelText('Template title'),{target:{value:'Manual'}});
  fireEvent.click(screen.getByRole('button',{name:'Save template'}));await screen.findByText('A saved template needs 1–200 entries.');
  fireEvent.click(screen.getByRole('button',{name:'Add template item'}));
  fireEvent.change(screen.getByLabelText('Item name'),{target:{value:'Book'}});fireEvent.change(screen.getByLabelText('Quantity'),{target:{value:'1.0000000000000001'}});
  fireEvent.click(screen.getByRole('button',{name:'Save template'}));await screen.findByText('Enter a positive whole-number quantity.');
  await waitFor(()=>expect(screen.getByLabelText('Quantity')).toHaveFocus());
  fireEvent.change(screen.getByLabelText('Quantity'),{target:{value:'1'}});fireEvent.click(screen.getByRole('button',{name:'Add template item'}));
  fireEvent.change(screen.getAllByLabelText('Item name')[1],{target:{value:' BOOK '}});fireEvent.click(screen.getByRole('button',{name:'Save template'}));
  expect(await screen.findAllByText('This item is already on your list.')).toHaveLength(2);expect(repository.write).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button',{name:'Remove item 2'}));await waitFor(()=>expect(screen.getByLabelText('Item name')).toHaveFocus());
});

test('template edits allow the item own name and omit temporary IDs for new definitions',async()=>{
  const id=randomUUID(),itemId=randomUUID();
  const initial={id,title:'Existing',revision:1,items:[{id:itemId,name:'Book',category:'Accessories',quantity:1}]};
  const repository={read:vi.fn(async()=>structuredClone(initial)),write:vi.fn(async(_action,payload)=>({id,title:payload.title,revision:2,items:payload.items.map(item=>({...item,id:item.id||randomUUID()}))}))};
  render(<MemoryRouter initialEntries={[`/templates/${id}`]}><Routes><Route path="/templates/:id" element={<TemplateDetail repository={repository} controller={auth()} />} /></Routes></MemoryRouter>);
  await screen.findByLabelText('Item name');fireEvent.change(screen.getByLabelText('Item name'),{target:{value:' BOOK '}});
  fireEvent.click(screen.getByRole('button',{name:'Add template item'}));fireEvent.change(screen.getAllByLabelText('Item name')[1],{target:{value:'Camera'}});
  fireEvent.click(screen.getByRole('button',{name:'Save template'}));await waitFor(()=>expect(repository.write).toHaveBeenCalledTimes(1));
  const payload=repository.write.mock.calls[0][1];expect(payload.items[0].id).toBe(itemId);expect(payload.items[0].name).toBe('BOOK');expect(payload.items[1].id).toBeUndefined();
});

test('template preview keeps fixed overrides, supports cancellation and blocks an over-cap merge',async()=>{
  const fixed={id:'fixed',title:'Fixed five',revision:1,items:[{name:' shirts ',category:'Accessories',quantity:5}]};
  const big={id:'big',title:'Too many combined',revision:1,items:Array.from({length:200},(_,index)=>({name:`Extra ${index}`,category:'Accessories',quantity:1}))};
  const repository={read:vi.fn(async()=>[fixed,big]),write:vi.fn()},validity=vi.fn();
  const day=new Date().toISOString().slice(0,10);
  const form={title:'Trip',details:{destination:{id:1,name:'City',latitude:0,longitude:0,timezone:'UTC'},startDate:day,endDate:new Date(Date.now()+2*86400000).toISOString().slice(0,10),tripType:null,weather:{source:'manual',category:'Mild',forecast:null},laundry:{enabled:true,interval:1}}};
  function Harness(){const[value,onChange]=useState(null);return <TemplateSelection repository={repository} form={form} value={value} onChange={onChange} onValidity={validity} />;}
  render(<Harness />);await screen.findByRole('option',{name:'Fixed five'});
  fireEvent.change(screen.getByLabelText('Packing template'),{target:{value:'fixed'}});
  expect(await screen.findByText(/shirts.*Accessories.*×5/)).toBeVisible();
  fireEvent.click(screen.getByRole('button',{name:'Cancel template'}));expect(screen.queryByRole('heading',{name:'Initial checklist preview'})).not.toBeInTheDocument();
  fireEvent.change(screen.getByLabelText('Packing template'),{target:{value:'big'}});await screen.findByText(/merged list would exceed 200/);
  await waitFor(()=>expect(validity).toHaveBeenLastCalledWith(false));expect(repository.write).not.toHaveBeenCalled();
});
