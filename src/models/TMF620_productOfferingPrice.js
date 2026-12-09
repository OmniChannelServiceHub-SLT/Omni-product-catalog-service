'use strict';

const mongoose = require('mongoose');

const productOfferingPriceSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    description: String,
    isBundle: { type: Boolean, default: false },
    lifecycleStatus: { type: String, default: 'Active' },
    priceType: String,
    recurringChargePeriodLength: Number,
    recurringChargePeriodType: String,
    unitOfMeasure: String,
    price: mongoose.Schema.Types.Mixed,
    percentage: Number,
    tax: [mongoose.Schema.Types.Mixed],
    bundledPopRelationship: [mongoose.Schema.Types.Mixed],
    productOfferingTerm: [mongoose.Schema.Types.Mixed],
    validFor: mongoose.Schema.Types.Mixed,
    '@type': String,
    '@baseType': String,
    '@schemaLocation': String,
  },
  { timestamps: true, collection: 'tmf620_product_offering_prices' },
);

module.exports =
  mongoose.models.TMF620_ProductOfferingPrice ||
  mongoose.model('TMF620_ProductOfferingPrice', productOfferingPriceSchema);
