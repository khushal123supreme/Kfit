import { MuscleGroup } from '../types/fitness';

export type AnimationRigId =
  | 'bench_press'
  | 'incline_press'
  | 'chest_fly'
  | 'push_up'
  | 'dip'
  | 'deadlift'
  | 'rdl'
  | 'bent_row'
  | 'pull_up'
  | 'lat_pulldown'
  | 'seated_row'
  | 'squat'
  | 'split_squat'
  | 'leg_press'
  | 'leg_curl'
  | 'leg_extension'
  | 'calf_raise'
  | 'overhead_press'
  | 'lateral_raise'
  | 'face_pull'
  | 'bicep_curl'
  | 'tricep_pushdown'
  | 'skullcrusher'
  | 'hanging_leg_raise'
  | 'plank'
  | 'kb_swing'
  | 'sled_push';

export interface ExerciseFormGuide {
  rig: AnimationRigId;
  focus: string;
  cues: string[];
}

export const EXERCISE_GUIDES: Record<string, ExerciseFormGuide> = {
  'ex-bench-press': {
    rig: 'bench_press',
    focus: 'Horizontal Press • Chest, Front Delts, Triceps',
    cues: [
      'Pull shoulder blades back and down into the bench before unracking.',
      'Keep elbows tucked roughly 45° from your torso rather than flared wide.',
      'Lower the bar under control to touch your mid/lower chest.',
      'Drive feet firmly into the floor and press back to full lockout.',
    ],
  },
  'ex-incline-db-press': {
    rig: 'incline_press',
    focus: 'Incline Press • Upper Chest, Shoulders',
    cues: [
      'Set bench to 30°–45° and keep upper back pinned firmly.',
      'Lower dumbbells slowly with forearms vertical at the bottom.',
      'Press up and slightly inward without banging weights together.',
    ],
  },
  'ex-cable-fly': {
    rig: 'chest_fly',
    focus: 'Isolation Adduction • Inner & Mid Chest',
    cues: [
      'Keep a soft, fixed bend in both elbows throughout the movement.',
      'Open arms wide until you feel a controlled chest stretch.',
      'Sweep hands together in front of your sternum and squeeze.',
    ],
  },
  'ex-push-up': {
    rig: 'push_up',
    focus: 'Bodyweight Press • Chest, Triceps, Core',
    cues: [
      'Brace core and glutes so head, hips, and heels stay in one straight line.',
      'Keep elbows angled ~45° back as you lower chest near the floor.',
      'Push the floor away fully, protracting shoulders slightly at the top.',
    ],
  },
  'ex-chest-dip': {
    rig: 'dip',
    focus: 'Vertical Press • Lower Chest, Triceps',
    cues: [
      'Lean torso slightly forward and keep shoulders depressed away from ears.',
      'Lower until upper arms are at least parallel to the floor (~90° elbow).',
      'Press smoothly back up without swinging your legs.',
    ],
  },
  'ex-deadlift': {
    rig: 'deadlift',
    focus: 'Hip Hinge • Posterior Chain, Back, Glutes',
    cues: [
      'Set barbell over mid-foot with shins vertical and back flat.',
      'Pull slack out of the bar, brace core, and push the floor away.',
      'Keep the bar skimming close along your shins and thighs.',
      'Lock hips through tall at the top without hyperextending lower back.',
    ],
  },
  'ex-barbell-row': {
    rig: 'bent_row',
    focus: 'Horizontal Pull • Lats, Rhomboids, Mid Back',
    cues: [
      'Hinge hips back ~45° with a flat, braced neutral spine.',
      'Pull the barbell toward your lower ribs / belly button, not your neck.',
      'Pause briefly at the top squeeze, then lower under control.',
    ],
  },
  'ex-pull-up': {
    rig: 'pull_up',
    focus: 'Vertical Pull • Lats, Upper Back, Biceps',
    cues: [
      'Start from a controlled hang with shoulders engaged down and back.',
      'Drive elbows down toward your hips until your chin clears the bar.',
      'Lower slowly to full arm extension without kipping.',
    ],
  },
  'ex-lat-pulldown': {
    rig: 'lat_pulldown',
    focus: 'Vertical Pull • Lats, Teres Major, Biceps',
    cues: [
      'Keep chest proud with only a slight natural lean back.',
      'Pull elbows straight down toward your sides until bar reaches upper chest.',
      'Control the bar back up for a full overhead lat stretch.',
    ],
  },
  'ex-seated-cable-row': {
    rig: 'seated_row',
    focus: 'Horizontal Pull • Mid Back, Lats, Rear Delts',
    cues: [
      'Sit tall with chest lifted and knees slightly bent.',
      'Row handle into your lower sternum while squeezing shoulder blades together.',
      'Extend arms forward under control without rounding your lower back.',
    ],
  },
  'ex-db-row': {
    rig: 'bent_row',
    focus: 'Unilateral Pull • Lats, Mid Back',
    cues: [
      'Support torso firmly with a flat back parallel or angled to the bench.',
      'Sweep the dumbbell back toward your hip pocket rather than straight up.',
      'Keep torso square without twisting excessively at the top.',
    ],
  },
  'ex-back-squat': {
    rig: 'squat',
    focus: 'Knee & Hip Dominant • Quads, Glutes, Core',
    cues: [
      'Brace your midsection hard and keep chest upright over mid-foot.',
      'Break at hips and knees together, letting knees track over toes.',
      'Descend until hip crease reaches at or below knee level.',
      'Drive upward through whole foot while keeping torso angle steady.',
    ],
  },
  'ex-rdl': {
    rig: 'rdl',
    focus: 'Hip Hinge • Hamstrings, Glutes',
    cues: [
      'Keep a slight, fixed ~15° bend in your knees from start to finish.',
      'Push hips straight back while keeping the barbell close to your thighs.',
      'Stop as soon as hips stop moving back (mid-shin), feeling hamstring stretch.',
      'Drive hips forward to stand tall and squeeze glutes.',
    ],
  },
  'ex-leg-press': {
    rig: 'leg_press',
    focus: 'Lower Body Press • Quads, Glutes',
    cues: [
      'Keep lower back and hips pressed flat against the seat pad at all times.',
      'Lower sled until knees bend deeply without your tailbone curling up.',
      'Press smoothly through mid-foot without snapping knees into hyperextension.',
    ],
  },
  'ex-bulgarian-split-squat': {
    rig: 'split_squat',
    focus: 'Unilateral Squat • Quads, Glutes, Balance',
    cues: [
      'Place rear laces lightly on bench; keep front shin upright or slightly forward.',
      'Lower back knee straight down toward the floor under control.',
      'Drive through your front heel and mid-foot to stand back up.',
    ],
  },
  'ex-leg-curl': {
    rig: 'leg_curl',
    focus: 'Knee Flexion • Hamstrings',
    cues: [
      'Align knee joint with the machine pivot and keep hips down.',
      'Curl pad smoothly toward your glutes with a 1-second squeeze.',
      'Return slowly over 2–3 seconds to full extension.',
    ],
  },
  'ex-leg-extension': {
    rig: 'leg_extension',
    focus: 'Knee Extension • Quadriceps',
    cues: [
      'Sit firmly against the backrest with knee aligned to the pivot point.',
      'Extend shins smoothly until legs are straight and pause at the top.',
      'Lower weight slowly without letting plates slam.',
    ],
  },
  'ex-calf-raise': {
    rig: 'calf_raise',
    focus: 'Plantarflexion • Gastrocnemius & Soleus',
    cues: [
      'Lower heels slowly to a deep bottom stretch and pause briefly.',
      'Press straight up onto the balls of your feet without bouncing.',
      'Hold the top peak contraction for 1 full second each rep.',
    ],
  },
  'ex-ohp': {
    rig: 'overhead_press',
    focus: 'Vertical Press • Front & Side Delts, Triceps',
    cues: [
      'Squeeze glutes and brace abs so lower back does not over-arch.',
      'Move chin slightly back as bar passes your face, then push head through.',
      'Lock bar directly over mid-foot/ears at the top.',
    ],
  },
  'ex-db-shoulder-press': {
    rig: 'overhead_press',
    focus: 'Vertical Press • Shoulders, Triceps',
    cues: [
      'Keep elbows slightly forward (~30°) rather than flared straight out.',
      'Press dumbbells overhead in a smooth arc without arching your spine.',
      'Lower gently until weights reach ear/shoulder level.',
    ],
  },
  'ex-lateral-raise': {
    rig: 'lateral_raise',
    focus: 'Shoulder Abduction • Side Delts',
    cues: [
      'Stand tall with a slight forward lean and soft elbow bend.',
      'Sweep dumbbells out wide to shoulder height—lead with elbows, not wrists.',
      'Lower slowly without shrugging your traps.',
    ],
  },
  'ex-face-pull': {
    rig: 'face_pull',
    focus: 'External Rotation & Pull • Rear Delts, Rotator Cuff',
    cues: [
      'Pull the rope toward your forehead/eyes while spreading the handles apart.',
      'Keep elbows high and finish with thumbs pointing behind you.',
      'Control the return without letting shoulders roll forward.',
    ],
  },
  'ex-barbell-curl': {
    rig: 'bicep_curl',
    focus: 'Elbow Flexion • Biceps, Forearms',
    cues: [
      'Keep upper arms pinned gently at your sides—avoid swinging your torso.',
      'Curl up smoothly to full bicep contraction without lifting elbows forward.',
      'Lower under control to full arm extension.',
    ],
  },
  'ex-dumbbell-curl': {
    rig: 'bicep_curl',
    focus: 'Supinated Elbow Flexion • Biceps, Brachialis',
    cues: [
      'Hold dumbbells at your sides with shoulders relaxed and elbows pinned near your ribs.',
      'Curl smoothly while rotating palms upward, avoiding lower-back swing.',
      'Squeeze your biceps at the top, then lower slowly to full extension.',
    ],
  },
  'ex-hammer-curl': {
    rig: 'bicep_curl',
    focus: 'Neutral Grip Flexion • Brachialis, Biceps, Forearms',
    cues: [
      'Keep palms facing inward (neutral grip) throughout the rep.',
      'Curl cleanly while keeping shoulders relaxed and elbows tucked.',
      'Lower slowly without dropping the weights.',
    ],
  },
  'ex-tricep-pushdown': {
    rig: 'tricep_pushdown',
    focus: 'Elbow Extension • Triceps',
    cues: [
      'Pin elbows tightly to your ribs so only your forearms move.',
      'Press handle down and spread rope ends slightly at full lockout.',
      'Return slowly until forearms are just above parallel.',
    ],
  },
  'ex-skullcrusher': {
    rig: 'skullcrusher',
    focus: 'Overhead Elbow Extension • Triceps Long Head',
    cues: [
      'Angle upper arms slightly back behind vertical to keep tension on triceps.',
      'Bend only at the elbows, lowering bar behind/above your forehead.',
      'Extend cleanly back to lockout.',
    ],
  },
  'ex-hanging-leg-raise': {
    rig: 'hanging_leg_raise',
    focus: 'Spinal & Hip Flexion • Lower Abs, Core',
    cues: [
      'Hang steadily without swinging; lightly depress shoulders.',
      'Curl pelvis upward as you raise legs toward chest/bar height.',
      'Lower legs slowly under full abdominal control.',
    ],
  },
  'ex-cable-crunch': {
    rig: 'hanging_leg_raise',
    focus: 'Spinal Flexion • Rectus Abdominis',
    cues: [
      'Keep hips stationary and flex ribs down toward your pelvis.',
      'Exhale at peak contraction and control the return.',
    ],
  },
  'ex-plank': {
    rig: 'plank',
    focus: 'Anti-Extension Stability • Deep Core, Glutes',
    cues: [
      'Stack elbows directly beneath shoulders and press forearms into floor.',
      'Squeeze glutes and brace abs so hips neither sag nor pike up.',
      'Breathe steadily while holding rigid tension.',
    ],
  },
  'ex-kb-swing': {
    rig: 'kb_swing',
    focus: 'Explosive Hip Hinge • Glutes, Hamstrings, Conditioning',
    cues: [
      'Hinge at the hips (not a squat) and snap hips forward explosively.',
      'Arms stay relaxed like ropes—hips float the bell to chest height.',
      'Wait until bell nears hips before hinging back.',
    ],
  },
  'ex-sled-push': {
    rig: 'sled_push',
    focus: 'Horizontal Drive • Quads, Calves, Conditioning',
    cues: [
      'Lean torso ~45° forward with straight arms locked into the sled.',
      'Take quick, powerful strides pushing through the balls of your feet.',
    ],
  },
};

