"use strict";

const OFFERING_TYPES = [
  "vasAddon",
  "broadbandPackage",
  "peoPackage",
  "voicePackage",
  "peoVasProduct",
  "dataGift",
  "dataGiftMobile",
  "advancedReporting",
];

const FIELDS = new Set([
  "id",
  "href",
  "description",
  "isBundle",
  "isSellable",
  "lastUpdate",
  "lifecycleStatus",
  "name",
  "statusReason",
  "version",
  "agreement",
  "attachment",
  "bundledProductOffering",
  "category",
  "channel",
  "marketSegment",
  "place",
  "prodSpecCharValueUse",
  "productOfferingPrice",
  "productOfferingTerm",
  "productSpecification",
  "resourceCandidate",
  "serviceCandidate",
  "serviceLevelAgreement",
  "validFor",
  "@baseType",
  "@schemaLocation",
  "@type",
  "offeringType",
  "packageId",
  "categoryLabel",
  "packageType",
  "packageGroup",
  "accessType",
  "channelCount",
  "legacyPricing",
]);

const extensionSchema = {
  $schema: "http://json-schema.org/draft-07/schema#",
  title: "SLTProductOffering",
  type: "object",
  required: ["id", "href", "name", "@type", "@baseType", "@schemaLocation"],
  properties: {
    id: { type: "string" },
    href: { type: "string", format: "uri" },
    name: { type: "string" },
    description: { type: "string" },
    lastUpdate: { type: "string", format: "date-time" },
    "@type": { const: "SLTProductOffering" },
    "@baseType": { const: "ProductOffering" },
    "@schemaLocation": { type: "string", format: "uri" },
    offeringType: {
      type: "string",
      enum: OFFERING_TYPES,
    },
    packageId: { type: "string" },
    packageType: { type: "string" },
    packageGroup: { type: "string" },
    accessType: { type: "string" },
    channelCount: { type: "number" },
    categoryLabel: { type: "string" },
    legacyPricing: {
      type: "object",
      description: "Uninterpreted source pricing strings.",
      properties: {
        prePrice: { type: "string" },
        postPrice: { type: "string" },
        taxValue: { type: "string" },
      },
      additionalProperties: false,
    },
  },
};

function fail(statusCode, message) {
  return Object.assign(new Error(message), { statusCode });
}

function pagination(value, fallback, maximum) {
  if (value === undefined || value === "") return fallback;

  if (typeof value !== "string" || !/^\d+$/.test(value)) {
    throw fail(400, "offset and limit must be nonnegative integers.");
  }

  const number = Number(value);

  if (!Number.isSafeInteger(number) || number > maximum) {
    throw fail(400, "Pagination value is outside the supported range.");
  }

  return number;
}

