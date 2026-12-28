"use strict";

const mongoose = require("mongoose");

const schema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    lifecycleStatus: { type: String, default: "Active" },
    description: String,
    isBundle: Boolean,
    bundledProductSpecification: [mongoose.Schema.Types.Mixed],
    productSpecCharacteristic: [mongoose.Schema.Types.Mixed],
    targetProductSchema: mongoose.Schema.Types.Mixed,
    version: String,
    validFor: mongoose.Schema.Types.Mixed,
    relatedParty: [mongoose.Schema.Types.Mixed],
  },
  { timestamps: true, collection: "tmf620_product_specifications" },
);

module.exports = mongoose.model("TMF620_ProductSpecification", schema);
