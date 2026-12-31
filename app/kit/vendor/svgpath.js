var A = (t, i) => () => (i || t((i = { exports: {} }).exports, i), i.exports);

// ../quality12/node_modules/svgpath/lib/path_parse.js
var V = A((wt, U) => {
  "use strict";
  var X = { a: 7, c: 6, h: 1, l: 2, m: 2, r: 4, q: 4, s: 4, t: 2, v: 1, z: 0 };
  var $ = [
    5760,
    6158,
    8192,
    8193,
    8194,
    8195,
    8196,
    8197,
    8198,
    8199,
    8200,
    8201,
    8202,
    8239,
    8287,
    12288,
    65279
  ];
  function tt(t) {
    return t === 10 || t === 13 || t === 8232 || t === 8233 || // Line terminators
    // White spaces
    t === 32 || t === 9 || t === 11 || t === 12 || t === 160 || t >= 5760 && $.indexOf(t) >= 0;
  }
  function et(t) {
    switch (t | 32) {
      case 109:
      case 122:
      case 108:
      case 104:
      case 118:
      case 99:
      case 115:
      case 113:
      case 116:
      case 97:
      case 114:
        return true;
    }
    return false;
  }
  function rt(t) {
    return (t | 32) === 97;
  }
  function S(t) {
    return t >= 48 && t <= 57;
  }
  function at(t) {
    return t >= 48 && t <= 57 || /* 0..9 */
    t === 43 || /* + */
    t === 45 || /* - */
    t === 46;
  }
  function it(t) {
    this.index = 0;
    this.path = t;
    this.max = t.length;
    this.result = [];
    this.param = 0;
    this.err = "";
    this.segmentStart = 0;
    this.data = [];
  }
  function Y(t) {
    while (t.index < t.max && tt(t.path.charCodeAt(t.index))) {
      t.index++;
    }
  }
  function nt(t) {
    var i = t.path.charCodeAt(t.index);
    if (i === 48) {
      t.param = 0;
      t.index++;
      return;
    }
    if (i === 49) {
      t.param = 1;
      t.index++;
      return;
    }
    t.err = "SvgPath: arc flag can be 0 or 1 only (at pos " + t.index + ")";
  }
  function ht(t) {
    var i = t.index, r = i, e = t.max, n = false, h = false, a = false, u = false, s;
    if (r >= e) {
      t.err = "SvgPath: missed param (at pos " + r + ")";
      return;
    }
    s = t.path.charCodeAt(r);
    if (s === 43 || s === 45) {
      r++;
      s = r < e ? t.path.charCodeAt(r) : 0;
    }
    if (!S(s) && s !== 46) {
      t.err = "SvgPath: param should start with 0..9 or `.` (at pos " + r + ")";
      return;
    }
    if (s !== 46) {
      n = s === 48;
      r++;
      s = r < e ? t.path.charCodeAt(r) : 0;
      if (n && r < e) {
        if (s && S(s)) {
          t.err = "SvgPath: numbers started with `0` such as `09` are illegal (at pos " + i + ")";
          return;
        }
      }
      while (r < e && S(t.path.charCodeAt(r))) {
        r++;
        h = true;
      }
      s = r < e ? t.path.charCodeAt(r) : 0;
    }
    if (s === 46) {
      u = true;
      r++;
      while (S(t.path.charCodeAt(r))) {
        r++;
        a = true;
      }
      s = r < e ? t.path.charCodeAt(r) : 0;
    }
    if (s === 101 || s === 69) {
      if (u && !h && !a) {
        t.err = "SvgPath: invalid float exponent (at pos " + r + ")";
        return;
      }
      r++;
      s = r < e ? t.path.charCodeAt(r) : 0;
      if (s === 43 || s === 45) {
        r++;
      }
      if (r < e && S(t.path.charCodeAt(r))) {
        while (r < e && S(t.path.charCodeAt(r))) {
          r++;
        }
      } else {
        t.err = "SvgPath: invalid float exponent (at pos " + r + ")";
        return;
      }
    }
    t.index = r;
    t.param = parseFloat(t.path.slice(i, r)) + 0;
  }
  function R(t) {
    var i, r;
    i = t.path[t.segmentStart];
    r = i.toLowerCase();
    var e = t.data;
    if (r === "m" && e.length > 2) {
      t.result.push([i, e[0], e[1]]);
      e = e.slice(2);
      r = "l";
      i = i === "m" ? "l" : "L";
    }
    if (r === "r") {
      t.result.push([i].concat(e));
    } else {
      while (e.length >= X[r]) {
        t.result.push([i].concat(e.splice(0, X[r])));
        if (!X[r]) {
          break;
        }
      }
    }
  }
  function ut(t) {
    var i = t.max, r, e, n, h, a;
    t.segmentStart = t.index;
    r = t.path.charCodeAt(t.index);
    e = rt(r);
    if (!et(r)) {
      t.err = "SvgPath: bad command " + t.path[t.index] + " (at pos " + t.index + ")";
      return;
    }
    h = X[t.path[t.index].toLowerCase()];
    t.index++;
    Y(t);
    t.data = [];
    if (!h) {
      R(t);
      return;
    }
    n = false;
    for (; ; ) {
      for (a = h; a > 0; a--) {
        if (e && (a === 3 || a === 4)) nt(t);
        else ht(t);
        if (t.err.length) {
          R(t);
          return;
        }
        t.data.push(t.param);
        Y(t);
        n = false;
        if (t.index < i && t.path.charCodeAt(t.index) === 44) {
          t.index++;
          Y(t);
          n = true;
        }
      }
      if (n) {
        continue;
      }
      if (t.index >= t.max) {
        break;
      }
      if (!at(t.path.charCodeAt(t.index))) {
        break;
      }
    }
    R(t);
  }
  U.exports = function t(i) {
    var r = new it(i);
    var e = r.max;
    Y(r);
    while (r.index < e && !r.err.length) {
      ut(r);
    }
    if (r.result.length) {
      if ("mM".indexOf(r.result[0][0]) < 0) {
        r.err = "SvgPath: string should start with `M` or `m`";
        r.result = [];
      } else {
        r.result[0][0] = "M";
      }
    }
    return {
      err: r.err,
      segments: r.result
    };
  };
});