function createListOfferingAdvService({ ProductOffering, publicBaseUrl }) {
  if (
    !ProductOffering ||
    typeof ProductOffering.find !== "function" ||
    typeof ProductOffering.findOne !== "function" ||
    typeof ProductOffering.countDocuments !== "function"
  ) {
    throw new TypeError("Supply your existing TMF620_productOffering model.");
  }

  const base = new URL(publicBaseUrl);

  if (
    !["http:", "https:"].includes(base.protocol) ||
    base.username ||
    base.password ||
    base.search ||
    base.hash
  ) {
    throw new TypeError(
      "BASE_URL must be a trusted HTTP(S) origin/deployment prefix.",
    );
  }

  const apiBase =
    base.href.replace(/\/$/, "") + "/tmf-api/productCatalogManagement/v4";

  function selection(fields) {
    if (fields === undefined || fields === "") return null;

    if (typeof fields !== "string") {
      throw fail(400, "fields must be a comma-separated string.");
    }

    const chosen = fields.split(",").map((field) => field.trim());

    if (chosen.some((field) => !FIELDS.has(field))) {
      throw fail(400, "Unsupported first-level ProductOffering field.");
    }

    return [...new Set(["id", "href", ...chosen])];
  }

  function represent(record, chosen) {
    const id = record._id && String(record._id);
    const updatedAt = record.updatedAt || record.lastUpdate;

    if (!id || typeof record.name !== "string" || !record.name) {
      throw new Error("Stored offering is incomplete.");
    }

    const lastUpdate = new Date(updatedAt);
    if (!Number.isFinite(lastUpdate.getTime())) {
      throw new Error("Stored offering has an invalid update time.");
    }

    const isPackageOffering = OFFERING_TYPES.includes(record.offeringType);
    if (isPackageOffering && typeof record.packageId !== "string") {
      throw new Error("Stored package offering has no package identifier.");
    }

    const result = {
      id,
      href: apiBase + "/productOffering/" + encodeURIComponent(id),
      name: record.name,
      lastUpdate: lastUpdate.toISOString(),
      lifecycleStatus:
        typeof record.lifecycleStatus === "string"
          ? record.lifecycleStatus
          : "Active",
    };

    if (isPackageOffering) {
      result["@type"] = "SLTProductOffering";
      result["@baseType"] = "ProductOffering";
      result["@schemaLocation"] =
        apiBase + "/schemas/SLTProductOffering.schema.json";
      result.offeringType = record.offeringType;
      result.packageId = record.packageId;
      result.isBundle = false;

      if (record.productSpecification && typeof record.productSpecification === "object") {
        result.productSpecification = record.productSpecification;
      } else if (typeof record.productSpecificationId === "string") {
        const specificationId = record.productSpecificationId;
        result.productSpecification = {
          id: specificationId,
          href:
            apiBase +
            "/productSpecification/" +
            encodeURIComponent(specificationId),
          name: record.name,
          "@type": "ProductSpecificationRef",
          "@referredType": "ProductSpecification",
        };
      }
    } else {
      result["@type"] = record["@type"] || "ProductOffering";
      result["@baseType"] = record["@baseType"] || "ProductOffering";
      result.isBundle = record.isBundle === true;
      if (record.isSellable !== undefined) {
        result.isSellable = record.isSellable;
      }

      for (const key of [
        "agreement",
        "attachment",
        "bundledProductOffering",
        "channel",
        "marketSegment",
        "place",
        "prodSpecCharValueUse",
        "productOfferingPrice",
        "productOfferingTerm",
        "productSpecification",
        "resourceCandidate",
        "serviceCandidate",
        "serviceLevelAgreement",
        "validFor",
        "version",
        "statusReason",
      ]) {
        if (record[key] !== undefined) result[key] = record[key];
      }
    }

    if (typeof record.description === "string") {
      result.description = record.description;
    }

    for (const key of ["packageType", "packageGroup", "accessType"]) {
      if (typeof record[key] === "string") result[key] = record[key];
    }

    if (Number.isFinite(record.channelCount)) {
      result.channelCount = record.channelCount;
    }

    // No CategoryRef is invented from a category label.
    if (typeof record.category === "string") {
      result.categoryLabel = record.category;
    }

    // Preserve prices without guessing prepaid/postpaid or tax semantics.
    const legacyPricing = {};

    for (const key of ["prePrice", "postPrice", "taxValue"]) {
      if (typeof record[key] === "string") {
        legacyPricing[key] = record[key];
      }
    }

    if (Object.keys(legacyPricing).length) {
      result.legacyPricing = legacyPricing;
    }

    if (Number.isFinite(record.monthlyRental)) {
      result.productOfferingPrice = [
        {
          name: "Monthly rental",
          priceType: "recurring",
          recurringChargePeriod: "month",
          price: { unit: "LKR", value: record.monthlyRental },
          "@type": "ProductOfferingPrice",
        },
      ];
    }

    const characteristics = [];
    for (const [name, key, unitOfMeasure] of [
      ["standardDataAllowance", "standardGB", "GB"],
      ["freeDataAllowance", "freeGB", "GB"],
      ["channelCount", "channelCount", undefined],
    ]) {
      if (!Number.isFinite(record[key])) continue;
      const value = {
        value: record[key],
        "@type": "ProductSpecificationCharacteristicValue",
      };
      if (unitOfMeasure) value.unitOfMeasure = unitOfMeasure;
      characteristics.push({
        name,
        valueType: "number",
        minCardinality: 1,
        maxCardinality: 1,
        productSpecCharacteristicValue: [value],
        "@type": "ProductSpecificationCharacteristicValueUse",
      });
    }
    for (const [name, key] of [
      ["includedCallAllowance", "includedCallAllowance"],
      ["phoneUnitOwnership", "phoneUnitOwnership"],
    ]) {
      if (typeof record[key] !== "string") continue;
      characteristics.push({
        name,
        valueType: "string",
        minCardinality: 1,
        maxCardinality: 1,
        productSpecCharacteristicValue: [
          {
            value: record[key],
            "@type": "ProductSpecificationCharacteristicValue",
          },
        ],
        "@type": "ProductSpecificationCharacteristicValueUse",
      });
    }
    if (["dataGift", "dataGiftMobile"].includes(record.offeringType) &&
        Number.isFinite(record.giftVolume)) {
      for (const [name, value, unitOfMeasure] of [
        ["dataVolume", record.giftVolume, "GB"],
        ["vasPackageType", "VODV"],
        ["prePaidAllowed", record.prePaidAllowed],
        ["postPaidAllowed", record.postPaidAllowed],
        ["prePaidTax", record.prePaidTax],
        ["postPaidTax", record.postPaidTax],
        ["pricePerGB", record.giftPricePerGB],
      ]) {
        if (value === undefined) continue;
        characteristics.push({
          name,
          valueType: typeof value,
          productSpecCharacteristicValue: [
            { value, ...(unitOfMeasure && { unitOfMeasure }) },
          ],
        });
      }
      result.productOfferingTerm = [
        { name: "Data gift validity", duration: { amount: 60, units: "days" } },
      ];
    }
    if (characteristics.length) result.prodSpecCharValueUse = characteristics;

    if (!chosen) return result;

    return Object.fromEntries(
      chosen
        .filter((key) => result[key] !== undefined)
        .map((key) => [key, result[key]]),
    );
  }

  async function listOfferingAdv({ query = {} }) {
    const allowed = new Set([
      "fields",
      "offset",
      "limit",
      "offeringType",
      "name",
      "id",
      "packageId",
      "lastUpdate",
      "lifecycleStatus",
    ]);

    if (Object.keys(query).some((key) => !allowed.has(key))) {
      throw fail(400, "Unsupported query filter.");
    }

    const chosen = selection(query.fields);
    const offset = pagination(query.offset, 0, Number.MAX_SAFE_INTEGER);
    const limit = pagination(query.limit, 100, 1000);

    const filter = {};

    for (const key of ["offeringType", "name", "id", "packageId", "lastUpdate", "lifecycleStatus"]) {
      const value = query[key];

      if (value === undefined || value === "") continue;

      if (typeof value !== "string" || !value.trim() || value.length > 256) {
        throw fail(400, key + " must be a nonempty string.");
      }

      if (key === "offeringType" && !OFFERING_TYPES.includes(value)) {
        throw fail(400, "Unknown offeringType.");
      }

      if (key === "id") {
        if (!/^[a-fA-F0-9]{24}$/.test(value)) {
          return { offerings: [], total: 0 };
        }

        filter._id = value;
      } else if (key === "lastUpdate") {
        const updatedAt = new Date(value);
        if (!Number.isFinite(updatedAt.getTime())) {
          throw fail(400, "lastUpdate must be a valid date-time.");
        }
        filter.updatedAt = updatedAt;
      } else if (key === "lifecycleStatus" && value === "Active") {
        filter.$or = [
          { lifecycleStatus: "Active" },
          { lifecycleStatus: { $exists: false } },
        ];
      } else {
        filter[key] = value;
      }
    }

    const total = await ProductOffering.countDocuments(filter);

    // MongoDB limit(0) means unlimited; handle zero explicitly.
    if (limit === 0) {
      return { offerings: [], total };
    }

    const rows = await ProductOffering.find(filter)
      .sort({ _id: 1 })
      .skip(offset)
      .limit(limit)
      .lean();

    return {
      offerings: rows.map((row) => represent(row, chosen)),
      total,
    };
  }

  async function retrieveOffering({ id, query = {} }) {
    if (Object.keys(query).some((key) => key !== "fields")) {
      throw fail(400, "Only fields is supported for ID retrieval.");
    }

    const chosen = selection(query.fields);

    if (typeof id !== "string" || !/^[a-fA-F0-9]{24}$/.test(id)) {
      throw fail(404, "Product offering not found.");
    }

    const record = await ProductOffering.findOne({
      _id: id,
    }).lean();

    if (!record) {
      throw fail(404, "Product offering not found.");
    }

    return represent(record, chosen);
  }

  function bodyObject(body) {
    return body !== null && typeof body === "object" && !Array.isArray(body);
  }

  function writableOffering(body, { partial = false } = {}) {
    if (!bodyObject(body)) throw fail(400, "A ProductOffering object is required.");

    const writable = new Set([
      "name",
      "description",
      "isBundle",
      "isSellable",
      "lifecycleStatus",
      "statusReason",
      "version",
      "agreement",
      "attachment",
      "bundledProductOffering",
      "channel",
      "marketSegment",
      "place",
      "prodSpecCharValueUse",
      "productOfferingPrice",
      "productOfferingTerm",
      "productSpecification",
      "resourceCandidate",
      "serviceCandidate",
      "serviceLevelAgreement",
      "validFor",
      "@type",
      "@baseType",
      "@schemaLocation",
    ]);

    if (Object.keys(body).some((key) => !writable.has(key))) {
      throw fail(400, "The ProductOffering contains unsupported properties.");
    }
    if (!partial && (typeof body.name !== "string" || !body.name.trim())) {
      throw fail(400, "name must be a nonempty string.");
    }
    if (
      body.name !== undefined &&
      (typeof body.name !== "string" || !body.name.trim())
    ) {
      throw fail(400, "name must be a nonempty string.");
    }
    if (
      body.isBundle !== undefined &&
      typeof body.isBundle !== "boolean"
    ) {
      throw fail(400, "isBundle must be a boolean.");
    }
    if (
      body.isSellable !== undefined &&
      typeof body.isSellable !== "boolean"
    ) {
      throw fail(400, "isSellable must be a boolean.");
    }
    if (
      !partial &&
      body.isBundle !== true &&
      (!body.productSpecification ||
        typeof body.productSpecification !== "object" ||
        Array.isArray(body.productSpecification) ||
        typeof body.productSpecification.id !== "string" ||
        !body.productSpecification.id.trim())
    ) {
      throw fail(400, "A non-bundle ProductOffering requires productSpecification.");
    }
    if (body.lifecycleStatus !== undefined &&
        (typeof body.lifecycleStatus !== "string" || !body.lifecycleStatus.trim())) {
      throw fail(400, "lifecycleStatus must be a nonempty string.");
    }
    return { ...body };
  }

  async function createOffering({ body }) {
    const payload = writableOffering(body);
    payload.isBundle = payload.isBundle === true;
    payload.lifecycleStatus = payload.lifecycleStatus || "Active";
    const created = await ProductOffering.create(payload);
    return represent(created.toObject ? created.toObject() : created, null);
  }

  async function patchOffering({ id, body }) {
    if (typeof id !== "string" || !/^[a-fA-F0-9]{24}$/.test(id)) {
      throw fail(404, "Product offering not found.");
    }
    const payload = writableOffering(body, { partial: true });
    if (!Object.keys(payload).length) throw fail(400, "At least one property is required.");
    const updated = await ProductOffering.findOneAndUpdate(
      { _id: id },
      { $set: payload },
      { new: true, runValidators: true },
    );
    if (!updated) throw fail(404, "Product offering not found.");
    return represent(updated.toObject ? updated.toObject() : updated, null);
  }

  async function deleteOffering({ id }) {
    if (typeof id !== "string" || !/^[a-fA-F0-9]{24}$/.test(id)) {
      throw fail(404, "Product offering not found.");
    }
    const removed = await ProductOffering.findOneAndDelete({ _id: id });
    if (!removed) throw fail(404, "Product offering not found.");
  }

  return {
    listOfferingAdv,
    retrieveOffering,
    createOffering,
    patchOffering,
    deleteOffering,
  };
}

module.exports = {
  createListOfferingAdvService,
  extensionSchema,
};
