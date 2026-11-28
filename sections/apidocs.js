"use strict";
// Public downloads that describe the core API: an OpenAPI file and a Postman collection.
module.exports = function ({ ctx }) {
  const { send } = ctx, spec = require("../content/openapi");
  const base = (req) => ctx.publicUrl || `https://${req.headers.host || "localhost"}`;
  return {
    async handle(req, res, path, m) {
      if (m !== "GET" || (path !== "/openapi.json" && path !== "/postman.json")) return false;
      const body = Buffer.from(JSON.stringify(path === "/openapi.json" ? spec.openapi(base(req)) : spec.postman(base(req)), null, 2));
      res.writeHead(200, { "content-type": "application/json; charset=utf-8", "content-length": body.length, "cache-control": "public, max-age=300", "x-content-type-options": "nosniff", ...(path === "/postman.json" ? { "content-disposition": 'attachment; filename="zanboxx.postman_collection.json"' } : {}) });
      res.end(body); return true;
    },
  };
};
