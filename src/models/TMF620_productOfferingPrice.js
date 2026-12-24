"use strict";

const mongoose = require("mongoose");

const productOfferingPriceSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    lifecycleStatus: { type: String, default: "In Study" },
    priceType: { type: String, required: true },
    attributes: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true, collection: "tmf620_product_offering_prices" },
);

module.exports =
  mongoose.models.TMF620_ProductOfferingPrice ||
  mongoose.model("TMF620_ProductOfferingPrice", productOfferingPriceSchema);
