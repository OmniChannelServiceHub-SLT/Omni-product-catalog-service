"use strict";

const mongoose = require("mongoose");

const serviceInventorySchema = new mongoose.Schema(
  {
    state: { type: String, required: true },
    serviceDate: { type: Date, default: Date.now },
    serviceSpecification: { type: mongoose.Schema.Types.Mixed, required: true },
    ownerSubject: { type: String, required: true, select: false },
    attributes: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true, collection: "tmf638_service_inventory_v4" },
);

module.exports =
  mongoose.models.TMF638_ServiceInventory ||
  mongoose.model("TMF638_ServiceInventory", serviceInventorySchema);
