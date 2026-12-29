import {strict as assert} from 'node:assert';
import {test} from 'node:test';
import {blendPose, poseAt, rigJoints} from './pose.mjs';

const poses = ['idle', 'walk', 'point', 'wave', 'think', 'celebrate'];
const distance = ([x, y], [u, v]) => Math.hypot(x - u, y - v);
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-8, `${actual} ≠ ${expected}`);

function checkLengths({pelvis, neck, arms, legs}, scale = 1) {
  near(distance(pelvis, neck), 108 * scale);
  for (const [chains, lengths] of [[arms, [58, 52]], [legs, [74, 72]]]) {
    assert.equal(chains.length, 2);
    for (const [socket, joint, tip] of chains) {
      near(distance(socket, joint), lengths[0] * scale);
      near(distance(joint, tip), lengths[1] * scale);
    }
  }
}

for (const name of poses) {
  test(`${name}: conserva las ocho longitudes al cambiar de fase y escala`, () => {
    for (let frame = 0; frame <= 120; frame++) {
      const pose = poseAt(name, frame / 30);
      checkLengths(rigJoints(pose));
      checkLengths(rigJoints(pose, {position: [175, -43], scale: 2.5}), 2.5);
    }
  });
}

test('un ángulo relativo de codo parte del hombro y sigue el ángulo del brazo', () => {
  const {pelvis, neck, head, arms} = rigJoints({
    lean: 0, lift: 0, arms: [[Math.PI / 2, -Math.PI / 2], [0, 0]], legs: [[0, 0], [0, 0]],
  }, {position: [10, 20], scale: 2});
  assert.deepEqual(pelvis, [10, 20]);
  assert.deepEqual(neck, [10, -196]);
  assert.deepEqual(head, [10, -300]);
  const [shoulder, elbow, wrist] = arms[0];
  assert.deepEqual(shoulder, [-42, -196]);
  [elbow, wrist].forEach(([x, y], index) => {
    near(x, 74);
    near(y, -196 + index * 104);
  });
});

test('la caminata alterna las piernas y cierra el ciclo en un segundo', () => {
  const start = poseAt('walk', 0);
  const half = poseAt('walk', 0.5);
  assert.notEqual(start.legs[0][0], start.legs[1][0]);
  for (let side = 0; side < 2; side++) {
    for (let joint = 0; joint < 2; joint++) {
      near(start.legs[side][joint], half.legs[1 - side][joint]);
      near(start.legs[side][joint], poseAt('walk', 1).legs[side][joint]);
    }
  }
});

test('el saludo mueve la mano sin desplazar el hombro ni el codo', () => {
  const [a, b] = [0, 0.16].map(time => rigJoints(poseAt('wave', time)).arms[1]);
  assert.deepEqual(a.slice(0, 2), b.slice(0, 2));
  assert.ok(distance(a[2], b[2]) > 10);
});

test('las transiciones conservan los extremos y nunca estiran segmentos', () => {
  for (const from of poses) {
    for (const to of poses) {
      const a = poseAt(from, 0.2);
      const b = poseAt(to, 0.6);
      assert.deepEqual(blendPose(a, b, -1), a);
      assert.deepEqual(blendPose(a, b, 2), b);
      for (const t of [0.01, 0.25, 0.5, 0.75, 0.99]) {
        checkLengths(rigJoints(blendPose(a, b, t)));
      }
    }
  }
  const a = {...poseAt('idle', 0), lean: 179 * Math.PI / 180};
  const b = {...a, lean: -a.lean};
  near(Math.abs(blendPose(a, b, 0.5).lean), Math.PI);
});

test('los hombros y las caderas están centrados sobre los extremos del torso', () => {
  for (const name of poses) {
    const {pelvis, neck, arms, legs} = rigJoints(poseAt(name, 0.27));
    [arms, legs].forEach((limbs, side) => {
      [neck, pelvis][side].forEach((value, axis) => near((limbs[0][0][axis] + limbs[1][0][axis]) / 2, value));
    });
  }
});

test('las poses, los pasos y las transiciones tocan el suelo sin atravesarlo ni estirarse', () => {
  const ground = 327;
  for (const name of poses) {
    for (let frame = 0; frame <= 60; frame++) {
      const pose = poseAt(name, frame / 30);
      for (const candidate of [pose, blendPose(pose, poseAt('walk', 0.29), 0.35)]) {
        const joints = rigJoints(candidate, {position: [25, 0], scale: 1.65, ground});
        checkLengths(joints, 1.65);
        const feet = joints.legs.map(leg => leg[2][1]);
        near(Math.max(...feet), ground);
        if (name !== 'walk' && candidate === pose) near(Math.min(...feet), ground);
      }
    }
  }
});

test('un nombre de pose desconocido falla en lugar de quedar inmóvil', () => {
  assert.throws(() => poseAt('salto', 0), {name: 'RangeError', message: 'Pose desconocida: salto'});
});
