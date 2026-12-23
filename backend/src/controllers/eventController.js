const { ingestEvents, listEvents } = require("../services/eventService");

async function getEvents(req, res, next) {
  try {
    const events = await listEvents({ limit: req.query.limit });
    res.json({ data: events });
  } catch (error) { next(error); }
}

async function postEvents(req, res, next) {
  try {
    const result = await ingestEvents(req.body.events || []);
    res.status(202).json(result);
  } catch (error) { next(error); }
}

module.exports = { getEvents, postEvents };
