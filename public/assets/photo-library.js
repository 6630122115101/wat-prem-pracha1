"use strict";
const TEMPLE_PHOTOS = [
  {
    "id": "crematorium-01",
    "group": "facilities",
    "title": "ฌาปนสถานและบริเวณโดยรอบ",
    "src": "./assets/photos/crematorium-01.webp?v=3.1-photos",
    "width": 1200,
    "height": 1600
  },
  {
    "id": "crematorium-02",
    "group": "facilities",
    "title": "อาคารประกอบพิธีฌาปนกิจ",
    "src": "./assets/photos/crematorium-02.webp?v=3.1-photos",
    "width": 400,
    "height": 550
  },
  {
    "id": "flowers-01",
    "group": "flowers",
    "title": "ดอกไม้ประดับหน้าหีบโทนขาว–เขียว",
    "src": "./assets/photos/flowers-01.webp?v=3.1-photos",
    "width": 1479,
    "height": 1109
  },
  {
    "id": "flowers-02",
    "group": "flowers",
    "title": "ดอกไม้ประดับหน้าหีบและฉากสีแดง",
    "src": "./assets/photos/flowers-02.webp?v=3.1-photos",
    "width": 664,
    "height": 664
  },
  {
    "id": "flowers-03",
    "group": "flowers",
    "title": "การจัดดอกไม้หน้าหีบโทนขาว–เหลือง",
    "src": "./assets/photos/flowers-03.webp?v=3.1-photos",
    "width": 664,
    "height": 664
  },
  {
    "id": "temple-front",
    "group": "temple",
    "title": "ภาพบริเวณด้านหน้าวัด",
    "src": "./assets/photos/temple-front.webp?v=3.1-photos",
    "width": 960,
    "height": 1280
  },
  {
    "id": "temple-interior-01",
    "group": "temple",
    "title": "ภาพบรรยากาศภายในศาสนสถาน",
    "src": "./assets/photos/temple-interior-01.webp?v=3.1-photos",
    "width": 1200,
    "height": 1600
  },
  {
    "id": "temple-interior-02",
    "group": "temple",
    "title": "ภาพพระประธานและจิตรกรรมภายในอาคาร",
    "src": "./assets/photos/temple-interior-02.webp?v=3.1-photos",
    "width": 1600,
    "height": 1067
  },
  {
    "id": "temple-interior-03",
    "group": "temple",
    "title": "ภาพบริเวณที่ประดิษฐานพระพุทธรูป",
    "src": "./assets/photos/temple-interior-03.webp?v=3.1-photos",
    "width": 547,
    "height": 365
  },
  {
    "id": "wreath-01",
    "group": "wreaths",
    "title": "พวงหรีดดอกไม้โทนขาวและชมพู",
    "src": "./assets/photos/wreath-01.webp?v=3.1-photos",
    "width": 554,
    "height": 554
  },
  {
    "id": "wreath-02",
    "group": "wreaths",
    "title": "พวงหรีดดอกไม้โทนขาว–แดง",
    "src": "./assets/photos/wreath-02.webp?v=3.1-photos",
    "width": 1000,
    "height": 1250
  },
  {
    "id": "wreath-03",
    "group": "wreaths",
    "title": "พวงหรีดดอกไม้โทนอ่อน",
    "src": "./assets/photos/wreath-03.webp?v=3.1-photos",
    "width": 1200,
    "height": 1600
  },
  {
    "id": "wreath-04",
    "group": "wreaths",
    "title": "พวงหรีดดอกไม้และใบไม้สีเขียว",
    "src": "./assets/photos/wreath-04.webp?v=3.1-photos",
    "width": 800,
    "height": 800
  },
  {
    "id": "wreath-05",
    "group": "wreaths",
    "title": "พวงหรีดดอกไม้หลากสี",
    "src": "./assets/photos/wreath-05.webp?v=3.1-photos",
    "width": 1000,
    "height": 1000
  },
  {
    "id": "hall-01",
    "group": "facilities",
    "title": "อาคารสถานที่ประกอบพิธี",
    "src": "./assets/photos/hall-01.webp?v=3.1-photos",
    "width": 640,
    "height": 480
  },
  {
    "id": "hall-02",
    "group": "facilities",
    "title": "พื้นที่ศาลาแบบเปิดโล่ง",
    "src": "./assets/photos/hall-02.webp?v=3.1-photos",
    "width": 640,
    "height": 480
  },
  {
    "id": "hall-03",
    "group": "facilities",
    "title": "บริเวณอาคารและพื้นที่ด้านหน้า",
    "src": "./assets/photos/hall-03.webp?v=3.1-photos",
    "width": 640,
    "height": 480
  },
  {
    "id": "coffin-01",
    "group": "coffins",
    "title": "หีบศพโทนขาวประดับลวดลายสีทอง",
    "src": "./assets/photos/coffin-01.webp?v=3.1-photos",
    "width": 547,
    "height": 365
  },
  {
    "id": "coffin-02",
    "group": "coffins",
    "title": "รายละเอียดภายในหีบศพ",
    "src": "./assets/photos/coffin-02.webp?v=3.1-photos",
    "width": 387,
    "height": 516
  },
  {
    "id": "coffin-03",
    "group": "coffins",
    "title": "หีบศพโทนดำประดับลวดลาย",
    "src": "./assets/photos/coffin-03.webp?v=3.1-photos",
    "width": 811,
    "height": 447
  },
  {
    "id": "coffin-04",
    "group": "coffins",
    "title": "หีบศพสีขาวแบบมีฐาน",
    "src": "./assets/photos/coffin-04.webp?v=3.1-photos",
    "width": 825,
    "height": 500
  },
  {
    "id": "coffin-05",
    "group": "coffins",
    "title": "หีบศพแบบผ้าตาดย่น",
    "src": "./assets/photos/coffin-05.webp?v=3.1-photos",
    "width": 797,
    "height": 527
  },
  {
    "id": "equipment-01",
    "group": "guide",
    "title": "รายการอุปกรณ์ที่เกี่ยวข้องกับการจัดพิธี",
    "src": "./assets/photos/equipment-01.webp?v=3.1-photos",
    "width": 800,
    "height": 554
  },
  {
    "id": "ceremony-process",
    "group": "guide",
    "title": "ภาพลำดับการประกอบพิธีศพ",
    "src": "./assets/photos/ceremony-process.webp?v=3.1-photos",
    "width": 601,
    "height": 867
  }
];
