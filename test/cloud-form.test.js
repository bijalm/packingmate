import test from 'node:test';
import assert from 'node:assert/strict';
import { emptyCloudForm, prepareCloudForm } from '../src/domain/cloud-form.js';

const start=new Date().toISOString().slice(0,10);
const city={id:1,name:'City',latitude:0,longitude:0,timezone:'UTC'};
const valid=()=>({title:'Trip',details:{destination:city,startDate:start,endDate:start,tripType:null,weather:{source:'manual',category:'Mild',forecast:null},laundry:{enabled:false,interval:null}}});
test('cloud form: title code points, optional type, dates, manual fallback and exact laundry input are validated',()=>{
  assert.ok(prepareCloudForm(emptyCloudForm()).errors.destination);
  assert.deepEqual(prepareCloudForm(valid()).errors,{});
  for(const title of ['A','😀'.repeat(100)])assert.deepEqual(prepareCloudForm({...valid(),title}).errors,{});
  for(const title of [' ','😀'.repeat(101)])assert.ok(prepareCloudForm({...valid(),title}).errors.title);
  for(const interval of ['','0','-1','1.0000000000000001']){
    const form=valid();form.details.laundry={enabled:true,interval};assert.ok(prepareCloudForm(form).errors.laundry);
  }
  const auto=valid();auto.details.weather={source:'forecast',category:null,forecast:null};assert.ok(prepareCloudForm(auto).errors.weather);
  const forged=valid();forged.details.weather.source='unknown';assert.ok(prepareCloudForm(forged).errors.weather);
});

test('cloud form: incomplete weather does not block an unchanged existing trip edit, but blocks generation/new dates',()=>{
  const form=valid(),previous={...form.details,id:'existing',lifecycle:'dated',durationDays:1,tripInputs:{weather:form.details.weather}};
  form.details.weather={source:'forecast',category:null,forecast:null};
  assert.deepEqual(prepareCloudForm(form,{previous,operation:'edit'}).errors,{});
  assert.ok(prepareCloudForm(form,{previous,operation:'generate'}).errors.weather);
  form.details.endDate=new Date(Date.now()+86400000).toISOString().slice(0,10);
  assert.ok(prepareCloudForm(form,{previous,operation:'edit'}).errors.weather);
});
