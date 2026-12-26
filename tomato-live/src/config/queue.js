const { Queue } = require("bullmq");
const redis = require("./redis");

const dispatchQueue = new Queue("dispatch", { connection: redis });
module.exports = { dispatchQueue };
