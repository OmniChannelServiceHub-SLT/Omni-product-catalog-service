'use strict';

const FIELDS = new Set([
  'id', 'href', '@type', '@baseType', '@schemaLocation', 'serviceDate', 'state',
  'serviceSpecification', 'name', 'description', 'serviceType', 'category',
  'externalIdentifier', 'feature', 'intent', 'note', 'place', 'relatedEntity',
  'relatedParty', 'serviceCharacteristic', 'serviceOrderItem',
  'serviceRelationship', 'supportingResource', 'supportingService',
]);

const WRITABLE = new Set([...FIELDS].filter((field) => !['id', 'href'].includes(field)));

function fail(statusCode, message) {
  return Object.assign(new Error(message), { statusCode });
}

function integer(value, fallback, maximum) {
  if (value === undefined || value === '') return fallback;
  if (typeof value !== 'string' || !/^\d+$/.test(value)) {
    throw fail(400, 'offset and limit must be nonnegative integers.');
  }
  const number = Number(value);
  if (!Number.isSafeInteger(number) || number > maximum) {
    throw fail(400, 'Pagination value is outside the supported range.');
  }
  return number;
}

function createServiceInventoryV4Service({ ServiceModel, publicBaseUrl }) {
  if (!ServiceModel || typeof ServiceModel.create !== 'function' ||
      typeof ServiceModel.find !== 'function' || typeof ServiceModel.findOne !== 'function') {
    throw new TypeError('A TMF638 v4 Service model is required.');
  }
  const base = new URL(publicBaseUrl);
  if (!['http:', 'https:'].includes(base.protocol) || base.username ||
      base.password || base.search || base.hash) {
    throw new TypeError('publicBaseUrl must be a trusted HTTP(S) URL.');
  }
  const resourceBase = base.href.replace(/\/$/, '') + '/tmf-api/serviceInventory/v4/service/';

  function selection(value) {
    if (value === undefined || value === '') return null;
    if (typeof value !== 'string' || !value.trim()) {
      throw fail(400, 'fields must be a nonempty comma-separated string.');
    }
    const fields = value.split(',').map((field) => field.trim());
    if (fields.some((field) => !FIELDS.has(field))) throw fail(400, 'Unsupported Service field.');
    return [...new Set(['id', 'href', '@type', ...fields])];
  }

  function represent(record, chosen) {
    const id = record.id;
    if (typeof id !== 'string' || !id || typeof record.state !== 'string' ||
        !record.serviceSpecification || typeof record.serviceSpecification !== 'object' ||
        typeof record.serviceDate !== 'string') {
      throw new Error('Stored Service is incomplete.');
    }
    const result = {
      id,
      href: resourceBase + encodeURIComponent(id),
      '@type': record['@type'] || 'Service',
      serviceDate: record.serviceDate,
      state: record.state,
      serviceSpecification: record.serviceSpecification,
    };
    for (const key of FIELDS) {
      if (!['id', 'href', '@type', 'serviceDate', 'state', 'serviceSpecification'].includes(key) &&
          record[key] !== undefined) result[key] = record[key];
    }
    if (!chosen) return result;
    return Object.fromEntries(chosen
      .filter((key) => result[key] !== undefined)
      .map((key) => [key, result[key]]));
  }

  function createProperties(body) {
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      throw fail(400, 'A Service object is required.');
    }
    if (Object.keys(body).some((key) => !WRITABLE.has(key))) {
      throw fail(400, 'The Service contains unsupported properties.');
    }
    if (typeof body.state !== 'string' || !body.state.trim()) {
      throw fail(400, 'state must be a nonempty string.');
    }
    if (!body.serviceSpecification || typeof body.serviceSpecification !== 'object' ||
        Array.isArray(body.serviceSpecification) ||
        typeof body.serviceSpecification.id !== 'string' ||
        !body.serviceSpecification.id.trim()) {
      throw fail(400, 'serviceSpecification must include an id.');
    }
    if (body.serviceDate !== undefined &&
        (typeof body.serviceDate !== 'string' || !Number.isFinite(new Date(body.serviceDate).getTime()))) {
      throw fail(400, 'serviceDate must be a valid date-time.');
    }
    return { ...body, '@type': body['@type'] || 'Service' };
  }

  async function createService({ body, user }) {
    if (typeof user?.sub !== 'string' || !user.sub) throw fail(401, 'Authentication is required.');
    const record = await ServiceModel.create({ ...createProperties(body), ownerSubject: user.sub });
    return represent(record.toObject ? record.toObject() : record, null);
  }

  async function listServices({ query = {}, user }) {
    if (typeof user?.sub !== 'string' || !user.sub) throw fail(401, 'Authentication is required.');
    const allowed = new Set(['fields', 'offset', 'limit', 'id', 'state', 'serviceDate']);
    if (Object.keys(query).some((key) => !allowed.has(key))) throw fail(400, 'Unsupported Service filter.');
    const chosen = selection(query.fields);
    const offset = integer(query.offset, 0, Number.MAX_SAFE_INTEGER);
    const limit = integer(query.limit, 100, 1000);
    const filter = { ownerSubject: user.sub };
    for (const key of ['id', 'state', 'serviceDate']) {
      const value = query[key];
      if (value === undefined || value === '') continue;
      if (typeof value !== 'string' || !value.trim() || value.length > 256) {
        throw fail(400, key + ' must be a nonempty string.');
      }
      filter[key] = value;
    }
    if (typeof ServiceModel.countDocuments === 'function') {
      const total = await ServiceModel.countDocuments(filter);
      if (limit === 0) return { services: [], total };
      const records = await ServiceModel.find(filter)
        .sort({ _id: 1 }).skip(offset).limit(limit).lean();
      return { services: records.map((record) => represent(record, chosen)), total };
    }
    const records = await ServiceModel.find(filter).sort({ _id: 1 }).lean();
    const page = records.slice(offset, offset + limit);
    return { services: page.map((record) => represent(record, chosen)), total: records.length };
  }

  async function retrieveService({ id, query = {}, user }) {
    if (typeof user?.sub !== 'string' || !user.sub) throw fail(401, 'Authentication is required.');
    if (Object.keys(query).some((key) => key !== 'fields')) {
      throw fail(400, 'Only fields is supported for Service ID retrieval.');
    }
    const chosen = selection(query.fields);
    if (typeof id !== 'string' || !id.trim()) throw fail(404, 'Service not found.');
    const record = await ServiceModel.findOne({ id, ownerSubject: user.sub }).select('+ownerSubject').lean();
    if (!record) throw fail(404, 'Service not found.');
    return represent(record, chosen);
  }

  async function patchService({ id, body, user }) {
    if (typeof user?.sub !== 'string' || !user.sub) throw fail(401, 'Authentication is required.');
    if (typeof id !== 'string' || !id.trim()) throw fail(404, 'Service not found.');
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      throw fail(400, 'A Service object is required.');
    }
    if (Object.keys(body).some((key) => !WRITABLE.has(key))) {
      throw fail(400, 'The Service contains unsupported properties.');
    }
    if (body.state !== undefined && (typeof body.state !== 'string' || !body.state.trim())) {
      throw fail(400, 'state must be a nonempty string.');
    }
    if (body.serviceSpecification !== undefined &&
        (!body.serviceSpecification || typeof body.serviceSpecification !== 'object' ||
         Array.isArray(body.serviceSpecification) ||
         typeof body.serviceSpecification.id !== 'string' ||
         !body.serviceSpecification.id.trim())) {
      throw fail(400, 'serviceSpecification must include an id.');
    }
    if (body.serviceDate !== undefined &&
        (typeof body.serviceDate !== 'string' || !Number.isFinite(new Date(body.serviceDate).getTime()))) {
      throw fail(400, 'serviceDate must be a valid date-time.');
    }
    if (!Object.keys(body).length) throw fail(400, 'At least one property is required.');
    const record = await ServiceModel.findOneAndUpdate(
      { id, ownerSubject: user.sub },
      { $set: body },
      { new: true, runValidators: true },
    ).select('+ownerSubject').lean();
    if (!record) throw fail(404, 'Service not found.');
    return represent(record, null);
  }

  return { createService, listServices, retrieveService, patchService };
}

module.exports = { createServiceInventoryV4Service };
