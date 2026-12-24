"use strict";

const express = require("express");

function httpError(statusCode, message) {
  return Object.assign(new Error(message), { statusCode });
}

function createResourceRoutes({
  Model,
  ProductOffering,
  resourceName,
  path,
  publicBaseUrl,
  jwtAuth,
  requiredFields = [],
  allowedFields = [],
  defaults = {},
}) {
  const router = express.Router();
  const base = new URL(publicBaseUrl);
  const apiBase =
    base.href.replace(/\/$/, "") + "/tmf-api/productCatalogManagement/v4";
  const allowed = new Set([
    "name",
    "lifecycleStatus",
    ...requiredFields,
    ...allowedFields,
  ]);
  const selectable = new Set([
    "id",
    "href",
    "name",
    "lastUpdate",
    "lifecycleStatus",
    ...requiredFields,
    ...allowedFields,
    "@type",
    "@baseType",
    "@schemaLocation",
  ]);

  function represent(record, selected) {
    const id = String(record._id);
    const result = {
      ...(record.attributes || {}),
      id,
      href: `${apiBase}/${path}/${encodeURIComponent(id)}`,
      name: record.name,
      lifecycleStatus: record.lifecycleStatus,
      lastUpdate: new Date(record.updatedAt || record.createdAt).toISOString(),
      "@type": record.attributes?.["@type"] || resourceName,
    };
    for (const key of requiredFields) {
      if (record[key] !== undefined) result[key] = record[key];
    }
    if (!selected) return result;
    return Object.fromEntries(
      selected
        .filter((key) => result[key] !== undefined)
        .map((key) => [key, result[key]]),
    );
  }

  function representLegacySpecification(offering) {
    const id = `legacy-${String(offering._id)}`;
    return {
      id,
      href: `${apiBase}/productSpecification/${encodeURIComponent(id)}`,
      name: offering.name,
      lifecycleStatus: offering.lifecycleStatus || "Active",
      lastUpdate: new Date(offering.updatedAt || offering.createdAt).toISOString(),
      "@type": "ProductSpecification",
    };
  }

  async function listLegacySpecifications(query) {
    if (resourceName !== "ProductSpecification" || !ProductOffering) return [];
    const rows = await ProductOffering.find({
      isStandardOffering: { $ne: true },
    })
      .sort({ _id: 1 })
      .lean();
    const result = rows.map(representLegacySpecification);

    return result.filter((item) =>
      ["id", "name", "lifecycleStatus", "lastUpdate"].every((key) => {
        if (query[key] === undefined) return true;
        return String(item[key]) === String(query[key]);
      }),
    );
  }

  function selectFields(value) {
    if (value === undefined) return null;
    if (typeof value !== "string" || !value.trim()) {
      throw httpError(400, "fields must be a nonempty comma-separated string.");
    }
    const fields = value.split(",").map((field) => field.trim());
    if (fields.some((field) => !selectable.has(field))) {
      throw httpError(400, "Unsupported resource field selection.");
    }
    return [...new Set(["id", "href", ...fields])];
  }

  function pageValue(value, fallback, maximum) {
    if (value === undefined) return fallback;
    if (typeof value !== "string" || !/^\d+$/.test(value)) {
      throw httpError(400, "offset and limit must be nonnegative integers.");
    }
    const number = Number(value);
    if (!Number.isSafeInteger(number) || number > maximum) {
      throw httpError(400, "Pagination value is outside the supported range.");
    }
    return number;
  }

  function toError(error, res) {
    const status = [400, 404].includes(error.statusCode)
      ? error.statusCode
      : 500;
    return res.status(status).json({
      code: String(status),
      reason: status === 400 ? "Bad Request" : status === 404 ? "Not Found" : "Internal Server Error",
      message: status < 500 ? error.message : `Unable to process ${resourceName}.`,
      status: String(status),
      "@type": "Error",
    });
  }

  async function list(req, res) {
    try {
      const query = req.query;
      const allowedQuery = new Set([
        "fields", "offset", "limit", "id", "name", "lastUpdate", "lifecycleStatus",
        ...requiredFields,
      ]);
      if (Object.keys(query).some((key) => !allowedQuery.has(key))) {
        throw httpError(400, "Unsupported resource filter.");
      }
      const selected = selectFields(query.fields);
      const offset = pageValue(query.offset, 0, Number.MAX_SAFE_INTEGER);
      const limit = pageValue(query.limit, 100, 1000);
      const filter = {};
      for (const key of ["id", "name", "lastUpdate", "lifecycleStatus", ...requiredFields]) {
        const value = query[key];
        if (value === undefined) continue;
        if (typeof value !== "string" || !value.trim()) {
          throw httpError(400, `${key} must be a nonempty string.`);
        }
        if (key === "id") {
          if (resourceName === "ProductSpecification" && value.startsWith("legacy-")) {
            filter._id = { $exists: false };
            continue;
          }
          if (!/^[a-fA-F0-9]{24}$/.test(value)) {
            filter._id = { $exists: false };
          } else {
            filter._id = value;
          }
        } else if (key === "lastUpdate") {
          const updatedAt = new Date(value);
          if (!Number.isFinite(updatedAt.getTime())) {
            throw httpError(400, "lastUpdate must be a valid date-time.");
          }
          filter.updatedAt = updatedAt;
        } else {
          filter[key] = value;
        }
      }

      const rows = await Model.find(filter).sort({ _id: 1 }).lean();
      const values = rows.map((row) => represent(row, selected));
      const legacy = (await listLegacySpecifications(query)).map((item) =>
        selected
          ? Object.fromEntries(
              selected
                .filter((key) => item[key] !== undefined)
                .map((key) => [key, item[key]]),
            )
          : item,
      );
      const all = [...values, ...legacy].sort((a, b) => a.id.localeCompare(b.id));
      const page = limit === 0 ? [] : all.slice(offset, offset + limit);
      res.set("X-Result-Count", String(page.length));
      res.set("X-Total-Count", String(all.length));
      return res.status(200).json(page);
    } catch (error) {
      return toError(error, res);
    }
  }

  async function retrieve(req, res) {
    try {
      const { id } = req.params;
      const selected = selectFields(req.query.fields);
      if (Object.keys(req.query).some((key) => key !== "fields")) {
        throw httpError(400, "Only fields is supported for ID retrieval.");
      }

      if (resourceName === "ProductSpecification" && id.startsWith("legacy-")) {
        const legacyId = id.slice("legacy-".length);
        if (!/^[a-fA-F0-9]{24}$/.test(legacyId)) {
          throw httpError(404, `${resourceName} not found.`);
        }
        const offering = await ProductOffering.findOne({
          _id: legacyId,
          isStandardOffering: { $ne: true },
        }).lean();
        if (!offering) throw httpError(404, `${resourceName} not found.`);
        const item = representLegacySpecification(offering);
        return res.status(200).json(
          selected
            ? Object.fromEntries(selected.filter((key) => item[key] !== undefined).map((key) => [key, item[key]]))
            : item,
        );
      }

      if (!/^[a-fA-F0-9]{24}$/.test(id)) {
        throw httpError(404, `${resourceName} not found.`);
      }
      const record = await Model.findById(id).lean();
      if (!record) throw httpError(404, `${resourceName} not found.`);
      return res.status(200).json(represent(record, selected));
    } catch (error) {
      return toError(error, res);
    }
  }

  async function create(req, res) {
    try {
      const body = req.body;
      if (!body || typeof body !== "object" || Array.isArray(body)) {
        throw httpError(400, `A ${resourceName} object is required.`);
      }
      if (typeof body.name !== "string" || !body.name.trim()) {
        throw httpError(400, "name must be a nonempty string.");
      }
      for (const key of requiredFields) {
        if (body[key] === undefined || body[key] === null) {
          throw httpError(400, `${key} is required.`);
        }
      }
      const attributes = Object.fromEntries(
        Object.entries(body).filter(([key]) => allowedFields.includes(key)),
      );
      const values = {
        ...defaults,
        name: body.name.trim(),
        lifecycleStatus:
          typeof body.lifecycleStatus === "string" && body.lifecycleStatus.trim()
            ? body.lifecycleStatus.trim()
            : defaults.lifecycleStatus || "In Study",
        attributes,
      };
      for (const key of requiredFields) values[key] = body[key];
      const record = await Model.create(values);
      const item = represent(record.toObject(), null);
      res.set("Content-Location", item.href);
      return res.status(201).json(item);
    } catch (error) {
      return toError(error, res);
    }
  }

  async function update(req, res) {
    try {
      if (!/^[a-fA-F0-9]{24}$/.test(req.params.id)) {
        throw httpError(404, `${resourceName} not found.`);
      }
      const body = req.body;
      if (!body || typeof body !== "object" || Array.isArray(body)) {
        throw httpError(400, `A ${resourceName} object is required.`);
      }
      const record = await Model.findById(req.params.id);
      if (!record) throw httpError(404, `${resourceName} not found.`);
      if (body.name !== undefined) {
        if (typeof body.name !== "string" || !body.name.trim()) {
          throw httpError(400, "name must be a nonempty string.");
        }
        record.name = body.name.trim();
      }
      if (body.lifecycleStatus !== undefined) {
        if (typeof body.lifecycleStatus !== "string" || !body.lifecycleStatus.trim()) {
          throw httpError(400, "lifecycleStatus must be a nonempty string.");
        }
        record.lifecycleStatus = body.lifecycleStatus.trim();
      }
      for (const key of requiredFields) {
        if (body[key] !== undefined) record[key] = body[key];
      }
      record.attributes = {
        ...(record.attributes || {}),
        ...Object.fromEntries(
          Object.entries(body).filter(([key]) => allowedFields.includes(key)),
        ),
      };
      await record.save();
      return res.status(200).json(represent(record.toObject(), null));
    } catch (error) {
      return toError(error, res);
    }
  }

  async function remove(req, res) {
    try {
      if (!/^[a-fA-F0-9]{24}$/.test(req.params.id)) {
        throw httpError(404, `${resourceName} not found.`);
      }
      const record = await Model.findByIdAndDelete(req.params.id);
      if (!record) throw httpError(404, `${resourceName} not found.`);
      return res.status(204).end();
    } catch (error) {
      return toError(error, res);
    }
  }

  router.get(`/${path}`, jwtAuth, list);
  router.post(`/${path}`, jwtAuth, create);
  router.get(`/${path}/:id`, jwtAuth, retrieve);
  router.patch(`/${path}/:id`, jwtAuth, update);
  router.delete(`/${path}/:id`, jwtAuth, remove);
  return router;
}

function createTmf620ResourceRouter(options) {
  if (typeof options.jwtAuth !== "function") {
    throw new TypeError("JWT middleware is required.");
  }
  return express.Router()
    .use(
      createResourceRoutes({
        ...options,
        Model: options.ProductSpecification,
        resourceName: "ProductSpecification",
        path: "productSpecification",
        requiredFields: [],
        allowedFields: [
          "description", "brand", "version", "attachment", "category",
          "relatedParty", "productSpecCharacteristic", "productSpecRelationship",
          "validFor", "targetProductSchema",
        ],
        defaults: { lifecycleStatus: "In Study" },
      }),
    )
    .use(
      createResourceRoutes({
        ...options,
        Model: options.ProductOfferingPrice,
        resourceName: "ProductOfferingPrice",
        path: "productOfferingPrice",
        requiredFields: ["priceType"],
        allowedFields: [
          "description", "isBundle", "price", "pricingLogicAlgorithm",
          "prodSpecCharValueUse", "recurringChargePeriodLength",
          "recurringChargePeriodType", "unitOfMeasure", "validFor",
        ],
        defaults: { lifecycleStatus: "In Study" },
      }),
    );
}

module.exports = { createTmf620ResourceRouter };
