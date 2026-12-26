import React, { useEffect, useRef } from 'react';
import { AnimationRigId, getExerciseFormGuide } from '../data/exerciseGuides';
import { MuscleGroup } from '../types/fitness';

interface ExerciseAnimationProps {
  exerciseId: string;
  muscleGroup?: MuscleGroup;
  exerciseName?: string;
  size?: 'sm' | 'md' | 'lg';
  speed?: 1 | 0.5;
  paused?: boolean;
  onClick?: () => void;
  className?: string;
}

const SPLINE = '0.4 0 0.2 1; 0.4 0 0.2 1';
const KEYS = '0;0.5;1';

function AnimAttr({
  name,
  values,
  dur,
}: {
  name: string;
  values: string;
  dur: string;
}) {
  return (
    <animate
      attributeName={name}
      values={values}
      keyTimes={KEYS}
      calcMode="spline"
      keySplines={SPLINE}
      dur={dur}
      repeatCount="indefinite"
    />
  );
}

const RigScene: React.FC<{ rig: AnimationRigId; durSec: number }> = ({ rig, durSec }) => {
  const d = `${durSec}s`;
  const BODY = '#FFFFFF';
  const ORANGE = '#F97316';
  const BENCH = '#404040';

  switch (rig) {
    case 'bench_press':
      return (
        <g>
          {/* Bench & Floor */}
          <line x1="12" y1="98" x2="108" y2="98" stroke={BENCH} strokeWidth="2.5" strokeLinecap="round" />
          <line x1="20" y1="78" x2="92" y2="78" stroke={BENCH} strokeWidth="5" strokeLinecap="round" />
          <line x1="28" y1="78" x2="28" y2="98" stroke={BENCH} strokeWidth="4" strokeLinecap="round" />
          <line x1="84" y1="78" x2="84" y2="98" stroke={BENCH} strokeWidth="4" strokeLinecap="round" />
          {/* Lifter lying flat */}
          <circle cx="24" cy="67" r="6.5" fill={BODY} />
          <line x1="31" y1="71" x2="72" y2="71" stroke={BODY} strokeWidth="6" strokeLinecap="round" />
          <polyline points="72,71 92,74 96,97" fill="none" stroke={BODY} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          {/* Pressing arm (shoulder 40,71 -> elbow -> wrist) */}
          <line x1="40" y1="71" x2="46" y2="50" stroke={BODY} strokeWidth="5" strokeLinecap="round">
            <AnimAttr name="x2" values="43;54;43" dur={d} />
            <AnimAttr name="y2" values="50;76;50" dur={d} />
          </line>
          <line x1="43" y1="50" x2="41" y2="28" stroke={BODY} strokeWidth="4.5" strokeLinecap="round">
            <AnimAttr name="x1" values="43;54;43" dur={d} />
            <AnimAttr name="y1" values="50;76;50" dur={d} />
            <AnimAttr name="x2" values="41;45;41" dur={d} />
            <AnimAttr name="y2" values="28;58;28" dur={d} />
          </line>
          {/* Barbell */}
          <g>
            <line x1="24" y1="28" x2="58" y2="28" stroke={ORANGE} strokeWidth="3.5" strokeLinecap="round">
              <AnimAttr name="x1" values="24;28;24" dur={d} />
              <AnimAttr name="x2" values="58;62;58" dur={d} />
              <AnimAttr name="y1" values="28;58;28" dur={d} />
              <AnimAttr name="y2" values="28;58;28" dur={d} />
            </line>
            <circle cx="41" cy="28" r="7.5" fill={ORANGE}>
              <AnimAttr name="cx" values="41;45;41" dur={d} />
              <AnimAttr name="cy" values="28;58;28" dur={d} />
            </circle>
          </g>
        </g>
      );

    case 'incline_press':
      return (
        <g>
          <line x1="12" y1="98" x2="108" y2="98" stroke={BENCH} strokeWidth="2.5" strokeLinecap="round" />
          {/* 35° Incline Bench */}
          <polyline points="24,48 58,76 92,76" fill="none" stroke={BENCH} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          <line x1="34" y1="58" x2="34" y2="98" stroke={BENCH} strokeWidth="3.5" strokeLinecap="round" />
          <line x1="84" y1="76" x2="84" y2="98" stroke={BENCH} strokeWidth="3.5" strokeLinecap="round" />
          {/* Lifter */}
          <circle cx="32" cy="40" r="6.5" fill={BODY} />
          <line x1="38" y1="47" x2="66" y2="71" stroke={BODY} strokeWidth="6" strokeLinecap="round" />
          <polyline points="66,71 88,73 92,97" fill="none" stroke={BODY} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          {/* Arm from shoulder (43,51) */}
          <line x1="43" y1="51" x2="50" y2="36" stroke={BODY} strokeWidth="5" strokeLinecap="round">
            <AnimAttr name="x2" values="48;60;48" dur={d} />
            <AnimAttr name="y2" values="36;58;36" dur={d} />
          </line>
          <line x1="48" y1="36" x2="46" y2="18" stroke={BODY} strokeWidth="4.5" strokeLinecap="round">
            <AnimAttr name="x1" values="48;60;48" dur={d} />
            <AnimAttr name="y1" values="36;58;36" dur={d} />
            <AnimAttr name="x2" values="46;54;46" dur={d} />
            <AnimAttr name="y2" values="18;42;18" dur={d} />
          </line>
          <rect x="39" y="14" width="14" height="7" rx="3" fill={ORANGE}>
            <AnimAttr name="x" values="39;47;39" dur={d} />
            <AnimAttr name="y" values="14;38;14" dur={d} />
          </rect>
        </g>
      );

    case 'chest_fly':
      return (
        <g>
          {/* Front-view upper body */}
          <circle cx="60" cy="24" r="7.5" fill={BODY} />
          <line x1="46" y1="40" x2="74" y2="40" stroke={BODY} strokeWidth="6" strokeLinecap="round" />
          <line x1="60" y1="40" x2="60" y2="82" stroke={BODY} strokeWidth="7" strokeLinecap="round" />
          <line x1="54" y1="82" x2="51" y2="104" stroke={BODY} strokeWidth="5" strokeLinecap="round" />
          <line x1="66" y1="82" x2="69" y2="104" stroke={BODY} strokeWidth="5" strokeLinecap="round" />
          {/* Left arm sweeping wide -> center */}
          <polyline points="46,40 24,46 18,52" fill="none" stroke={BODY} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round">
            <AnimAttr name="points" values="46,40 22,44 18,48; 46,40 38,54 54,54; 46,40 22,44 18,48" dur={d} />
          </polyline>
          {/* Right arm sweeping wide -> center */}
          <polyline points="74,40 96,46 102,52" fill="none" stroke={BODY} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round">
            <AnimAttr name="points" values="74,40 98,44 102,48; 74,40 82,54 66,54; 74,40 98,44 102,48" dur={d} />
          </polyline>
          {/* Cable handles */}
          <circle cx="18" cy="48" r="4.5" fill={ORANGE}>
            <AnimAttr name="cx" values="18;54;18" dur={d} />
            <AnimAttr name="cy" values="48;54;48" dur={d} />
          </circle>
          <circle cx="102" cy="48" r="4.5" fill={ORANGE}>
            <AnimAttr name="cx" values="102;66;102" dur={d} />
            <AnimAttr name="cy" values="48;54;48" dur={d} />
          </circle>
        </g>
      );

    case 'push_up':
      return (
        <g>
          <line x1="10" y1="96" x2="110" y2="96" stroke={BENCH} strokeWidth="2.5" strokeLinecap="round" />
          {/* Straight plank body hinging from toes (96, 94) */}
          <circle cx="28" cy="49" r="6" fill={BODY}>
            <AnimAttr name="cx" values="28;25;28" dur={d} />
            <AnimAttr name="cy" values="49;75;49" dur={d} />
          </circle>
          <line x1="35" y1="54" x2="96" y2="94" stroke={BODY} strokeWidth="6" strokeLinecap="round">
            <AnimAttr name="x1" values="35;32;35" dur={d} />
            <AnimAttr name="y1" values="54;80;54" dur={d} />
          </line>
          {/* Pushing arm */}
          <polyline points="38,57 38,76 38,94" fill="none" stroke={ORANGE} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round">
            <AnimAttr name="points" values="38,57 39,76 38,94; 35,81 48,88 38,94; 38,57 39,76 38,94" dur={d} />
          </polyline>
        </g>
      );

    case 'dip':
      return (
        <g>
          <line x1="22" y1="62" x2="98" y2="62" stroke={ORANGE} strokeWidth="4" strokeLinecap="round" />
          <line x1="30" y1="62" x2="30" y2="104" stroke={BENCH} strokeWidth="3.5" strokeLinecap="round" />
          <line x1="90" y1="62" x2="90" y2="104" stroke={BENCH} strokeWidth="3.5" strokeLinecap="round" />
          {/* Torso moving vertically */}
          <circle cx="58" cy="22" r="6.5" fill={BODY}>
            <AnimAttr name="cy" values="22;40;22" dur={d} />
            <AnimAttr name="cx" values="58;62;58" dur={d} />
          </circle>
          <line x1="58" y1="29" x2="56" y2="64" stroke={BODY} strokeWidth="6" strokeLinecap="round">
            <AnimAttr name="x1" values="58;62;58" dur={d} />
            <AnimAttr name="y1" values="29;47;29" dur={d} />
            <AnimAttr name="y2" values="64;82;64" dur={d} />
          </line>
          <polyline points="56,64 56,88 64,96" fill="none" stroke={BODY} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
            <AnimAttr name="points" values="56,64 56,88 64,96; 56,82 62,98 70,104; 56,64 56,88 64,96" dur={d} />
          </polyline>
          {/* Arm on dip bar (hand fixed at 56, 62) */}
          <polyline points="58,33 53,48 56,62" fill="none" stroke={BODY} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round">
            <AnimAttr name="points" values="58,33 54,48 56,62; 61,50 44,54 56,62; 58,33 54,48 56,62" dur={d} />
          </polyline>
        </g>
      );

    case 'deadlift':
    case 'rdl': {
      const isRdl = rig === 'rdl';
      return (
        <g>
          <line x1="12" y1="100" x2="108" y2="100" stroke={BENCH} strokeWidth="2.5" strokeLinecap="round" />
          {/* Legs (feet at 52,98 -> knees -> hips) */}
          <polyline points="52,98 56,74 44,56" fill="none" stroke={BODY} strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round">
            <AnimAttr
              name="points"
              values={
                isRdl
                  ? '54,98 54,74 52,54; 54,98 50,75 38,58; 54,98 54,74 52,54'
                  : '52,98 58,76 42,60; 52,98 53,74 54,54; 52,98 58,76 42,60'
              }
              dur={d}
            />
          </polyline>
          {/* Torso */}
          <line x1="42" y1="60" x2="66" y2="38" stroke={BODY} strokeWidth="6" strokeLinecap="round">
            <AnimAttr
              name="x1"
              values={isRdl ? '52;38;52' : '42;54;42'}
              dur={d}
            />
            <AnimAttr
              name="y1"
              values={isRdl ? '54;58;54' : '60;54;60'}
              dur={d}
            />
            <AnimAttr
              name="x2"
              values={isRdl ? '54;70;54' : '68;54;68'}
              dur={d}
            />
            <AnimAttr
              name="y2"
              values={isRdl ? '28;52;28' : '38;28;38'}
              dur={d}
            />
          </line>
          {/* Head */}
          <circle cx="72" cy="31" r="6" fill={BODY}>
            <AnimAttr name="cx" values={isRdl ? '54;76;54' : '74;54;74'} dur={d} />
            <AnimAttr name="cy" values={isRdl ? '19;48;19' : '31;19;31'} dur={d} />
          </circle>
          {/* Arms holding bar */}
          <line x1="68" y1="38" x2="64" y2="86" stroke={BODY} strokeWidth="4.5" strokeLinecap="round">
            <AnimAttr name="x1" values={isRdl ? '54;68;54' : '68;54;68'} dur={d} />
            <AnimAttr name="y1" values={isRdl ? '30;52;30' : '40;30;40'} dur={d} />
            <AnimAttr name="x2" values={isRdl ? '58;64;58' : '64;58;64'} dur={d} />
            <AnimAttr name="y2" values={isRdl ? '60;80;60' : '86;60;86'} dur={d} />
          </line>
          {/* Barbell */}
          <circle cx="64" cy="86" r="9" fill="none" stroke={ORANGE} strokeWidth="4">
            <AnimAttr name="cx" values={isRdl ? '58;64;58' : '64;58;64'} dur={d} />
            <AnimAttr name="cy" values={isRdl ? '60;80;60' : '86;60;86'} dur={d} />
          </circle>
          <circle cx="64" cy="86" r="3" fill={ORANGE}>
            <AnimAttr name="cx" values={isRdl ? '58;64;58' : '64;58;64'} dur={d} />
            <AnimAttr name="cy" values={isRdl ? '60;80;60' : '86;60;86'} dur={d} />
          </circle>
        </g>
      );
    }

    case 'bent_row':
      return (
        <g>
          <line x1="12" y1="100" x2="108" y2="100" stroke={BENCH} strokeWidth="2.5" strokeLinecap="round" />
          {/* Fixed hinged stance */}
          <polyline points="50,98 52,75 40,56" fill="none" stroke={BODY} strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
          <line x1="40" y1="56" x2="72" y2="44" stroke={BODY} strokeWidth="6" strokeLinecap="round" />
          <circle cx="79" cy="39" r="6" fill={BODY} />
          {/* Rowing arm pulling toward ribs (54, 54) */}
          <polyline points="68,46 68,66 68,84" fill="none" stroke={BODY} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round">
            <AnimAttr name="points" values="68,46 68,65 68,84; 68,46 50,42 56,58; 68,46 68,65 68,84" dur={d} />
          </polyline>
          <circle cx="68" cy="84" r="6.5" fill={ORANGE}>
            <AnimAttr name="cx" values="68;56;68" dur={d} />
            <AnimAttr name="cy" values="84;58;84" dur={d} />
          </circle>
        </g>
      );

    case 'pull_up':
    case 'lat_pulldown': {
      const isPulldown = rig === 'lat_pulldown';
      if (isPulldown) {
        return (
          <g>
            {/* Machine seat & knees */}
            <line x1="36" y1="88" x2="84" y2="88" stroke={BENCH} strokeWidth="4" strokeLinecap="round" />
            <line x1="60" y1="88" x2="60" y2="102" stroke={BENCH} strokeWidth="4" strokeLinecap="round" />
            {/* Seated front-view body */}
            <circle cx="60" cy="40" r="7" fill={BODY} />
            <line x1="60" y1="48" x2="60" y2="84" stroke={BODY} strokeWidth="7" strokeLinecap="round" />
            <line x1="46" y1="53" x2="74" y2="53" stroke={BODY} strokeWidth="5.5" strokeLinecap="round" />
            {/* Cable from top */}
            <line x1="60" y1="8" x2="60" y2="18" stroke={BENCH} strokeWidth="2">
              <AnimAttr name="y2" values="18;44;18" dur={d} />
            </line>
            {/* Arms pulling bar from overhead to upper chest */}
            <polyline points="46,53 34,35 32,18" fill="none" stroke={BODY} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round">
              <AnimAttr name="points" values="46,53 36,35 32,18; 46,53 32,68 38,44; 46,53 36,35 32,18" dur={d} />
            </polyline>
            <polyline points="74,53 86,35 88,18" fill="none" stroke={BODY} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round">
              <AnimAttr name="points" values="74,53 84,35 88,18; 74,53 88,68 82,44; 74,53 84,35 88,18" dur={d} />
            </polyline>
            <line x1="26" y1="18" x2="94" y2="18" stroke={ORANGE} strokeWidth="4" strokeLinecap="round">
              <AnimAttr name="y1" values="18;44;18" dur={d} />
              <AnimAttr name="y2" values="18;44;18" dur={d} />
              <AnimAttr name="x1" values="26;32;26" dur={d} />
              <AnimAttr name="x2" values="94;88;94" dur={d} />
            </line>
          </g>
        );
      }
      return (
        <g>
          {/* Pull-up bar */}
          <line x1="18" y1="18" x2="102" y2="18" stroke={ORANGE} strokeWidth="4.5" strokeLinecap="round" />
          {/* Body moving up & down */}
          <circle cx="60" cy="48" r="6.5" fill={BODY}>
            <AnimAttr name="cy" values="48;22;48" dur={d} />
          </circle>
          <line x1="48" y1="58" x2="72" y2="58" stroke={BODY} strokeWidth="5.5" strokeLinecap="round">
            <AnimAttr name="y1" values="58;32;58" dur={d} />
            <AnimAttr name="y2" values="58;32;58" dur={d} />
          </line>
          <line x1="60" y1="58" x2="60" y2="86" stroke={BODY} strokeWidth="6.5" strokeLinecap="round">
            <AnimAttr name="y1" values="58;32;58" dur={d} />
            <AnimAttr name="y2" values="86;60;86" dur={d} />
          </line>
          <line x1="55" y1="86" x2="55" y2="104" stroke={BODY} strokeWidth="4.5" strokeLinecap="round">
            <AnimAttr name="y1" values="86;60;86" dur={d} />
            <AnimAttr name="y2" values="104;78;104" dur={d} />
          </line>
          <line x1="65" y1="86" x2="65" y2="104" stroke={BODY} strokeWidth="4.5" strokeLinecap="round">
            <AnimAttr name="y1" values="86;60;86" dur={d} />
            <AnimAttr name="y2" values="104;78;104" dur={d} />
          </line>
          {/* Arms gripping bar at (40,18) and (80,18) */}
          <polyline points="48,58 40,38 40,18" fill="none" stroke={BODY} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round">
            <AnimAttr name="points" values="48,58 42,38 40,18; 48,32 34,44 40,18; 48,58 42,38 40,18" dur={d} />
          </polyline>
          <polyline points="72,58 80,38 80,18" fill="none" stroke={BODY} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round">
            <AnimAttr name="points" values="72,58 78,38 80,18; 72,32 86,44 80,18; 72,58 78,38 80,18" dur={d} />
          </polyline>
        </g>
      );
    }

    case 'seated_row':
      return (
        <g>
          <line x1="12" y1="98" x2="108" y2="98" stroke={BENCH} strokeWidth="2.5" strokeLinecap="round" />
          <line x1="20" y1="78" x2="54" y2="78" stroke={BENCH} strokeWidth="5" strokeLinecap="round" />
          <line x1="100" y1="24" x2="100" y2="98" stroke={BENCH} strokeWidth="4" strokeLinecap="round" />
          {/* Seated upright torso */}
          <circle cx="34" cy="30" r="6.5" fill={BODY} />
          <line x1="34" y1="38" x2="34" y2="74" stroke={BODY} strokeWidth="6" strokeLinecap="round" />
          <polyline points="34,74 68,74 88,82" fill="none" stroke={BODY} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          {/* Cable line */}
          <line x1="100" y1="54" x2="72" y2="54" stroke={ORANGE} strokeWidth="2">
            <AnimAttr name="x2" values="74;44;74" dur={d} />
          </line>
          {/* Pulling arm */}
          <polyline points="35,44 54,50 74,54" fill="none" stroke={BODY} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round">
            <AnimAttr name="points" values="35,44 54,50 74,54; 35,44 22,56 44,54; 35,44 54,50 74,54" dur={d} />
          </polyline>
          <circle cx="74" cy="54" r="4.5" fill={ORANGE}>
            <AnimAttr name="cx" values="74;44;74" dur={d} />
          </circle>
        </g>
      );

    case 'squat':
    case 'split_squat': {
      const isSplit = rig === 'split_squat';
      if (isSplit) {
        return (
          <g>
            <line x1="12" y1="100" x2="108" y2="100" stroke={BENCH} strokeWidth="2.5" strokeLinecap="round" />
            <line x1="16" y1="78" x2="34" y2="78" stroke={BENCH} strokeWidth="5" strokeLinecap="round" />
            {/* Rear leg on bench */}
            <polyline points="26,76 40,86 52,58" fill="none" stroke={BENCH} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round">
              <AnimAttr name="points" values="26,76 38,76 52,56; 26,76 40,94 50,74; 26,76 38,76 52,56" dur={d} />
            </polyline>
            {/* Front leg */}
            <polyline points="74,98 76,74 52,56" fill="none" stroke={BODY} strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round">
              <AnimAttr name="points" values="74,98 70,75 52,56; 74,98 80,76 50,74; 74,98 70,75 52,56" dur={d} />
            </polyline>
            {/* Torso */}
            <line x1="52" y1="56" x2="56" y2="30" stroke={BODY} strokeWidth="6" strokeLinecap="round">
              <AnimAttr name="x1" values="52;50;52" dur={d} />
              <AnimAttr name="y1" values="56;74;56" dur={d} />
              <AnimAttr name="x2" values="56;58;56" dur={d} />
              <AnimAttr name="y2" values="30;48;30" dur={d} />
            </line>
            <circle cx="57" cy="21" r="6" fill={BODY}>
              <AnimAttr name="cx" values="57;59;57" dur={d} />
              <AnimAttr name="cy" values="21;39;21" dur={d} />
            </circle>
            {/* Dumbbell at side */}
            <line x1="56" y1="34" x2="56" y2="60" stroke={BODY} strokeWidth="4" strokeLinecap="round">
              <AnimAttr name="x1" values="56;58;56" dur={d} />
              <AnimAttr name="y1" values="34;52;34" dur={d} />
              <AnimAttr name="x2" values="56;58;56" dur={d} />
              <AnimAttr name="y2" values="60;78;60" dur={d} />
            </line>
            <rect x="51" y="58" width="10" height="6" rx="2" fill={ORANGE}>
              <AnimAttr name="x" values="51;53;51" dur={d} />
              <AnimAttr name="y" values="58;76;58" dur={d} />
            </rect>
          </g>
        );
      }
      return (
        <g>
          <line x1="12" y1="100" x2="108" y2="100" stroke={BENCH} strokeWidth="2.5" strokeLinecap="round" />
          {/* Legs: ankle (54,98) -> knee -> hip */}
          <polyline points="54,98 56,74 52,54" fill="none" stroke={BODY} strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round">
            <AnimAttr name="points" values="54,98 56,74 52,54; 54,98 72,74 42,74; 54,98 56,74 52,54" dur={d} />
          </polyline>
          {/* Torso */}
          <line x1="52" y1="54" x2="56" y2="28" stroke={BODY} strokeWidth="6" strokeLinecap="round">
            <AnimAttr name="x1" values="52;42;52" dur={d} />
            <AnimAttr name="y1" values="54;74;54" dur={d} />
            <AnimAttr name="x2" values="56;62;56" dur={d} />
            <AnimAttr name="y2" values="28;48;28" dur={d} />
          </line>
          <circle cx="58" cy="19" r="6" fill={BODY}>
            <AnimAttr name="cx" values="58;66;58" dur={d} />
            <AnimAttr name="cy" values="19;39;19" dur={d} />
          </circle>
          {/* Barbell across upper back */}
          <circle cx="52" cy="29" r="7" fill={ORANGE}>
            <AnimAttr name="cx" values="52;58;52" dur={d} />
            <AnimAttr name="cy" values="29;49;29" dur={d} />
          </circle>
        </g>
      );
    }

    case 'leg_press':
      return (
        <g>
          {/* Angled backrest & rails */}
          <polyline points="20,52 36,84 98,84" fill="none" stroke={BENCH} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          {/* Lifter seated */}
          <circle cx="24" cy="44" r="6" fill={BODY} />
          <line x1="27" y1="51" x2="40" y2="78" stroke={BODY} strokeWidth="6" strokeLinecap="round" />
          {/* Leg pressing angled sled */}
          <polyline points="40,78 66,62 84,38" fill="none" stroke={BODY} strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round">
            <AnimAttr name="points" values="40,78 64,62 84,38; 40,78 46,48 66,54; 40,78 64,62 84,38" dur={d} />
          </polyline>
          {/* Sled plate */}
          <line x1="76" y1="28" x2="94" y2="48" stroke={ORANGE} strokeWidth="5" strokeLinecap="round">
            <AnimAttr name="x1" values="76;58;76" dur={d} />
            <AnimAttr name="y1" values="28;44;28" dur={d} />
            <AnimAttr name="x2" values="94;76;94" dur={d} />
            <AnimAttr name="y2" values="48;64;48" dur={d} />
          </line>
        </g>
      );

    case 'leg_curl':
    case 'leg_extension': {
      const isCurl = rig === 'leg_curl';
      return (
        <g>
          <polyline points="30,36 34,70 62,70" fill="none" stroke={BENCH} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          <line x1="46" y1="70" x2="46" y2="100" stroke={BENCH} strokeWidth="4" strokeLinecap="round" />
          {/* Seated lifter */}
          <circle cx="38" cy="28" r="6" fill={BODY} />
          <line x1="38" y1="35" x2="40" y2="66" stroke={BODY} strokeWidth="6" strokeLinecap="round" />
          <line x1="40" y1="66" x2="64" y2="66" stroke={BODY} strokeWidth="6" strokeLinecap="round" />
          {/* Lower leg flexing / extending around knee pivot (64,66) */}
          <line x1="64" y1="66" x2="64" y2="94" stroke={BODY} strokeWidth="5" strokeLinecap="round">
            <AnimAttr
              name="x2"
              values={isCurl ? '90;58;90' : '64;94;64'}
              dur={d}
            />
            <AnimAttr
              name="y2"
              values={isCurl ? '68;94;68' : '94;66;94'}
              dur={d}
            />
          </line>
          {/* Ankle roller pad */}
          <circle cx="64" cy="92" r="4.5" fill={ORANGE}>
            <AnimAttr name="cx" values={isCurl ? '88;58;88' : '64;92;64'} dur={d} />
            <AnimAttr name="cy" values={isCurl ? '68;92;68' : '92;66;92'} dur={d} />
          </circle>
        </g>
      );
    }

    case 'calf_raise':
      return (
        <g>
          <rect x="44" y="92" width="24" height="8" rx="2" fill={BENCH} />
          {/* Standing body rising up on toes */}
          <circle cx="60" cy="22" r="6.5" fill={BODY}>
            <AnimAttr name="cy" values="24;16;24" dur={d} />
          </circle>
          <line x1="60" y1="29" x2="60" y2="60" stroke={BODY} strokeWidth="6" strokeLinecap="round">
            <AnimAttr name="y1" values="31;23;31" dur={d} />
            <AnimAttr name="y2" values="62;54;62" dur={d} />
          </line>
          <line x1="60" y1="62" x2="60" y2="90" stroke={BODY} strokeWidth="5.5" strokeLinecap="round">
            <AnimAttr name="y1" values="62;54;62" dur={d} />
            <AnimAttr name="y2" values="90;82;90" dur={d} />
          </line>
          {/* Foot hinging on block */}
          <line x1="50" y1="95" x2="64" y2="90" stroke={ORANGE} strokeWidth="4.5" strokeLinecap="round">
            <AnimAttr name="y1" values="96;90;96" dur={d} />
            <AnimAttr name="y2" values="90;82;90" dur={d} />
          </line>
        </g>
      );

    case 'overhead_press':
      return (
        <g>
          {/* Front-view standing lifter */}
          <circle cx="60" cy="28" r="7" fill={BODY} />
          <line x1="46" y1="42" x2="74" y2="42" stroke={BODY} strokeWidth="5.5" strokeLinecap="round" />
          <line x1="60" y1="42" x2="60" y2="76" stroke={BODY} strokeWidth="7" strokeLinecap="round" />
          <line x1="54" y1="76" x2="50" y2="104" stroke={BODY} strokeWidth="5" strokeLinecap="round" />
          <line x1="66" y1="76" x2="70" y2="104" stroke={BODY} strokeWidth="5" strokeLinecap="round" />
          {/* Arms pressing bar from collarbone (38) to overhead (12) */}
          <polyline points="46,42 36,52 40,38" fill="none" stroke={BODY} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round">
            <AnimAttr name="points" values="46,42 34,54 40,38; 46,42 40,26 42,12; 46,42 34,54 40,38" dur={d} />
          </polyline>
          <polyline points="74,42 84,52 80,38" fill="none" stroke={BODY} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round">
            <AnimAttr name="points" values="74,42 86,54 80,38; 74,42 80,26 78,12; 74,42 86,54 80,38" dur={d} />
          </polyline>
          {/* Barbell */}
          <line x1="24" y1="38" x2="96" y2="38" stroke={ORANGE} strokeWidth="4" strokeLinecap="round">
            <AnimAttr name="y1" values="38;12;38" dur={d} />
            <AnimAttr name="y2" values="38;12;38" dur={d} />
          </line>
          <circle cx="24" cy="38" r="5" fill={ORANGE}>
            <AnimAttr name="cy" values="38;12;38" dur={d} />
          </circle>
          <circle cx="96" cy="38" r="5" fill={ORANGE}>
            <AnimAttr name="cy" values="38;12;38" dur={d} />
          </circle>
        </g>
      );

    case 'lateral_raise':
      return (
        <g>
          <circle cx="60" cy="24" r="7" fill={BODY} />
          <line x1="46" y1="38" x2="74" y2="38" stroke={BODY} strokeWidth="5.5" strokeLinecap="round" />
          <line x1="60" y1="38" x2="60" y2="76" stroke={BODY} strokeWidth="7" strokeLinecap="round" />
          <line x1="54" y1="76" x2="50" y2="104" stroke={BODY} strokeWidth="5" strokeLinecap="round" />
          <line x1="66" y1="76" x2="70" y2="104" stroke={BODY} strokeWidth="5" strokeLinecap="round" />
          {/* Arms raising to T-pose */}
          <line x1="46" y1="38" x2="40" y2="68" stroke={BODY} strokeWidth="4.5" strokeLinecap="round">
            <AnimAttr name="x2" values="42;16;42" dur={d} />
            <AnimAttr name="y2" values="68;38;68" dur={d} />
          </line>
          <line x1="74" y1="38" x2="80" y2="68" stroke={BODY} strokeWidth="4.5" strokeLinecap="round">
            <AnimAttr name="x2" values="78;104;78" dur={d} />
            <AnimAttr name="y2" values="68;38;68" dur={d} />
          </line>
          <circle cx="42" cy="68" r="4.5" fill={ORANGE}>
            <AnimAttr name="cx" values="42;16;42" dur={d} />
            <AnimAttr name="cy" values="68;38;68" dur={d} />
          </circle>
          <circle cx="78" cy="68" r="4.5" fill={ORANGE}>
            <AnimAttr name="cx" values="78;104;78" dur={d} />
            <AnimAttr name="cy" values="68;38;68" dur={d} />
          </circle>
        </g>
      );

    case 'face_pull':
      return (
        <g>
          <line x1="98" y1="16" x2="98" y2="100" stroke={BENCH} strokeWidth="4" strokeLinecap="round" />
          {/* Standing facing cable */}
          <circle cx="38" cy="26" r="6.5" fill={BODY} />
          <line x1="38" y1="34" x2="36" y2="68" stroke={BODY} strokeWidth="6" strokeLinecap="round" />
          <polyline points="36,68 42,84 44,100" fill="none" stroke={BODY} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          <polyline points="36,68 28,84 26,100" fill="none" stroke={BODY} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          {/* Cable to forehead level */}
          <line x1="98" y1="34" x2="72" y2="34" stroke={ORANGE} strokeWidth="2">
            <AnimAttr name="x2" values="76;46;76" dur={d} />
            <AnimAttr name="y2" values="34;26;34" dur={d} />
          </line>
          {/* Arm pulling rope toward forehead */}
          <polyline points="38,38 56,36 76,34" fill="none" stroke={BODY} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round">
            <AnimAttr name="points" values="38,38 56,36 76,34; 38,38 28,28 46,26; 38,38 56,36 76,34" dur={d} />
          </polyline>
          <circle cx="76" cy="34" r="4" fill={ORANGE}>
            <AnimAttr name="cx" values="76;46;76" dur={d} />
            <AnimAttr name="cy" values="34;26;34" dur={d} />
          </circle>
        </g>
      );

    case 'bicep_curl':
      return (
        <g>
          {/* Standing side-view */}
          <circle cx="54" cy="22" r="6.5" fill={BODY} />
          <line x1="54" y1="30" x2="54" y2="66" stroke={BODY} strokeWidth="6" strokeLinecap="round" />
          <line x1="54" y1="66" x2="54" y2="100" stroke={BODY} strokeWidth="5.5" strokeLinecap="round" />
          {/* Upper arm pinned vertically (56,35 -> 56,56), forearm curls */}
          <line x1="56" y1="35" x2="56" y2="56" stroke={BODY} strokeWidth="4.5" strokeLinecap="round" />
          <line x1="56" y1="56" x2="60" y2="76" stroke={BODY} strokeWidth="4.5" strokeLinecap="round">
            <AnimAttr name="x2" values="60;72;60" dur={d} />
            <AnimAttr name="y2" values="78;40;78" dur={d} />
          </line>
          <circle cx="60" cy="78" r="5.5" fill={ORANGE}>
            <AnimAttr name="cx" values="60;72;60" dur={d} />
            <AnimAttr name="cy" values="78;40;78" dur={d} />
          </circle>
        </g>
      );

    case 'tricep_pushdown':
      return (
        <g>
          <line x1="90" y1="12" x2="90" y2="100" stroke={BENCH} strokeWidth="4" strokeLinecap="round" />
          <circle cx="44" cy="24" r="6.5" fill={BODY} />
          <line x1="44" y1="32" x2="42" y2="68" stroke={BODY} strokeWidth="6" strokeLinecap="round" />
          <line x1="42" y1="68" x2="42" y2="100" stroke={BODY} strokeWidth="5.5" strokeLinecap="round" />
          {/* Cable from top */}
          <line x1="90" y1="14" x2="64" y2="44" stroke={ORANGE} strokeWidth="2">
            <AnimAttr name="x2" values="66;58;66" dur={d} />
            <AnimAttr name="y2" values="42;72;42" dur={d} />
          </line>
          {/* Upper arm pinned, forearm pushes down */}
          <line x1="45" y1="36" x2="50" y2="54" stroke={BODY} strokeWidth="4.5" strokeLinecap="round" />
          <line x1="50" y1="54" x2="66" y2="42" stroke={BODY} strokeWidth="4.5" strokeLinecap="round">
            <AnimAttr name="x2" values="66;58;66" dur={d} />
            <AnimAttr name="y2" values="42;72;42" dur={d} />
          </line>
          <circle cx="66" cy="42" r="4.5" fill={ORANGE}>
            <AnimAttr name="cx" values="66;58;66" dur={d} />
            <AnimAttr name="cy" values="42;72;42" dur={d} />
          </circle>
        </g>
      );

    case 'skullcrusher':
      return (
        <g>
          <line x1="18" y1="78" x2="92" y2="78" stroke={BENCH} strokeWidth="5" strokeLinecap="round" />
          <circle cx="28" cy="67" r="6" fill={BODY} />
          <line x1="34" y1="71" x2="72" y2="71" stroke={BODY} strokeWidth="6" strokeLinecap="round" />
          <polyline points="72,71 92,74 96,97" fill="none" stroke={BODY} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          {/* Upper arm steady angled slightly back */}
          <line x1="42" y1="71" x2="36" y2="46" stroke={BODY} strokeWidth="4.5" strokeLinecap="round" />
          {/* Forearm hinges back behind head -> vertical lockout */}
          <line x1="36" y1="46" x2="34" y2="24" stroke={BODY} strokeWidth="4.5" strokeLinecap="round">
            <AnimAttr name="x2" values="34;18;34" dur={d} />
            <AnimAttr name="y2" values="24;54;24" dur={d} />
          </line>
          <circle cx="34" cy="24" r="5" fill={ORANGE}>
            <AnimAttr name="cx" values="34;18;34" dur={d} />
            <AnimAttr name="cy" values="24;54;24" dur={d} />
          </circle>
        </g>
      );

    case 'hanging_leg_raise':
      return (
        <g>
          <line x1="26" y1="14" x2="94" y2="14" stroke={ORANGE} strokeWidth="4" strokeLinecap="round" />
          <line x1="56" y1="14" x2="54" y2="34" stroke={BODY} strokeWidth="4.5" strokeLinecap="round" />
          <circle cx="52" cy="34" r="6" fill={BODY} />
          <line x1="52" y1="40" x2="52" y2="68" stroke={BODY} strokeWidth="6" strokeLinecap="round" />
          {/* Legs raising from straight down to horizontal/up */}
          <line x1="52" y1="68" x2="52" y2="100" stroke={ORANGE} strokeWidth="5.5" strokeLinecap="round">
            <AnimAttr name="x2" values="52;86;52" dur={d} />
            <AnimAttr name="y2" values="100;60;100" dur={d} />
          </line>
        </g>
      );

    case 'plank':
      return (
        <g>
          <line x1="10" y1="88" x2="110" y2="88" stroke={BENCH} strokeWidth="2.5" strokeLinecap="round" />
          {/* Forearm plank */}
          <polyline points="28,68 28,85 38,85" fill="none" stroke={ORANGE} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="24" cy="58" r="6" fill={BODY} />
          <line x1="30" y1="64" x2="96" y2="85" stroke={BODY} strokeWidth="6" strokeLinecap="round">
            <AnimAttr name="y1" values="64;62;64" dur={d} />
          </line>
        </g>
      );

    case 'kb_swing':
      return (
        <g>
          <line x1="12" y1="100" x2="108" y2="100" stroke={BENCH} strokeWidth="2.5" strokeLinecap="round" />
          {/* Standing hinge snapping upright */}
          <polyline points="50,98 52,75 44,56" fill="none" stroke={BODY} strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round">
            <AnimAttr name="points" values="50,98 54,75 40,58; 50,98 50,74 52,56; 50,98 54,75 40,58" dur={d} />
          </polyline>
          <line x1="40" y1="58" x2="64" y2="42" stroke={BODY} strokeWidth="6" strokeLinecap="round">
            <AnimAttr name="x1" values="40;52;40" dur={d} />
            <AnimAttr name="y1" values="58;56;58" dur={d} />
            <AnimAttr name="x2" values="66;52;66" dur={d} />
            <AnimAttr name="y2" values="42;28;42" dur={d} />
          </line>
          <circle cx="72" cy="36" r="6" fill={BODY}>
            <AnimAttr name="cx" values="72;52;72" dur={d} />
            <AnimAttr name="cy" values="36;19;36" dur={d} />
          </circle>
          {/* Straight arms swinging kettlebell */}
          <line x1="66" y1="42" x2="48" y2="74" stroke={BODY} strokeWidth="4.5" strokeLinecap="round">
            <AnimAttr name="x1" values="66;52;66" dur={d} />
            <AnimAttr name="y1" values="42;32;42" dur={d} />
            <AnimAttr name="x2" values="46;86;46" dur={d} />
            <AnimAttr name="y2" values="74;34;74" dur={d} />
          </line>
          <circle cx="46" cy="76" r="6" fill={ORANGE}>
            <AnimAttr name="cx" values="46;90;46" dur={d} />
            <AnimAttr name="cy" values="76;34;76" dur={d} />
          </circle>
        </g>
      );

    case 'sled_push':
      return (
        <g>
          <line x1="10" y1="98" x2="110" y2="98" stroke={BENCH} strokeWidth="2.5" strokeLinecap="round" />
          {/* Orange Sled */}
          <polyline points="72,95 96,95 96,52" fill="none" stroke={ORANGE} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          <line x1="74" y1="54" x2="74" y2="95" stroke={ORANGE} strokeWidth="4" strokeLinecap="round" />
          {/* Forward leaning sprinter */}
          <circle cx="52" cy="40" r="6" fill={BODY} />
          <line x1="48" y1="48" x2="26" y2="70" stroke={BODY} strokeWidth="6" strokeLinecap="round" />
          <line x1="48" y1="48" x2="74" y2="56" stroke={BODY} strokeWidth="4.5" strokeLinecap="round" />
          {/* Driving legs */}
          <polyline points="26,70 34,82 22,95" fill="none" stroke={BODY} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
            <AnimAttr name="points" values="26,70 34,82 18,95; 26,70 46,74 42,95; 26,70 34,82 18,95" dur={d} />
          </polyline>
          <polyline points="26,70 46,74 42,95" fill="none" stroke={BODY} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
            <AnimAttr name="points" values="26,70 46,74 42,95; 26,70 34,82 18,95; 26,70 46,74 42,95" dur={d} />
          </polyline>
        </g>
      );
  }
};

