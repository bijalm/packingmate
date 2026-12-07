import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, expect, test, vi } from 'vitest';
import App from '../../src/App.jsx';

beforeEach(()=>window.history.replaceState(null,'','/login'));
function mockClient(){
  let listener,current=null;
  const client={auth:{
    onAuthStateChange(callback){listener=callback;queueMicrotask(()=>callback('INITIAL_SESSION',null));return {data:{subscription:{unsubscribe(){}}}};},
    getUser:vi.fn(async()=>({data:{user:current?.user}})),
    signInWithPassword:vi.fn(async()=>({error:{status:400}})),
    signUp:vi.fn(async input=>{current={user:{id:'test',email:input.email}};listener('SIGNED_IN',current);return {data:{session:current}};}),
    signOut:vi.fn(async()=>{current=null;listener('SIGNED_OUT',null);return {};})
  }};
  return client;
}
test('Auth form uses password-manager fields, renders safe errors and clears attempted password',async()=>{
  const client=mockClient();render(<App authClient={{client}} />);
  expect(screen.getByText(/No password recovery is available/)).toBeVisible();
  expect(screen.getByLabelText('Email address')).toHaveAttribute('autocomplete','username');
  expect(screen.getByLabelText('Password')).toHaveAttribute('autocomplete','current-password');
  fireEvent.change(screen.getByLabelText('Email address'),{target:{value:'a@example.test'}});
  fireEvent.change(screen.getByLabelText('Password'),{target:{value:'wrong-secret'}});
  await waitFor(()=>expect(screen.getByRole('button',{name:'Log in'})).toBeEnabled());
  fireEvent.click(screen.getByRole('button',{name:'Log in'}));
  await screen.findByRole('alert');
  expect(screen.getByLabelText('Password')).toHaveValue('');
  await waitFor(()=>expect(screen.getByRole('alert')).toHaveFocus());
  expect(screen.queryByText('wrong-secret')).not.toBeInTheDocument();
});
test('registration signs into account without recovery routes or automatic packing upload',async()=>{
  window.history.replaceState(null,'','/register');const client=mockClient();render(<App authClient={{client}} />);
  expect(screen.getByLabelText('Password')).toHaveAttribute('autocomplete','new-password');
  fireEvent.change(screen.getByLabelText('Email address'),{target:{value:'a@example.test'}});
  fireEvent.change(screen.getByLabelText('Password'),{target:{value:'temporary-secret'}});
  await waitFor(()=>expect(screen.getByRole('button',{name:'Create account'})).toBeEnabled());
  fireEvent.click(screen.getByRole('button',{name:'Create account'}));
  await screen.findByText('Signed in as a@example.test');
  expect(client.auth.signUp).toHaveBeenCalledTimes(1);
  fireEvent.click(screen.getByRole('button',{name:'Log out'}));
  await screen.findByText('You have logged out.');
  expect(client.auth.signOut).toHaveBeenCalledWith({scope:'local'});
});
