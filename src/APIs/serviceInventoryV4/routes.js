"use strict";

const express = require("express");

function fail(statusCode, message) {
  return Object.assign(new Error(message), { statusCode });
}

function createServiceInventoryV4Router({ ServiceInventory, jwtAuth, publicBaseUrl }) {
  if (typeof jwtAuth !== "function") throw new TypeError("JWT middleware is required.");
  const base = new URL(publicBaseUrl);
  const apiBase = base.href.replace(/\/$/, "") + "/tmf-api/serviceInventory/v4";
  const router = express.Router();
  const fields = new Set([
    "id", "href", "state", "serviceDate", "serviceSpecification", "name",
    "description", "serviceType", "category", "serviceCharacteristic",
    "relatedParty", "place", "supportingResource", "supportingService",
    "serviceRelationship", "@type", "@baseType", "@schemaLocation",
  ]);

  function represent(record, selection) {
    const id = String(record._id);
    const result = {
      ...(record.attributes || {}),
      id,
      href: `${apiBase}/service/${encodeURIComponent(id)}`,
      state: record.state,
      serviceDate: new Date(record.serviceDate).toISOString(),
      serviceSpecification: record.serviceSpecification,
      "@type": record.attributes?.["@type"] || "Service",
    };
    if (!selection) return result;
    return Object.fromEntries(
      selection
        .filter((key) => result[key] !== undefined)
        .map((key) => [key, result[key]]),
    );
  }

  function selectFields(value) {
    if (value === undefined) return null;
    if (typeof value !== "string" || !value.trim()) {
      throw fail(400, "fields must be a nonempty comma-separated string.");
    }
    const selection = value.split(",").map((field) => field.trim());
    if (selection.some((field) => !fields.has(field))) {
      throw fail(400, "Unsupported Service field selection.");
    }
    return [...new Set(["id", "href", ...selection])];
  }

  function sendError(error, res) {
    const status = [400, 401, 404].includes(error.statusCode) ? error.statusCode : 500;
    return res.status(status).json({
      code: String(status),
      reason: status === 400 ? "Bad Request" : status === 401 ? "Unauthorized" : status === 404 ? "Not Found" : "Internal Server Error",
      message: status < 500 ? error.message : "Unable to process Service inventory request.",
      status: String(status),
      "@type": "Error",
    });
  }

  router.post("/service", jwtAuth, async (req, res) => {
    try {
      if (typeof req.user?.sub !== "string" || !req.user.sub) {
        throw fail(401, "A user subject is required.");
      }
      const body = req.body;
      if (!body || typeof body !== "object" || Array.isArray(body)) {
        throw fail(400, "A Service object is required.");
      }
      if (typeof body.state !== "string" || !body.state.trim()) {
        throw fail(400, "state must be a nonempty string.");
      }
      if (!body.serviceSpecification || typeof body.serviceSpecification !== "object") {
        throw fail(400, "serviceSpecification is required.");
      }
      const serviceDate = body.serviceDate === undefined ? new Date() : new Date(body.serviceDate);
      if (!Number.isFinite(serviceDate.getTime())) {
        throw fail(400, "serviceDate must be a valid date-time.");
      }
      const standardKeys = new Set([
        "id", "href", "state", "serviceDate", "serviceSpecification", "name",
        "description", "serviceType", "category", "serviceCharacteristic",
        "relatedParty", "place", "supportingResource", "supportingService",
        "serviceRelationship", "@type", "@baseType", "@schemaLocation",
      ]);
      const attributes = Object.fromEntries(
        Object.entries(body).filter(([key]) => standardKeys.has(key) && ![
          "id", "href", "state", "serviceDate", "serviceSpecification",
        ].includes(key)),
      );
      const record = await ServiceInventory.create({
        state: body.state.trim(),
        serviceDate,
        serviceSpecification: body.serviceSpecification,
        ownerSubject: req.user.sub,
        attributes,
      });
      const service = represent(record.toObject(), null);
      res.set("Content-Location", service.href);
      return res.status(201).json(service);
    } catch (error) {
      return sendError(error, res);
    }
  });

  router.get("/service", jwtAuth, async (req, res) => {
    try {
      if (typeof req.user?.sub !== "string" || !req.user.sub) {
        throw fail(401, "A user subject is required.");
      }
      const query = req.query;
      if (Object.keys(query).some((key) => !["fields", "offset", "limit", "id", "state", "serviceDate"].includes(key))) {
        throw fail(400, "Unsupported Service filter.");
      }
      const selection = selectFields(query.fields);
      const filter = { ownerSubject: req.user.sub };
      if (query.id !== undefined) {
        if (typeof query.id !== "string" || !query.id.trim()) throw fail(400, "id must be a nonempty string.");
        if (!/^[a-fA-F0-9]{24}$/.test(query.id)) filter._id = { $exists: false };
        else filter._id = query.id;
      }
      if (query.state !== undefined) {
        if (typeof query.state !== "string" || !query.state.trim()) throw fail(400, "state must be a nonempty string.");
        filter.state = query.state;
      }
      if (query.serviceDate !== undefined) {
        if (typeof query.serviceDate !== "string" || !query.serviceDate.trim()) throw fail(400, "serviceDate must be a nonempty string.");
        const serviceDate = new Date(query.serviceDate);
        if (!Number.isFinite(serviceDate.getTime())) throw fail(400, "serviceDate must be a valid date-time.");
        filter.serviceDate = serviceDate;
      }
      const integer = (value, fallback, maximum) => {
        if (value === undefined) return fallback;
        if (typeof value !== "string" || !/^\d+$/.test(value)) throw fail(400, "offset and limit must be nonnegative integers.");
        const number = Number(value);
        if (!Number.isSafeInteger(number) || number > maximum) throw fail(400, "Pagination value is outside the supported range.");
        return number;
      };
      const offset = integer(query.offset, 0, Number.MAX_SAFE_INTEGER);
      const limit = integer(query.limit, 100, 1000);
      const total = await ServiceInventory.countDocuments(filter);
      const rows = limit === 0
        ? []
        : await ServiceInventory.find(filter).sort({ _id: 1 }).skip(offset).limit(limit).lean();
      const services = rows.map((record) => represent(record, selection));
      res.set("X-Result-Count", String(services.length));
      res.set("X-Total-Count", String(total));
      return res.status(200).json(services);
    } catch (error) {
      return sendError(error, res);
    }
  });

  router.get("/service/:id", jwtAuth, async (req, res) => {
    try {
      if (typeof req.user?.sub !== "string" || !req.user.sub) {
        throw fail(401, "A user subject is required.");
      }
      if (Object.keys(req.query).some((key) => key !== "fields")) {
        throw fail(400, "Only fields is supported for ID retrieval.");
      }
      const selection = selectFields(req.query.fields);
      if (!/^[a-fA-F0-9]{24}$/.test(req.params.id)) throw fail(404, "Service not found.");
      const record = await ServiceInventory.findOne({
        _id: req.params.id,
        ownerSubject: req.user.sub,
      }).lean();
      if (!record) throw fail(404, "Service not found.");
      return res.status(200).json(represent(record, selection));
    } catch (error) {
      return sendError(error, res);
    }
  });

  return router;
}

module.exports = { createServiceInventoryV4Router };
