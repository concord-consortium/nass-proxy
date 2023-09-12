var http = require('http'),
    httpProxy = require('http-proxy');
var proxy = httpProxy.createProxyServer({});


var server = http.createServer(function(req, res) {
    proxy.web(req, res, {
        target: `https://quickstats.nass.usda.gov/api`,
        secure: false,
        ws: false,
        prependPath: true,
        ignorePath: false,
        changeOrigin: true,
    });
});
console.log("listening on port 8100")
server.listen(8100);

// Listen for the `error` event on `proxy`.
// as we will generate a big bunch of errors
proxy.on('error', function (err, req, res) {
  console.log(err)
  res.writeHead(500, {
    'Content-Type': 'text/plain'
  });
  res.end("Oops");
});

proxy.on('proxyRes', function(proxyRes, req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
});