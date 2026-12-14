"use strict";

const FIELDS = new Set([
  "id",
  "href",
  "name",
  "description",
  "isBundle",
  "isCustomerVisible",
  "orderDate",
  "productSerialNumber",
  "startDate",
  "terminationDate",
  "agreement",
  "billingAccount",
  "place",
  "product",
  "productCharacteristic",
  "productOffering",
  "productOrderItem",
  "productPrice",
  "productRelationship",
  "productSpecification",
  "productTerm",
  "realizingResource",
  "realizingService",
  "relatedParty",
  "status",
  "@baseType",
  "@schemaLocation",
  "@type",
]);

function fail(statusCode, message) {
  return Object.assign(new Error(message), { statusCode });
}

function integer(value, fallback, maximum) {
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

function createGetMyPackageService({
  Product,
  ProductOffering,
  getAuthorizedSubscriberIds,
  publicBaseUrl,
}) {
  if (
    !Product ||
    typeof Product.find !== "function" ||
    typeof Product.countDocuments !== "function"
  ) {
    throw new TypeError("Supply your existing TMF637_product model.");
  }

  if (!ProductOffering || typeof ProductOffering.findOne !== "function") {
    throw new TypeError("Supply the TMF620 ProductOffering model.");
  }

  if (typeof getAuthorizedSubscriberIds !== "function") {
    throw new TypeError("getAuthorizedSubscriberIds must be a function.");
  }

  const base = new URL(publicBaseUrl);

  if (
    !["http:", "https:"].includes(base.protocol) ||
    base.username ||
    base.password ||
    base.search ||
    base.hash
  ) {
    throw new TypeError("publicBaseUrl must be a trusted HTTP(S) URL.");
  }

  const resourceBase =
    base.href.replace(/\/$/, "") + "/tmf-api/productInventory/v4/product/";
  const catalogBase =
    base.href.replace(/\/$/, "") + "/tmf-api/productCatalogManagement/v4";

  async function productOfferingReference(record) {
    if (record.productOffering && typeof record.productOffering === "object") {
      return record.productOffering;
    }

    let offering;
    if (typeof record.productOfferingId === "string" && record.productOfferingId) {
      offering = await ProductOffering.findOne({ _id: record.productOfferingId }).lean();
    } else if (typeof record.packageName === "string" && record.packageName.trim()) {
      const escapedName = record.packageName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      offering = await ProductOffering.findOne({
        offeringType: "broadbandPackage",
        name: new RegExp(`^${escapedName}$`, "i"),
      }).lean();
    }

    if (!offering) {
      throw new Error("Stored Product has no matching ProductOffering reference.");
    }

    const id = String(offering._id);
    return {
      id,
      href: catalogBase + "/productOffering/" + encodeURIComponent(id),
      name: offering.name,
      "@type": "ProductOfferingRef",
      "@referredType": "ProductOffering",
    };
  }

  return async function getMyPackage({ query = {}, user }) {
    if (!user || typeof user !== "object") {
      throw fail(401, "Authentication is required.");
    }

    const allowed = new Set(["subscriberID", "id", "status", "fields", "offset", "limit"]);

    if (Object.keys(query).some((key) => !allowed.has(key))) {
      throw fail(
        400,
        "Supported query parameters: subscriberID, id, status, fields, offset, limit.",
      );
    }

    const offset = integer(query.offset, 0, Number.MAX_SAFE_INTEGER);
    const limit = integer(query.limit, 100, 1000);

    let selected = null;

    if (query.fields !== undefined && query.fields !== "") {
      if (typeof query.fields !== "string") {
        throw fail(400, "fields must be a comma-separated string.");
      }

      selected = query.fields.split(",").map((field) => field.trim());

      if (selected.some((field) => !FIELDS.has(field))) {
        throw fail(400, "Invalid first-level Product field.");
      }
    }

    const subscriberID =
      query.subscriberID === "" ? undefined : query.subscriberID;
    for (const key of ["id", "status"]) {
      const value = query[key];
      if (value !== undefined && value !== "" &&
          (typeof value !== "string" || !value.trim() || value.length > 128)) {
        throw fail(400, `${key} must be a nonempty string.`);
      }
    }

    if (
      subscriberID !== undefined &&
      (typeof subscriberID !== "string" ||
        !subscriberID.trim() ||
        subscriberID.length > 128)
    ) {
      throw fail(400, "subscriberID must be a nonempty string.");
    }

    const ids = await getAuthorizedSubscriberIds(user);

    if (
      !Array.isArray(ids) ||
      ids.some((id) => typeof id !== "string" || !id)
    ) {
      throw new Error(
        "Account-access policy must return subscriber ID strings.",
      );
    }

    if (subscriberID !== undefined && !ids.includes(subscriberID)) {
      throw fail(403, "Access to this subscriber is denied.");
    }

    if (!ids.length) {
      return { products: [], total: 0 };
    }

    const filter = {
      kind: "myPackage",
      subscriberId:
        subscriberID === undefined ? { $in: [...new Set(ids)] } : subscriberID,
    };
    if (query.status !== undefined && query.status !== "") {
      filter.status = query.status;
    }
    if (query.id !== undefined && query.id !== "") {
      filter.$or = [{ id: query.id }];
      if (/^[a-fA-F0-9]{24}$/.test(query.id)) {
        filter.$or.push({ _id: query.id, id: { $exists: false } });
      }
    }

    const total = await Product.countDocuments(filter);

    if (limit === 0) {
      return { products: [], total };
    }

    const records = await Product.find(filter)
      .sort({ _id: 1 })
      .skip(offset)
      .limit(limit)
      .lean();

    const products = await Promise.all(records.map(async (record) => {
      const id = record.id || (record._id && String(record._id));

      if (typeof id !== "string" || !id) {
        throw new Error("Stored package has no stable identifier.");
      }

      const product = Object.fromEntries(
        [...FIELDS]
          .filter((key) => record[key] !== undefined)
          .map((key) => [key, record[key]]),
      );

      product.id = id;
      product.href = resourceBase + encodeURIComponent(id);
      product["@type"] = record["@type"] || "Product";
      product.isBundle =
        typeof record.isBundle === "boolean" ? record.isBundle : false;
      product.isCustomerVisible =
        typeof record.isCustomerVisible === "boolean"
          ? record.isCustomerVisible
          : true;
      if (product.status === undefined && record.kind === "myPackage") {
        product.status = "active";
      }

      if (
        product.name === undefined &&
        typeof record.packageName === "string"
      ) {
        product.name = record.packageName;
      }

      const characteristics = Array.isArray(record.productCharacteristic)
        ? [...record.productCharacteristic]
        : [];

      const snapshotFields = [
        "kind",
        "subscriberId",
        "summaryLimit",
        "summaryUsed",
        "summaryVolumeUnit",
        "usageDetails",
        "reportedTime",
      ];

      for (const key of snapshotFields) {
        if (
          record[key] !== undefined &&
          record[key] !== null &&
          !characteristics.some((item) => item.name === key)
        ) {
          characteristics.push({
            name: key,
            valueType: typeof record[key] === "string" ? "string" : "object",
            value: record[key],
          });
        }
      }

      product.productCharacteristic = characteristics;

      const existingRelatedParties = Array.isArray(record.relatedParty)
        ? record.relatedParty.filter(
            (party) =>
              party &&
              typeof party === "object" &&
              typeof party.id === "string" &&
              party.id,
          )
        : [];

      if (existingRelatedParties.length) {
        product.relatedParty = existingRelatedParties;
      } else if (record.subscriberId) {
        product.relatedParty = [
          {
            id: record.subscriberId,
            role: "subscriber",
            "@type": "RelatedPartyRef",
            "@referredType": "Individual",
          },
        ];
      } else {
        product.relatedParty = [];
      }

      product.productOffering = await productOfferingReference(record);

      if (!selected) return product;

      return Object.fromEntries(
        [...new Set(["id", "href", ...selected])]
          .filter((key) => product[key] !== undefined)
          .map((key) => [key, product[key]]),
      );
    }));

    return { products, total };
  };
}

module.exports = { createGetMyPackageService };
module.exports = { createGetMyPackageService };
