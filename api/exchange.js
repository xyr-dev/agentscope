/* 汇率代理：GET /api/exchange?from=USD&to=CNY
 * 数据源 Frankfurter（欧洲央行数据，免费免密钥）。
 * 若将来改用需密钥的服务，把 key 放 Vercel 环境变量 process.env.FX_API_KEY。
 */
var shared = require("./_shared");

module.exports = async function (req, res) {
  if (req.method === "OPTIONS") { shared.cors(res); res.statusCode = 204; return res.end(); }

  var q = req.query || {};
  var from = (q.from || "USD").toUpperCase();
  var to = (q.to || "CNY").toUpperCase();

  try {
    var url = "https://api.frankfurter.dev/v1/latest?base=" + encodeURIComponent(from) +
      "&symbols=" + encodeURIComponent(to);
    var data = await shared.cached("fx:" + from + ":" + to, 3600000, function () { return shared.fetchJSON(url); });
    var rate = data.rates && data.rates[to];
    if (typeof rate !== "number") return shared.json(res, 404, { error: "不支持的货币对：" + from + "/" + to });

    return shared.json(res, 200, {
      from: from, to: to, rate: rate, date: data.date,
      source: "Frankfurter (ECB)", live: true
    });
  } catch (e) {
    return shared.json(res, 502, { error: "汇率服务暂不可用", detail: String(e.message || e) });
  }
};
