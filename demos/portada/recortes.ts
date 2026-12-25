// Máscaras dibujadas sobre explosion-pop.jpg (2000 × 1125). Las cajas dan el pivote y dejan margen al papel.
export const recortes = [
  {
    nombre: 'película', caja: [837, 24, 401, 242], salida: [-20, -16, -5],
    borde: 'M846 168 Q859 146 898 148 Q926 148 947 179 Q967 210 1000 205 Q1020 202 1040 186 L1052 196 Q1063 207 1074 216 L1064 229 Q1035 260 991 254 Q949 251 923 228 Q897 198 881 201 Q861 202 847 214 L852 192 L850 174Z M1041 161 Q1068 137 1104 128 Q1133 121 1146 93 Q1154 73 1165 49 Q1174 35 1187 30 L1196 39 L1188 42 L1212 66 L1226 60 L1230 65 Q1206 78 1193 118 Q1180 146 1148 165 Q1115 178 1083 191Z',
  },
  {
    nombre: 'cámara', caja: [716, 238, 290, 256], salida: [-52, -12, -9],
    borde: 'M728 372 Q723 369 729 351 L753 292 Q743 280 754 271 L764 270 Q771 257 784 253 Q797 237 815 248 Q842 246 864 260 L876 268 Q889 269 900 266 L933 279 L934 306 L951 320 Q961 316 979 325 Q991 328 992 341 Q1001 345 997 358 L954 468 Q951 485 932 487 Q910 488 886 476 L829 449 Q791 456 772 411 L731 383Z',
  },
  {
    nombre: 'tijeras', caja: [988, 71, 291, 333], salida: [-9, -32, 10],
    borde: 'M1059 73 Q1093 92 1109 133 L1096 141 L1081 114Z M994 127 Q1013 132 1040 157 L1161 235 Q1181 245 1193 243 Q1232 232 1257 253 Q1287 276 1261 310 Q1241 336 1210 319 Q1183 305 1164 271 L1144 262 Q1142 288 1166 309 Q1197 336 1187 365 Q1181 388 1161 397 Q1134 407 1111 378 Q1096 358 1110 323 Q1118 303 1111 252 L1008 157 Q994 144 994 127Z',
    huecos: 'M1127 320 Q1140 305 1154 339 Q1167 371 1153 374 Q1134 377 1124 354 Q1117 333 1127 320Z M1216 262 Q1227 254 1244 266 Q1260 279 1246 296 Q1234 307 1214 290 Q1201 279 1216 262Z',
  },
  {
    nombre: 'cubo', caja: [1316, 59, 224, 206], salida: [4, -30, 8],
    borde: 'M1371 64 L1460 66 Q1466 66 1470 71 L1532 125 Q1536 129 1534 142 L1498 244 L1381 256 Q1372 258 1367 250 L1321 186Z',
  },
  {
    nombre: 'pincel', caja: [1416, 48, 474, 450], salida: [35, -16, 7],
    borde: 'M1425 472 Q1430 459 1449 433 L1536 330 L1591 267 Q1597 244 1623 221 L1634 205 Q1629 183 1647 160 Q1665 141 1690 132 Q1708 122 1721 102 L1725 89 L1742 113 Q1751 113 1766 104 Q1778 97 1790 102 Q1806 108 1795 115 Q1774 112 1766 123 Q1773 133 1784 133 Q1793 133 1793 141 Q1790 149 1771 149 Q1756 151 1758 160 Q1760 174 1773 185 Q1784 197 1771 202 Q1763 203 1752 191 Q1743 180 1742 196 Q1744 204 1737 205 Q1730 204 1732 218 Q1745 267 1735 292 Q1730 309 1723 289 Q1720 276 1726 248 Q1731 218 1720 196 Q1716 180 1710 197 Q1707 212 1705 220 Q1700 232 1695 221 Q1693 210 1699 194 Q1702 182 1696 186 L1673 212 Q1666 224 1650 225 L1623 267 Q1612 284 1602 290 Q1579 323 1554 347 L1480 438 Q1450 475 1439 485 Q1422 494 1425 472Z M1750 98 Q1756 69 1768 60 Q1783 53 1772 72 Q1764 83 1750 98Z M1800 110 Q1819 84 1833 89 Q1847 96 1825 100Z M1804 171 Q1841 173 1872 205 Q1892 230 1873 229 Q1861 225 1851 206 Q1828 182 1804 171Z M1783 224 Q1798 229 1797 246 Q1794 260 1787 248Z',
  },
  {
    nombre: 'casete', caja: [1432, 272, 508, 322], salida: [34, -6, 6],
    borde: 'M1663 376 Q1658 369 1670 359 L1856 282 Q1869 276 1877 290 L1929 389 Q1935 408 1925 424 L1774 486 Q1770 506 1758 529 Q1744 553 1714 552 Q1687 551 1663 530 L1640 510 Q1616 491 1591 491 Q1562 496 1549 522 Q1534 548 1553 565 Q1563 575 1571 562 Q1580 547 1564 523 Q1551 506 1525 504 Q1489 503 1464 531 Q1454 542 1446 569 L1440 568 Q1440 540 1464 516 Q1490 489 1526 493 Q1551 493 1569 510 Q1596 475 1627 491 Q1648 498 1673 520 Q1705 547 1730 541 Q1752 537 1759 495 L1724 507 Q1710 507 1704 491Z',
  },
  {
    nombre: 'ventana', caja: [1632, 670, 310, 267], salida: [29, 30, -7],
    borde: 'M1690 696 Q1698 677 1709 676 L1917 741 Q1935 745 1933 763 L1878 914 Q1872 932 1856 930 L1654 870 Q1638 865 1639 852Z',
  },
] as const;

