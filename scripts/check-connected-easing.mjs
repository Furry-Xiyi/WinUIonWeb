import assert from 'node:assert/strict'
import { evaluateXamlEasing as ease, XamlEasingFunctions } from '../dist-lib/runtime.js'
import { ConnectedAnimationService, DirectConnectedAnimationConfiguration } from '../dist-lib/runtime.js'
for (const effect of XamlEasingFunctions) {
  for (const mode of ['EaseIn','EaseOut','EaseInOut']) {
    assert.equal(ease(effect,mode,0),0)
    assert.equal(ease(effect,mode,1),1)
    assert(Array.from({length:101},(_,i)=>ease(effect,mode,i/100)).every(Number.isFinite))
  }
}
assert(Math.abs(ease('CircleEase','EaseInOut',.5)-.5)<1e-10)
assert(ease('ExponentialEase','EaseIn',.5,4.5)<.2)
assert(ease('ExponentialEase','EaseOut',.5,7)>.9)
assert(ease('BackEase','EaseIn',.25)<0)
assert.equal(ease('ExponentialEase','EaseIn',.4,0),.4)
const calls = []
const view = { performance: { now:()=>0 }, setTimeout:()=>0, matchMedia:()=>({ matches:false }) }
const document = { defaultView:view }
const rect = (left,top,width,height) => ({left,top,width,height})
const source = { ownerDocument:document,getBoundingClientRect:()=>rect(20,30,40,50) }
const target = { isConnected:true,ownerDocument:document,getBoundingClientRect:()=>rect(120,130,80,100),
  animate:(frames,options)=>(calls.push({frames,options}),{cancel(){}}) }
const service = ConnectedAnimationService.GetForCurrentView(document)
service.PrepareToAnimate('sample',source)
const effect = service.GetAnimation('sample')
assert(effect)
assert.equal(service.GetAnimation('sample'),null)
effect.Configuration = new DirectConnectedAnimationConfiguration()
assert.equal(effect.TryStart(target),true)
assert.equal(effect.TryStart(target),false)
assert.equal(calls[0].frames[0].transform,'translate(-100px,-100px) scale(0.5,0.5)')
assert.equal(calls[0].options.duration,200)
assert.equal(calls[0].options.easing,'cubic-bezier(0.1,0.9,0.2,1)')
assert(service.PrepareToAnimate('gravity',source).TryStart(target))
assert.equal(calls[1].options.duration,300)
assert.equal(calls[1].options.easing,'linear')
const dip = calls[1].frames.find(frame => frame.offset === .66)
assert.match(dip.transform,/32px\)/)
assert(service.PrepareToAnimate('same-size',source).TryStart({...target,getBoundingClientRect:()=>rect(120,130,40,50)}))
assert.match(calls[2].frames.find(frame => frame.offset === .66).transform,/scale\(1\.1,1\.1\)/)
view.matchMedia=()=>({ matches:true })
assert.equal(service.PrepareToAnimate('reduced',source).TryStart(target),false)
console.log('Connected geometry, one-shot lifecycle, reduced-motion handling and all easing families passed.')

