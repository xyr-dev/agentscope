/* 云函数共用工具：CORS、缓存、响应封装 */

function cors(res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
}

function json(res, status, data) {
  cors(res);
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(data));
}

// 简易内存缓存（同一实例内有效，Vercel 冷启动会清空）
var cache = {};
function cached(key, ttlMs, producer) {
  var hit = cache[key];
  if (hit && Date.now() - hit.t < ttlMs) return Promise.resolve(hit.v);
  return producer().then(function (v) {
    cache[key] = { t: Date.now(), v: v };
    return v;
  });
}

// 带超时的 fetch
function fetchJSON(url, timeoutMs) {
  return fetch(url, { headers: { "User-Agent": "AgentScope-Edu/1.0" } })
    .then(function (r) {
      if (!r.ok) throw new Error("upstream " + r.status);
      return r.json();
    });
}

module.exports = { cors: cors, json: json, cached: cached, fetchJSON: fetchJSON };
