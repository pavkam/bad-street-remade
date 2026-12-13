// Recorded key edges after each gameplay frame. Each key begins released and alternates
// between pressed and released at the listed frame numbers. No policy runs during playback.
// Levels 1–3 use only menu and gameplay keys. For levels 4–10, checkpointSeed lists
// every field assigned to session.active at the first stage.setup, before stage initialization.
// stageTens and stageOnes hold the displayed ASCII digits. progress is the saved progress byte.
// finishSpawnSchedule marks a second, scripted write after the named frame is sampled and
// before that frame's key edges. Only stage.encounter.finished is set; worldColumn and actors
// are observations immediately before the write. Each recorded actor pair is [role, health].
// These routes continue for eight gameplay frames beyond entry into the successor.
const routes = [
  {
    level: 1,
    start: 'menu',
    checkpoint: 0,
    ending: { successor: 2, arrival: 906, display: 2 },
    keys: {
      ArrowRight: [
        1, 155, 156, 157, 158, 159, 160, 161, 172, 175, 179, 280, 281, 282, 283, 284, 295, 298, 317,
        507, 508, 509, 510, 511, 512, 513, 524, 527, 565, 571, 596, 604, 612, 615, 616, 617, 618,
        619, 620, 621, 629, 696, 712, 715, 719,
      ],
      ArrowLeft: [
        155, 156, 157, 158, 159, 160, 161, 172, 175, 179, 280, 281, 282, 283, 284, 295, 298, 317,
        507, 508, 509, 510, 511, 512, 513, 524, 527, 565, 571, 596, 604, 612, 615, 616, 617, 618,
        619, 620, 621, 629, 696, 712, 715, 719,
      ],
      ArrowDown: [700, 703, 716, 719],
      Enter: [
        18, 21, 31, 33, 62, 77, 93, 114, 124, 145, 162, 172, 175, 176, 186, 199, 219, 234, 248, 269,
        279, 280, 285, 295, 298, 300, 318, 331, 341, 355, 372, 393, 403, 424, 465, 478, 496, 507,
        514, 517, 527, 529, 547, 548, 558, 565, 571, 579, 589, 596, 604, 610, 622, 629, 639, 641,
        651, 652, 682, 696, 700, 703, 716, 719, 733, 734, 744, 765, 775, 796, 806, 819, 837, 858,
      ],
    },
  },
  {
    level: 3,
    start: 'menu',
    checkpoint: 0,
    ending: { successor: 4, arrival: 1039, display: 4 },
    keys: {
      ArrowRight: [
        1, 23, 34, 59, 71, 177, 190, 191, 204, 205, 211, 212, 228, 266, 271, 273, 276, 287, 298,
        313, 325, 327, 361, 364, 370, 374, 375, 441, 451, 463, 479, 480, 481, 482, 508, 552, 562,
        570, 573, 574, 575, 576, 577, 578, 579, 580, 581, 582, 583, 584, 585, 586, 587, 588, 589,
        590, 591, 592, 593, 594, 595, 596, 597, 598, 628, 629, 634, 672, 683, 738, 744, 768, 771,
        782, 789, 813, 816, 826, 828, 873, 877, 879, 881, 892, 903, 904, 917, 918, 919, 920, 921,
        922, 967, 968, 992,
      ],
      ArrowLeft: [
        59, 71, 200, 201, 202, 204, 205, 206, 210, 211, 212, 228, 266, 271, 273, 276, 320, 325, 327,
        361, 364, 370, 478, 479, 480, 481, 482, 483, 496, 508, 570, 573, 574, 575, 576, 577, 578,
        579, 580, 581, 582, 583, 584, 585, 586, 587, 588, 589, 590, 591, 592, 593, 594, 595, 596,
        597, 598, 599, 606, 628, 629, 634, 768, 771, 782, 789, 813, 816, 826, 828, 873, 877, 879,
        881, 893, 903, 904, 917, 918, 919, 920, 921, 922, 947, 958, 967, 968, 980, 991, 992,
      ],
      ArrowUp: [
        23, 34, 58, 67, 100, 107, 149, 155, 177, 200, 201, 202, 206, 210, 254, 266, 271, 273, 287,
        298, 313, 320, 361, 364, 374, 375, 441, 451, 463, 478, 483, 496, 552, 562, 599, 606, 661,
        665, 672, 683, 738, 749, 892, 893, 903, 914, 947, 958, 980, 991, 992, 1002,
      ],
      ArrowDown: [
        56, 58, 210, 211, 212, 218, 342, 353, 386, 397, 400, 430, 459, 463, 665, 672, 694, 705, 716,
        727, 770, 771, 826, 828, 923, 930, 969, 980,
      ],
      Enter: [
        23, 35, 42, 45, 56, 58, 71, 74, 107, 122, 133, 144, 177, 190, 191, 200, 201, 202, 206, 211,
        212, 218, 266, 271, 273, 278, 282, 298, 313, 325, 327, 339, 342, 353, 374, 397, 400, 451,
        459, 478, 483, 496, 552, 562, 599, 611, 617, 628, 629, 634, 665, 683, 694, 705, 716, 727,
        738, 744, 770, 782, 816, 828, 873, 877, 879, 893, 923, 930, 940, 967, 968, 992,
      ],
    },
  },
  {
    level: 4,
    start: 'checkpoint',
    checkpoint: 2,
    checkpointSeed: {
      variant: 4,
      difficulty: 2,
      stageTens: 48,
      stageOnes: 52,
      progress: 52,
      completionCountdown: 250,
    },
    ending: { successor: 5, arrival: 363, display: 5 },
    keys: {
      ArrowRight: [1],
      Enter: [
        24, 32, 36, 44, 48, 55, 114, 116, 120, 128, 132, 140, 144, 152, 156, 163, 186, 188, 192,
        200, 206, 210, 211, 212, 216, 224, 228, 236, 240, 248, 252, 260, 264, 272, 276, 284, 291,
        292, 300, 308, 312, 319,
      ],
    },
  },
  {
    level: 5,
    start: 'checkpoint',
    checkpoint: 2,
    checkpointSeed: {
      variant: 5,
      difficulty: 2,
      stageTens: 48,
      stageOnes: 53,
      progress: 53,
      completionCountdown: 250,
    },
    ending: { successor: 6, arrival: 1212, display: 6 },
    keys: {
      ArrowRight: [
        1, 34, 40, 42, 45, 56, 63, 78, 85, 94, 100, 104, 117, 125, 126, 127, 128, 129, 130, 131,
        132, 133, 134, 135, 136, 137, 138, 139, 140, 141, 142, 143, 144, 145, 146, 147, 148, 149,
        150, 151, 152, 153, 154, 155, 156, 157, 158, 159, 160, 161, 162, 163, 164, 165, 170, 171,
        172, 221, 235, 247, 251, 287, 298, 309, 320, 331, 334, 347, 348, 349, 372, 386, 394, 419,
        430, 434, 441, 452, 456, 526, 529, 562, 572, 617, 627, 650, 661, 716, 719, 721, 726, 730,
        739, 773, 778, 795, 799, 822, 826, 841, 848, 870, 874, 905, 909, 911, 914, 1013, 1038, 1079,
        1102, 1134, 1143, 1144, 1145, 1151, 1156, 1157, 1158, 1161, 1168,
      ],
      ArrowLeft: [
        34, 40, 42, 45, 94, 100, 104, 117, 125, 126, 127, 128, 129, 130, 131, 132, 133, 134, 135,
        136, 137, 138, 139, 140, 141, 142, 143, 144, 145, 146, 147, 148, 149, 150, 151, 152, 153,
        154, 155, 156, 157, 158, 159, 160, 161, 162, 163, 164, 165, 170, 171, 172, 232, 235, 247,
        251, 331, 334, 347, 348, 349, 364, 386, 394, 452, 456, 562, 572, 617, 627, 650, 661, 716,
        719, 721, 726, 773, 774, 797, 799, 822, 826, 841, 848, 870, 874, 905, 909, 911, 914, 1031,
        1038, 1084, 1095, 1101, 1102, 1134, 1139, 1151, 1156, 1157, 1158, 1161, 1168,
      ],
      ArrowUp: [
        56, 63, 67, 70, 78, 85, 221, 235, 247, 264, 287, 298, 309, 320, 331, 342, 364, 375, 397,
        408, 419, 430, 434, 441, 456, 474, 485, 496, 526, 529, 573, 584, 627, 629, 670, 683, 694,
        699, 730, 749, 760, 771, 774, 778, 782, 793, 795, 797, 804, 826, 829, 830, 841, 848, 947,
        958, 991, 1002, 1013, 1031, 1035, 1046, 1079, 1084, 1095, 1101, 1112, 1134, 1139, 1143,
        1144, 1145, 1157, 1158, 1161, 1167,
      ],
      ArrowDown: [
        22, 34, 70, 78, 188, 199, 210, 221, 243, 247, 264, 276, 298, 309, 320, 331, 353, 364, 382,
        386, 540, 551, 602, 606, 629, 639, 661, 670, 837, 841,
      ],
      Enter: [
        22, 40, 42, 63, 70, 85, 94, 97, 99, 100, 111, 117, 177, 232, 235, 247, 264, 331, 353, 372,
        382, 386, 390, 394, 410, 430, 434, 441, 526, 534, 536, 572, 602, 606, 617, 627, 629, 670,
        705, 719, 721, 726, 730, 739, 774, 778, 795, 797, 826, 829, 830, 841, 874, 877, 905, 909,
        911, 916, 920, 935, 1007, 1031, 1051, 1084, 1095, 1102, 1139, 1143, 1144, 1151,
      ],
    },
  },
  {
    level: 6,
    start: 'checkpoint',
    checkpoint: 1,
    checkpointSeed: {
      variant: 6,
      difficulty: 1,
      stageTens: 48,
      stageOnes: 54,
      progress: 54,
      completionCountdown: 250,
    },
    ending: { successor: 7, arrival: 275, display: 7 },
    finishSpawnSchedule: {
      afterFrame: 140,
      worldColumn: 92,
      actors: [
        [6, 0],
        [4, 2],
        [13, 3],
      ],
    },
    keys: {
      ArrowRight: [1, 39, 45, 77, 120, 123, 127],
      ArrowLeft: [77, 120, 123, 127],
      ArrowUp: [39, 45],
      ArrowDown: [65, 77, 93, 114, 124, 127, 143, 145],
      Enter: [31, 45, 62, 77, 93, 114, 124, 127, 134, 145, 164, 176],
    },
  },
  {
    level: 7,
    start: 'checkpoint',
    checkpoint: 1,
    checkpointSeed: {
      variant: 7,
      difficulty: 1,
      stageTens: 48,
      stageOnes: 55,
      progress: 55,
      completionCountdown: 250,
    },
    ending: { successor: 9, arrival: 619, display: 8 },
    keys: {
      ArrowRight: [1, 181, 301, 331, 361, 451, 481, 541, 571],
      ArrowUp: [1, 121, 211, 271, 331, 361, 451, 481, 541, 571],
      ArrowDown: [181, 211, 271, 301],
      Enter: [181, 211, 241, 301, 331, 361, 451, 481, 541, 571],
    },
  },
  {
    level: 8,
    start: 'checkpoint',
    checkpoint: 2,
    checkpointSeed: {
      variant: 8,
      difficulty: 2,
      stageTens: 48,
      stageOnes: 57,
      progress: 57,
      completionCountdown: 250,
    },
    ending: { successor: 10, arrival: 244, display: 10 },
    finishSpawnSchedule: {
      afterFrame: 180,
      worldColumn: 158,
      actors: [
        [18, 10],
        [1, 0],
        [19, 3],
      ],
    },
    keys: {
      ArrowRight: [1, 56, 113, 117, 121, 144, 155, 166, 174],
      ArrowLeft: [56, 67, 71, 96, 100, 113, 117, 121],
      ArrowUp: [1, 16, 67, 71, 96, 100, 111, 113, 117, 122, 144, 155, 166, 174, 188, 210],
      ArrowDown: [34, 45],
      Enter: [16, 71, 96, 100, 113, 117, 138, 155, 166, 174],
    },
  },
  {
    level: 9,
    start: 'checkpoint',
    checkpoint: 2,
    checkpointSeed: {
      variant: 9,
      difficulty: 2,
      stageTens: 48,
      stageOnes: 56,
      progress: 56,
      completionCountdown: 250,
    },
    ending: { successor: 8, arrival: 364, display: 9 },
    finishSpawnSchedule: {
      afterFrame: 180,
      worldColumn: 210,
      actors: [
        [6, 2],
        [18, 10],
        [13, 3],
      ],
    },
    keys: {
      ArrowRight: [1, 95, 139, 157, 190],
      ArrowLeft: [95, 139, 157, 190],
      ArrowDown: [161, 164, 168, 176, 180, 188],
      Enter: [
        27, 30, 36, 44, 48, 56, 63, 64, 65, 68, 72, 80, 84, 92, 98, 99, 100, 104, 108, 116, 120,
        121, 123, 128, 132, 139, 161, 164, 168, 176, 180, 188, 196, 200, 204, 212, 216, 223,
      ],
    },
  },
  {
    level: 10,
    start: 'checkpoint',
    checkpoint: 2,
    checkpointSeed: {
      variant: 10,
      difficulty: 2,
      stageTens: 49,
      stageOnes: 48,
      progress: 48,
      completionCountdown: 250,
    },
    ending: { successor: 6, arrival: 753, display: 11 },
    keys: {
      ArrowRight: [1, 111, 155, 199, 265, 309, 375, 397, 485, 529, 595, 617, 705],
      ArrowLeft: [
        111, 133, 199, 243, 309, 331, 353, 375, 419, 485, 529, 551, 573, 595, 639, 661, 683, 705,
      ],
      ArrowUp: [1, 45, 111, 177, 243, 265, 287, 419, 507, 749],
      Enter: [133, 155, 221, 265, 331, 375, 397, 419, 441, 463, 551, 595, 617, 639, 661, 705],
    },
  },
];

const entryDescriptions = {
  menu: 'input-only clear from the menu',
  checkpoint: 'input-only clear after the checkpoint seed',
};

export const endingRoutes = routes.map(({ keys, ...route }) => {
  const description = route.finishSpawnSchedule
    ? `scripted transition after the checkpoint seed, sets stage.encounter.finished to true after frame ${route.finishSpawnSchedule.afterFrame}`
    : entryDescriptions[route.start];

  return {
    ...route,
    id: `ending-${route.level}`,
    name: `${description}, enters variant ${route.ending.successor}`,
    frames: route.ending.arrival + 8,
    inputs: Object.entries(keys)
      .flatMap(([key, frames]) => frames.map((frame, index) => [frame, key, index % 2 === 0]))
      .sort((a, b) => a[0] - b[0]),
  };
});