// ../quality12/node_modules/svgpath/lib/matrix.js
var z = A((kt, B) => {
  "use strict";
  function st(t, i) {
    return [
      t[0] * i[0] + t[2] * i[1],
      t[1] * i[0] + t[3] * i[1],
      t[0] * i[2] + t[2] * i[3],
      t[1] * i[2] + t[3] * i[3],
      t[0] * i[4] + t[2] * i[5] + t[4],
      t[1] * i[4] + t[3] * i[5] + t[5]
    ];
  }
  function x() {
    if (!(this instanceof x)) {
      return new x();
    }
    this.queue = [];
    this.cache = null;
  }
  x.prototype.matrix = function(t) {
    if (t[0] === 1 && t[1] === 0 && t[2] === 0 && t[3] === 1 && t[4] === 0 && t[5] === 0) {
      return this;
    }
    this.cache = null;
    this.queue.push(t);
    return this;
  };
  x.prototype.translate = function(t, i) {
    if (t !== 0 || i !== 0) {
      this.cache = null;
      this.queue.push([1, 0, 0, 1, t, i]);
    }
    return this;
  };
  x.prototype.scale = function(t, i) {
    if (t !== 1 || i !== 1) {
      this.cache = null;
      this.queue.push([t, 0, 0, i, 0, 0]);
    }
    return this;
  };
  x.prototype.rotate = function(t, i, r) {
    var e, n, h;
    if (t !== 0) {
      this.translate(i, r);
      e = t * Math.PI / 180;
      n = Math.cos(e);
      h = Math.sin(e);
      this.queue.push([n, h, -h, n, 0, 0]);
      this.cache = null;
      this.translate(-i, -r);
    }
    return this;
  };
  x.prototype.skewX = function(t) {
    if (t !== 0) {
      this.cache = null;
      this.queue.push([1, 0, Math.tan(t * Math.PI / 180), 1, 0, 0]);
    }
    return this;
  };
  x.prototype.skewY = function(t) {
    if (t !== 0) {
      this.cache = null;
      this.queue.push([1, Math.tan(t * Math.PI / 180), 0, 1, 0, 0]);
    }
    return this;
  };
  x.prototype.toArray = function() {
    if (this.cache) {
      return this.cache;
    }
    if (!this.queue.length) {
      this.cache = [1, 0, 0, 1, 0, 0];
      return this.cache;
    }
    this.cache = this.queue[0];
    if (this.queue.length === 1) {
      return this.cache;
    }
    for (var t = 1; t < this.queue.length; t++) {
      this.cache = st(this.cache, this.queue[t]);
    }
    return this.cache;
  };
  x.prototype.calc = function(t, i, r) {
    var e;
    if (!this.queue.length) {
      return [t, i];
    }
    if (!this.cache) {
      this.cache = this.toArray();
    }
    e = this.cache;
    return [
      t * e[0] + i * e[2] + (r ? 0 : e[4]),
      t * e[1] + i * e[3] + (r ? 0 : e[5])
    ];
  };
  B.exports = x;
});

