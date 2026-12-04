"use strict";
// Serves the lesson diagrams (content/diagrams.js) as cacheable SVG files at /diagrams/<slug>.svg.
module.exports = function () {
  const D = require("../content/diagrams");
  return {
    async handle(req, res, path, m) {
      const g = /^\/diagrams\/([a-z0-9-]+)\.svg$/.exec(path);
      if (m !== "GET" || !g || !Object.prototype.hasOwnProperty.call(D, g[1])) return false;
      res.writeHead(200, { "content-type": "image/svg+xml; charset=utf-8", "cache-control": "public, max-age=3600", "x-content-type-options": "nosniff" });
      res.end(D[g[1]]); return true;
    },
  };
};
