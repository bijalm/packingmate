import { webcrypto } from 'node:crypto';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import ImportLocalList from '../../src/components/ImportLocalList.jsx';

const state={schemaVersion:1,formInputs:{durationDays:null,tripType:null,weather:null},generatedFor:{durationDays:3,tripType:'City',weather:'Mild'},items:[]};
const controller={getSnapshot:()=>({status:'authenticated',account:{id:'owner',email:'owner@example.test'},epoch:1}),isCurrent:()=>true};
test('legacy import UI: consent cancellation changes nothing; success names owner and preserves original bytes',async()=>{
  const raw=JSON.stringify(state,null,2);localStorage.setItem('packmate.state',raw);
  vi.stubGlobal('crypto',webcrypto);
  const confirm=vi.spyOn(window,'confirm').mockReturnValue(false);
  const repository={read:vi.fn(async()=>({imported:false})),write:vi.fn(async()=>({alreadyImported:false,list:{id:'saved'}}))};
  try{
    render(<MemoryRouter><Routes><Route path="/" element={<ImportLocalList controller={controller} repository={repository} />} /><Route path="/lists/:id" element={<p>Imported result</p>} /></Routes></MemoryRouter>);
    await screen.findByRole('button',{name:'Import old list'});
    fireEvent.click(screen.getByRole('button',{name:'Import old list'}));expect(repository.write).not.toHaveBeenCalled();
    expect(confirm).toHaveBeenCalledWith(expect.stringContaining('owner@example.test'));
    confirm.mockReturnValue(true);fireEvent.click(screen.getByRole('button',{name:'Import old list'}));await screen.findByText('Imported result');
    expect(repository.write.mock.calls[0][1].state).toEqual(state);expect(localStorage.getItem('packmate.state')).toBe(raw);
  }finally{confirm.mockRestore();vi.unstubAllGlobals();localStorage.removeItem('packmate.state');}
});

test('legacy import UI: durable receipt suppresses the offer without removing original storage',async()=>{
  const raw=JSON.stringify(state);localStorage.setItem('packmate.state',raw);vi.stubGlobal('crypto',webcrypto);
  const repository={read:vi.fn(async()=>({imported:true})),write:vi.fn()};
  try{
    render(<MemoryRouter><ImportLocalList controller={controller} repository={repository} /></MemoryRouter>);
    await waitFor(()=>expect(repository.read).toHaveBeenCalled());
    expect(screen.queryByRole('button',{name:'Import old list'})).not.toBeInTheDocument();expect(localStorage.getItem('packmate.state')).toBe(raw);
  }finally{vi.unstubAllGlobals();localStorage.removeItem('packmate.state');}
});
