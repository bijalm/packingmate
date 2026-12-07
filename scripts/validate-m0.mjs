// M0 audit only: frozen V1 behavior plus document coverage/DAG/history.
// Feature changes later require a deliberate migration/regression update, not
// overwriting the frozen fixture to manufacture a pass.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { emptyState, generateItems, progress, TRIP_TYPES, WEATHER } from '../public/domain.js';
import { isValidState, loadState } from '../public/storage.js';
const read = async path => (await readFile(new URL('../' + path, import.meta.url), 'utf8')).replace(/\r\n/g, '\n');
const digest = text => createHash('sha256').update(text).digest('hex');
const json = async path => JSON.parse(await read(path));
const documentsOnly = process.argv.includes('--documents-only');
const [spec, tasks, plan, constitution, map, meta, fixture] = await Promise.all([
  read('SPEC.md'), read('tasks.md'), read('plan.md'), read('constitution.md'),
  json('docs/requirements-v2.json'), json('docs/m0-baseline-metadata.json'), json('test/fixtures/v1/baseline.json'),
]);
const active = tasks.split('## Historical V1 tasks')[0];
const definitions = [...spec.matchAll(/^- \*\*((?:V2-)?AC-[A-Z0-9-]+):\*\* (.+)$/gm)];
const defined = new Map(definitions.map(m => [m[1], m[2]]));
assert.equal(definitions.length, defined.size, 'duplicate criterion IDs');
assert.equal(defined.size, meta.expectedCriteria);
assert.equal(map.criteria.length, defined.size);
assert.equal(new Set(map.criteria.map(c => c.id)).size, defined.size);
const order = [...active.matchAll(/^### (V2-\d+) /gm)].map(m => m[1]);
assert.equal(order.length, meta.expectedTasks);
assert.equal(new Set(order).size, order.length, 'duplicate task IDs');
assert.deepEqual(map.tasks.map(t => t.id), order);
const taskById = new Map(map.tasks.map(t => [t.id, t]));
const forbiddenPrimary = new Set(['V2-01','V2-02','V2-09','V2-21','V2-23','V2-24','V2-27','V2-28','V2-29']);
for (const criterion of map.criteria) {
  assert.equal(defined.get(criterion.id), criterion.expected, criterion.id + ': expected behavior differs');
  assert.equal(criterion.featureVerification, 'not tested');
  assert.ok(criterion.implementationTasks.length, criterion.id + ': no implementation owner');
  assert.ok(criterion.testTasks.length, criterion.id + ': no test owner');
  for (const id of criterion.implementationTasks) {
    assert.ok(!forbiddenPrimary.has(id), criterion.id + ': audit-only primary owner');
    assert.ok(taskById.get(id)?.acceptanceCriteria.includes(criterion.id));
  }
  for (const id of criterion.testTasks) assert.ok(taskById.get(id)?.acceptanceCriteria.includes(criterion.id));
}
let previousMilestone = -1;
for (const task of map.tasks) {
  assert.ok(task.milestone >= previousMilestone, 'milestone order');
  previousMilestone = task.milestone;
  for (const id of task.dependencies) {
    assert.ok(taskById.has(id), task.id + ': unknown dependency ' + id);
    assert.ok(order.indexOf(id) < order.indexOf(task.id), task.id + ': forward/cyclic dependency ' + id);
  }
  for (const id of task.acceptanceCriteria) assert.ok(defined.has(id), task.id + ': undefined criterion ' + id);
  const start = active.indexOf('### ' + task.id + ' ');
  const next = active.indexOf('\n### ', start + 1);
  const body = active.slice(start, next < 0 ? undefined : next);
  for (const field of ['Implementation:', 'Verification:', 'Associated acceptance criteria:', 'Dependencies:', 'Affected files/settings:', 'Expected output:', 'Completion criteria:', 'Required tests:']) {
    assert.ok(body.includes(field), task.id + ': missing ' + field);
  }
  const deps = body.match(/\*\*Dependencies:\*\* ([^\n]+)/)?.[1] || '';
  assert.deepEqual([...deps.matchAll(/V2-\d+/g)].map(m=>m[0]), task.dependencies);
  if (task.milestone > 0) {
    const unstarted = body.includes('**Implementation:** not started. **Verification:** not tested.');
    const evidenced = documentsOnly && body.includes('**Implementation:** complete. **Verification:** pass') && body.includes('docs/acceptance-v2.md');
    const ongoing = documentsOnly && body.includes('**Implementation:** in progress. **Verification:** partial') && body.includes('docs/acceptance-v2.md');
    const implementedUnverified = documentsOnly && body.includes('**Implementation:** complete. **Verification:** partial') && body.includes('docs/acceptance-v2.md');
    assert.ok(unstarted || evidenced || ongoing || implementedUnverified, task.id + ': unsupported completion claim');
    if (evidenced || ongoing || implementedUnverified) for (const dependency of task.dependencies) {
      const dependencyStart = active.indexOf('### ' + dependency + ' ');
      const dependencyEnd = active.indexOf('\n### ', dependencyStart + 1);
      const dependencyBody = active.slice(dependencyStart, dependencyEnd < 0 ? undefined : dependencyEnd);
      const implementationOnlyException = !evidenced && task.milestone === 3
        && active.includes('M3 implementation may proceed against implemented dependencies')
        && dependencyBody.includes('**Implementation:** complete. **Verification:** partial');
      const releaseHardeningException = !evidenced && task.id === 'V2-30'
        && active.includes('Owner authorized minimum R1 retention hardening before full M3 verification')
        && dependencyBody.includes('**Implementation:** complete. **Verification:** partial');
      const m4ImplementationException = !evidenced && task.milestone === 4
        && active.includes('Owner authorized M4 implementation against implemented dependencies while deferred verification remains open')
        && dependencyBody.includes('**Implementation:** complete. **Verification:** partial');
      assert.ok(dependencyBody.includes('**Implementation:** complete. **Verification:** pass') || implementationOnlyException || releaseHardeningException || m4ImplementationException, task.id + ': dependency is not verified: ' + dependency);
    }
  }
}
for (const section of map.requirementSections) {
  assert.ok(section.tasks.length);
  for (const id of section.tasks) assert.ok(taskById.has(id), 'unmapped section ' + section.requirement);
}
for (const [name,text] of [['SPEC.md',spec],['plan.md',plan],['tasks.md',active],['constitution.md',constitution]]) {
  assert.ok(!/ACs pending|criteria (?:still )?pending|rules? remain unresolved|still needs? approval|await(?:ing)? .*approval/i.test(text), name + ': stale approval gate');
  for (const id of [...text.matchAll(/V2-AC-[A-Z]+-\d+/g)].map(m=>m[0])) assert.ok(defined.has(id), name + ': dangling criterion ' + id);
  for (const link of text.matchAll(/\]\(([^)]+\.md)(?:#[^)]*)?\)/g)) {
    if (!/^(https?:|plugin:)/.test(link[1])) await read(link[1]);
  }
}
const history = tasks.slice(tasks.indexOf('# PackMate Implementation Tasks\n')).replace(/\r\n/g,'\n');
assert.equal(digest(history),meta.historicalTaskSha256,'historical task record changed');
for (const [path,hash] of documentsOnly ? [] : Object.entries(fixture.sourceHashes)) {
  const bytes = await readFile(new URL('../'+path, import.meta.url));
  assert.equal(createHash('sha256').update(bytes).digest('hex'),hash,path+': application/test baseline changed');
}
assert.equal(fixture.baseCommit,meta.baseCommit);
assert.equal(fixture.recommendations.length,36);
const combinations = new Set();
for (const c of fixture.recommendations) {
  const key = JSON.stringify(c.inputs); assert.ok(!combinations.has(key)); combinations.add(key);
  assert.deepEqual(generateItems(c.inputs),c.items);
  const daily = c.items.filter(i=>['shirts','socks','underwear'].includes(i.recommendationKey));
  assert.equal(daily.length,3); for(const item of daily) assert.equal(item.quantity,c.inputs.durationDays);
}
for(const durationDays of [1,3,30]) for(const tripType of TRIP_TYPES) for(const weather of WEATHER) {
  assert.ok(combinations.has(JSON.stringify({durationDays,tripType,weather})));
}
assert.equal(fixture.snapshots.length,3);
for (const snapshot of fixture.snapshots) {
  assert.ok(isValidState(snapshot.state),snapshot.name);
  const result=loadState(()=>({getItem:()=>JSON.stringify(snapshot.state)}));
  assert.deepEqual(result.state,snapshot.state); assert.equal(progress(result.state.items),snapshot.progress);
}
const edited=fixture.snapshots.find(s=>s.name.startsWith('edited')).state;
assert.ok(edited.items.some(i=>i.source==='custom'&&i.name==='<Book>'));
assert.ok(!edited.items.some(i=>i.recommendationKey==='shirts'));
assert.ok(edited.items.some(i=>i.isPacked));
assert.notDeepEqual(edited.formInputs,edited.generatedFor);
const empty=fixture.snapshots.find(s=>s.name==='generated-empty').state;
assert.equal(empty.items.length,0);assert.ok(empty.generatedFor);
for(const raw of fixture.invalidRawSnapshots) assert.deepEqual(loadState(()=>({getItem:()=>raw})).state,emptyState());
console.log(JSON.stringify({status:'pass',criteria:defined.size,tasks:order.length,requirementAreas:map.requirementSections.length,recommendations:36,validSnapshots:3,invalidSnapshots:fixture.invalidRawSnapshots.length,unchangedSources:documentsOnly ? 'not asserted after authorized implementation' : Object.keys(fixture.sourceHashes).length,historicalTasksUnchanged:true,dag:'acyclic/topologically ordered',featureVerification:'see milestone evidence; this audit does not certify features'},null,2));
