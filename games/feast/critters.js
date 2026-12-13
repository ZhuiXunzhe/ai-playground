const treats = ['星糖', '莓果', '烤肠', '章鱼', '青瓜', '冰团'],
  tastes = ['香甜', '麻辣', '冰爽'],
  paint = ['#fec65a', '#fb8076', '#71dcd2'];
const guests = [
  ['团子王', '#ffbc50', '#f88648', '最喜欢挂在签尖的星糖。', '头顶两颗牛奶角，总把多出来的糖分给路灯。'],
  ['莓莓兔', '#ff88ab', '#d2538c', '出摊第一颗草莓，永远留给它。', '能用长耳朵听见三条街外的叫卖声。'],
  ['泡泡龙', '#6fe4bd', '#3895b5', '青瓜的脆响是它的夏夜。', '打嗝时会冒出一串会唱歌的泡泡。'],
  ['乌云仔', '#7578c3', '#3b488f', '喜欢烤肠，越焦越好。', '担任晴雨预报员，每逢周末就放晴。'],
  ['芝士猫', '#ffcb6f', '#f3914c', '爱捏软软的章鱼丸。', '用尾巴钓起一整条银河的小猫。'],
  ['雪松灵', '#c1b3fa', '#8379ce', '会把冰团藏进围巾。', '北方来的小精灵，正在寻找失散的雪花。'],
  ['火山酱', '#ff765e', '#be3554', '涮辣酱才算吃过夜宵。', '一打喷嚏就能点亮灯笼。'],
  ['月亮精', '#fff5c3', '#ebb374', '吃了星糖会发光。', '只在满月那晚走下屋顶，给朋友带来好梦。'],
  ['绣球王', '#90d2fa', '#559ad8', '最后一口留给冰团。', '带着夜市各家的印章来换一碗冰。'],
];
function food(id, x, y, r, a = 0) {
  local(x, y, r / 30, a);
  if (id === 0) {
    star(0, 1, 30, '#ed873a', 5, 0, ink, 3);
    star(0, -2, 27, grad(-24, 47, '#fff58b', '#ffbd21'), 5, 0, ink, 2.3);
    line(-19, -8, -12, -9, '#ffffffc3', 3.7);
    star(8, 6, 4.4, '#fffdda');
  } else if (id === 1) {
    path(
      'M0 -20C-35 -30 -31 3 -8 23Q0 31 8 23C30 4 33 -30 0 -20Z',
      grad(-20, 44, '#ff9383', '#f83c57', '#be2c5a'),
      ink,
      2.8,
    );
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++) ell(i * (14 - j * 3), j * 9 + 2, 1.35, 2.6, cream);
    path(
      'M0 -20Q-8 -30 -24 -24L-12 -20L-17 -13L-4 -17L0 -10L7 -17L21 -14L16 -21L25 -25Q12 -28 4 -23L5 -29L-2 -29Z',
      '#93dc72',
      ink,
      2.3,
    );
    ell(-16, -5, 3, 6, '#fff9dbab', null, 0, 0.45);
  } else if (id === 2) {
    box(-30, -14, 60, 31, 16, grad(-14, 31, '#ffaf50', '#f4653a', '#b3313e'), ink, 2.6);
    for (let i = 0; i < 3; i++) {
      let u = i * 12 - 16;
      line(u, -8, u + 7, 4, '#a82d3d', 4);
      line(u + 1, -7, u + 7, 1, '#ffb461', 1.6);
    }
    line(-20, -8, -17, -9, cream, 2.6);
  } else if (id === 3) {
    for (let j = -1; j <= 1; j++) disk(j * 13, 14, 8, '#ff8c70', ink, 2.6);
    ell(0, -4, 22, 21, grad(-25, 39, '#ffcca3', '#ff6855'), ink, 2.6);
    for (let j of [-1, 1]) ell(j * 10, -4, 2.6, 3.8, ink);
    ell(0, 4, 5, 4, '#ffe2b4', ink, 2.1);
    disk(0, 4, 1.8, ink);
    path('M-21 -12Q-18 -25 0 -25T21 -12Q16 -15 15 -9T7 -14Q-4 -19 -12 -11T-21 -12', '#974134', ink, 1.5);
    for (let i = 0; i < 5; i++)
      line(
        -14 + i * 7,
        -19 + sin(i * 5) * 2,
        -12 + i * 7,
        -16 + sin(i * 5) * 2,
        i % 2 ? '#8fe067' : cream,
        2.5,
      );
  } else if (id === 4) {
    ell(0, 3, 25, 22, '#289480', ink, 2.8);
    ell(0, -3, 25, 21, '#84d85a', ink, 2.5);
    ell(0, -3, 19, 16, '#d8f897');
    for (let i = 0; i < 3; i++)
      for (let k = 0; k < 3; k++) {
        let u = (i * tau) / 3 + (k - 1) * 0.48;
        ell(cos(u) * 10, -3 + sin(u) * 9, 3.3, 1.53, '#86c65b', null, 0, u);
      }
  } else {
    path(
      'M-25 4Q-21 -21 -5 -21C2 -31 21 -17 20 -8Q35 3 20 16Q2 25 -20 15Q-30 12 -25 4Z',
      grad(-24, 50, '#eafaff', '#9be9ff', '#7c9eef'),
      ink,
      2.8,
    );
    path('M-21 -4Q-9 -25 11 -16Q18 -14 19 -9Q9 -11 2 -4T-21 -4', '#ffffffab');
    for (let i = 0; i < 3; i++) {
      let a = (i * PI) / 3;
      line(10 * cos(a), 2 + 10 * sin(a), -10 * cos(a), 2 - 10 * sin(a), '#588ad4', 2.3);
    }
    star(16, 9, 6, cream);
  }
  end();
}
function face(id, x, y, r, mood = 'base', a = 0, t = clock, showPaws = true) {
  let [, light, dark] = guests[id],
    happy = mood === 'yum',
    boo = mood === 'oops',
    spicy = mood === 'heat';
  local(x, y, r / 100, a);
  let k = sin(t * 3.5 + id);
  c.scale(1 + 0.019 * k, 1 - 0.036 * k);
  if ([2, 8].includes(id)) {
    for (let i = -2; i <= 2; i++) {
      local(0, 0, 1, i * 0.4);
      path('M-15 -76Q-24 -130 0 -132Q20 -130 16 -75Z', id === 2 ? '#ffb867' : '#486ab3', ink, 4);
      end();
    }
  }
  for (let side of [-1, 1]) {
    local(0, 0);
    c.scale(side, 1);
    if (id === 1 || id === 5) {
      ell(52, -99, 26, 55, light, ink, 4, 0.28 + 0.09 * sin(t * 3));
      ell(52, -101, 12, 40, id === 1 ? '#ec577e' : '#fa90bf', null, 0, 0.26);
    } else if (id === 4) {
      path('M12 -69Q78 -145 86 -119L91 -21Z', light, ink, 4);
      path('M39 -67L74 -105L82 -46Z', '#fa8277');
    } else if (![3, 7].includes(id)) {
      path(
        'M29 -73Q56 -92 62 -119Q66 -130 72 -117Q92 -76 77 -45Z',
        grad(-120, 71, '#fff8d1', '#ffd585'),
        ink,
        4,
      );
      line(57, -99, 77, -92, '#cf8d46', 2.8);
      line(50, -90, 78, -81, '#cf8d46', 2.8);
    }
    end();
  }
  path(
    'M-99 -5C-99 -58 -63 -93 0 -93S99 -58 99 -5Q107 66 83 88Q61 112 0 108Q-59 113 -85 86Q-105 67 -99 -5Z',
    grad(-101, 197, light, light, dark),
    ink,
    4.4,
  );
  if (id === 3 || id === 7) {
    for (let j = 0; j < 5; j++) {
      ell(-73 + j * 35, -43 - 35 * sin(j * 0.79), 31, 32, light, ink, 3.6);
    }
    ell(0, -32, 93, 62, light);
  }
  if (id === 2 || id === 4 || id === 8)
    for (let i of [-1, 0, 1]) ell(i * 22, -67 + abs(i) * 4, 5, 12, dark, null, 0, 0.31 * i);
  if (id === 0 || id === 6) {
    path(
      'M-20 -79Q-44 -98 -32 -102Q-14 -103 -6 -95Q1 -119 14 -111Q18 -104 10 -94Q36 -106 39 -98Q39 -90 16 -80',
      '#e56a41',
      ink,
      3.3,
    );
  }
  if (id === 7) star(0, -69, 18, gold, 5, -0.07, ink, 2);
  if (id === 8) {
    path('M-29 -84L-39 -121L-12 -109L1 -141L16 -111L37 -122L30 -84Z', gold, ink, 4);
    disk(1, -105, 8, rose, ink, 2);
  }
  ell(0, 42, 78, 57, '#fff3c5a9');
  for (let i of [-1, 1]) {
    local(0, 0);
    c.scale(i, 1);
    ell(57, 5, 16, 10, '#fc6c7e9f');
    for (let j = 0; j < 3; j++) line(49 + j * 7, 2, 46 + j * 7, 8, '#fb567556', 2.2);
    if (happy || spicy) {
      path('M21 -11Q33 -29 48 -11', null, ink, 6);
    } else if (boo) {
      line(23, -9, 42, -19, ink, 5.5);
      line(25, -11, 41, -4, ink, 5.5);
      ell(38, 1, 4, 8, '#a2edff');
    } else if (mood === 'love') {
      heart(34, -14, 15, '#f73157');
    } else {
      let shut = sin(t * 1.8 + id) > 0.993;
      ell(34, -15, 11, shut ? 2 : 15, ink);
      if (!shut) {
        disk(30, -20, 4.3, cream);
        disk(37, -10, 2.55, '#947cba');
      }
    }
    for (let k = 0; k < 2; k++) ell(72 - k * 10, -39 - k * 6, 4, 3, '#fffbd48c');
    if (id === 4) {
      line(84, 7, 108, 3, ink, 3.5);
      line(83, 15, 106, 21, ink, 3.5);
    }
    end();
  }
  if (boo) path('M-14 16Q0 -1 14 16', null, ink, 4.5);
  else if (mood === 'cold') {
    box(-17, 5, 34, 14, 7, '#e8fbff', ink, 2.8);
    for (let j = -1; j <= 1; j++) line(8 * j, 5, 8 * j, 19, ink, 1.8);
    line(-17, 12, 17, 12, ink, 2);
  } else if (spicy || happy || mood === 'love') {
    path('M-20 1Q0 7 20 1Q19 28 0 28Q-19 28 -20 1Z', ink, ink, 3);
    ell(0, 20, 11, 6, '#ff8188');
    path('M-17 4L-7 5L-11 13Z', cream);
  } else {
    path('M-18 0Q-9 12 0 1Q9 12 18 0', null, ink, 4);
  }
  if (id === 0 || id === 5 || id === 8) {
    box(-88, 58, 176, 27, 13, '#e74d54', ink, 3.8);
    for (let i = -2; i <= 2; i++) line(i * 31 - 5, 63, i * 31 + 4, 80, '#ffab5e', 6);
  }
  if (showPaws)
    for (let i of [-1, 1]) {
      let v = happy ? 28 : 68 + k * 2;
      ell(i * 76, v, 24, 19, light, ink, 3.8, i * 0.5);
      ell(i * 76, v + 4, 8, 6, '#ed6b769c');
    }
  if (mood === 'heat') {
    for (let i of [-1, 1]) {
      local(i * 88, -29, 1, 0.16 * i);
      path('M0 0Q-17 -9 -7 -28L-2 -19L1 -41Q23 -13 0 0Z', '#ff683b', ink, 2.7);
      ell(0, -13, 5, 8, gold);
      end();
    }
  }
  if (mood === 'cold') for (let i of [-1, 1]) star(i * 86, -36, 14, '#cbfaff', 6, t * 0.6, ink, 2);
  if (mood === 'love') for (let i of [-1, 1]) heart(i * 84, -49 + 8 * sin(t * 4), 12);
  if (happy) for (let i of [-1, 1]) star(i * 92, -38 + 9 * sin(t * 6), 17, '#fff38b', 4, 0.1, ink, 2);
  end();
}
function plate(x, y, r, pile, t = clock) {
  local(x, y, r / 110);
  ell(0, 31, 111, 17, '#56224265');
  ell(0, 22, 104, 20, '#639bbd', ink, 3);
  ell(0, 16, 108, 22, cream, ink, 3);
  ell(0, 15, 93, 15, null, '#498ab1', 3);
  for (let i = 0; i < pile.length; i++) {
    let a = (i - (pile.length - 1) / 2) * 0.45;
    local(0, 16, 1, a);
    line(0, 0, 0, -139, ink, 8);
    line(0, 0, 0, -136, '#ffc477', 4);
    pile[i].forEach((v, k) => food(v, 0, -25 - k * 36, 26, -0.09 * k));
    end();
  }
  end();
}
function group(x, y, r, t = clock, framed = false) {
  local(x, y, r);
  face(1, framed ? -143 : -117, -18, framed ? 93 : 74, 'base', -0.15, t);
  face(2, framed ? 143 : 117, -15, framed ? 94 : 73, 'yum', 0.19, t);
  face(0, 0, -32, 101, 'love', 0.035 * sin(t * 3), t, framed);
  counter(-310, 40, 620, 210);
  if (!wide && !framed) {
    box(-310, 134, 620, 410, 0, grad(134, 270, '#72213b00', '#321637fe', '#1f1b42'));
    for (let j = 0; j < 18; j++) {
      let u = ((j * 73) % 390) - 195,
        v = 180 + ((j * 23 + 160 - ((t * 3) % 160)) % 160);
      star(u, v, 1 + (j % 4), '#ffcc8266');
    }
  }
  for (let i of [-1, 1]) {
    ell(i * 67, 45, 25, 16, '#ffbf61', ink, 3);
    ell(i * 67, 48, 10, 4, '#f58b679d');
  }
  plate(
    -137,
    111,
    75,
    [
      [2, 3],
      [5, 4, 5],
      [0, 1],
    ],
    t,
  );
  plate(
    137,
    111,
    75,
    [
      [1, 1],
      [5, 0, 1],
      [2, 3],
    ],
    t,
  );
  plate(
    0,
    120,
    90,
    [
      [1, 1],
      [2, 3, 2],
      [4, 5],
    ],
    t,
  );
  for (let i of [-1, 1]) star(i * 123, 16, 11, '#fffaa9', 4, t * 0.14);
  end();
}
