// All tunable numbers from PRD section 5. Change after the first real lesson.
export const config = {
  pointsCorrect: 5,
  pointsFastBonus: 2, // extra for a correct answer within fastMs
  fastMs: 4000,
  fillGoal: 100, // rocket, volcano
  ropeLead: 30, // tug of war
  duelSeconds: 180,
  questionSeconds: 10,
  ignoreTapMs: 300, // leftover taps right after a question appears
  feedbackMs: 900, // Toʻgʻri / Notoʻgʻri flash before the next own question
  revealMs: 1500, // golden question reveal
  countdownSeconds: 3,
  goldenMax: 5,
  closeFill: 80, // "close to winning" for rocket and volcano
  closeLead: 20, // "close to winning" for the rope
  winSceneMs: 4000,
  tickLastSeconds: 10,
};
export type Config = typeof config;
