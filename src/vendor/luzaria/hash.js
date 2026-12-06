// Hash determinístico usado pelos tiles (mesmo do motor do Luzaria).
(function () {
  function hash(x, y, s = 0) {
    let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0;
    h = (h ^ (h >>> 13)) * 1274126177; h = h ^ (h >>> 16);
    return (h >>> 0) / 4294967296;
  }
  window.hash = hash;
})();
