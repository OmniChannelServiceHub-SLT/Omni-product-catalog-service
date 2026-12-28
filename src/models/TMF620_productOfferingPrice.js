"use strict";

const mongoose = require("mongoose");

const schema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    lifecycleStatus: { type: String, default: "Active" },
    description: String,
    priceType: { type: String, required: true, trim: true },
    isBundle: Boolean,
    recurringChargePeriodLength: Number,
    recurringChargePeriodType: String,
    unitOfMeasure: String,
    price: mongoose.Schema.Types.Mixed,
    percentage: Number,
    tax: [mongoose.Schema.Types.Mixed],
    productOfferingPriceAlteration: [mongoose.Schema.Types.Mixed],
    bundledPopRelationship: [mongoose.Schema.Types.Mixed],
    validFor: mongoose.Schema.Types.Mixed,
  },
  { timestamps: true, collection: "tmf620_product_offering_prices" },
);

module.exports = mongoose.model("TMF620_ProductOfferingPrice", schema);
