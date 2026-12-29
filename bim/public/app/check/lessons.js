// The lessons whose mirror-task export this page checks (index.html): each lesson's expectations as its
// bim/lessons/<id>/expect.json has them (bim/tests/lesson-checkpage.test.mjs keeps the two the same) and its checker.
// The page and node (each lesson's check.mjs) run the same functions.
import { checkMirror, checkLesson } from "./ifccheck.js";
import { checkLessonB } from "./checks-b.js";
import { checkLessonP2aA } from "./checks-p2a-a.js";
import { checkLessonP2aB, MIRRORS_P2A_B, LESSONS_P2A_B } from "./checks-p2a-b.js";
import { checkLessonP2b, MIRRORS_P2B, LESSONS_P2B, isPdf } from "./checks-p2b.js";
export { isPdf };

export const EXPECT = {
 "02-openings-ceilings-components": {
  "lesson": "02-openings-ceilings-components",
  "note": "What the mirror task's checker asks for (bim/public/app/check/ifccheck.js, checkLesson). Lengths in cm. See 5-mirror-task.md, 'What the checker looks at'.",
  "storeys": [
   0,
   300
  ],
  "storeyTolerance": 1,
  "wallOpening": {
   "count": 1,
   "size": [
    100,
    120
   ],
   "sizeTolerance": 5
  },
  "shaft": {
   "slabs": 1,
   "covering": true
  },
  "slabs": {
   "min": 2
  },
  "ceilings": {
   "count": 1,
   "predefined": "CEILING",
   "height": 260,
   "heightTolerance": 2
  },
  "furniture": {
   "min": 2,
   "storeys": [
    0,
    300
   ]
  }
 },
 "03-roofs-attach": {
  "lesson": "03-roofs-attach",
  "note": "What the mirror task's checker asks for (bim/public/app/check/ifccheck.js, checkLesson). Lengths in cm, angles in degrees. See 5-mirror-task.md, 'What the checker looks at'.",
  "storeys": [
   0,
   300
  ],
  "storeyTolerance": 1,
  "slabs": {
   "min": 1
  },
  "roof": {
   "count": 1,
   "form": "GABLE_ROOF",
   "pitch": 30,
   "pitchTolerance": 0.5
  },
  "attachedWalls": {
   "low": 300,
   "lowCount": 2,
   "tolerance": 2,
   "highMin": 400,
   "highMax": 560,
   "highCount": 2
  }
 },
 "05-columns-edit": {
  "lesson": "05-columns-edit",
  "columnType": "L05-COL",
  "columns": 6,
  "grid": {
   "xs": [
    0,
    500,
    1000
   ],
   "ys": [
    0,
    600
   ]
  },
  "positionTolerance": 2,
  "column": {
   "width": 40,
   "depth": 40
  },
  "height": 300,
  "heightTolerance": 2,
  "turned": {
   "count": 1,
   "angle": 45,
   "tolerance": 1
  },
  "grids": [
   "1",
   "2",
   "3",
   "A",
   "B"
  ]
 },
 "06-stairs-ramps-railings": {
  "lesson": "06-stairs-ramps-railings",
  "stairs": 1,
  "risers": 17,
  "riserHeight": 17.65,
  "treadDepth": 28,
  "stairRise": 300,
  "ramps": 1,
  "rampRise": 50,
  "railingType": "L06-RAIL",
  "railings": 5,
  "railingsAtLeast": 3,
  "railingHeight": 100,
  "tolerance": 2
 },
 "07-rooms-materials": {
  "lesson": "07-rooms-materials",
  "wallType": "L07-WALL",
  "walls": 4,
  "layers": [
   2,
   19,
   2
  ],
  "layerTolerance": 0.1,
  "interiorMaterial": [
   "l07-gypsum",
   "gypsum",
   "alçı"
  ],
  "rooms": [
   {
    "number": "1",
    "names": [
     "living",
     "salon"
    ],
    "min": 33.660000000000004,
    "max": 34.61
   },
   {
    "number": "2",
    "names": [
     "kitchen",
     "mutfak"
    ],
    "min": 22.12,
    "max": 22.990000000000002
   }
  ],
  "doorType": "L07-DOOR",
  "doorMaterial": [
   "timber",
   "wood",
   "ahşap",
   "l07-wood"
  ]
 },
 "08-modify-tools": {
  "lesson": "08-modify-tools",
  "wallType": "L08-WALL",
  "storeys": [
   0,
   300
  ],
  "lowerWalls": 11,
  "upperWalls": 2,
  "tolerance": 2,
  "endTolerance": 15,
  "rectangle": {
   "w": 1000,
   "d": 600
  },
  "inner": {
   "x": 500,
   "from": 0,
   "to": 600
  },
  "offset": {
   "dist": 200,
   "from": 150,
   "to": 600
  },
  "gap": {
   "y": 0,
   "size": 2,
   "tolerance": 0.5
  },
  "split": {
   "x": 1000,
   "at": 300,
   "tolerance": 10
  },
  "mirror": {
   "columnType": "L08-MIR",
   "axis": 300,
   "half": 150,
   "turns": [
    30,
    60
   ],
   "armLength": 300,
   "armHalf": 200,
   "angleTolerance": 1
  },
  "linear": {
   "columnType": "L08-LIN",
   "count": 5,
   "spacing": 300
  },
  "radial": {
   "columnType": "L08-RAD",
   "count": 6,
   "radius": 200,
   "angleTolerance": 1
  },
  "scaled": {
   "y": 900,
   "from": 200,
   "length": 600,
   "before": 300
  },
  "pasted": {
   "xs": [
    500,
    700
   ]
  }
 }
};
// lessons 11-13: their expect.json equals the checker's MIRROR_1n (bim/tests/lesson-p2a-b-checks.test.mjs)
Object.assign(EXPECT, JSON.parse(JSON.stringify(MIRRORS_P2A_B)));
// lessons 14 and 15: their expect.json equals the checker's MIRROR_14, MIRROR_15 (bim/tests/lesson-p2b-checks.test.mjs)
Object.assign(EXPECT, JSON.parse(JSON.stringify(MIRRORS_P2B)));
const B = (id) => (text) => checkLessonB(text, EXPECT[id]);
export const LESSONS = [
  { id: "01-levels-types", n: "01", name: { tr: "Kotlar, akslar ve tipler", en: "Levels, grids and types" }, check: (text) => checkMirror(text) },
  { id: "02-openings-ceilings-components", n: "02", name: { tr: "Boşluklar, tavanlar ve bileşenler", en: "Openings, ceilings and components" }, check: (text) => checkLesson(text, EXPECT["02-openings-ceilings-components"]) },
  { id: "03-roofs-attach", n: "03", name: { tr: "Çatılar ve bağlanan duvarlar", en: "Roofs and attached walls" }, check: (text) => checkLesson(text, EXPECT["03-roofs-attach"]) },
  { id: "05-columns-edit", n: "05", name: { tr: "Kolonlar; taşı, kopyala, döndür", en: "Columns; move, copy, rotate" }, check: B("05-columns-edit") },
  { id: "06-stairs-ramps-railings", n: "06", name: { tr: "Merdivenler, rampalar, korkuluklar", en: "Stairs, ramps, railings" }, check: B("06-stairs-ramps-railings") },
  { id: "07-rooms-materials", n: "07", name: { tr: "Mahaller ve malzemeler", en: "Rooms and materials" }, check: B("07-rooms-materials") },
  { id: "08-modify-tools", n: "08", name: { tr: "Düzenleme araçları", en: "Modify tools" }, check: (text) => checkLessonP2aA(text, EXPECT["08-modify-tools"]) },
  // lessons 11-13 (checks-p2a-b.js): a schedule text file (11, 13) or an IFC file (12); accept is what the file input takes
  ...LESSONS_P2A_B.map(l => ({ ...l, check: (text) => checkLessonP2aB(text, EXPECT[l.id]) })),
  // lessons 14 and 15 (checks-p2b.js): text (a sheet list, a schedule, an IFC file) is checked at once; PDF bytes give a
  // Promise (the page awaits it)
  ...LESSONS_P2B.map(l => ({ ...l, check: (input) => checkLessonP2b(input, EXPECT[l.id]) })),
];
export const lessonById = (id) => LESSONS.find(l => l.id === id || l.n === id) || null;
