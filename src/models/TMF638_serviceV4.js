"use strict";

const mongoose = require("mongoose");
const { randomUUID } = require("node:crypto");

const schema = new mongoose.Schema(
  {
    id: { type: String, default: () => randomUUID(), unique: true, required: true },
    "@type": { type: String, default: "Service" },
    name: String,
    description: String,
    state: { type: String, required: true },
    category: String,
    serviceDate: { type: String, required: true },
    serviceSpecification: { type: mongoose.Schema.Types.Mixed, required: true },
    serviceRelationship: { type: [mongoose.Schema.Types.Mixed], default: [] },
    supportingService: { type: [mongoose.Schema.Types.Mixed], default: [] },
    feature: { type: [mongoose.Schema.Types.Mixed], default: [] },
    relatedEntity: { type: [mongoose.Schema.Types.Mixed], default: [] },
    startMode: String,
    startDate: String,
    endDate: String,
    isBundle: Boolean,
    isServiceEnabled: Boolean,
    isStateful: Boolean,
    hasStarted: Boolean,
    serviceOrderItem: { type: [mongoose.Schema.Types.Mixed], default: [] },
    place: { type: [mongoose.Schema.Types.Mixed], default: [] },
    note: { type: [mongoose.Schema.Types.Mixed], default: [] },
    relatedParty: { type: [mongoose.Schema.Types.Mixed], default: [] },
    supportingResource: { type: [mongoose.Schema.Types.Mixed], default: [] },
    serviceType: String,
    serviceCharacteristic: { type: [mongoose.Schema.Types.Mixed], default: [] },
    ownerSubject: { type: String, required: true, select: false },
  },
  { timestamps: true, collection: "tmf638_services_v4" },
);

module.exports = mongoose.model("TMF638_ServiceV4", schema);
