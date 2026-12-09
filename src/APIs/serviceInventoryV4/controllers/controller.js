'use strict';

function createServiceInventoryV4Controller(service) {
  return {
    async create(req, res, next) {
      try {
        const record = await service.createService({ body: req.body, user: req.user });
        res.set('Location', record.href);
        res.set('Cache-Control', 'no-store');
        return res.status(201).json(record);
      } catch (error) { return next(error); }
    },
    async list(req, res, next) {
      try {
        const { services, total } = await service.listServices({ query: req.query, user: req.user });
        res.set('X-Result-Count', String(services.length));
        res.set('X-Total-Count', String(total));
        res.set('Cache-Control', 'no-store');
        return res.status(200).json(services);
      } catch (error) { return next(error); }
    },
    async retrieve(req, res, next) {
      try {
        const record = await service.retrieveService({
          id: req.params.id,
          query: req.query,
          user: req.user,
        });
        res.set('Cache-Control', 'no-store');
        return res.status(200).json(record);
      } catch (error) { return next(error); }
    },
    async patch(req, res, next) {
      try {
        const record = await service.patchService({
          id: req.params.id,
          body: req.body,
          user: req.user,
        });
        res.set('Cache-Control', 'no-store');
        return res.status(200).json(record);
      } catch (error) { return next(error); }
    },
  };
}

module.exports = { createServiceInventoryV4Controller };
