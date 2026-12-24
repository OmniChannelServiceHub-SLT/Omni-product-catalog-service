"use strict";

const mongoose = require("mongoose");

const productSpecificationSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    lifecycleStatus: { type: String, default: "In Study" },
    attributes: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true, collection: "tmf620_product_specifications" },
);

module.exports =
  mongoose.models.TMF620_ProductSpecification ||
  mongoose.model("TMF620_ProductSpecification", productSpecificationSchema);
