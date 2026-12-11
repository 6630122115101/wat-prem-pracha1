'use strict';
// Bundled illustrations from the user's original photo set; not verified venue photos.
const TEMPLE_ILLUSTRATIONS=[
  {
    "id": "crematorium-01",
    "group": "facilities",
    "title": "ภาพประกอบ · ฌาปนสถานและบริเวณโดยรอบ",
    "src": "./assets/photos/crematorium-01.webp?v=9.1",
    "width": 1200,
    "height": 1600,
    "illustration": true
  },
  {
    "id": "crematorium-02",
    "group": "facilities",
    "title": "ภาพประกอบ · อาคารประกอบพิธีฌาปนกิจ",
    "src": "./assets/photos/crematorium-02.webp?v=9.1",
    "width": 400,
    "height": 550,
    "illustration": true
  },
  {
    "id": "flowers-01",
    "group": "flowers",
    "title": "ภาพประกอบ · ดอกไม้ประดับหน้าหีบโทนขาว–เขียว",
    "src": "./assets/photos/flowers-01.webp?v=9.1",
    "width": 1479,
    "height": 1109,
    "illustration": true
  },
  {
    "id": "flowers-02",
    "group": "flowers",
    "title": "ภาพประกอบ · ดอกไม้ประดับหน้าหีบและฉากสีแดง",
    "src": "./assets/photos/flowers-02.webp?v=9.1",
    "width": 664,
    "height": 664,
    "illustration": true
  },
  {
    "id": "flowers-03",
    "group": "flowers",
    "title": "ภาพประกอบ · การจัดดอกไม้หน้าหีบโทนขาว–เหลือง",
    "src": "./assets/photos/flowers-03.webp?v=9.1",
    "width": 664,
    "height": 664,
    "illustration": true
  },
  {
    "id": "temple-front",
    "group": "temple",
    "title": "ภาพประกอบ · บริเวณด้านหน้าอาคารศาสนสถาน",
    "src": "./assets/photos/temple-front.webp?v=9.1",
    "width": 960,
    "height": 1280,
    "illustration": true
  },
  {
    "id": "temple-interior-01",
    "group": "temple",
    "title": "ภาพประกอบ · ภาพบรรยากาศภายในศาสนสถาน",
    "src": "./assets/photos/temple-interior-01.webp?v=9.1",
    "width": 1200,
    "height": 1600,
    "illustration": true
  },
  {
    "id": "temple-interior-02",
    "group": "temple",
    "title": "ภาพประกอบ · ภาพพระประธานและจิตรกรรมภายในอาคาร",
    "src": "./assets/photos/temple-interior-02.webp?v=9.1",
    "width": 1600,
    "height": 1067,
    "illustration": true
  },
  {
    "id": "temple-interior-03",
    "group": "temple",
    "title": "ภาพประกอบ · ภาพบริเวณที่ประดิษฐานพระพุทธรูป",
    "src": "./assets/photos/temple-interior-03.webp?v=9.1",
    "width": 547,
    "height": 365,
    "illustration": true
  },
  {
    "id": "wreath-01",
    "group": "wreaths",
    "title": "ภาพประกอบ · พวงหรีดดอกไม้โทนขาวและชมพู",
    "src": "./assets/photos/wreath-01.webp?v=9.1",
    "width": 554,
    "height": 554,
    "illustration": true
  },
  {
    "id": "wreath-02",
    "group": "wreaths",
    "title": "ภาพประกอบ · พวงหรีดดอกไม้โทนขาว–แดง",
    "src": "./assets/photos/wreath-02.webp?v=9.1",
    "width": 1000,
    "height": 1250,
    "illustration": true
  },
  {
    "id": "wreath-03",
    "group": "wreaths",
    "title": "ภาพประกอบ · พวงหรีดดอกไม้โทนอ่อน",
    "src": "./assets/photos/wreath-03.webp?v=9.1",
    "width": 1200,
    "height": 1600,
    "illustration": true
  },
  {
    "id": "wreath-04",
    "group": "wreaths",
    "title": "ภาพประกอบ · พวงหรีดดอกไม้และใบไม้สีเขียว",
    "src": "./assets/photos/wreath-04.webp?v=9.1",
    "width": 800,
    "height": 800,
    "illustration": true
  },
  {
    "id": "wreath-05",
    "group": "wreaths",
    "title": "ภาพประกอบ · พวงหรีดดอกไม้หลากสี",
    "src": "./assets/photos/wreath-05.webp?v=9.1",
    "width": 1000,
    "height": 1000,
    "illustration": true
  },
  {
    "id": "hall-01",
    "group": "facilities",
    "title": "ภาพประกอบ · อาคารสถานที่ประกอบพิธี",
    "src": "./assets/photos/hall-01.webp?v=9.1",
    "width": 640,
    "height": 480,
    "illustration": true
  },
  {
    "id": "hall-02",
    "group": "facilities",
    "title": "ภาพประกอบ · พื้นที่ศาลาแบบเปิดโล่ง",
    "src": "./assets/photos/hall-02.webp?v=9.1",
    "width": 640,
    "height": 480,
    "illustration": true
  },
  {
    "id": "hall-03",
    "group": "facilities",
    "title": "ภาพประกอบ · บริเวณอาคารและพื้นที่ด้านหน้า",
    "src": "./assets/photos/hall-03.webp?v=9.1",
    "width": 640,
    "height": 480,
    "illustration": true
  },
  {
    "id": "coffin-01",
    "group": "coffins",
    "title": "ภาพประกอบ · หีบศพโทนขาวประดับลวดลายสีทอง",
    "src": "./assets/photos/coffin-01.webp?v=9.1",
    "width": 547,
    "height": 365,
    "illustration": true
  },
  {
    "id": "coffin-02",
    "group": "coffins",
    "title": "ภาพประกอบ · รายละเอียดภายในหีบศพ",
    "src": "./assets/photos/coffin-02.webp?v=9.1",
    "width": 387,
    "height": 516,
    "illustration": true
  },
  {
    "id": "coffin-03",
    "group": "coffins",
    "title": "ภาพประกอบ · หีบศพโทนดำประดับลวดลาย",
    "src": "./assets/photos/coffin-03.webp?v=9.1",
    "width": 811,
    "height": 447,
    "illustration": true
  },
  {
    "id": "coffin-04",
    "group": "coffins",
    "title": "ภาพประกอบ · หีบศพสีขาวแบบมีฐาน",
    "src": "./assets/photos/coffin-04.webp?v=9.1",
    "width": 825,
    "height": 500,
    "illustration": true
  },
  {
    "id": "coffin-05",
    "group": "coffins",
    "title": "ภาพประกอบ · หีบศพแบบผ้าตาดย่น",
    "src": "./assets/photos/coffin-05.webp?v=9.1",
    "width": 797,
    "height": 527,
    "illustration": true
  },
  {
    "id": "equipment-01",
    "group": "guide",
    "title": "ภาพประกอบ · รายการอุปกรณ์ที่เกี่ยวข้องกับการจัดพิธี",
    "src": "./assets/photos/equipment-01.webp?v=9.1",
    "width": 800,
    "height": 554,
    "illustration": true
  },
  {
    "id": "ceremony-process",
    "group": "guide",
    "title": "ภาพประกอบ · ภาพลำดับการประกอบพิธีศพ",
    "src": "./assets/photos/ceremony-process.webp?v=9.1",
    "width": 601,
    "height": 867,
    "illustration": true
  }
];
let TEMPLE_PHOTOS=[...TEMPLE_ILLUSTRATIONS];
