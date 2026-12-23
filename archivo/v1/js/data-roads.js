/* =========================================================================
   Red de carreteras simplificada de Islandia (nodos + tramos)
   Sirve para estimar distancias y tiempos realistas sin conexión:
   evita "atajos" imposibles en línea recta a través de glaciares,
   fiordos o las Tierras Altas. La ruta exacta del mapa se pide a OSRM.
   ========================================================================= */
(function (g) {
  g.ROAD_NODES = {
    // Reykjanes y capital
    kef: [63.985, -22.605], rnb: [63.995, -22.540], vog: [63.965, -22.400], blj: [63.880, -22.445],
    grv: [63.845, -22.435], mid: [63.868, -22.672], rnv: [63.825, -22.680], hfj: [64.065, -21.960],
    kle: [63.960, -21.985], kry: [63.890, -22.060], thl: [63.855, -21.380], rvk: [64.140, -21.900],
    mos: [64.168, -21.695], kja: [64.230, -21.770], hvt: [64.380, -21.900], hel: [64.040, -21.420],
    hve: [64.000, -21.190],
    // Círculo Dorado
    sel: [63.935, -21.000], ljo: [64.110, -21.010], thv: [64.258, -21.110], ker: [64.040, -20.885],
    lau: [64.215, -20.730], rks: [64.170, -20.450], gey: [64.310, -20.300], gul: [64.325, -20.125],
    flu: [64.135, -20.310], thj: [64.110, -19.860], lvm: [64.030, -20.170], hai: [64.205, -19.690],
    // Costa sur
    r30: [63.925, -20.700], hla: [63.835, -20.400], hvo: [63.750, -20.225], lan: [63.535, -20.120],
    slj: [63.620, -19.990], thm: [63.685, -19.520], sko: [63.530, -19.505], sol: [63.500, -19.360],
    vik: [63.420, -19.005], mys: [63.470, -18.600], eld: [63.690, -18.330], kla: [63.790, -18.050],
    fos: [63.840, -17.880], lom: [63.960, -17.480], ske: [63.985, -17.150], skf: [64.005, -16.930],
    hof: [63.910, -16.690], kvi: [63.950, -16.440], fja: [64.010, -16.370], jok: [64.045, -16.185],
    hal: [64.115, -16.010], smy: [64.210, -15.720], hfb: [64.280, -15.270], hfn: [64.253, -15.210],
    alm: [64.290, -15.000], lml: [63.990, -19.060],
    // Este
    lon: [64.410, -14.700], dju: [64.660, -14.285], brd: [64.790, -14.020], fas: [64.930, -14.010],
    rey: [65.030, -14.220], egs: [65.265, -14.395], sey: [65.260, -14.010], jkd: [65.330, -15.150],
    stu: [65.160, -15.310],
    // Norte
    mod: [65.370, -15.880], gri: [65.640, -16.120], d62: [65.645, -16.580], det: [65.810, -16.400],
    myv: [65.640, -16.910], god: [65.685, -17.550], hus: [66.045, -17.340], aku: [65.683, -18.090],
    oxn: [65.500, -18.700], var: [65.550, -19.450], blo: [65.660, -20.280], bru: [65.100, -21.030],
    // Oeste y Snæfellsnes
    bor: [64.540, -21.920], rkh: [64.665, -21.290], hsf: [64.700, -20.870], veg: [64.800, -22.800],
    bud: [64.820, -23.380], arn: [64.770, -23.620], s74: [64.750, -23.840], hsd: [64.910, -23.870],
    ola: [64.893, -23.705], gru: [64.925, -23.260], sty: [65.070, -22.730]
  };

  g.ROAD_EDGES = [
    // Reykjanes
    ['kef', 'rnb'], ['rnb', 'vog'], ['vog', 'blj'], ['blj', 'grv'], ['rnb', 'mid'], ['mid', 'rnv'], ['rnv', 'grv'],
    ['vog', 'hfj'], ['hfj', 'rvk'], ['hfj', 'kle'], ['kle', 'kry'], ['kry', 'grv'], ['kry', 'thl'],
    // Capital y hacia el este
    ['rvk', 'mos'], ['rvk', 'hel'], ['hel', 'hve'], ['hel', 'thl'], ['thl', 'hve'], ['hve', 'sel'],
    ['mos', 'kja'], ['kja', 'hvt'], ['hvt', 'bor'],
    // Círculo Dorado
    ['mos', 'thv'], ['sel', 'ljo'], ['ljo', 'thv'], ['thv', 'lau'], ['lau', 'gey'], ['sel', 'ker'], ['ker', 'rks'],
    ['rks', 'gey'], ['rks', 'flu'], ['gey', 'gul'], ['flu', 'r30'], ['flu', 'thj'], ['thj', 'lvm'], ['thj', 'hai'],
    ['lau', 'rks'],
    // Costa sur
    ['sel', 'r30'], ['r30', 'hla'], ['hla', 'lvm'], ['lvm', 'lml'], ['hla', 'hvo'], ['hvo', 'lan'], ['hvo', 'slj'],
    ['slj', 'thm'], ['slj', 'sko'], ['sko', 'sol'], ['sol', 'vik'], ['vik', 'mys'], ['mys', 'eld'], ['eld', 'kla'],
    ['kla', 'fos'], ['fos', 'lom'], ['lom', 'ske'], ['ske', 'skf'], ['skf', 'hof'], ['hof', 'kvi'], ['kvi', 'fja'],
    ['fja', 'jok'], ['jok', 'hal'], ['hal', 'smy'], ['smy', 'hfb'], ['hfb', 'hfn'], ['hfb', 'alm'],
    // Este
    ['alm', 'lon'], ['lon', 'dju'], ['dju', 'brd'], ['brd', 'fas'], ['fas', 'rey'], ['rey', 'egs'], ['egs', 'sey'],
    ['egs', 'jkd'], ['jkd', 'stu'], ['jkd', 'mod'],
    // Norte
    ['mod', 'gri'], ['gri', 'd62'], ['d62', 'det'], ['d62', 'myv'], ['myv', 'god'], ['myv', 'hus'], ['god', 'hus'],
    ['god', 'aku'], ['aku', 'oxn'], ['oxn', 'var'], ['var', 'blo'], ['blo', 'bru'], ['bru', 'bor'],
    // Oeste
    ['bor', 'rkh'], ['rkh', 'hsf'], ['bor', 'veg'], ['veg', 'bud'], ['bud', 'arn'], ['arn', 's74'], ['s74', 'hsd'],
    ['hsd', 'ola'], ['ola', 'gru'], ['gru', 'sty'], ['sty', 'veg']
  ];
})(typeof window !== 'undefined' ? window : globalThis);