// ../quality12/node_modules/svgpath/lib/transform_parse.js
var T = A((Ct, H) => {
  "use strict";
  var ot = z();
  var ct = {
    matrix: true,
    scale: true,
    rotate: true,
    translate: true,
    skewX: true,
    skewY: true
  };
  var ft = /\s*(matrix|translate|scale|rotate|skewX|skewY)\s*\(\s*(.+?)\s*\)[\s,]*/;
  var lt = /[\s,]+/;
  H.exports = function t(i) {
    var r = new ot();
    var e, n;
    i.split(ft).forEach(function(h) {
      if (!h.length) {
        return;
      }
      if (typeof ct[h] !== "undefined") {
        e = h;
        return;
      }
      n = h.split(lt).map(function(a) {
        return +a || 0;
      });
      switch (e) {
        case "matrix":
          if (n.length === 6) {
            r.matrix(n);
          }
          return;
        case "scale":
          if (n.length === 1) {
            r.scale(n[0], n[0]);
          } else if (n.length === 2) {
            r.scale(n[0], n[1]);
          }
          return;
        case "rotate":
          if (n.length === 1) {
            r.rotate(n[0], 0, 0);
          } else if (n.length === 3) {
            r.rotate(n[0], n[1], n[2]);
          }
          return;
        case "translate":
          if (n.length === 1) {
            r.translate(n[0], 0);
          } else if (n.length === 2) {
            r.translate(n[0], n[1]);
          }
          return;
        case "skewX":
          if (n.length === 1) {
            r.skewX(n[0]);
          }
          return;
        case "skewY":
          if (n.length === 1) {
            r.skewY(n[0]);
          }
          return;
      }
    });
    return r;
  };
});

