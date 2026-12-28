"use strict";

const express = require("express");
const { randomUUID } = require("node:crypto");

const {
  createListOfferingAdvService,
  extensionSchema,
} = require("../services/service");

const {
  createListOfferingAdvController,
} = require("../controllers/controller");

function createListOfferingAdvRouter({
  ProductOffering,
  jwtAuth,
  publicBaseUrl,
}) {
  if (typeof jwtAuth !== "function") {
    throw new TypeError("JWT middleware is required.");
  }

  const router = express.Router();

  const service = createListOfferingAdvService({
    ProductOffering,
    publicBaseUrl,
  });

  const controller = createListOfferingAdvController(service);

  router.get("/schemas/SLTProductOffering.schema.json", (req, res) =>
    res.json(extensionSchema),
  );

  router.get("/productOffering", jwtAuth, controller.listOfferingAdv);

  router.get("/productOffering/:id", jwtAuth, controller.retrieveOffering);

  router.post("/productOffering", jwtAuth, async (req, res) => {
    try {
      if (!req.body || typeof req.body.name !== "string" || !req.body.name.trim()) {
        return res.status(400).json({ code: "400", reason: "Bad Request", message: "name is required.", status: "400", "@type": "Error" });
      }
      const doc = await ProductOffering.create({
        ...req.body,
        // These two catalog columns remain required for legacy offerings. A
        // TMF-created offering gets an opaque internal key and a valid type.
        packageId: `tmf-${randomUUID()}`,
        offeringType: "peoPackage",
        lifecycleStatus: req.body.lifecycleStatus || "Active",
      });
      const { retrieveOffering } = service;
      const output = await retrieveOffering({ id: String(doc._id), query: {} });
      res.set("Location", output.href);
      return res.status(201).json(output);
    } catch (error) {
      return res.status(500).json({ code: "500", reason: "Internal Server Error", message: "Unable to create ProductOffering.", status: "500", "@type": "Error" });
    }
  });

  router.patch("/productOffering/:id", jwtAuth, async (req, res) => {
    try {
      if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
        return res.status(400).json({ code: "400", reason: "Bad Request", message: "A patch object is required.", status: "400", "@type": "Error" });
      }
      const patch = { ...req.body };
      for (const key of ["_id", "id", "href", "packageId", "offeringType", "createdAt", "updatedAt", "__v"]) delete patch[key];
      const doc = await ProductOffering.findByIdAndUpdate(req.params.id, { $set: patch }, { new: true, runValidators: true }).lean();
      if (!doc) return res.status(404).json({ code: "404", reason: "Not Found", message: "Product offering not found.", status: "404", "@type": "Error" });
      return res.status(200).json(await service.retrieveOffering({ id: String(doc._id), query: {} }));
    } catch (error) {
      return res.status(500).json({ code: "500", reason: "Internal Server Error", message: "Unable to update ProductOffering.", status: "500", "@type": "Error" });
    }
  });

  router.delete("/productOffering/:id", jwtAuth, async (req, res) => {
    try {
      const doc = await ProductOffering.findByIdAndDelete(req.params.id);
      if (!doc) return res.status(404).json({ code: "404", reason: "Not Found", message: "Product offering not found.", status: "404", "@type": "Error" });
      return res.status(204).end();
    } catch (error) {
      return res.status(500).json({ code: "500", reason: "Internal Server Error", message: "Unable to delete ProductOffering.", status: "500", "@type": "Error" });
    }
  });

  return router;
}

module.exports = { createListOfferingAdvRouter };