export const ExerciseAnimation: React.FC<ExerciseAnimationProps> = ({
  exerciseId,
  muscleGroup,
  exerciseName,
  size = 'sm',
  speed = 1,
  paused = false,
  onClick,
  className = '',
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const guide = getExerciseFormGuide(exerciseId, muscleGroup);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    try {
      if (paused && typeof svg.pauseAnimations === 'function') {
        svg.pauseAnimations();
      } else if (!paused && typeof svg.unpauseAnimations === 'function') {
        svg.unpauseAnimations();
      }
    } catch {
      // Ignore in test environments without full SMIL DOM support
    }
  }, [paused]);

  const sizeClass =
    size === 'lg'
      ? 'h-56 w-56 rounded-2xl'
      : size === 'md'
        ? 'h-16 w-16 rounded-xl'
        : 'h-12 w-12 rounded-xl';

  const durSec = speed === 0.5 ? 4.4 : 2.2;

  const svgNode = (
    <svg
      ref={svgRef}
      viewBox="0 0 120 120"
      className="h-full w-full select-none"
      role="img"
      aria-label={
        exerciseName
          ? `${exerciseName} form animation`
          : 'Exercise form animation'
      }
    >
      <RigScene rig={guide.rig} durSec={durSec} />
    </svg>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onClick();
        }}
        title={
          exerciseName
            ? `View ${exerciseName} form guide`
            : 'View form guide'
        }
        aria-label={
          exerciseName
            ? `View ${exerciseName} form guide`
            : 'View form guide'
        }
        className={`shrink-0 overflow-hidden border border-neutral-800 bg-black p-1 transition hover:border-orange-500 ${sizeClass} ${className}`}
      >
        {svgNode}
      </button>
    );
  }

  return (
    <div
      className={`shrink-0 overflow-hidden border border-neutral-800 bg-black p-1 ${sizeClass} ${className}`}
    >
      {svgNode}
    </div>
  );
};
