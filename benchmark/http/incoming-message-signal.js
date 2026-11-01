'use strict';

const common = require('../common.js');
const http = require('http');

const bench = common.createBenchmark(main, {
  connections: [50],
  duration: [5],
});

function main({ connections, duration }) {
  const server = http.createServer((req, res) => {
    if (req.signal.aborted) {
      res.destroy();
      return;
    }
    res.end();
  });

  server.listen(0, () => {
    bench.http({
      connections,
      duration,
      port: server.address().port,
    }, () => {
      server.close();
    });
  });
}
