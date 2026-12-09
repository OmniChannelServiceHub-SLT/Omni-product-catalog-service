'use strict';

function createProductOfferingPriceController(service) {
  function sendError(error, res) {
    const status = [400, 404].includes(error.statusCode) ? error.statusCode : 500;
    const reason = status === 400 ? 'Bad Request' :
      status === 404 ? 'Not Found' : 'Internal Server Error';
    return res.status(status).json({
      code: String(status),
      reason,
      message: status === 500 ? 'Unable to process ProductOfferingPrice.' : error.message,
      status: String(status),
      '@type': 'Error',
    });
  }

  return {
    async list(req, res) {
      try {
        const { prices, total } = await service.listProductOfferingPrice({ query: req.query });
        res.set('X-Result-Count', String(prices.length));
        res.set('X-Total-Count', String(total));
        return res.status(200).json(prices);
      } catch (error) { return sendError(error, res); }
    },
    async retrieve(req, res) {
      try {
        const price = await service.retrieveProductOfferingPrice({ id: req.params.id, query: req.query });
        return res.status(200).json(price);
      } catch (error) { return sendError(error, res); }
    },
    async create(req, res) {
      try {
        const price = await service.createProductOfferingPrice({ body: req.body });
        res.set('Location', price.href);
        return res.status(201).json(price);
      } catch (error) { return sendError(error, res); }
    },
    async patch(req, res) {
      try {
        const price = await service.patchProductOfferingPrice({ id: req.params.id, body: req.body });
        return res.status(200).json(price);
      } catch (error) { return sendError(error, res); }
    },
    async remove(req, res) {
      try {
        await service.deleteProductOfferingPrice({ id: req.params.id });
        return res.status(204).end();
      } catch (error) { return sendError(error, res); }
    },
  };
}

module.exports = { createProductOfferingPriceController };
