'use strict';

function createProductSpecificationController(service) {
  function sendError(error, res) {
    const status = [400, 404].includes(error.statusCode) ? error.statusCode : 500;
    const reason = status === 400 ? 'Bad Request' :
      status === 404 ? 'Not Found' : 'Internal Server Error';
    return res.status(status).json({
      code: String(status),
      reason,
      message: status === 500 ? 'Unable to process ProductSpecification.' : error.message,
      status: String(status),
      '@type': 'Error',
    });
  }

  return {
    async list(req, res) {
      try {
        const { specifications, total } = await service.listProductSpecification({ query: req.query });
        res.set('X-Result-Count', String(specifications.length));
        res.set('X-Total-Count', String(total));
        return res.status(200).json(specifications);
      } catch (error) { return sendError(error, res); }
    },
    async retrieve(req, res) {
      try {
        const specification = await service.retrieveProductSpecification({ id: req.params.id, query: req.query });
        return res.status(200).json(specification);
      } catch (error) { return sendError(error, res); }
    },
    async create(req, res) {
      try {
        const specification = await service.createProductSpecification({ body: req.body });
        res.set('Location', specification.href);
        return res.status(201).json(specification);
      } catch (error) { return sendError(error, res); }
    },
  };
}

module.exports = { createProductSpecificationController };
