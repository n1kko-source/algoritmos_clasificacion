import { AMES, GLASS, WISCONSIN } from "@/lib/theme";

export type Scored = {
  label: string;
  accuracy: number;
  kappa: number;
  winner?: boolean;
};

export type CountBar = {
  label: string;
  value: number;
};

export type Timed = {
  label: string;
  seconds: number;
  highlight?: boolean;
};

/** Best row of each algorithm: highest kappa, then accuracy. Glass, 10×10. */
export const glassAlgorithms: Scored[] = [
  { label: "J48", accuracy: 69.57943925233646, kappa: 0.5832439243744292 },
  { label: "REPTree", accuracy: 65.51401869158879, kappa: 0.5251033566055726 },
  { label: "JRip", accuracy: 67.75700934579439, kappa: 0.5532056691729765 },
  { label: "RandomForest", accuracy: 79.76635514018692, kappa: 0.721714832862692, winner: true },
  { label: "Naive Bayes", accuracy: 72.05607476635514, kappa: 0.6168045133252453 },
  { label: "MLP", accuracy: 69.1588785046729, kappa: 0.573118563509693 },
  { label: "Bagging", accuracy: 74.71962616822429, kappa: 0.6550979812522298 },
  { label: "AdaBoost", accuracy: 77.47663551401868, kappa: 0.6913702175873797 },
];

/** RandomForest −I 300. One stratified 10-fold cross-validation per seed. Glass. */
export const glassForestSeeds: { seed: number; accuracy: number; kappa: number }[] = [
  { seed: 1, accuracy: 79.91, kappa: 0.722 },
  { seed: 2, accuracy: 79.44, kappa: 0.717 },
  { seed: 3, accuracy: 76.64, kappa: 0.68 },
  { seed: 4, accuracy: 78.5, kappa: 0.705 },
  { seed: 5, accuracy: 79.44, kappa: 0.717 },
  { seed: 6, accuracy: 81.31, kappa: 0.743 },
  { seed: 7, accuracy: 80.37, kappa: 0.73 },
  { seed: 8, accuracy: 81.31, kappa: 0.743 },
  { seed: 9, accuracy: 80.37, kappa: 0.731 },
  { seed: 10, accuracy: 80.37, kappa: 0.73 },
];

export const glassClasses: CountBar[] = [
  { label: "1", value: 70 },
  { label: "2", value: 76 },
  { label: "3", value: 17 },
  { label: "4", value: 13 },
  { label: "5", value: 9 },
  { label: "6", value: 29 },
];

export const glassBoost: { label: string; accuracy: number }[] = [
  { label: "Stump", accuracy: 44.85981308411215 },
  { label: "J48 · 10", accuracy: 75.09345794392524 },
  { label: "J48 · 30", accuracy: 77.47663551401868 },
];

/** Best row of each algorithm. Wisconsin, 10×10. */
export const wisconsinAlgorithms: Scored[] = [
  { label: "J48", accuracy: 94.90701001430615, kappa: 0.8873470264431557 },
  { label: "REPTree", accuracy: 94.47782546494993, kappa: 0.8777841041468978 },
  { label: "JRip", accuracy: 95.2074391988555, kappa: 0.8951053367845099 },
  { label: "RandomForest", accuracy: 96.63805436337626, kappa: 0.9258548460655399 },
  { label: "Naive Bayes", accuracy: 97.45350500715308, kappa: 0.9443493080684167, winner: true },
  { label: "MLP", accuracy: 96.3376251788269, kappa: 0.9196003155754857 },
  { label: "Bagging", accuracy: 96.26609442060087, kappa: 0.9176895184589581 },
  { label: "AdaBoost", accuracy: 96.32331902718168, kappa: 0.9189314060750208 },
];

export const wisconsinClasses: CountBar[] = [
  { label: "Benigna", value: 458 },
  { label: "Maligna", value: 241 },
];

/** Same model with and without the winning selector. Accuracy. */
export type Shift = {
  label: string;
  before: number;
  after: number;
};

/** WrapperSubsetEval on the unfiltered model. Glass, 10×10. */
export const glassWrapper: Shift[] = [
  { label: "Naive Bayes", before: 49.4392523364486, after: 58.31775700934579 },
  { label: "MLP", before: 66.77570093457943, after: 59.29906542056075 },
  { label: "Bagging", before: 72.71028037383178, after: 64.39252336448598 },
  { label: "AdaBoost", before: 77.47663551401868, after: 63.97196261682243 },
];

/** ReliefF + Ranker -N 7 against the tuned row. Wisconsin, 10×10. */
export const wisconsinShift: Shift[] = [
  { label: "Naive Bayes", before: 96.12303290414879, after: 96.56652360515021 },
  { label: "MLP", before: 95.96566523605151, after: 96.3376251788269 },
  { label: "Bagging", before: 96.22317596566523, after: 96.26609442060087 },
  { label: "AdaBoost", before: 96.32331902718168, after: 96.23748211731045 },
];

export const amesClasses: CountBar[] = [
  { label: "menos de 123.950", value: 583 },
  { label: "123.950 a 146.400", value: 587 },
  { label: "146.400 a 178.200", value: 587 },
  { label: "178.200 a 229.900", value: 581 },
  { label: "más de 229.900", value: 592 },
];

/** Default full-model build, seconds. Naive Bayes is the 0,015 s anchor. */
export const amesBuild: Timed[] = [
  { label: "J48", seconds: 3.834 },
  { label: "REPTree", seconds: 1.515 },
  { label: "JRip", seconds: 8.61 },
  { label: "RandomForest", seconds: 3.911 },
  { label: "Naive Bayes", seconds: 0.015 },
  { label: "MLP", seconds: 1329.314, highlight: true },
  { label: "Bagging", seconds: 6.011 },
  { label: "AdaBoost", seconds: 0.355 },
];

/** Best single-split row of each algorithm. Ames, one 5-fold. AdaBoost · 100 is the 10×5 result. */
export const amesAlgorithms: Scored[] = [
  { label: "J48", accuracy: 62.69624573378839, kappa: 0.5336810726781248 },
  { label: "REPTree", accuracy: 59.59044368600683, kappa: 0.4949017269133374 },
  { label: "JRip", accuracy: 59.79522184300341, kappa: 0.4973512033358658 },
  { label: "RandomForest", accuracy: 69.38566552901024, kappa: 0.6173336342392056 },
  { label: "Naive Bayes", accuracy: 65.42662116040955, kappa: 0.5678911514711055 },
  { label: "MLP", accuracy: 49.18088737201365, kappa: 0.3643683990374256 },
  { label: "Bagging", accuracy: 69.28327645051195, kappa: 0.616031339530804 },
  { label: "AdaBoost · 30", accuracy: 69.93174061433447, kappa: 0.6241410113697006 },
  { label: "AdaBoost · 100", accuracy: 71.67, kappa: 0.646, winner: true },
];

export const winners = [
  { dataset: "Glass", model: "RandomForest", accuracy: 79.76635514018692, kappa: 0.721714832862692, color: GLASS },
  { dataset: "Wisconsin", model: "Naive Bayes", accuracy: 97.45350500715308, kappa: 0.9443493080684167, color: WISCONSIN },
  { dataset: "Ames", model: "AdaBoost · 100", accuracy: 71.67, kappa: 0.646, color: AMES },
];
