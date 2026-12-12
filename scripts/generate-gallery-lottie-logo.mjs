import fs from 'node:fs';
import { createHash } from 'node:crypto';
const [, , input, output = 'src/components/galleryLottieLogoData.json'] = process.argv;
const file = fs.readFileSync(input);
const hash = createHash('sha256').update(file).digest('hex');
if (hash !== '54669bda76c9df2482ddbb4302b7440524c47154d90e3622e138f7f3388d980e') throw new Error('Expected the pinned Microsoft WinUI Gallery LottieLogo1.cs source');
const source = file.toString().replace(/\r/g, '');
const records = [], methods = [], vars = new Set();
const record = (type, fields = {}) => {
  const data = { id: records.length, type, ...fields };
  records.push(data);
  const ref = { ref: data.id };
  return new Proxy(ref, {
    get(target, key) {
      if (key === 'Shapes' || key === 'Children') return { Add: child => (data.children ??= []).push(child), InsertAtTop: child => (data.children ??= []).push(child) };
      if (key === 'Properties') return { InsertVector2: set, InsertScalar: set };
      if (key === 'StartAnimation') return (name, animation) => { (data.animations ??= {})[name] = copyExpression(animation); };
      if (key === 'TryGetAnimationController') return name => ({ Pause() {}, StartAnimation(_, animation) { (data.controllers ??= {})[name] = copyExpression(animation); } });
      if (key === 'SetReferenceParameter') return (name, target) => { (data.references ??= {})[name] = target; };
      if (key === 'ClearAllParameters') return () => { data.references = {}; };
      if (key === 'InsertKeyFrame') return (at, value, easing) => (data.frames ??= []).push({ at, value, easing });
      if (key === 'InsertExpressionKeyFrame') return (at, expression, easing) => (data.frames ??= []).push({ at, expression, easing });
      return Reflect.get(target, key);
    },
    set(_, key, value) { set(key, value); return true; },
  });
  function set(key, value) {
    if (key === 'Expression') data.expression = value;
    else (data.props ??= {})[key] = value;
  }
};
function copyExpression(ref) {
  const data = records[ref.ref];
  if (!data) throw new Error('Missing animation reference');
  return data.type === 'ExpressionAnimation' ? record(data.type, { expression: data.expression, references: { ...data.references } }) : ref;
}
const _c = new Proxy({}, { get: (_, key) => (...args) => {
  const type = key.slice(6);
  if (type === 'PathGeometry') return record(type, { geometry: args[0] });
  if (type === 'CubicBezierEasingFunction') return record(type, { points: args.flat() });
  if (type === 'ColorBrush') return record(type, { props: { Color: args[0] } });
  if (type === 'ExpressionAnimation') return record(type, args.length ? { expression: args[0] } : {});
  return record(type);
}});
const vector = function (...values) { return values; };
const Color = (a, r, g, b) => '#' + [r, g, b, a].map(v => v.toString(16).padStart(2, '0')).join('');
for (const match of source.matchAll(/^        (\w+) (\w+)\(\)\n        \{\n([\s\S]*?)^        \}/gm)) {
  const [, kind, name, body] = match;
  if (kind === 'CanvasGeometry') {
    const commands = [];
    for (const [, operation, values] of body.matchAll(/builder\.(\w+)\((.*?)\);/g)) {
      if (operation === 'EndFigure') { if (values.includes('Closed')) commands.push(['Z']); continue; }
      const op = { BeginFigure: 'M', AddLine: 'L', AddCubicBezier: 'C' }[operation];
      if (!op) throw new Error(operation);
      const points = values.replace(/new Vector2\(/g, '').replace(/[)F]/g, '').split(',').map(Number);
      if (points.some(v => !Number.isFinite(v))) throw new Error(values);
      commands.push([op, ...points]);
    }
    methods.push('function ' + name + '() {return record("Geometry", {fillRule: "evenodd", commands: ' + JSON.stringify(commands) + '});}');
    continue;
  }
  const translated = body.replace(/\/\/[^\n]*/g, '').replace(/\b(\d+(?:\.\d*)?(?:E[+-]?\d+)?)F\b/g, '$1')
    .replace(/Microsoft\.UI\.ColorHelper\.FromArgb/g, 'Color')
    .replace(/new (?:Vector[234]|Matrix3x2|Matrix4x4)\(/g, 'new vector(')
    .replace(/new CompositionPath\(/g, 'compositionPath(').replace(/TimeSpan\.FromTicks\(c_durationTicks\)/g, 'duration')
    .replace(/\bComposition(?:StrokeCap|StrokeLineJoin)\.(\w+)/g, '"$1"')
    .replace(/\bVector[234]\.(One|Zero)\b/g, (_, v) => v === 'One' ? '[1,1]' : '[0,0]');
  for (const [, v] of translated.matchAll(/\b(_[A-Za-z]\w*)\b/g)) if (v !== '_c' && v !== '_reusableExpressionAnimation') vars.add(v);
  methods.push('function ' + name + '() {\n' + translated + '\n}');
}
const duration = Number(source.match(/c_durationTicks = (\d+)/)[1]) / 1e7;
const root = Function('_c', '_reusableExpressionAnimation', 'record', 'vector', 'Color', 'compositionPath', 'duration',
  '"use strict";\nlet ' + [...vars].join(',') + ';\n' + methods.join('\n') + '\nreturn Root();')(
  _c, _c.CreateExpressionAnimation(), record, vector, Color, v => v, duration);
fs.writeFileSync(output, JSON.stringify({ duration, size: [375, 667], root, records }) + '\n');

