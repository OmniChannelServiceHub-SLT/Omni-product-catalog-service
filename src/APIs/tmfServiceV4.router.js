"use strict";

const express = require("express");
const { randomUUID } = require("node:crypto");

const FIELDS = new Set([
  "id", "href", "name", "description", "state", "category", "serviceDate",
  "serviceSpecification", "serviceRelationship", "supportingService", "feature",
  "relatedEntity", "startMode", "startDate", "endDate", "isBundle",
  "isServiceEnabled", "isStateful", "hasStarted", "serviceOrderItem", "place",
  "note", "relatedParty", "supportingResource", "serviceType", "serviceCharacteristic",
  "@type", "@baseType", "@schemaLocation",
]);

function fail(statusCode, message) {
  return Object.assign(new Error(message), { statusCode });
}

function createTmfServiceV4Router({ ServiceModel, jwtAuth, publicBaseUrl }) {
  const router = express.Router();
  const base = new URL(publicBaseUrl).href.replace(/\/$/, "");
  const resourceBase = `${base}/tmf-api/serviceInventory/v4/service`;

  function represent(doc, fields) {
    const result = { ...doc, id: String(doc.id), href: `${resourceBase}/${encodeURIComponent(doc.id)}` };
    delete result._id;
    delete result.__v;
    delete result.binding;
    delete result.forwardingRequest;
    if (fields) {
      return Object.fromEntries([...new Set(["id", "href", ...fields])]
        .filter((key) => result[key] !== undefined)
        .map((key) => [key, result[key]]));
    }
    return result;
  }

  function fieldsFrom(query) {
    if (query.fields === undefined) return null;
    if (typeof query.fields !== "string") throw fail(400, "fields must be a comma-separated string.");
    const fields = query.fields.split(",").map((value) => value.trim());
    if (fields.some((field) => !FIELDS.has(field))) throw fail(400, "Unsupported Service field.");
    return fields;
  }

  function sendError(error, res) {
    const status = [400, 404].includes(error.statusCode) ? error.statusCode : 500;
    const reason = status === 400 ? "Bad Request" : status === 404 ? "Not Found" : "Internal Server Error";
    return res.status(status).json({ code: String(status), reason,
      message: status === 500 ? "Unable to process Service." : error.message,
      status: String(status), "@type": "Error" });
  }

  router.post("/service", jwtAuth, async (req, res) => {
    try {
      if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) throw fail(400, "A Service object is required.");
      const doc = await ServiceModel.create({
        ...req.body,
        id: randomUUID(),
        state: req.body.state || "active",
        serviceDate: typeof req.body.serviceDate === "string" ? req.body.serviceDate : new Date().toISOString(),
        binding: {
          environment: "mock",
          telephoneNo: "0000000000",
          ownerSubject: req.user.sub,
        },
      });
      const result = represent(doc.toObject());
      res.set("Location", result.href);
      return res.status(201).json(result);
    } catch (error) { return sendError(error, res); }
  });

  router.get("/service", jwtAuth, async (req, res) => {
    try {
      const fields = fieldsFrom(req.query);
      const allowed = new Set(["fields", "offset", "limit", "state", "serviceDate", "id", "category", "name"]);
      if (Object.keys(req.query).some((key) => !allowed.has(key))) throw fail(400, "Unsupported Service filter.");
      const offset = req.query.offset === undefined ? 0 : Number(req.query.offset);
      const limit = req.query.limit === undefined ? 100 : Number(req.query.limit);
      if (!Number.isSafeInteger(offset) || offset < 0 || !Number.isSafeInteger(limit) || limit < 0 || limit > 1000) throw fail(400, "offset and limit must be nonnegative integers.");
      const filter = { "binding.ownerSubject": req.user.sub };
      for (const key of ["state", "serviceDate", "id", "category", "name"]) {
        if (req.query[key] === undefined) continue;
        if (req.query[key] === "") {
          res.set("X-Result-Count", "0").set("X-Total-Count", "0");
          return res.status(200).json([]);
        }
        filter[key] = req.query[key];
      }
      const total = await ServiceModel.countDocuments(filter);
      const docs = limit === 0 ? [] : await ServiceModel.find(filter).sort({ createdAt: 1 }).skip(offset).limit(limit).lean();
      const results = docs.map((doc) => represent(doc, fields));
      res.set("X-Result-Count", String(results.length)).set("X-Total-Count", String(total));
      return res.status(200).json(results);
    } catch (error) { return sendError(error, res); }
  });

  router.get("/service/:id", jwtAuth, async (req, res) => {
    try {
      const fields = fieldsFrom(req.query);
      if (Object.keys(req.query).some((key) => key !== "fields")) throw fail(400, "Only fields is supported for ID retrieval.");
      const doc = await ServiceModel.findOne({ id: req.params.id, "binding.ownerSubject": req.user.sub }).lean();
      if (!doc) throw fail(404, "Service not found.");
      return res.status(200).json(represent(doc, fields));
    } catch (error) { return sendError(error, res); }
  });

  return router;
}

module.exports = { createTmfServiceV4Router };