// ../quality12/node_modules/svgpath/lib/a2c.js
var O = A((qt, K) => {
  "use strict";
  var b = Math.PI * 2;
  function J(t, i, r, e) {
    var n = t * e - i * r < 0 ? -1 : 1;
    var h = t * r + i * e;
    if (h > 1) {
      h = 1;
    }
    if (h < -1) {
      h = -1;
    }
    return n * Math.acos(h);
  }
  function pt(t, i, r, e, n, h, a, u, s, o) {
    var f = o * (t - r) / 2 + s * (i - e) / 2;
    var l = -s * (t - r) / 2 + o * (i - e) / 2;
    var c = a * a;
    var g = u * u;
    var _ = f * f;
    var v = l * l;
    var d = c * g - c * v - g * _;
    if (d < 0) {
      d = 0;
    }
    d /= c * v + g * _;
    d = Math.sqrt(d) * (n === h ? -1 : 1);
    var C = d * a / u * l;
    var m = d * -u / a * f;
    var D = o * C - s * m + (t + r) / 2;
    var y = s * C + o * m + (i + e) / 2;
    var M = (f - C) / a;
    var w = (l - m) / u;
    var F = (-f - C) / a;
    var P = (-l - m) / u;
    var I = J(1, 0, M, w);
    var q = J(M, w, F, P);
    if (h === 0 && q > 0) {
      q -= b;
    }
    if (h === 1 && q < 0) {
      q += b;
    }
    return [D, y, I, q];
  }
  function vt(t, i) {
    var r = 4 / 3 * Math.tan(i / 4);
    var e = Math.cos(t);
    var n = Math.sin(t);
    var h = Math.cos(t + i);
    var a = Math.sin(t + i);
    return [e, n, e - n * r, n + e * r, h + a * r, a - h * r, h, a];
  }
  K.exports = function t(i, r, e, n, h, a, u, s, o) {
    var f = Math.sin(o * b / 360);
    var l = Math.cos(o * b / 360);
    var c = l * (i - e) / 2 + f * (r - n) / 2;
    var g = -f * (i - e) / 2 + l * (r - n) / 2;
    if (c === 0 && g === 0) {
      return [];
    }
    if (u === 0 || s === 0) {
      return [];
    }
    u = Math.abs(u);
    s = Math.abs(s);
    var _ = c * c / (u * u) + g * g / (s * s);
    if (_ > 1) {
      u *= Math.sqrt(_);
      s *= Math.sqrt(_);
    }
    var v = pt(i, r, e, n, h, a, u, s, f, l);
    var d = [];
    var C = v[2];
    var m = v[3];
    var D = Math.max(Math.ceil(Math.abs(m) / (b / 4)), 1);
    m /= D;
    for (var y = 0; y < D; y++) {
      d.push(vt(C, m));
      C += m;
    }
    return d.map(function(M) {
      for (var w = 0; w < M.length; w += 2) {
        var F = M[w + 0];
        var P = M[w + 1];
        F *= u;
        P *= s;
        var I = l * F - f * P;
        var q = f * F + l * P;
        M[w + 0] = I + v[0];
        M[w + 1] = q + v[1];
      }
      return M;
    });
  };
});

// ../quality12/node_modules/svgpath/lib/ellipse.js
var j = A((At, Z) => {
  "use strict";
  var L = 1e-10;
  var Q = Math.PI / 180;
  function E(t, i, r) {
    if (!(this instanceof E)) {
      return new E(t, i, r);
    }
    this.rx = t;
    this.ry = i;
    this.ax = r;
  }
  E.prototype.transform = function(t) {
    var i = Math.cos(this.ax * Q), r = Math.sin(this.ax * Q);
    var e = [
      this.rx * (t[0] * i + t[2] * r),
      this.rx * (t[1] * i + t[3] * r),
      this.ry * (-t[0] * r + t[2] * i),
      this.ry * (-t[1] * r + t[3] * i)
    ];
    var n = e[0] * e[0] + e[2] * e[2], h = e[1] * e[1] + e[3] * e[3];
    var a = ((e[0] - e[3]) * (e[0] - e[3]) + (e[2] + e[1]) * (e[2] + e[1])) * ((e[0] + e[3]) * (e[0] + e[3]) + (e[2] - e[1]) * (e[2] - e[1]));
    var u = (n + h) / 2;
    if (a < L * u) {
      this.rx = this.ry = Math.sqrt(u);
      this.ax = 0;
      return this;
    }
    var s = e[0] * e[1] + e[2] * e[3];
    a = Math.sqrt(a);
    var o = u + a / 2, f = u - a / 2;
    this.ax = Math.abs(s) < L && Math.abs(o - h) < L ? 90 : Math.atan(
      Math.abs(s) > Math.abs(o - h) ? (o - n) / s : s / (o - h)
    ) * 180 / Math.PI;
    if (this.ax >= 0) {
      this.rx = Math.sqrt(o);
      this.ry = Math.sqrt(f);
    } else {
      this.ax += 90;
      this.rx = Math.sqrt(f);
      this.ry = Math.sqrt(o);
    }
    return this;
  };
  E.prototype.isDegenerate = function() {
    return this.rx < L * this.ry || this.ry < L * this.rx;
  };
  Z.exports = E;
});

