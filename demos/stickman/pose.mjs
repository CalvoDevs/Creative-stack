const rad = Math.PI / 180;
const torso = 108;
const arms = [58, 52];
const legs = [74, 72];

// A zero angle points down; positive turns toward the viewer's right.
const idle = time => ({
  lean: 2 * Math.sin(2.8 * time), lift: 0,
  arms: [[-15, 17], [17, -19]], legs: [[-9, 6], [9, -6]], smile: 0.18,
});

const poses = {
  idle,
  walk(time) {
    const phase = 2 * Math.PI * time;
    const stride = Math.cos(phase);
    const swing = Math.sin(phase);
    return {
      lean: 8, lift: 5 * Math.abs(swing), smile: 0.45,
      arms: [[-16 - 24 * stride, 13], [16 + 24 * stride, -13]],
      legs: [[21 * stride, -6 - 28 * Math.max(0, swing)], [-21 * stride, -6 - 28 * Math.max(0, -swing)]],
    };
  },
  point: () => ({
    lean: 6, lift: 0, arms: [[-18, 30], [106, 5]],
    legs: [[-15, 8], [15, -8]], smile: 0.55,
  }),
  wave: time => ({
    lean: -4, lift: 0, arms: [[-16, 17], [109, 48 + 25 * Math.sin(9 * time)]],
    legs: [[-12, 6], [12, -6]], smile: 0.9,
  }),
  think: () => ({
    lean: 4, lift: 0, arms: [[-15, 25], [78, 157]],
    legs: [[-11, 8], [11, -8]], smile: -0.55,
  }),
  celebrate(time) {
    const pulse = Math.sin(5 * time);
    return {
      lean: 5 * pulse, lift: 9 * pulse ** 2, smile: 1,
      arms: [[-128, -35 - 9 * pulse], [123, 28 - 10 * pulse]],
      legs: [[-21, 11], [21, -11]],
    };
  },
};

export function poseAt(name, seconds) {
  if (!Object.hasOwn(poses, name)) throw new RangeError(`Pose desconocida: ${name}`);
  const pose = poses[name](seconds);
  return {
    ...pose, lean: pose.lean * rad,
    arms: pose.arms.map(pair => pair.map(angle => angle * rad)),
    legs: pose.legs.map(pair => pair.map(angle => angle * rad)),
  };
}

export function ease(value) {
  const t = Math.min(1, Math.max(0, value));
  return t * t * (3 - 2 * t);
}

export function blendPose(from, to, progress) {
  if (progress <= 0) return from;
  if (progress >= 1) return to;
  const t = ease(progress);
  const lerp = (a, b) => a + (b - a) * t;
  const angle = (a, b) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t;
  const limbs = key => from[key].map((pair, side) => pair.map((a, joint) => angle(a, to[key][side][joint])));
  return {
    lean: angle(from.lean, to.lean), lift: lerp(from.lift, to.lift),
    smile: lerp(from.smile, to.smile), arms: limbs('arms'), legs: limbs('legs'),
  };
}

export function rigJoints(pose, {position: [x, y] = [0, 0], scale = 1, ground} = {}) {
  const {lean, lift} = pose;
  const pelvis = [x, y - scale * lift];
  const cos = Math.cos(lean);
  const sin = Math.sin(lean);
  const local = (u, v) => [x + scale * (u * cos - v * sin), pelvis[1] + scale * (u * sin + v * cos)];
  const extend = ([u, v], length, angle) => [u + scale * length * Math.sin(angle), v + scale * length * Math.cos(angle)];
  const chain = (socket, [upper, bend], lengths) => {
    const joint = extend(socket, lengths[0], upper);
    return [socket, joint, extend(joint, lengths[1], upper + bend)];
  };
  const shoulders = [-1, 1].map((side, i) => chain(local(side * 26, -torso), pose.arms[i], arms));
  // The torso pivots from a level pelvis. Grounding translates the whole figure, never the limb tips.
  const hips = [-1, 1].map((side, i) => chain([x + side * 17 * scale, pelvis[1]], pose.legs[i], legs));
  const neck = local(0, -torso);
  const head = local(0, -torso - 52);
  if (ground !== undefined) {
    const delta = ground - Math.max(...hips.map(leg => leg[2][1]));
    for (const point of [pelvis, neck, head, ...shoulders.flat(), ...hips.flat()]) point[1] += delta;
  }
  return {pelvis, neck, head, arms: shoulders, legs: hips};
}
