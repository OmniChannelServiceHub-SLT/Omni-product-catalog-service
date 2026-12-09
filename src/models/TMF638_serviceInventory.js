'use strict';

const mongoose = require('mongoose');
const { randomUUID } = require('node:crypto');

const serviceInventorySchema = new mongoose.Schema(
  {
    id: { type: String, default: () => randomUUID(), unique: true, required: true },
    '@type': { type: String, default: 'Service' },
    serviceDate: { type: String, default: () => new Date().toISOString(), required: true },
    state: {
      type: String,
      enum: ['feasibilityChecked', 'designed', 'reserved', 'inactive', 'active', 'terminated', 'suspended'],
      required: true,
    },
    serviceSpecification: { type: mongoose.Schema.Types.Mixed, required: true },
    ownerSubject: { type: String, required: true, select: false },
    name: String,
    description: String,
    serviceType: String,
    category: String,
    externalIdentifier: [mongoose.Schema.Types.Mixed],
    feature: [mongoose.Schema.Types.Mixed],
    intent: mongoose.Schema.Types.Mixed,
    note: [mongoose.Schema.Types.Mixed],
    place: [mongoose.Schema.Types.Mixed],
    relatedEntity: [mongoose.Schema.Types.Mixed],
    relatedParty: [mongoose.Schema.Types.Mixed],
    serviceCharacteristic: [mongoose.Schema.Types.Mixed],
    serviceOrderItem: [mongoose.Schema.Types.Mixed],
    serviceRelationship: [mongoose.Schema.Types.Mixed],
    supportingResource: [mongoose.Schema.Types.Mixed],
    supportingService: [mongoose.Schema.Types.Mixed],
    '@baseType': String,
    '@schemaLocation': String,
  },
  { timestamps: true, collection: 'tmf638_service_inventory_v4' },
);

module.exports =
  mongoose.models.TMF638_ServiceInventoryV4 ||
  mongoose.model('TMF638_ServiceInventoryV4', serviceInventorySchema);