// ../quality12/node_modules/svgpath/lib/svgpath.js
var N = A((St, G) => {
  "use strict";
  var xt = V();
  var gt = T();
  var k = z();
  var dt = O();
  var _t = j();
  function p(t) {
    if (!(this instanceof p)) {
      return new p(t);
    }
    var i = xt(t);
    this.segments = i.segments;
    this.err = i.err;
    this.__stack = [];
  }
  p.from = function(t) {
    if (typeof t === "string") return new p(t);
    if (t instanceof p) {
      var i = new p("");
      i.err = t.err;
      i.segments = t.segments.map(function(r) {
        return r.slice();
      });
      i.__stack = t.__stack.map(function(r) {
        return k().matrix(r.toArray());
      });
      return i;
    }
    throw new Error("SvgPath.from: invalid param type " + t);
  };
  p.prototype.__matrix = function(t) {
    var i = this, r;
    if (!t.queue.length) {
      return;
    }
    this.iterate(function(e, n, h, a) {
      var u, s, o, f;
      switch (e[0]) {
        // Process 'assymetric' commands separately
        case "v":
          u = t.calc(0, e[1], true);
          s = u[0] === 0 ? ["v", u[1]] : ["l", u[0], u[1]];
          break;
        case "V":
          u = t.calc(h, e[1], false);
          s = u[0] === t.calc(h, a, false)[0] ? ["V", u[1]] : ["L", u[0], u[1]];
          break;
        case "h":
          u = t.calc(e[1], 0, true);
          s = u[1] === 0 ? ["h", u[0]] : ["l", u[0], u[1]];
          break;
        case "H":
          u = t.calc(e[1], a, false);
          s = u[1] === t.calc(h, a, false)[1] ? ["H", u[0]] : ["L", u[0], u[1]];
          break;
        case "a":
        case "A":
          var l = t.toArray();
          var c = _t(e[1], e[2], e[3]).transform(l);
          if (l[0] * l[3] - l[1] * l[2] < 0) {
            e[5] = e[5] ? "0" : "1";
          }
          u = t.calc(e[6], e[7], e[0] === "a");
          if (e[0] === "A" && e[6] === h && e[7] === a || e[0] === "a" && e[6] === 0 && e[7] === 0) {
            s = [e[0] === "a" ? "l" : "L", u[0], u[1]];
            break;
          }
          if (c.isDegenerate()) {
            s = [e[0] === "a" ? "l" : "L", u[0], u[1]];
          } else {
            s = [e[0], c.rx, c.ry, c.ax, e[4], e[5], u[0], u[1]];
          }
          break;
        case "m":
          f = n > 0;
          u = t.calc(e[1], e[2], f);
          s = ["m", u[0], u[1]];
          break;
        default:
          o = e[0];
          s = [o];
          f = o.toLowerCase() === o;
          for (r = 1; r < e.length; r += 2) {
            u = t.calc(e[r], e[r + 1], f);
            s.push(u[0], u[1]);
          }
      }
      i.segments[n] = s;
    }, true);
  };
  p.prototype.__evaluateStack = function() {
    var t, i;
    if (!this.__stack.length) {
      return;
    }
    if (this.__stack.length === 1) {
      this.__matrix(this.__stack[0]);
      this.__stack = [];
      return;
    }
    t = k();
    i = this.__stack.length;
    while (--i >= 0) {
      t.matrix(this.__stack[i].toArray());
    }
    this.__matrix(t);
    this.__stack = [];
  };
  p.prototype.toString = function() {
    var t = "", i = "", r = false;
    this.__evaluateStack();
    for (var e = 0, n = this.segments.length; e < n; e++) {
      var h = this.segments[e];
      var a = h[0];
      if (a !== i || a === "m" || a === "M") {
        if (a === "m" && i === "z") t += " ";
        t += a;
        r = false;
      } else {
        r = true;
      }
      for (var u = 1; u < h.length; u++) {
        var s = h[u];
        if (u === 1) {
          if (r && s >= 0) t += " ";
        } else if (s >= 0) t += " ";
        t += s;
      }
      i = a;
    }
    return t;
  };
  p.prototype.translate = function(t, i) {
    this.__stack.push(k().translate(t, i || 0));
    return this;
  };
  p.prototype.scale = function(t, i) {
    this.__stack.push(k().scale(t, !i && i !== 0 ? t : i));
    return this;
  };
  p.prototype.rotate = function(t, i, r) {
    this.__stack.push(k().rotate(t, i || 0, r || 0));
    return this;
  };
  p.prototype.skewX = function(t) {
    this.__stack.push(k().skewX(t));
    return this;
  };
  p.prototype.skewY = function(t) {
    this.__stack.push(k().skewY(t));
    return this;
  };
  p.prototype.matrix = function(t) {
    this.__stack.push(k().matrix(t));
    return this;
  };
  p.prototype.transform = function(t) {
    if (!t.trim()) {
      return this;
    }
    this.__stack.push(gt(t));
    return this;
  };
  p.prototype.round = function(t) {
    var i = 0, r = 0, e = 0, n = 0, h;
    t = t || 0;
    this.__evaluateStack();
    this.segments.forEach(function(a) {
      var u = a[0].toLowerCase() === a[0];
      switch (a[0]) {
        case "H":
        case "h":
          if (u) {
            a[1] += e;
          }
          e = a[1] - a[1].toFixed(t);
          a[1] = +a[1].toFixed(t);
          return;
        case "V":
        case "v":
          if (u) {
            a[1] += n;
          }
          n = a[1] - a[1].toFixed(t);
          a[1] = +a[1].toFixed(t);
          return;
        case "Z":
        case "z":
          e = i;
          n = r;
          return;
        case "M":
        case "m":
          if (u) {
            a[1] += e;
            a[2] += n;
          }
          e = a[1] - a[1].toFixed(t);
          n = a[2] - a[2].toFixed(t);
          i = e;
          r = n;
          a[1] = +a[1].toFixed(t);
          a[2] = +a[2].toFixed(t);
          return;
        case "A":
        case "a":
          if (u) {
            a[6] += e;
            a[7] += n;
          }
          e = a[6] - a[6].toFixed(t);
          n = a[7] - a[7].toFixed(t);
          a[1] = +a[1].toFixed(t);
          a[2] = +a[2].toFixed(t);
          a[3] = +a[3].toFixed(t + 2);
          a[6] = +a[6].toFixed(t);
          a[7] = +a[7].toFixed(t);
          return;
        default:
          h = a.length;
          if (u) {
            a[h - 2] += e;
            a[h - 1] += n;
          }
          e = a[h - 2] - a[h - 2].toFixed(t);
          n = a[h - 1] - a[h - 1].toFixed(t);
          a.forEach(function(s, o) {
            if (!o) {
              return;
            }
            a[o] = +a[o].toFixed(t);
          });
          return;
      }
    });
    return this;
  };
  p.prototype.iterate = function(t, i) {
    var r = this.segments, e = {}, n = false, h = 0, a = 0, u = 0, s = 0;
    var o, f, l;
    if (!i) {
      this.__evaluateStack();
    }
    r.forEach(function(c, g) {
      var _ = t(c, g, h, a);
      if (Array.isArray(_)) {
        e[g] = _;
        n = true;
      }
      var v = c[0] === c[0].toLowerCase();
      switch (c[0]) {
        case "m":
        case "M":
          h = c[1] + (v ? h : 0);
          a = c[2] + (v ? a : 0);
          u = h;
          s = a;
          return;
        case "h":
        case "H":
          h = c[1] + (v ? h : 0);
          return;
        case "v":
        case "V":
          a = c[1] + (v ? a : 0);
          return;
        case "z":
        case "Z":
          h = u;
          a = s;
          return;
        default:
          h = c[c.length - 2] + (v ? h : 0);
          a = c[c.length - 1] + (v ? a : 0);
      }
    });
    if (!n) {
      return this;
    }
    l = [];
    for (o = 0; o < r.length; o++) {
      if (typeof e[o] !== "undefined") {
        for (f = 0; f < e[o].length; f++) {
          l.push(e[o][f]);
        }
      } else {
        l.push(r[o]);
      }
    }
    this.segments = l;
    return this;
  };
  p.prototype.abs = function() {
    this.iterate(function(t, i, r, e) {
      var n = t[0], h = n.toUpperCase(), a;
      if (n === h) {
        return;
      }
      t[0] = h;
      switch (n) {
        case "v":
          t[1] += e;
          return;
        case "a":
          t[6] += r;
          t[7] += e;
          return;
        default:
          for (a = 1; a < t.length; a++) {
            t[a] += a % 2 ? r : e;
          }
      }
    }, true);
    return this;
  };
  p.prototype.rel = function() {
    this.iterate(function(t, i, r, e) {
      var n = t[0], h = n.toLowerCase(), a;
      if (n === h) {
        return;
      }
      if (i === 0 && n === "M") {
        return;
      }
      t[0] = h;
      switch (n) {
        case "V":
          t[1] -= e;
          return;
        case "A":
          t[6] -= r;
          t[7] -= e;
          return;
        default:
          for (a = 1; a < t.length; a++) {
            t[a] -= a % 2 ? r : e;
          }
      }
    }, true);
    return this;
  };
  p.prototype.unarc = function() {
    this.iterate(function(t, i, r, e) {
      var n, h, a, u = [], s = t[0];
      if (s !== "A" && s !== "a") {
        return null;
      }
      if (s === "a") {
        h = r + t[6];
        a = e + t[7];
      } else {
        h = t[6];
        a = t[7];
      }
      n = dt(r, e, h, a, t[4], t[5], t[1], t[2], t[3]);
      if (n.length === 0) {
        return [[t[0] === "a" ? "l" : "L", t[6], t[7]]];
      }
      n.forEach(function(o) {
        u.push(["C", o[2], o[3], o[4], o[5], o[6], o[7]]);
      });
      return u;
    });
    return this;
  };
  p.prototype.unshort = function() {
    var t = this.segments;
    var i, r, e;
    var n, h;
    this.iterate(function(a, u, s, o) {
      var f = a[0], l = f.toUpperCase(), c;
      if (!u) {
        return;
      }
      if (l === "T") {
        c = f === "t";
        e = t[u - 1];
        if (e[0] === "Q") {
          i = e[1] - s;
          r = e[2] - o;
        } else if (e[0] === "q") {
          i = e[1] - e[3];
          r = e[2] - e[4];
        } else {
          i = 0;
          r = 0;
        }
        n = -i;
        h = -r;
        if (!c) {
          n += s;
          h += o;
        }
        t[u] = [
          c ? "q" : "Q",
          n,
          h,
          a[1],
          a[2]
        ];
      } else if (l === "S") {
        c = f === "s";
        e = t[u - 1];
        if (e[0] === "C") {
          i = e[3] - s;
          r = e[4] - o;
        } else if (e[0] === "c") {
          i = e[3] - e[5];
          r = e[4] - e[6];
        } else {
          i = 0;
          r = 0;
        }
        n = -i;
        h = -r;
        if (!c) {
          n += s;
          h += o;
        }
        t[u] = [
          c ? "c" : "C",
          n,
          h,
          a[1],
          a[2],
          a[3],
          a[4]
        ];
      }
    });
    return this;
  };
  G.exports = p;
});

// ../quality12/node_modules/svgpath/index.js
var mt = A((Ft, W) => {
  W.exports = N();
});
export default mt();