const MUSCLE_FALLBACK_RIG: Record<MuscleGroup, ExerciseFormGuide> = {
  Chest: {
    rig: 'bench_press',
    focus: 'Chest Compound • Pressing Mechanics',
    cues: [
      'Keep shoulder blades retracted and elbows controlled (~45°).',
      'Lower under control and press smoothly to lockout.',
    ],
  },
  Back: {
    rig: 'bent_row',
    focus: 'Back Pull • Scapular Retraction',
    cues: [
      'Maintain a neutral spine and pull with elbows toward your hips.',
      'Pause briefly at peak squeeze before lowering slowly.',
    ],
  },
  Legs: {
    rig: 'squat',
    focus: 'Lower Body • Knee & Hip Alignment',
    cues: [
      'Brace core, keep weight balanced over mid-foot, and track knees over toes.',
      'Control the eccentric and drive forcefully upward.',
    ],
  },
  Shoulders: {
    rig: 'overhead_press',
    focus: 'Shoulder Stability & Press',
    cues: [
      'Brace core to prevent lower-back arching.',
      'Move weight smoothly without shrugging your neck.',
    ],
  },
  Arms: {
    rig: 'bicep_curl',
    focus: 'Arm Isolation • Strict Elbow Pivot',
    cues: [
      'Keep upper arms steady without swinging your torso.',
      'Control both the lift and the lowering phase.',
    ],
  },
  Core: {
    rig: 'plank',
    focus: 'Core Bracing & Control',
    cues: [
      'Keep ribs stacked over pelvis and maintain steady breathing.',
      'Move slowly without relying on momentum.',
    ],
  },
  Cardio: {
    rig: 'kb_swing',
    focus: 'Athletic Conditioning',
    cues: [
      'Maintain crisp posture and rhythmic breathing throughout.',
      'Prioritize clean form even as fatigue builds.',
    ],
  },
};

export function getExerciseFormGuide(
  exerciseId: string,
  muscleGroup?: MuscleGroup
): ExerciseFormGuide {
  if (EXERCISE_GUIDES[exerciseId]) {
    return EXERCISE_GUIDES[exerciseId];
  }
  return MUSCLE_FALLBACK_RIG[muscleGroup ?? 'Chest'];
}
