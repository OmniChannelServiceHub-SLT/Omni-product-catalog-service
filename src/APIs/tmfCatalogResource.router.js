"use strict";

const express = require("express");

const CORE_FIELDS = new Set([
  "id", "href", "name", "description", "lastUpdate", "lifecycleStatus",
  "isBundle", "version", "validFor", "@type", "@baseType", "@schemaLocation",
  "productSpecCharacteristic", "bundledProductSpecification", "targetProductSchema",
  "relatedParty", "priceType", "recurringChargePeriodLength",
  "recurringChargePeriodType", "unitOfMeasure", "price", "percentage", "tax",
  "productOfferingPriceAlteration", "bundledPopRelationship",
]);

function fail(statusCode, message) {
  return Object.assign(new Error(message), { statusCode });
}

function createTmfCatalogResourceRouter({ model, resource, jwtAuth, publicBaseUrl }) {
  if (!model || typeof model.find !== "function" || typeof model.findById !== "function") {
    throw new TypeError("A Mongoose resource model is required.");
  }
  const base = new URL(publicBaseUrl);
  const apiBase = `${base.href.replace(/\/$/, "")}/tmf-api/productCatalogManagement/v4`;
  const path = `/${resource}`;
  const router = express.Router();

  function href(id) {
    return `${apiBase}${path}/${encodeURIComponent(id)}`;
  }

  function represent(doc, fields) {
    const id = String(doc._id || doc.id);
    const result = { ...doc, id, href: href(id), lastUpdate: new Date(doc.updatedAt || doc.createdAt || Date.now()).toISOString() };
    delete result._id;
    delete result.__v;
    delete result.createdAt;
    delete result.updatedAt;
    result.lifecycleStatus ||= "Active";
    result["@type"] ||= resource;
    if (!fields) return result;
    return Object.fromEntries([...new Set(["id", "href", ...fields])]
      .filter((key) => result[key] !== undefined)
      .map((key) => [key, result[key]]));
  }

  function readFields(query) {
    if (query.fields === undefined) return null;
    if (typeof query.fields !== "string") throw fail(400, "fields must be a comma-separated string.");
    const fields = query.fields.split(",").map((field) => field.trim());
    if (!fields.length || fields.some((field) => !CORE_FIELDS.has(field))) {
      throw fail(400, "Unsupported resource field.");
    }
    return fields;
  }

  function sendError(error, res) {
    const status = [400, 404].includes(error.statusCode) ? error.statusCode : 500;
    const reason = status === 400 ? "Bad Request" : status === 404 ? "Not Found" : "Internal Server Error";
    return res.status(status).json({ code: String(status), reason,
      message: status === 500 ? `Unable to process ${resource}.` : error.message,
      status: String(status), "@type": "Error" });
  }

  router.get(path, jwtAuth, async (req, res) => {
    try {
      const fields = readFields(req.query);
      const allowed = new Set(["fields", "offset", "limit", ...CORE_FIELDS]);
      if (Object.keys(req.query).some((key) => !allowed.has(key))) throw fail(400, "Unsupported query filter.");
      const offset = req.query.offset === undefined ? 0 : Number(req.query.offset);
      const limit = req.query.limit === undefined ? 100 : Number(req.query.limit);
      if (!Number.isSafeInteger(offset) || offset < 0 || !Number.isSafeInteger(limit) || limit < 0 || limit > 1000) {
        throw fail(400, "offset and limit must be nonnegative integers; limit cannot exceed 1000.");
      }
      const filter = {};
      for (const [key, value] of Object.entries(req.query)) {
        if (["fields", "offset", "limit"].includes(key)) continue;
        if (value === "") {
          res.set("X-Result-Count", "0").set("X-Total-Count", "0");
          return res.status(200).json([]);
        }
        if (key === "id") filter._id = value;
        else if (key === "lastUpdate") {
          const date = new Date(value);
          if (!Number.isFinite(date.getTime())) throw fail(400, "lastUpdate must be a valid date-time.");
          filter.updatedAt = date;
        } else filter[key] = value;
      }
      const total = await model.countDocuments(filter);
      const rows = limit === 0 ? [] : await model.find(filter).sort({ _id: 1 }).skip(offset).limit(limit).lean();
      const results = rows.map((row) => represent(row, fields));
      res.set("X-Result-Count", String(results.length)).set("X-Total-Count", String(total));
      return res.status(200).json(results);
    } catch (error) { return sendError(error, res); }
  });

  router.post(path, jwtAuth, async (req, res) => {
    try {
      if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) throw fail(400, "A resource object is required.");
      if (typeof req.body.name !== "string" || !req.body.name.trim()) throw fail(400, "name is required.");
      if (resource === "productOfferingPrice" && (typeof req.body.priceType !== "string" || !req.body.priceType.trim())) {
        throw fail(400, "priceType is required.");
      }
      const doc = await new model(req.body).save();
      const result = represent(doc.toObject());
      res.set("Location", result.href);
      return res.status(201).json(result);
    } catch (error) { return sendError(error, res); }
  });

  router.get(`${path}/:id`, jwtAuth, async (req, res) => {
    try {
      const fields = readFields(req.query);
      if (Object.keys(req.query).some((key) => key !== "fields")) throw fail(400, "Only fields is supported for ID retrieval.");
      if (!/^[a-fA-F0-9]{24}$/.test(req.params.id)) throw fail(404, `${resource} not found.`);
      const doc = await model.findById(req.params.id).lean();
      if (!doc) throw fail(404, `${resource} not found.`);
      return res.status(200).json(represent(doc, fields));
    } catch (error) { return sendError(error, res); }
  });

  router.patch(`${path}/:id`, jwtAuth, async (req, res) => {
    try {
      if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) throw fail(400, "A patch object is required.");
      if (!/^[a-fA-F0-9]{24}$/.test(req.params.id)) throw fail(404, `${resource} not found.`);
      const patch = { ...req.body };
      for (const key of ["_id", "id", "href", "lastUpdate", "createdAt", "updatedAt", "__v"]) delete patch[key];
      const doc = await model.findByIdAndUpdate(req.params.id, { $set: patch }, { new: true, runValidators: true });
      if (!doc) throw fail(404, `${resource} not found.`);
      return res.status(200).json(represent(doc.toObject()));
    } catch (error) { return sendError(error, res); }
  });

  router.delete(`${path}/:id`, jwtAuth, async (req, res) => {
    try {
      if (!/^[a-fA-F0-9]{24}$/.test(req.params.id)) throw fail(404, `${resource} not found.`);
      const result = await model.findByIdAndDelete(req.params.id);
      if (!result) throw fail(404, `${resource} not found.`);
      return res.status(204).end();
    } catch (error) { return sendError(error, res); }
  });

  return router;
}

module.exports = { createTmfCatalogResourceRouter };