export const silueta = 'M1192 307 L1255 391 L1277 188 L1317 357 Q1325 300 1369 311 Q1390 313 1414 337 L1428 279 L1424 359 L1455 311 L1444 370 L1548 199 L1495 366 L1556 305 L1513 375 L1680 300 L1558 411 L1658 348 L1596 406 L1680 403 L1585 459 L1650 434 L1615 488 L1663 512 L1619 558 L1713 563 L1670 586 L1847 593 L1850 571 Q1873 552 1882 577 Q1916 588 1895 619 Q1886 638 1860 647 L1850 620 L1733 612 L1802 655 L1640 638 L1710 686 L1603 662 L1672 776 L1600 716 Q1606 801 1541 892 Q1495 949 1544 1016 L1605 1048 L1612 1125 H1084 L1053 1084 Q1050 1080 1030 1075 Q1001 1053 993 1012 L997 978 L1006 955 Q999 946 998 937 L1000 897 L991 860 Q970 848 947 831 Q941 812 956 791 L990 743 L1023 692 Q993 656 1008 624 L1040 572 L1036 551 L933 555 L1057 520 L976 498 L1033 502 L972 450 L1089 502 L985 413 L1112 474 L1010 380 L1102 428 L1011 317 L1149 415 Q1173 393 1209 411Z';
const bordeEstallido = 'M1190 307 L1255 391 L1277 188 L1317 357 Q1325 300 1369 311 Q1390 313 1414 337 L1428 279 L1424 359 L1455 311 L1444 370 L1548 199 L1495 366 L1556 305 L1513 375 L1680 300 L1558 411 L1658 348 L1596 406 L1680 403 L1585 459 L1650 434 L1615 488 Q1665 508 1638 540 Q1629 555 1619 558 L1713 563 L1670 586 L1807 605 L1640 604 L1802 655 L1640 632 L1710 686 L1597 645 L1672 776 L1533 675 Q1510 649 1489 656 L1443 656 L1406 630 L1380 659 L1347 626 L1310 657 L1273 641 L1235 698 L1259 622 L1232 617 L1264 588 L1257 549 L1207 566 L1176 585 L1153 570 L1148 550 L1123 539 L1087 575 L1064 545 L1045 556 L933 555 L1057 520 L976 498 L1033 502 L972 450 L1089 502 L985 413 L1112 474 L1010 380 L1102 428 L1011 317 L1149 415 Q1173 393 1209 411Z';

function lienzo(ancho: number, alto: number) {
  const canvas = document.createElement('canvas');
  canvas.width = ancho;
  canvas.height = alto;
  return canvas.getContext('2d')!;
}

