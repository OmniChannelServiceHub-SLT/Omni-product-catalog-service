'use strict';

const mongoose = require('mongoose');

const productSpecificationSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    description: String,
    brand: String,
    isBundle: Boolean,
    lifecycleStatus: { type: String, default: 'Active' },
    version: String,
    attachment: [mongoose.Schema.Types.Mixed],
    bundledProductSpecification: [mongoose.Schema.Types.Mixed],
    productSpecCharacteristic: [mongoose.Schema.Types.Mixed],
    productSpecificationRelationship: [mongoose.Schema.Types.Mixed],
    targetProductSchema: mongoose.Schema.Types.Mixed,
    validFor: mongoose.Schema.Types.Mixed,
    '@type': String,
    '@baseType': String,
    '@schemaLocation': String,
  },
  { timestamps: true, collection: 'tmf620_product_specifications' },
);

module.exports =
  mongoose.models.TMF620_ProductSpecification ||
  mongoose.model('TMF620_ProductSpecification', productSpecificationSchema);
