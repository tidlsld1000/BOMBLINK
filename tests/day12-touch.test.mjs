import test from 'node:test';
import assert from 'node:assert/strict';
import {createDirectionControls} from '../dist/touch-controls.mjs';

class FakeButton {
 constructor(dir){this.dataset={dir:String(dir)};this.handlers={};this.captures=[]}
 addEventListener(type,fn){(this.handlers[type]??=[]).push(fn)}
 setPointerCapture(id){this.captures.push(id)}
 emit(type,id,extra={}){let prevented=false;const event={pointerId:id,pointerType:'touch',button:0,preventDefault(){prevented=true},...extra};for(const fn of this.handlers[type]??[])fn(event);return prevented}
}
function setup(){const up=new FakeButton(0),right=new FakeButton(1),events=[];let running=true;const control=createDirectionControls([up,right],{canMove:()=>running,onDirection:d=>events.push(d)});return {up,right,control,events,stop:()=>running=false}}

test('movement follows latest finger and continues with remaining finger',()=>{
 const {up,right,control,events}=setup();assert.equal(control.current(),null);
 assert.equal(up.emit('pointerdown',7),true);assert.equal(control.current(),0);
 right.emit('pointerdown',8);assert.equal(control.current(),1);
 right.emit('pointerup',8);assert.equal(control.current(),0);
 up.emit('pointerup',7);assert.equal(control.current(),null);assert.deepEqual(events,[0,1]);
});
test('cancellation, duplicate loss and clearing do not leave a stuck direction',()=>{
 const {up,right,control}=setup();up.emit('pointerdown',1);right.emit('pointerdown',2);
 up.emit('pointercancel',1);up.emit('lostpointercapture',1);assert.equal(control.current(),1);
 control.clear();assert.equal(control.current(),null);right.emit('pointerup',2);assert.equal(control.current(),null);
});
test('input is ignored outside a match and for right mouse clicks',()=>{
 const {up,control,events,stop}=setup();up.emit('pointerdown',1,{pointerType:'mouse',button:2});assert.equal(control.current(),null);
 stop();assert.equal(up.emit('pointerdown',2),false);assert.equal(control.current(),null);assert.deepEqual(events,[]);
});
