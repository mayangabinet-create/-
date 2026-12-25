// Run the shipping entry functions; replace only DOM/network boundaries.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const src = fs.readFileSync(new URL('../app.js', import.meta.url), 'utf8');
function fn(name) {
  const start = src.search(new RegExp('        (?:async )?function ' + name + '\\('));
  assert.ok(start >= 0);
  return src.slice(start, src.indexOf('\n        }', start) + 10);
}
const lesson = { cards: [{title:'One'}, {title:'Two'}], quiz: [] };
function setup() {
  const events = [];
  const noop = () => {};
  const ctx = {
    console: { error: noop, warn: noop },
    courseData: { concepts: [{name:'Topic'}] }, progress: {},
    lessonLoading:false, lessonState:null, watchingIndex:null, currentLessonIndex:0,
    prefetching:new Map(),
    showMessage: () => events.push('loading'), hideMessage: () => events.push('hide'),
    showProgress:noop, showError: () => events.push('error'),
    normaliseLesson:x=>x, recordCacheHit:noop, saveProgress:noop,
    generateLesson:async()=>lesson, pickWarmUp:()=>null,
    openPartialLesson:noop, applyFinishedLesson:noop,
    document:{getElementById:()=>({classList:{add:noop},value:''})},
    setLessonChrome:noop, applyContentDirection:noop, buildStepSegments:noop,
    displayLearningPath:noop, openLessonScreen:()=>events.push('open'),
    closeLessonScreen:()=>events.push('close'), renderStep:()=>events.push('render'),
    currentUser:{id:'fixture'}, activeSourceText:'', activeStructure:null, activeCourseId:null,
    buildStage:noop, assessMaterial:()=>null, saveCourse:async()=> 'fixture-course', readLearnerProfile:()=>null,
    localStorage:{setItem:noop}, ACTIVE_STORAGE:'fixture', cleanTitle:x=>x,
  };
  vm.createContext(ctx);
  vm.runInContext(['interleavedCount','buildLessonSteps','fileLesson','loadLesson','processLearningMaterial'].map(fn).join('\n'),ctx);
  return {ctx,events};
}
for (const cached of [false,true]) {
  const {ctx,events}=setup(); if(cached) ctx.progress[0]={lesson};
  await ctx.loadLesson(0);
  assert.ok(events.includes('render')); assert.equal(ctx.lessonLoading,false);
}
{
  const {ctx,events}=setup(); ctx.generateLesson=async()=>{throw Error('prompt failure');};
  await ctx.loadLesson(0);
  assert.ok(events.includes('error')); assert.equal(ctx.lessonLoading,false);
  ctx.generateLesson=async()=>lesson; await ctx.loadLesson(0);
  assert.ok(events.includes('render'));
}
{
  const {ctx,events}=setup(); ctx.renderStep=()=>{throw Error('render failure');};
  await ctx.loadLesson(0); assert.ok(events.includes('error')); assert.equal(ctx.lessonState,null);
}
{
  const {ctx,events}=setup(); await ctx.loadLesson(99);
  assert.ok(events.includes('error')); assert.equal(ctx.lessonLoading,false);
}
{
  // The path is on screen while the plan streams, and lesson 1 is tapped then.
  const {ctx,events}=setup(); let finish, pending;
  const previous=ctx.progress; ctx.activeCourseId='open-before';
  ctx.displayLearningPathInProgress=()=>{};
  ctx.prefetchLesson=i=>ctx.prefetching.set(i,new Promise(r=>{finish=r;}));
  ctx.generateLessonPath=async(text,structure,worksheet,{onFirstConcept})=>{
    onFirstConcept({language:'English',concept:{name:'Topic'}});
    assert.equal(ctx.activeCourseId,null,'the course open before must not receive this lesson');
    events.length=0;
    pending=ctx.loadLesson(0);
    return {concepts:[{name:'Topic'}]};
  };
  await ctx.processLearningMaterial('fixture text','','Fixture');
  assert.equal(events.includes('hide'),false,'course completion must not erase lesson loading');
  assert.equal(Object.keys(previous).length,0); assert.equal(ctx.activeCourseId,'fixture-course');
  finish(lesson); await pending; assert.ok(events.includes('render')); assert.equal(events.at(-1),'hide');
}
// Worksheet mode on a document that explains: asked once, and "Teach the
// topics" plans it as a course instead of a list of its exercises.
const studySheet = fs.readFileSync(new URL('../test-material/factoring-practice.extracted.txt', import.meta.url), 'utf8');
for (const teach of [true, false]) {
  const {ctx}=setup(); const asked=[]; const planned=[];
  vm.runInContext(['materialShape','materialFingerprint'].map(fn).join('\n'),ctx);
  Object.assign(ctx, { worksheetAskedFor:null, setWorksheetMode:()=>{}, assessWorksheetMaterial:()=>null,
    uiConfirm:async t=>{asked.push(t); return teach;},
    generateLessonPath:async(text,structure,worksheet)=>{planned.push(worksheet); return {concepts:[{name:'Topic'}]};} });
  await ctx.processLearningMaterial(studySheet,'','Fixture',null,true);
  assert.equal(asked.length,1,'asked exactly once');
  assert.deepEqual(planned,[!teach], teach ? 'planned as a course' : 'kept as a worksheet');
}
{
  const {ctx}=setup(); const asked=[];
  vm.runInContext(['materialShape','materialFingerprint'].map(fn).join('\n'),ctx);
  Object.assign(ctx, { worksheetAskedFor:null, setWorksheetMode:()=>{}, assessWorksheetMaterial:()=>null,
    uiConfirm:async t=>{asked.push(t); return true;}, generateLessonPath:async()=>({concepts:[{name:'Topic'}]}) });
  await ctx.processLearningMaterial('1. Solve 2x + 5 = 13\n2. Solve 3x - 7 = 8\n3. Factor x² - 9','','Fixture',null,true);
  assert.equal(asked.length,0,'a page of exercises is not questioned');
}
console.log('PASS: cached, generated, prompt failure/retry, render failure, missing concept, concurrent course save, worksheet mode on a study sheet');
