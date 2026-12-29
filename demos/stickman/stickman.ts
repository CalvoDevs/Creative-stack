import {Circle, Line, Node, QuadBezier} from '@motion-canvas/2d';
import {rigJoints} from './pose.mjs';

type Pose = ReturnType<typeof import('./pose.mjs').poseAt>;
type Point = [number, number];

export function stickman(pose: () => Pose, options: {color?: string; scale?: number; ground?: number} = {}) {
  const {color = '#17392d', scale = 1, ground} = options;
  const joints = () => rigJoints(pose(), {ground});
  const line = (points: () => Point[], stroke = color, lineWidth = 10) => new Line({
    points, stroke, lineWidth, lineCap: 'round', lineJoin: 'round',
  });
  const dot = (position: () => Point, size: number, fill: string) => new Circle({position, size, fill});
  const head = new Node({position: () => joints().head as Point, rotation: () => pose().lean * 180 / Math.PI});
  head.add(new Circle({size: 94, fill: '#f9f4e7', stroke: color, lineWidth: 9}));
  head.add(dot(() => [-10, -8], 8, color));
  head.add(dot(() => [17, -8], 8, color));
  const mouthHalf = () => 8 + 5 * Math.abs(pose().smile);
  head.add(new QuadBezier({p0: () => [4 - mouthHalf(), 15], p1: () => [4, 15 + 19 * pose().smile],
    p2: () => [4 + mouthHalf(), 15], stroke: color, lineWidth: 4, lineCap: 'round'}));

  const arm = (side: number) => () => joints().arms[side] as Point[];
  const leg = (side: number) => () => joints().legs[side] as Point[];
  return new Node({scale, children: [
    line(leg(0)), line(leg(1)), line(arm(0)),
    line(() => [joints().neck, joints().pelvis] as Point[], color, 13),
    line(() => [arm(0)()[0], arm(1)()[0]], color, 8),
    line(() => [leg(0)()[0], leg(1)()[0]], color, 8),
    line(arm(1)), head,
    ...[arm(0), arm(1), leg(0), leg(1)].map(chain => dot(() => chain()[1], 6, '#f9f4e7')),
  ]});
}
