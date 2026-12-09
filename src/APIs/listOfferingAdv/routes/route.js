"use strict";

const express = require("express");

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

  router.post("/productOffering", jwtAuth, controller.createOfferingController);
  router.get("/productOffering", jwtAuth, controller.listOfferingAdv);

  router.get("/productOffering/:id", jwtAuth, controller.retrieveOffering);
  router.patch("/productOffering/:id", jwtAuth, controller.patchOfferingController);
  router.delete("/productOffering/:id", jwtAuth, controller.deleteOfferingController);

  return router;
}

module.exports = { createListOfferingAdvRouter };
