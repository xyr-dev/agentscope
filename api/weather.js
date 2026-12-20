/* 天气代理：GET /api/weather?city=北京
 * 数据源 Open-Meteo（免费、免密钥），先地理编码城市名，再查当前天气。
 * 若将来改用需密钥的服务，把 key 放 Vercel 环境变量 process.env.WEATHER_API_KEY。
 */
var shared = require("./_shared");

var CITIES = {
  "北京": [39.9042, 116.4074], "上海": [31.2304, 121.4737],
  "广州": [23.1291, 113.2644], "深圳": [22.5431, 114.0579],
  "杭州": [30.2741, 120.1551], "成都": [30.5728, 104.0668],
  "武汉": [30.5928, 114.3055], "西安": [34.3416, 108.9398],
  "南京": [32.0603, 118.7969], "重庆": [29.5630, 106.5516]
};

// WMO 天气码 -> 中文描述
var WMO = {
  0: "晴", 1: "少云", 2: "多云", 3: "阴", 45: "雾", 48: "雾凇",
  51: "小毛毛雨", 53: "毛毛雨", 55: "大毛毛雨", 61: "小雨", 63: "中雨",
  65: "大雨", 71: "小雪", 73: "中雪", 75: "大雪", 80: "阵雨", 81: "中阵雨",
  82: "强阵雨", 95: "雷阵雨", 96: "雷阵雨伴冰雹", 99: "强雷阵雨伴冰雹"
};

module.exports = async function (req, res) {
  if (req.method === "OPTIONS") { shared.cors(res); res.statusCode = 204; return res.end(); }

  var city = (req.query && req.query.city) || "北京";
  var coord = CITIES[city];

  try {
    // 未知城市：用 Open-Meteo 地理编码接口
    if (!coord) {
      var geoUrl = "https://geocoding-api.open-meteo.com/v1/search?name=" +
        encodeURIComponent(city) + "&count=1&language=zh&format=json";
      var geo = await shared.cached("geo:" + city, 86400000, function () { return shared.fetchJSON(geoUrl); });
      if (!geo.results || !geo.results.length) return shared.json(res, 404, { error: "找不到城市：" + city });
      coord = [geo.results[0].latitude, geo.results[0].longitude];
    }

    var url = "https://api.open-meteo.com/v1/forecast?latitude=" + coord[0] +
      "&longitude=" + coord[1] +
      "&current=temperature_2m,weather_code,precipitation,wind_speed_10m" +
      "&daily=precipitation_probability_max,temperature_2m_max,temperature_2m_min" +
      "&timezone=Asia%2FShanghai&forecast_days=1";

    var data = await shared.cached("wx:" + city, 600000, function () { return shared.fetchJSON(url); });
    var cur = data.current || {};
    var daily = (data.daily || {});
    var code = cur.weather_code;
    var desc = WMO[code] || ("天气码 " + code);
    var pop = daily.precipitation_probability_max ? daily.precipitation_probability_max[0] : null;

    return shared.json(res, 200, {
      city: city,
      time: cur.time,
      temperature: cur.temperature_2m,
      weather: desc,
      weatherCode: code,
      precipitation: cur.precipitation,
      windSpeed: cur.wind_speed_10m,
      precipProbability: pop,
      maxTemp: daily.temperature_2m_max ? daily.temperature_2m_max[0] : null,
      minTemp: daily.temperature_2m_min ? daily.temperature_2m_min[0] : null,
      source: "Open-Meteo",
      live: true
    });
  } catch (e) {
    return shared.json(res, 502, { error: "天气服务暂不可用", detail: String(e.message || e) });
  }
};