export function separar(foto: HTMLImageElement) {
  const papel = lienzo(2000, 1125);
  papel.drawImage(foto, 0, 0);
  const mascara = lienzo(2000, 1125);
  const perfil = new Path2D(silueta);
  const bordeNube = new Path2D(bordeEstallido);
  for (const pieza of recortes) {
    const borde = new Path2D(pieza.borde);
    mascara.fill(borde);
    mascara.lineWidth = 12; // Quita también el borde JPEG antes de retocar y recomponer.
    mascara.stroke(borde);
  }
  const cajaRetoque = (x: number, y: number, w: number, h: number, copiaX: number, copiaY: number) => {
    const parche = lienzo(w, h);
    parche.drawImage(foto, copiaX, copiaY, w, h, 0, 0, w, h);
    // Mantiene el grano y los puntos del papel con un borde blando, sin levantar el fondo original.
    parche.globalCompositeOperation = 'destination-in';
    const cx = w * .5, cy = h * .5;
    parche.translate(cx, cy);
    parche.scale(cx, cy);
    const degradado = parche.createRadialGradient(0, 0, .60, 0, 0, 1);
    degradado.addColorStop(0, '#000');
    degradado.addColorStop(1, '#0000');
    parche.fillStyle = degradado;
    parche.fillRect(-1, -1, 2, 2);
    return {canvas: parche.canvas, x, y};
  };

  // Repone el papel con los mismos rayos, prolongados hasta su centro. Las zonas de trama
  // están recortadas a su propio rayo, sin introducir color ni un halo en las piezas.
  const foco = [1327, 513] as const;
  const abanico = [
    [535, 0, '#ece05b', '#937947', 0.33], [680, 0, '#f49635', '#ba5e52', 0.35],
    [741, 0, '#e74685', '#522c4c', 0.72], [971, 0, '#eade50', '#5f5544', 0.64],
    [1070, 0, '#51a8ad', '#efdb58', 0.69], [1127, 0, '#eadf51', '#a18b4e', 0.33],
    [1264, 0, '#f48c35', '#bf6046', 0.56], [1337, 0, '#eb4383', '#f2d34b', 0.73],
    [1492, 0, '#efe454', '#bd9d47', 0.45], [1575, 0, '#46a9b0', '#f4dd6f', 0.67],
    [1726, 0, '#f18c3e', '#78554a', 0.52], [1956, 0, '#ede150', '#51463e', 0.68],
    [2000, 78, '#45a5b0', '#263e47', 0.66], [2000, 220, '#66aeb2', '#fae49a', 0.31],
    [2000, 267, '#e84888', '#6e3e4d', 0.32], [2000, 457, '#eadc4b', '#6d5c41', 0.57],
    [2000, 633, '#ee9143', '#d55b55', 0.47], [2000, 723, '#e74887', '#f5dc63', 0.68],
    [2000, 824, '#52a8af', '#d64171', 0.6], [2000, 943, '#ec8b3e', '#a85b5d', 0.46],
    [2000, 1009, '#e94986', '#f2df54', 0.66], [1935, 1125, '#45a8ab', '#e8d45d', 0.6],
    [1735, 1125, '#eade4a', '#a9933b', 0.51], [1665, 1125, '#ec8f39', '#cb4579', 0.58],
    [1580, 1125, '#e8db4f', '#978b4e', 0.32], [0, 1125, '#e7de54', '#a99e43', 0.3],
    [0, 0, '#e9df57', '#a89c46', 0.4],
  ] as const;

  const relleno = lienzo(2000, 1125);
  for (let i = 0; i < abanico.length; i++) {
    const [x, y, color, punto, fuerza] = abanico[i];
    const [finX, finY] = abanico[(i + 1) % abanico.length];
    relleno.save();
    relleno.beginPath();
    relleno.moveTo(...foco);
    relleno.lineTo(x, y);
    relleno.lineTo(finX, finY);
    relleno.closePath();
    relleno.clip();
    relleno.fillStyle = color;
    relleno.fillRect(0, 0, 2000, 1125);
    relleno.translate(990, 420);
    relleno.rotate(-0.24);
    const trama = lienzo(18, 18);
    trama.fillStyle = punto;
    for (const [px, py, radio] of [[3, 4, 2], [12, 4, 1.2], [7.5, 13, 2.2], [16.5, 13, 1.5]]) {
      trama.beginPath();
      trama.arc(px, py, radio, 0, Math.PI * 2);
      trama.fill();
    }
    relleno.fillStyle = relleno.createPattern(trama.canvas, 'repeat')!;
    relleno.globalAlpha = fuerza;
    relleno.fillRect(-2200, -1800, 4400, 3600);
    relleno.restore();
  }
  // Combina la prolongación de los rayos con papel de la zona inmediata. Dentro de la nube,
  // el extremo del pincel y la cinta del casete se retocan con trama del propio estallido.
  const parches = [
    cajaRetoque(705, 321, 246, 173, 438, 325),
    cajaRetoque(718, 209, 198, 147, 501, 236),
    cajaRetoque(1400, 423, 93, 82, 1328, 444),
    cajaRetoque(1433, 493, 138, 76, 1305, 460),
    cajaRetoque(1510, 533, 91, 60, 1491, 586),
  ];
  relleno.save();
  relleno.clip(new Path2D('M0 0 L563 0 991 437 1075 572 1080 1125 H0Z'));
  for (const {canvas, x, y} of parches.slice(0, 2)) relleno.drawImage(canvas, x, y);
  relleno.restore();
  const nubeLimpia = lienzo(2000, 1125);
  nubeLimpia.fillStyle = '#eee9d1';
  nubeLimpia.fill(bordeNube);
  nubeLimpia.save();
  nubeLimpia.clip(bordeNube);
  for (const {canvas, x, y} of parches.slice(2)) nubeLimpia.drawImage(canvas, x, y);
  nubeLimpia.restore();

  const reparacion = lienzo(2000, 1125);
  reparacion.drawImage(mascara.canvas, 0, 0);
  reparacion.globalCompositeOperation = 'source-in';
  reparacion.drawImage(relleno.canvas, 0, 0);
  reparacion.globalCompositeOperation = 'source-over';
  const nubeRetocada = lienzo(2000, 1125);
  nubeRetocada.drawImage(mascara.canvas, 0, 0);
  nubeRetocada.globalCompositeOperation = 'source-in';
  nubeRetocada.drawImage(nubeLimpia.canvas, 0, 0);
  reparacion.drawImage(nubeRetocada.canvas, 0, 0);
  papel.drawImage(reparacion.canvas, 0, 0);

  // Una sola silueta de la cabeza; los rayos de Motion Canvas se dibujan por debajo.
  const rayos = lienzo(2000, 1125);
  rayos.drawImage(papel.canvas, 0, 0);
  rayos.globalCompositeOperation = 'destination-out';
  rayos.fill(perfil);
  rayos.globalCompositeOperation = 'destination-over';
  rayos.drawImage(relleno.canvas, 0, 0);
  const cabeza = lienzo(2000, 1125);
  cabeza.fill(perfil);
  cabeza.globalCompositeOperation = 'source-in';
  cabeza.drawImage(papel.canvas, 0, 0);

  const nube = lienzo(924, 605);
  nube.translate(-901, -180);
  nube.fill(bordeNube);
  nube.globalCompositeOperation = 'source-in';
  nube.drawImage(cabeza.canvas, 0, 0);
  const piezas = recortes.map(({caja: [x, y, w, h], borde, ...pieza}) => {
    const ctx = lienzo(w, h);
    ctx.translate(-x, -y);
    const contorno = new Path2D(borde);
    ctx.fill(contorno);
    if ('huecos' in pieza) {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fill(new Path2D(pieza.huecos));
    }
    ctx.globalCompositeOperation = 'source-in';
    ctx.drawImage(foto, 0, 0);
    ctx.globalCompositeOperation = 'destination-over';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#f0ead2';
    ctx.lineWidth = 5;
    ctx.stroke(contorno);
    return {...pieza, caja: [x, y, w, h] as const, src: ctx.canvas.toDataURL()};
  });
  return {
    fondo: rayos.canvas.toDataURL(),
    cabeza: cabeza.canvas.toDataURL(),
    nube: nube.canvas.toDataURL(),
    piezas,
  };
}
